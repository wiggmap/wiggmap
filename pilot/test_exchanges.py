"""Only temporary databases and browser contexts. No request goes to a deployed pilot."""
import tempfile
import threading
import unittest
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from server import Handler, Server
from community import Community, connect, moderate
import test_community

fields = dict(offer='language', need='work', relation='moving', language='fr')


class Exchanges(unittest.TestCase):
    setUp = test_community.Members.setUp
    send = test_community.Members.send
    create = test_community.Members.create
    reject = test_community.Members.reject

    def test_bad_metadata_rolls_back(self):
        for status, kind, props in [(403, 'skill', {}), (400, 'journal', {'consent': True}),
                                    (400, 'skill', dict(language=['fr'], consent=True)),
                                    (400, 'skill', dict(relation='other', consent=True))]:
            self.reject(status, self.a, 'publish', kind=kind, text='test', exchange={**fields, **props})
        self.reject(401, self.b, 'publish', kind='ask', text='test', actor=1)
        self.assertEqual(self.send(self.b)['notes'], [])
        self.assertEqual(self.send(None, lens='pair', filter=fields), {'enabled': True})

    def test_filters_and_visibility(self):
        self.send(self.a, 'publish', kind='skill', text='test', exchange=dict(**fields, consent=True))
        inverse = dict(fields, offer='work', need='language')
        for _ in range(13):
            self.send(self.a, 'publish', kind='journal', text='test')
        def hits(lens='pair', sid=self.b, place='lisbon', **kw):
            return self.send(sid, lens=lens, filter={**inverse, **kw}, place=place)['notes']
        self.assertEqual(self.send(self.b, before=3, lens='journal')['notes'][0]['id'], 2)
        self.assertEqual(hits()[0]['exchange'], fields)
        self.assertEqual(len(hits('same', **fields)), 1)
        self.assertEqual(hits('same', need='work', relation='here'), [])
        self.assertEqual(hits(language='zh'), [])
        self.assertEqual(hits(place='portugal'), [])
        self.assertEqual(hits(sid=self.a), [])
        self.send(self.b, 'block', id=1)
        self.assertEqual(hits(), [])
        self.send(self.b, 'unblock', id=1)
        self.assertEqual(len(hits()), 1)
        self.send(self.a, 'remove', id=1)
        with connect(self.path) as conn:
            self.assertEqual(conn.execute('SELECT count(*) FROM exchange_note').fetchone()[0], 0)
        conn.close()

    def test_waiting(self):
        self.send(self.a, 'publish', kind='ask', text='test')
        self.send(self.b, 'reply', id=1, text='test')
        self.assertEqual(len(self.send(self.b, lens='waiting')['notes']), 1)
        self.send(self.a, 'help', id=2)
        self.assertEqual(self.send(self.b, lens='waiting')['notes'], [])
        moderate(self.path, 'suspend', 2)
        self.assertEqual(len(self.send(self.a, lens='waiting')['notes']), 1)

    def test_account_erasure(self):
        self.send(self.a, 'publish', kind='skill', text='test', exchange=dict(**fields, consent=True))
        self.send(self.b, 'invite', id=1)
        self.send(self.a, 'accept', id=1)
        self.send(self.b, 'send', id=1, text='private')
        self.send(self.a, 'report', id=2)
        self.send(self.a, 'delete', password=self.pw)
        self.assertNotIn('me', self.send(self.a))
        self.assertEqual(self.send(self.b)['rooms'], [])
        with connect(self.path) as conn:
            for table in ('exchange_note', 'note', 'report', 'channel', 'muted'):
                self.assertEqual(conn.execute('SELECT count(*) FROM '+table).fetchone()[0], 0)
        conn.close()

    def test_signout_never_rate_limited(self):
        for _ in range(24):
            self.send(self.a, 'profile', bio='test')
        self.reject(429, self.a, 'profile', bio='test')
        self.send(self.a, 'logout')
        self.assertEqual(self.send(self.a), {'enabled': True})


class Browser(unittest.TestCase):
    def test_guest_and_member(self):
        with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
            server = Server(('127.0.0.1', 0), Handler)
            server.community = Community(Path(tmp)/'test.sqlite')
            self.addCleanup(server.server_close)
            threading.Thread(target=server.serve_forever, daemon=True).start()
            self.addCleanup(server.shutdown)
            b = pw.chromium.launch(executable_path=which('chromium'))
            ctx = b.new_context(viewport={'width': 390, 'height': 820}, reduced_motion='reduce')
            p = ctx.new_page()
            p.set_default_timeout(10000)
            errors, requests = [], []
            p.on('pageerror', lambda e: errors.append(str(e)))
            p.on('request', lambda r: requests.append(r.post_data_json) if r.url.endswith('/api/community') else None)
            p.goto('http://localhost:'+str(server.server_port)+'/world/?view=community&id=kyoto&lang=en')
            p.wait_for_selector('#toggle-auth')
            p.select_option('#phrase-language', 'ja')
            phrase = p.inner_text('.local-cover h2')
            self.assertFalse(phrase.isascii())
            p.click('#respond')
            self.assertEqual(p.input_value('#guest-compose textarea'), phrase)
            p.reload()
            p.wait_for_selector('#toggle-auth')
            self.assertEqual(p.input_value('#guest-compose textarea'), '')
            p.select_option('[data-tag=need]', 'work')
            p.click('#trade-use')
            draft = p.input_value('#guest-compose textarea')
            self.assertEqual([r['op'] for r in requests], ['read', 'read'])
            p.click('#toggle-auth')
            p.fill('#auth [name=alias]', 'TestExchange')
            p.fill('#auth [name=password]', 'test-only-password')
            p.check('#auth [name=consent]')
            p.click('#auth button')
            p.wait_for_selector('#compose')
            self.assertEqual(p.input_value('#compose textarea'), draft)
            p.click('#compose .cta')
            self.assertFalse(any(r['op']=='publish' for r in requests))
            p.check('#proposal input')
            p.uncheck('#proposal input')
            p.click('#compose .cta')
            self.assertFalse(any(r['op']=='publish' for r in requests))
            p.click('#drop-tags')
            self.assertNotIn('work', p.input_value('#compose textarea').lower())
            p.click('#compose .cta')
            p.wait_for_selector('#feed article')
            post = next(r for r in requests if r['op']=='publish')
            self.assertNotIn('exchange', post)
            self.assertNotIn('work', post['text'].lower())
            p.click('#trade-use')
            p.check('#proposal input')
            p.click('#compose .cta')
            p.wait_for_selector('#feed article .exchange-credit')
            p.click('[data-lens=pair]')
            p.wait_for_selector('[data-lens=pair][aria-pressed=true]')
            self.assertIsNone(p.query_selector('#feed article'))
            self.assertEqual(p.evaluate('document.body.scrollWidth'), 390)
            p.goto('http://localhost:'+str(server.server_port)+'/world/?view=connect&id=kyoto&lang=fr')
            dial = p.locator('.pair-clock input')
            dial.press('Home')
            midnight = dial.get_attribute('aria-valuetext')
            self.assertIn('Paris', midnight)
            self.assertIn('00:00', midnight)
            self.assertIn('Kyoto', midnight)
            dial.press('End')
            self.assertIn('23:30', dial.get_attribute('aria-valuetext'))
            p.click('.pair-hub')
            p.wait_for_selector('#compose')
            self.assertIn('kyoto', p.url)
            self.assertIn('community', p.url)
            self.assertEqual(p.evaluate('document.body.scrollWidth'), 390)
            other = p.context.new_page()
            other.goto(p.url)
            other.wait_for_selector('#compose')
            other.fill('#compose textarea', 'Draft for this account')
            p.click('[data-op=logout]')
            p.wait_for_selector('#auth')
            other.wait_for_selector('#auth')
            self.assertEqual(other.input_value('#guest-compose textarea'), '')
            self.assertIsNone(other.query_selector('#feed article'))
            self.assertEqual(errors, [])
            b.close()


if __name__ == '__main__':
    unittest.main()
