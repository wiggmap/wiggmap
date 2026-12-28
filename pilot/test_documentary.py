"""Check the active photographs and inaccessible archive on an isolated loopback port."""
import threading
import unittest
from http.client import HTTPConnection
from shutil import which
from urllib.parse import unquote
from playwright.sync_api import sync_playwright
from server import Handler, ROOT, Server


class Documentary(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server(('127.0.0.1', 0), Handler)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.port = cls.server.server_port

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def request(self, method, path, **headers):
        conn = HTTPConnection('127.0.0.1', self.port, timeout=12)
        try:
            conn.request(method, path, headers=headers)
            response = conn.getresponse()
            return response.status, response.headers, response.read()
        finally:
            conn.close()

    def test_retired(self):
        archive=ROOT/'.archive-originals/documentary'
        retired={f.stem for f in archive.glob('*.mp4')}
        self.assertEqual(retired,{'kamogawa','nishiki','sagano','sanjo','fushimi','arpoador'})
        self.assertFalse(list((ROOT/'world').rglob('*.mp4')))
        for item in retired:
            with self.subTest(id=item):
                for path in (f'/world/media/documentary/{item}.mp4',
                             f'/world/media/documentary/{item}.webp',
                             f'/.archive-originals/documentary/{item}.mp4',
                             f'/.archive-originals/documentary/{item}.webp'):
                    self.assertEqual(self.request('HEAD',path)[0],404)
                    self.assertEqual(self.request('GET',path,Range='bytes=0-1')[0],404)
        self.assertEqual(self.request('GET','/.archive-originals/documentary/catalogue.js')[0],404)
        self.assertEqual(self.request('HEAD','/world/media/documentary/katsura.webp')[0],200)

    def test_static_scope(self):
        for path in ('/pilot/server.py', '/world/media/documentary/', '/world/media/documentary/.private.mp4'):
            self.assertEqual(self.request('HEAD', path)[0], 404)

    def test_credits_and_decoding(self):
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=which('chromium'))
            page = browser.new_page(viewport={'width':390,'height':844}, has_touch=True)
            base = f'http://127.0.0.1:{self.port}/world/'
            # Load the production ES module in a bare same-origin document.
            page.route(base+'archive-test', lambda r:r.fulfill(content_type='text/html', body='<!doctype html><body>'))
            page.goto(base+'archive-test')
            docs = page.evaluate("async ()=>(await import('./lib/documentary.js')).documentary")
            register = (ROOT / 'project-brain/documents-visuels.md').read_text()
            self.assertEqual(len(set(d['id'] for d in docs)), len(docs))
            self.assertEqual({d['type'] for d in docs}, {'photo', 'panorama'})
            self.assertEqual({d['id'] for d in docs}, {'yasaka','gion','katsura','togetsu','ipanema'})
            for doc in docs:
                with self.subTest(doc=doc['id']):
                    for key in ('title','alt','changes'):
                        self.assertTrue(all(doc[key][lang] for lang in ('fr','en','es')))
                    self.assertTrue(doc['url'].startswith('https://commons.wikimedia.org/wiki/File:'))
                    self.assertTrue(doc['licenseUrl'].startswith('https://creativecommons.org/'))
                    row = next((s for s in register.splitlines()
                                if s.startswith('| [') and unquote(doc['url']) in unquote(s)), None)
                    self.assertIsNotNone(row, doc['url'])
                    for field in ('author','date','license','licenseUrl'):
                        self.assertTrue(doc[field])
                        self.assertIn(doc[field], row)
                    width, height = page.evaluate("""async src=>{
                        const img=new Image()
                        img.src=src
                        await img.decode()
                        return [img.naturalWidth,img.naturalHeight]
                    }""", doc['src'])
                    self.assertGreater(width, 0)
                    if doc['type']=='panorama':
                        self.assertEqual(width, 2*height)
                    self.assertTrue(doc['src'].endswith('.webp'))
                    self.assertNotIn('poster',doc)
            browser.close()

if __name__ == '__main__':
    unittest.main()
