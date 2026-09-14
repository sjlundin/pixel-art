"""serve.py - the dev server: brings the derived files up to date, then serves the repository root.

  npm run dev                       python tools/serve.py --open   (prints the URL and opens the game)
  npm run serve                     python tools/serve.py          (what .claude/launch.json runs)
  python tools/serve.py [port] [--open] [--strict-port] [--bundle-only]

On start, and again on every request for the game page, in this order:

  1. regions  a region script (tools/regions/<key>.py, or tools/mapkit.py / living_landscape.py) newer than
              demo/regions/<key>.json  ->  python tools/regions/<key>.py
  2. art      an art/*.lua (or art/world/pixel_brush.lua, tools/build.lua) whose CONTENT changed since the last
              build on this machine (scratch/.art_stamp.json)  ->  tools/build.lua only=<those files>, then the
              Aseprite export of every aseprite/*.aseprite newer than its export/<name>.png. Needs Aseprite
              ($ASEPRITE or C:/dev/aseprite/build/bin/aseprite.exe); skipped with a note otherwise. The first
              run on a machine only records the stamp: committed exports match committed art by convention.
  3. bundle   input contents or file membership changed  ->  tools/build_demo.py (atomic publication)

So editing src/game/*.js, a region script or an art file and reloading the page is enough. Failed region
and art steps are not retried until their inputs change. A failed game build returns HTTP 503 and is
retried on reload. --bundle-only limits this to step 3.

Port: the argument, else $PORT, else 8765. When it is busy the next free port up to +10 is used and
printed (an older dev server usually holds the first one); --strict-port fails instead, and $PORT (set by
the in-app browser's launch config) is always strict.

  POST /shot?path=scratch/review/ward.png
      body = a PNG data URL (canvas.toDataURL()) or raw PNG bytes; written under the repo root.
      Only .png paths inside the repository are accepted; folders are created as needed.

  fetch('/shot?path=scratch/review/ward.png', {method: 'POST', body: document.getElementById('game').toDataURL()})

With ?dbg=1 the game exposes window.__MS: inspect(tx, ty) parks the hero at a tile in a combat-free review
state, render() draws one frame, so a shot of any place in the world is three calls.
"""
import base64
import glob
import hashlib
import json
import os
import subprocess
import sys
import threading
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import build_demo

ASEPRITE = os.environ.get('ASEPRITE', 'C:/dev/aseprite/build/bin/aseprite.exe')
STAMP = os.path.join(ROOT, 'scratch', '.art_stamp.json')
SHARED_ART = ('art/world/pixel_brush.lua', 'tools/build.lua')   # a change here rebuilds everything


def rel(path):
    return os.path.relpath(path, ROOT).replace('\\', '/')


def mtime(path):
    return os.path.getmtime(path) if os.path.exists(path) else 0


def sha1(path):
    with open(path, 'rb') as f:
        return hashlib.sha1(f.read()).hexdigest()


def load_json(path):
    if not os.path.exists(path):
        return None
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def save_json(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, indent=1, sort_keys=True)


def run(cmd, label):
    p = subprocess.run([str(c) for c in cmd], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace')
    if p.returncode:
        print('serve.py: %s FAILED\n%s%s' % (label, p.stdout, p.stderr))
    return p.returncode == 0


def region_keys():
    d = os.path.join(ROOT, 'tools', 'regions')
    return sorted(f[:-3] for f in os.listdir(d) if f.endswith('.py') and not f.startswith('_'))


class Refresher:
    """Brings regions, art and the bundle up to date. One refresh at a time; failures are not retried
    until the inputs that failed have changed."""

    def __init__(self, bundle_only=False):
        self.lock = threading.Lock()
        self.bundle_only = bundle_only
        self.failed_regions = {}     # key -> input mtimes at the time of the failure
        self.failed_art = None       # art hashes at the time of the failure
        self.told_no_aseprite = False

    def refresh(self):
        with self.lock:
            if not self.bundle_only:
                try:
                    self.regions()
                except Exception as e:
                    print('serve.py: region refresh failed:', e)
                try:
                    self.art()
                except Exception as e:
                    print('serve.py: art refresh failed:', e)
            try:
                if build_demo.is_stale():
                    if build_demo.main([]):
                        raise RuntimeError('Game script did not pass the build check; see the server output.')
            except Exception as e:   # keep the server alive, but do not present the old game as a fresh build
                print('serve.py: bundle rebuild failed:', e)
                return 'Game build failed: %s\nFix the source and reload.' % e

    def regions(self):
        shared = [os.path.join(ROOT, 'tools', 'mapkit.py'), os.path.join(ROOT, 'tools', 'living_landscape.py')]
        for key in region_keys():
            script = os.path.join(ROOT, 'tools', 'regions', key + '.py')
            out = os.path.join(ROOT, 'demo', 'regions', key + '.json')
            sig = tuple(mtime(p) for p in [script] + shared)
            if max(sig) <= mtime(out) or self.failed_regions.get(key) == sig:
                continue
            print('serve.py: region %s is out of date, running tools/regions/%s.py' % (key, key))
            if run([sys.executable, script], 'region ' + key):
                self.failed_regions.pop(key, None)
            else:
                self.failed_regions[key] = sig

    def art(self):
        files = sorted(glob.glob(os.path.join(ROOT, 'art', '*.lua'))) + [os.path.join(ROOT, p) for p in SHARED_ART]
        hashes = {rel(p): sha1(p) for p in files if os.path.exists(p)}
        stamp = load_json(STAMP)
        if stamp is None:
            save_json(STAMP, hashes)
            return
        changed = [f for f, h in hashes.items() if stamp.get(f) != h]
        if not changed or self.failed_art == hashes:
            return
        if not os.path.exists(ASEPRITE):
            if not self.told_no_aseprite:
                print('serve.py: art changed (%s) but Aseprite is not at %s; set $ASEPRITE to rebuild it' % (', '.join(changed), ASEPRITE))
                self.told_no_aseprite = True
            return
        full = any(f in SHARED_ART for f in changed)
        cmd = [ASEPRITE, '-b']
        if not full:
            cmd += ['--script-param', 'only=' + ','.join(os.path.basename(f) for f in changed)]
        cmd += ['--script', os.path.join(ROOT, 'tools', 'build.lua')]
        print('serve.py: art changed (%s), building %s' % (', '.join(changed), 'everything' if full else 'those files'))
        ok = run(cmd, 'art build') and self.export_sheets()
        if ok:
            save_json(STAMP, hashes)
            self.failed_art = None
            print('serve.py: art up to date')
        else:
            self.failed_art = hashes

    def export_sheets(self):
        """Aseprite export (same as tools/export.sh) of every sheet whose .aseprite is newer than its .png."""
        manifest = load_json(os.path.join(ROOT, 'export', 'manifest.json')) or []
        stale = [m['name'] for m in manifest
                 if mtime(os.path.join(ROOT, 'aseprite', m['name'] + '.aseprite')) > mtime(os.path.join(ROOT, 'export', m['name'] + '.png'))]
        for name in stale:
            src = os.path.join(ROOT, 'aseprite', name + '.aseprite')
            png, data = os.path.join(ROOT, 'export', name + '.png'), os.path.join(ROOT, 'export', name + '.json')
            if not run([ASEPRITE, '-b', src, '--sheet-type', 'horizontal', '--sheet', png, '--data', data, '--list-tags', '--format', 'json-array'], 'export ' + name):
                return False
            with open(data, 'rb') as f:
                raw = f.read()
            with open(data, 'wb') as f:
                f.write(raw.replace(b'\r\n', b'\n'))
        print('serve.py: exported %d sheet(s)' % len(stale))
        return True


REFRESHER = Refresher()


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, fmt, *args):
        # quiet by default: log POSTs, debug-page loads and server errors; 404s (favicon.ico) stay silent
        line = fmt % args if args else fmt
        if self.command == 'POST' or '?dbg' in line or ' 500 ' in line:
            super().log_message(fmt, *args)

    def do_GET(self):
        if urlparse(self.path).path in ('/demo/index.html', '/demo/'):
            error = REFRESHER.refresh()
            if error:
                return self.fail(503, error)
        super().do_GET()

    def do_POST(self):
        url = urlparse(self.path)
        if url.path != '/shot':
            return self.fail(404, 'only POST /shot is supported')
        rel_path = parse_qs(url.query).get('path', [''])[0].replace('\\', '/').lstrip('/')
        target = os.path.normpath(os.path.join(ROOT, rel_path))
        if not rel_path.lower().endswith('.png') or not target.startswith(ROOT + os.sep) or '..' in rel_path.split('/'):
            return self.fail(400, 'path must be a .png inside the repository')
        body = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        if body[:5] == b'data:':
            body = base64.b64decode(body.split(b',', 1)[1])
        if body[:8] != b'\x89PNG\r\n\x1a\n':
            return self.fail(400, 'body is not a PNG')
        os.makedirs(os.path.dirname(target), exist_ok=True)
        with open(target, 'wb') as f:
            f.write(body)
        msg = ('saved %s (%d bytes)' % (rel(target), len(body))).encode()
        self.send_response(200)
        self.send_header('Content-Type', 'text/plain')
        self.send_header('Content-Length', str(len(msg)))
        self.end_headers()
        self.wfile.write(msg)

    def fail(self, code, msg):
        self.send_response(code)
        self.send_header('Content-Type', 'text/plain')
        self.end_headers()
        self.wfile.write(msg.encode())


def bind(port, strict):
    for p in range(port, port + (1 if strict else 11)):
        try:
            return ThreadingHTTPServer(('127.0.0.1', p), Handler), p
        except OSError:
            continue
    sys.exit('serve.py: port %d is busy%s' % (port, '' if strict else ' and so are the ten after it'))


def main(argv):
    try:   # line-buffered stdout: the in-app browser and `npm run dev` read the URL and progress lines as they happen
        sys.stdout.reconfigure(line_buffering=True)
    except (AttributeError, ValueError):
        pass
    flags = [a for a in argv if a.startswith('--')]
    positional = [a for a in argv if not a.startswith('--')]
    if positional:
        port, strict = int(positional[0]), '--strict-port' in flags
    elif os.environ.get('PORT'):
        port, strict = int(os.environ['PORT']), True   # assigned by the in-app browser's launch config
    else:
        port, strict = 8765, '--strict-port' in flags
    REFRESHER.bundle_only = '--bundle-only' in flags
    print('serve.py: bringing regions, art and the bundle up to date ...' if not REFRESHER.bundle_only else 'serve.py: checking the bundle ...')
    REFRESHER.refresh()
    server, bound = bind(port, strict)
    url = 'http://127.0.0.1:%d/demo/index.html' % bound
    print('Meadow Survivors dev server: %s  (?dbg=1 for the debug API; the page is refreshed on every load)' % url)
    if bound != port:
        print('serve.py: port %d is busy (an older dev server, most likely), using %d instead' % (port, bound))
    print('serve.py: serving %s, POST /shot?path=... saves PNG screenshots, Ctrl+C stops' % ROOT)
    if '--open' in flags:
        threading.Timer(0.4, webbrowser.open, [url]).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nserve.py: stopped')


if __name__ == '__main__':
    main(sys.argv[1:])
