"""Check the first-party film archive on an isolated loopback port."""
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
        cls.clip = '/world/media/documentary/sagano.mp4'

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def request(self, method='GET', path=None, **headers):
        conn = HTTPConnection('127.0.0.1', self.port, timeout=12)
        try:
            conn.request(method, path or self.clip, headers=headers)
            response = conn.getresponse()
            return response.status, response.headers, response.read()
        finally:
            conn.close()

    def test_seek(self):
        media = (ROOT / self.clip.lstrip('/')).read_bytes()
        n = len(media)
        status, headers, body = self.request('HEAD', Range='bytes=0-1')
        self.assertEqual((status, headers['Content-Length'], body), (200, str(n), b''))
        self.assertEqual(headers['Content-Type'], 'video/mp4')
        self.assertEqual(headers['Accept-Ranges'], 'bytes')
        for part, start, end in [('0-1', 0, 1), ('12-90000', 12, 90000),
                                 ('-99', n-99, n-1), (f'{n-25}-', n-25, n-1),
                                 (f'{n-1}-{n+99}', n-1, n-1)]:
            with self.subTest(part=part):
                status, headers, body = self.request(Range='bytes='+part)
                self.assertEqual(status, 206)
                self.assertEqual(headers['Content-Range'], f'bytes {start}-{end}/{n}')
                self.assertEqual(headers['Content-Length'], str(end-start+1))
                self.assertEqual(body, media[start:end+1])
        for part in ('-0', '50-22', f'{n}-'):
            status, headers, body = self.request(Range='bytes='+part)
            self.assertEqual((status, headers['Content-Range'], body), (416, f'bytes */{n}', b''))
        for req in ({}, {'Range':'bytes=0-1,5-6'}, {'Range':'bytes=1-6','If-Range':'"old"'}):
            status, headers, body = self.request(**req)
            self.assertEqual((status, len(body)), (200, n))
            self.assertEqual(body, media)

    def test_static_scope(self):
        for path in ('/pilot/server.py', '/world/media/documentary/', '/world/media/documentary/.private.mp4'):
            self.assertEqual(self.request('HEAD', path)[0], 404)

    def test_play(self):
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=which('chromium'))
            page = browser.new_page(viewport={'width':390,'height':844}, has_touch=True)
            base = f'http://127.0.0.1:{self.port}/world/'
            # Load the production ES module in a bare same-origin document.
            page.route(base+'archive-test', lambda r:r.fulfill(content_type='text/html', body='<!doctype html><body>'))
            page.goto(base+'archive-test')
            docs = page.evaluate("async ()=>(await import('./lib/documentary.js')).documentary")
            programs = page.evaluate("async ()=>(await import('./lib/documentary.js')).programs")
            durations = {}
            register = (ROOT / 'project-brain/documents-visuels.md').read_text()
            self.assertEqual(len(set(d['id'] for d in docs)), len(docs))
            self.assertEqual({d['type'] for d in docs}, {'video', 'photo', 'panorama'})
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
                    }""", doc.get('poster',doc['src']))
                    self.assertGreater(width, 0)
                    if doc['type']=='panorama':
                        self.assertEqual(width, 2*height)
                    if doc['type']!='video':
                        continue
                    duration,played = page.evaluate("""async src=>{
                        const v=document.createElement('video')
                        v.muted=true
                        v.playsInline=true
                        document.body.append(v)
                        try {
                          v.src=src
                          await v.play()
                          v.pause()
                          await new Promise((ok,fail)=>{
                            const timeout=setTimeout(()=>fail(new Error('seek timed out')),15000)
                            v.onseeked=()=>{clearTimeout(timeout);ok()}
                            v.currentTime=v.duration/2
                          })
                          return [v.duration,v.currentTime]
                        } finally {
                          v.removeAttribute('src')
                          v.load()
                          v.remove()
                        }
                    }""", doc['src'])
                    self.assertGreater(duration, 0)
                    durations[doc['city'],doc['id']] = duration
                    self.assertAlmostEqual(played, duration/2, places=2)
            for city, program in programs.items():
                with self.subTest(program=city):
                    self.assertTrue(all(program['label'][lang] for lang in ('fr','en','es')))
                    self.assertEqual(len(set(program['cuts'])),len(program['cuts']))
                    length = sum(durations[city,cut] for cut in program['cuts'])
                    self.assertEqual(round(length),program['seconds'])
            browser.close()

if __name__ == '__main__':
    unittest.main()
