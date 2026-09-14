"""build_demo.py - bundle the game into demo/index.html.

  python tools/build_demo.py                  -> demo/index.html (single self-contained file)
  python tools/build_demo.py --js-only out.js -> just the concatenated game script, for tests and diffing
  python tools/build_demo.py --check          -> build to memory only and syntax-check the script with node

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
import json
import os
import subprocess
import sys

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
    return names


def sources():
    """All files the bundle depends on, for staleness checks."""
    files = [ORDER_FILE, PAGE, os.path.join(ROOT, 'export', 'manifest.json')]
    files += [os.path.join(SRC, n) for n in order()]
    rdir = os.path.join(ROOT, 'demo', 'regions')
    if os.path.isdir(rdir):
        files += [os.path.join(rdir, fn) for fn in os.listdir(rdir) if fn.endswith('.json')]
    return files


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
    man = json.load(open(os.path.join(ROOT, 'export', 'manifest.json')))
    images = {}
    for m in man:
        with open(os.path.join(ROOT, 'export', m['name'] + '.png'), 'rb') as f:
            images[m['name']] = 'data:image/png;base64,' + base64.b64encode(f.read()).decode()
    regions = {}
    rdir = os.path.join(ROOT, 'demo', 'regions')
    if os.path.isdir(rdir):
        for fn in sorted(os.listdir(rdir)):
            if fn.endswith('.json'):
                regions[fn[:-5]] = json.load(open(os.path.join(rdir, fn), encoding='utf-8'))
    return ('<script>window.__ASSETS=' + json.dumps({'manifest': man, 'images': images}) +
            ';window.__REGIONS=' + json.dumps(regions, separators=(',', ':')) + ';</script>')


def build_html():
    page = read(PAGE)
    for marker in ('<!--ASSETS-->', '<!--GAME-->'):
        assert page.count(marker) == 1, 'src/page.html must contain exactly one ' + marker
    return page.replace('<!--ASSETS-->', assets_script()).replace('<!--GAME-->', '<script>\n' + bundle_js() + '</script>')


def is_stale(out=OUT):
    """True when demo/index.html is missing or older than any source it is built from."""
    if not os.path.exists(out):
        return True
    built = os.path.getmtime(out)
    return any(os.path.getmtime(p) > built for p in sources() if os.path.exists(p))


def syntax_check(js):
    """Parse the script with node (if installed); returns None or the error text."""
    try:
        p = subprocess.run(['node', '--check', '-'], input=js, capture_output=True, text=True)
    except OSError:
        return None
    return None if p.returncode == 0 else p.stderr.strip()


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    ap.add_argument('--js-only', metavar='OUT', help='write only the concatenated game script to OUT')
    ap.add_argument('--check', action='store_true', help='build in memory and syntax-check with node, write nothing')
    ap.add_argument('--if-stale', action='store_true', help='rebuild only when a source is newer than demo/index.html')
    a = ap.parse_args(argv)
    if a.js_only:
        js = bundle_js()
        with open(a.js_only, 'w', encoding='utf-8', newline='\n') as f:
            f.write(js)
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
    if a.if_stale and not is_stale():
        print('up to date', OUT)
        return 0
    page = build_html()
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write(page)
    print('wrote', OUT, len(page) // 1024, 'KB')
    return 0


if __name__ == '__main__':
    sys.exit(main())
