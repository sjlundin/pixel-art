"""serve.py - dev server for the game with on-demand bundling and a screenshot drop box.

  python tools/serve.py [port]      serve the repo root over http on 127.0.0.1 (default 8765), no caching

demo/index.html is build output (not tracked by git). The server rebuilds it with tools/build_demo.py
when it is missing or older than any source it is built from: once at start-up and again whenever the
page is requested, so editing src/game/*.js and reloading the browser is enough. `.claude/launch.json`
runs this script for the in-app browser pane.

  POST /shot?path=scratch/review/ward.png
      body = a PNG data URL (canvas.toDataURL()) or raw PNG bytes; written under the repo root.
      Only .png paths inside the repository are accepted; folders are created as needed.

From the game page, a frame of the canvas (an exact integer multiple of 480x270):

  fetch('/shot?path=scratch/review/ward.png', {method: 'POST', body: document.getElementById('game').toDataURL()})

With ?dbg=1 the game exposes window.__MS: inspect(tx, ty) parks the hero at a tile in a combat-free
review state, render() draws one frame, so a shot of any place in the world is three calls.
"""
import base64, os, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import build_demo


def rebuild_if_stale():
    try:
        if build_demo.is_stale():
            build_demo.main([])
    except Exception as e:   # a broken source must not take the server down; the old page keeps serving
        print('serve.py: rebuild failed:', e)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, fmt, *args):
        if self.command == 'POST' or '?dbg' in (args[0] if args else ''):
            super().log_message(fmt, *args)

    def do_GET(self):
        if urlparse(self.path).path in ('/demo/index.html', '/demo/'):
            rebuild_if_stale()
        super().do_GET()

    def do_POST(self):
        url = urlparse(self.path)
        if url.path != '/shot':
            return self.fail(404, 'only POST /shot is supported')
        rel = parse_qs(url.query).get('path', [''])[0].replace('\\', '/').lstrip('/')
        target = os.path.normpath(os.path.join(ROOT, rel))
        if not rel.lower().endswith('.png') or not target.startswith(ROOT + os.sep) or '..' in rel.split('/'):
            return self.fail(400, 'path must be a .png inside the repository')
        body = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        if body[:5] == b'data:':
            body = base64.b64decode(body.split(b',', 1)[1])
        if body[:8] != b'\x89PNG\r\n\x1a\n':
            return self.fail(400, 'body is not a PNG')
        os.makedirs(os.path.dirname(target), exist_ok=True)
        with open(target, 'wb') as f:
            f.write(body)
        msg = ('saved %s (%d bytes)' % (os.path.relpath(target, ROOT).replace('\\', '/'), len(body))).encode()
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


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    rebuild_if_stale()
    print('serving %s on http://127.0.0.1:%d  (game at /demo/index.html, rebuilt when stale; POST /shot?path=... saves PNG screenshots)' % (ROOT, port))
    ThreadingHTTPServer(('127.0.0.1', port), Handler).serve_forever()
