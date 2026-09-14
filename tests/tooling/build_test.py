"""Build regressions use a tiny temporary project, never the shared game's outputs."""
import contextlib
import http.client
import importlib.util
import io
import os
from pathlib import Path
import shutil
import sys
import tempfile
import threading
import unittest
from unittest.mock import patch

REPO = Path(__file__).resolve().parents[2]


class BuildTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='meadow-build-test-')
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        for folder in ('tools', 'src/game', 'export', 'demo/regions', 'art/maps'):
            (self.root / folder).mkdir(parents=True)
        tool = self.root / 'tools/build_demo.py'
        shutil.copyfile(REPO / 'tools/build_demo.py', tool)
        self.put('src/game/ORDER.txt', 'main.js\n')
        self.put('src/game/main.js', 'globalThis.version = 1;\n')
        self.put('src/page.html', '<!--ASSETS--><!--GAME-->')
        self.put('export/manifest.json', '[]')
        self.put('art/maps/realm-atlas.png', 'atlas fixture bytes')
        self.put('demo/regions/removed.json', '{"name":"removed"}')
        spec = importlib.util.spec_from_file_location('fixture_builder', tool)
        self.build = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.build)
        self.out = self.root / 'demo/index.html'

    def put(self, name, text):
        (self.root / name).write_text(text, encoding='utf-8')

    def run_build(self, *args):
        with contextlib.redirect_stdout(io.StringIO()):
            return self.build.main(list(args))

    def test_content_and_deleted_regions_invalidate_the_page(self):
        self.assertEqual(self.run_build(), 0)
        self.assertFalse(self.build.is_stale())
        source = self.root / 'src/game/main.js'
        before = source.stat()
        self.put('src/game/main.js', 'globalThis.version = 2;\n')
        os.utime(source, ns=(before.st_atime_ns, before.st_mtime_ns))
        self.assertTrue(self.build.is_stale(), 'content changes with preserved mtimes still rebuild')
        self.assertEqual(self.run_build('--if-stale'), 0)
        self.assertIn('version = 2', self.out.read_text())
        (self.root / 'demo/regions/removed.json').unlink()
        self.assertTrue(self.build.is_stale())
        self.assertEqual(self.run_build('--if-stale'), 0)
        self.assertNotIn('"removed"', self.out.read_text())
        self.assertFalse(self.build.is_stale())

    def test_missing_registered_source_preserves_last_good_page(self):
        self.run_build()
        before = self.out.read_bytes()
        (self.root / 'src/game/main.js').unlink()
        with self.assertRaisesRegex(ValueError, 'missing files'):
            self.run_build('--if-stale')
        self.assertEqual(self.out.read_bytes(), before)

    def test_registration_errors_are_actionable(self):
        self.put('src/game/forgotten.js', 'const forgotten = true;')
        with self.assertRaisesRegex(ValueError, 'unlisted files.*forgotten.js'):
            self.run_build('--check')
        self.put('src/game/ORDER.txt', 'main.js\nmain.js\nforgotten.js\n')
        with self.assertRaisesRegex(ValueError, 'Duplicate fragments'):
            self.run_build('--check')

    def test_check_and_private_build_leave_shared_output_alone(self):
        self.assertEqual(self.run_build('--check'), 0)
        self.assertFalse(self.out.exists())
        private = self.root / 'scratch/test/game.html'
        self.assertEqual(self.run_build('--out', str(private)), 0)
        self.assertTrue(private.exists())
        self.assertFalse(self.out.exists())
        self.assertFalse(self.build.is_stale(str(private)))

    def test_builder_and_embedded_files_are_inputs(self):
        self.put('export/manifest.json', '[{"name":"sample"}]')
        self.put('export/sample.png', 'fixture bytes')
        self.run_build()
        self.put('export/sample.png', 'new fixture bytes')
        self.assertTrue(self.build.is_stale())
        self.run_build()
        self.put('art/maps/realm-atlas.png', 'updated atlas fixture bytes')
        self.assertTrue(self.build.is_stale())
        self.run_build()
        tool = self.root / 'tools/build_demo.py'
        tool.write_text(tool.read_text() + '\n# implementation changed\n')
        self.assertTrue(self.build.is_stale())

    def test_bad_script_cannot_replace_last_good_page(self):
        self.run_build()
        before = self.out.read_bytes()
        self.put('src/game/main.js', 'globalThis.version = ;')
        self.assertEqual(self.run_build(), 1)
        self.assertEqual(self.out.read_bytes(), before)

    def test_failed_publication_leaves_complete_old_page(self):
        self.run_build()
        before = self.out.read_bytes()
        with patch.object(self.build.os, 'replace', side_effect=PermissionError('busy')):
            with self.assertRaises(PermissionError):
                self.build.atomic_write(str(self.out), 'replacement')
        self.assertEqual(self.out.read_bytes(), before)
        self.assertEqual(list(self.out.parent.glob('.build-*.tmp')), [])

    def test_edit_during_build_is_not_published(self):
        self.run_build()
        before = self.out.read_bytes()
        assemble = self.build.build_html

        def concurrent_edit():
            page = assemble()
            self.put('src/game/main.js', 'globalThis.version = 3;')
            return page

        with patch.object(self.build, 'build_html', side_effect=concurrent_edit):
            with self.assertRaisesRegex(RuntimeError, 'inputs changed'):
                self.run_build()
        self.assertEqual(self.out.read_bytes(), before)

    def test_dev_server_shows_build_failure_and_recovers_on_reload(self):
        tool = self.root / 'tools/serve.py'
        shutil.copyfile(REPO / 'tools/serve.py', tool)
        spec = importlib.util.spec_from_file_location('fixture_server', tool)
        server = importlib.util.module_from_spec(spec)
        with patch.dict(sys.modules, {'build_demo': self.build}):
            spec.loader.exec_module(server)
        self.addCleanup(sys.path.remove, str(self.root / 'tools'))
        server.REFRESHER = server.Refresher(bundle_only=True)
        httpd = server.ThreadingHTTPServer(('127.0.0.1', 0), server.Handler)
        worker = threading.Thread(target=httpd.serve_forever, daemon=True)
        worker.start()

        def request():
            connection = http.client.HTTPConnection('127.0.0.1', httpd.server_port, timeout=5)
            try:
                connection.request('GET', '/demo/index.html')
                response = connection.getresponse()
                return response.status, response.read().decode()
            finally:
                connection.close()

        try:
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(request()[0], 200)
                self.put('src/game/main.js', 'globalThis.version = ;')
                status, body = request()
                self.assertEqual(status, 503)
                self.assertIn('Game build failed', body)
                self.put('src/game/main.js', 'globalThis.version = 3;')
                status, body = request()
                self.assertEqual(status, 200)
                self.assertIn('version = 3', body)
        finally:
            httpd.shutdown()
            httpd.server_close()
            worker.join(timeout=5)


if __name__ == '__main__':
    unittest.main()
