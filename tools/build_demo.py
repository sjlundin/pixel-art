"""build_demo.py - bundle the game into demo/index.html.

  python tools/build_demo.py                  -> demo/index.html (single self-contained file)
  python tools/build_demo.py --js-only out.js -> just the concatenated game script, for tests and diffing
  python tools/build_demo.py --check          -> build to memory only and syntax-check the script with node
  python tools/build_demo.py --out path.html -> build a private page (used by browser test runs)

The game's source is a set of plain script fragments in src/game/, concatenated in the order given by
src/game/ORDER.txt and wrapped in one IIFE with 'use strict'. The fragments share one scope, exactly as
if they were one file: function declarations hoist, top-level const/let must come before the code that
evaluates them at load time. Each fragment starts with a `// >>> src/game/<file>` banner in the bundle so
a stack trace line can be mapped back to its file.

The bundle inlines every sprite sheet from export/ as a base64 data URL (window.__ASSETS) and every
composed region from demo/regions/ (window.__REGIONS), then drops the script into src/page.html.
demo/index.html is build output and is not tracked by git; tools/serve.py rebuilds it when stale.
"""
import argparse
import base64
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src', 'game')
ORDER_FILE = os.path.join(SRC, 'ORDER.txt')
PAGE = os.path.join(ROOT, 'src', 'page.html')
OUT = os.path.join(ROOT, 'demo', 'index.html')


def read(path):
    with open(path, encoding='utf-8') as f:
        return f.read()


def order():
    """The fragment file names in bundle order (ORDER.txt minus blanks and # comments)."""
    names = []
    for line in read(ORDER_FILE).splitlines():
        line = line.split('#', 1)[0].strip()
        if line:
            names.append(line)
    if len(names) != len(set(names)):
        raise ValueError('Duplicate fragments in src/game/ORDER.txt')
    available = {f for f in os.listdir(SRC) if f.endswith('.js')}
    missing, unlisted = set(names) - available, available - set(names)
    if missing or unlisted:
        raise ValueError('ORDER.txt mismatch: missing files %s; unlisted files %s' %
                         (sorted(missing), sorted(unlisted)))
    return names


def sources():
    """All files the bundle depends on, for staleness checks."""
    manifest = os.path.join(ROOT, 'export', 'manifest.json')
    files = [os.path.abspath(__file__), ORDER_FILE, PAGE, manifest]
    files += [os.path.join(ROOT, 'export', m['name'] + '.png') for m in json.loads(read(manifest))]
    files += [os.path.join(SRC, n) for n in order()]
    files.append(os.path.join(ROOT, 'art', 'maps', 'realm-atlas.png'))
    rdir = os.path.join(ROOT, 'demo', 'regions')
    if os.path.isdir(rdir):
        files += [os.path.join(rdir, fn) for fn in os.listdir(rdir) if fn.endswith('.json')]
    return files


def fingerprint():
    """Content and membership of the complete input set, including the bundler itself."""
    digest = hashlib.sha256()
    for path in sorted(sources()):
        digest.update(os.path.relpath(path, ROOT).replace('\\', '/').encode('utf-8') + b'\0')
        with open(path, 'rb') as f:
            digest.update(hashlib.sha256(f.read()).digest())
    return digest.hexdigest()


def atomic_write(path, text):
    """Readers see either the previous complete file or the new complete file."""
    path = os.path.abspath(path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix='.build-', suffix='.tmp', dir=os.path.dirname(path))
    try:
        with os.fdopen(fd, 'w', encoding='utf-8', newline='\n') as f:
            f.write(text)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


def bundle_js(banners=True):
    parts = []
    for name in order():
        text = read(os.path.join(SRC, name))
        if not text.endswith('\n'):
            text += '\n'
        if banners:
            parts.append('// >>> src/game/%s\n' % name)
        parts.append(text)
    return "(() => {\n'use strict';\n" + ''.join(parts) + '})();\n'


def assets_script():
    man = json.loads(read(os.path.join(ROOT, 'export', 'manifest.json')))
    images = {}
    for m in man:
        with open(os.path.join(ROOT, 'export', m['name'] + '.png'), 'rb') as f:
            images[m['name']] = 'data:image/png;base64,' + base64.b64encode(f.read()).decode()
    regions = {}
    rdir = os.path.join(ROOT, 'demo', 'regions')
    if os.path.isdir(rdir):
        for fn in sorted(os.listdir(rdir)):
            if fn.endswith('.json'):
                regions[fn[:-5]] = json.loads(read(os.path.join(rdir, fn)))
    with open(os.path.join(ROOT, 'art', 'maps', 'realm-atlas.png'), 'rb') as f:
        atlas = 'data:image/png;base64,' + base64.b64encode(f.read()).decode()
    return ('<script>window.__ASSETS=' + json.dumps({'manifest': man, 'images': images, 'atlas': atlas}) +
            ';window.__REGIONS=' + json.dumps(regions, separators=(',', ':')) + ';</script>')


def build_html():
    page = read(PAGE)
    for marker in ('<!--ASSETS-->', '<!--GAME-->'):
        assert page.count(marker) == 1, 'src/page.html must contain exactly one ' + marker
    return page.replace('<!--ASSETS-->', assets_script()).replace('<!--GAME-->', '<script>\n' + bundle_js() + '</script>')


def is_stale(out=None):
    """Compare with the inputs recorded inside the last successfully published page."""
    out = out or OUT
    if not os.path.exists(out):
        return True
    with open(out, encoding='utf-8') as f:
        match = re.fullmatch(r'<!-- meadow-build: ([a-f0-9]{64}) -->\n', f.readline())
    return not match or match.group(1) != fingerprint()


def syntax_check(js):
    """Parse the script with node; returns None or the error text."""
    try:
        p = subprocess.run(['node', '--check', '-'], input=js, capture_output=True, text=True)
    except OSError as e:
        return 'Node is required to check the game script: ' + str(e)
    return None if p.returncode == 0 else p.stderr.strip()


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    ap.add_argument('--js-only', metavar='OUT', help='write only the concatenated game script to OUT')
    ap.add_argument('--check', action='store_true', help='build in memory and syntax-check with node, write nothing')
    ap.add_argument('--out', metavar='HTML', help='write a private game page instead of demo/index.html')
    ap.add_argument('--if-stale', action='store_true', help='rebuild only when the input contents or file set changed')
    a = ap.parse_args(argv)
    out = os.path.abspath(a.out) if a.out else OUT
    if a.js_only:
        js = bundle_js()
        atomic_write(a.js_only, js)
        print('wrote', a.js_only, len(js) // 1024, 'KB')
        return 0
    if a.check:
        err = syntax_check(bundle_js())
        if err:
            print(err)
            return 1
        build_html()
        print('ok: bundle parses and the page assembles')
        return 0
    if a.if_stale and not is_stale(out):
        print('up to date', out)
        return 0
    inputs = fingerprint()
    err = syntax_check(bundle_js())
    if err:
        print(err)
        return 1
    page = build_html()
    if inputs != fingerprint():
        raise RuntimeError('Build inputs changed while bundling; reload or run the build again.')
    atomic_write(out, '<!-- meadow-build: %s -->\n' % inputs + page)
    print('wrote', out, len(page) // 1024, 'KB')
    return 0


if __name__ == '__main__':
    sys.exit(main())
