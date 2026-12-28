"""Ordinary-day stories. All accounts, databases and HTTP ports are disposable."""
from contextlib import redirect_stdout, closing
from io import StringIO
from pathlib import Path
from shutil import which
import os
import tempfile
import threading
import unittest

from playwright.sync_api import sync_playwright
from community import Community, connect, moderate
from server import Server, Handler
import test_community

words = ['The bread smells good', 'We stop in the shade', 'The street falls quiet']


def story(invites=False):
    return {'moments': [dict(text=text, pace='walk') for text in words], 'language':'en', 'invites':invites}


class Walks(unittest.TestCase):
    setUp = test_community.Members.setUp
    send = test_community.Members.send
    create = test_community.Members.create
    reject = test_community.Members.reject

    def submit(self, invite=False):
        return self.send(self.a, 'walk_submit', story=story(invite), consent=True)['walks']['mine']

    def browse(self, sid):
        return self.send(sid, walks=True)['walks']

    def test_review_and_visibility(self):
        third = self.create('Other_test')
        self.assertEqual(self.submit()['status'], 'pending')
        self.assertEqual(self.browse(self.b)['items'], [])
        self.assertNotIn(words[0], str(self.send(self.b)))
        self.reject(404, self.b, 'walk_invite', id=1, consent=True)
        self.reject(404, self.b, 'walk_report', id=1)
        self.reject(404, self.b, 'walk_remove', id=1)
        self.reject(404, self.a, 'walk_remove', id=1, place='porto')
        self.reject(400, self.a, 'walk_approve', id=1)
        with redirect_stdout(StringIO()) as review:
            moderate(self.path, 'queue')
        self.assertIn(words[0], review.getvalue())
        moderate(self.path, 'approve-walk', 1)
        self.assertNotIn('walks', self.send(None, walks=True))
        self.assertEqual(self.send(self.b, place='porto', walks=True)['walks']['items'], [])
        steps = self.browse(self.b)['items'][0]['moments']
        self.assertEqual(steps, story()['moments'])
        self.reject(403, self.b, 'walk_invite', id=1, consent=True)
        self.reject(404, self.b, 'walk_report', place='porto', id=1)
        self.send(self.b, 'walk_report', id=1)
        self.assertEqual(self.browse(third)['items'], [])
        self.assertEqual(self.browse(self.a)['mine']['status'], 'flagged')
        moderate(self.path, 'approve-walk', 1)
        self.assertEqual(self.browse(self.b)['items'], [])
        self.assertTrue(self.browse(third)['items'])
        self.send(self.a, 'walk_remove', id=1)
        self.assertFalse(self.browse(third)['items'])

    def test_minimisation(self):
        self.reject(401, None, 'walk_submit', story=story(), consent=True)
        self.reject(403, self.a, 'walk_submit', story=story())
        self.reject(400, self.a, 'walk_submit', place='portugal', story=story(), consent=True)
        for key, value in [('gps',[1, 2]), ('date','not collected'), ('language','en-US'), ('invites',1), ('moments',[])]:
            data = story()
            data[key] = value
            self.reject(400, self.a, 'walk_submit', story=data, consent=True)
        for key, value, status in [('lon',3,400),('pace','train',400),('text','short',400),('text','Near 12th Street',422),
                                   ('text','example.org',422),('text','test@example.org',422)]:
            data = story()
            data['moments'][0][key] = value
            self.reject(status, self.a, 'walk_submit', story=data, consent=True)
        self.assertFalse(self.browse(self.a)['mine'])
        self.submit()
        self.reject(409, self.a, 'walk_submit', story=story(), consent=True)
        moderate(self.path, 'decline-walk', 1)
        self.assertFalse(self.browse(self.b)['items'])
        self.send(self.a, 'delete', password=self.pw)
        with closing(connect(self.path)) as conn:
            self.assertEqual(conn.execute('SELECT count(*) FROM walk').fetchone()[0], 0)

    def test_channel(self):
        self.submit(True)
        moderate(self.path, 'approve-walk', 1)
        self.reject(403, self.b, 'walk_invite', id=1)
        self.send(self.b, 'walk_invite', id=1, consent=True)
        self.reject(403, self.b, 'send', id=1, text='Not allowed yet')
        self.send(self.a, 'accept', id=1)
        self.send(self.b, 'send', id=1, text='Private reply')
        self.send(self.b, 'walk_block', id=1)
        self.assertFalse(self.browse(self.b)['items'])
        self.assertFalse(self.send(self.a)['rooms'])
        self.reject(404, self.b, 'walk_invite', id=1, consent=True)
        self.send(self.b, 'unblock', id=1)
        self.send(self.a, 'walk_close', id=1)
        self.reject(403, self.b, 'walk_invite', id=1, consent=True)
        moderate(self.path, 'suspend', 1)
        self.assertFalse(self.browse(self.b)['items'])
        moderate(self.path, 'restore', 1)
        self.assertFalse(self.browse(self.b)['items'])


class Browser(unittest.TestCase):
    def test_guest_writer_reader(self):
        with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
            server = Server(('127.0.0.1', 0), Handler)
            path = Path(tmp)/'test.sqlite'
            server.community = Community(path)
            self.addCleanup(server.server_close)
            threading.Thread(target=server.serve_forever, daemon=True).start()
            self.addCleanup(server.shutdown)
            b = pw.chromium.launch(executable_path=which('chromium'))
            sender = b.new_page(viewport={'width': 1380, 'height': 850}, reduced_motion='reduce')
            reader = b.new_page(viewport={'width': 360, 'height': 820}, reduced_motion='reduce')
            errors, calls = [], []
            base = 'http://localhost:'+str(server.server_port)+'/world/?view=community&id=kyoto&topic=tuesday&lang='
            for p in (sender, reader):
                p.set_default_timeout(30000)
                p.on('pageerror', lambda e: errors.append(str(e)))
            sender.on('request', lambda r: calls.append(r.post_data_json) if r.url.endswith('/api/community') else None)
            def register(p, name):
                p.click('#toggle-auth')
                p.fill('#auth [name=alias]', name)
                p.fill('#auth [name=password]', 'never-a-real-password')
                p.check('#auth [name=consent]')
                p.click('#auth button')
                p.wait_for_selector('#compose')
            sender.goto(base+'en')
            sender.wait_for_selector('#auth')
            self.assertEqual(sender.get_attribute('#tu-read','aria-pressed'),'true')
            self.assertIsNone(sender.query_selector('.walk-entries'))
            sender.click('[data-instant="1"]')
            self.assertIn('kyoto-tea',sender.get_attribute('.walk-art img','src'))
            question=sender.inner_text('.walk-invite h2')
            sender.click('#tu-ask')
            self.assertEqual(sender.input_value('#guest-compose textarea'),question)
            self.assertEqual([r['op'] for r in calls],['read'])
            sender.fill('#guest-compose textarea','')
            sender.click('#to-notebook')
            sender.click('#tu-write')
            sender.click('#tu-next')
            self.assertTrue(sender.inner_text('#tu-error'))
            for line in ['<b>First test only</b>']+words[1:]:
                sender.fill('#tu-text', line)
                sender.check('.walk-pace input[value=cycle]')
                sender.click('#tu-next')
            sender.wait_for_selector('#tu-download')
            self.assertIsNone(sender.query_selector('.walk-entries p b'))
            with sender.expect_download() as save:
                sender.click('#tu-download')
            exported = save.value.path().read_text()
            self.assertIn('&lt;b&gt;First test only&lt;/b&gt;', exported)
            self.assertIn('default-src', exported)
            self.assertNotIn('<script', exported)
            self.assertEqual([r['op'] for r in calls], ['read'])
            sender.click('#tu-signin')
            register(sender, 'WalkAuthor')
            self.assertNotIn(words[1], str(calls))
            self.assertEqual(sender.locator('.walk-entries li').count(), 3)
            sender.click('#tu-submit button')
            self.assertNotIn('walk_submit', [r['op'] for r in calls])
            sender.check('#tu-consent')
            sender.check('#tu-invites')
            sender.click('#tu-submit button')
            sender.wait_for_selector('#tu-status')
            self.assertIn('Awaiting', sender.inner_text('#tu-status'))
            reader.goto(base+'es')
            axe=os.getenv('AXE_JS')
            if axe:
                script='http://localhost:'+str(server.server_port)+'/world/axe-test.js'
                reader.route(script,lambda r:r.fulfill(content_type='application/javascript',body=Path(axe).read_text()))
                reader.add_script_tag(url=script)
            def check_reader():
                self.assertEqual(reader.evaluate('document.documentElement.scrollWidth'),360)
                if axe:
                    issues=reader.evaluate('''async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])''')
                    self.assertFalse(issues)
            reader.click('#tu-read')
            reader.click('#tu-signin')
            register(reader, 'WalkReader')
            self.assertIsNone(reader.query_selector('.walk-entries'))
            moderate(path, 'approve-walk', 1)
            reader.click('#tu-sync')
            reader.wait_for_selector('#tu-invite')
            self.assertEqual(reader.locator('.walk-entries li').count(), 3)
            self.assertIsNone(reader.query_selector('.walk-entries p b'))
            self.assertEqual(reader.evaluate('document.documentElement.scrollWidth'), 360)
            # Two moderated authors on a disposable database. Read a single
            # time of day across both, without a new request or public URL.
            author=server.community.run(dict(op='register',place='kyoto',alias='TestOtherStory',password='never-a-real-password',consent=True),None,'test')[1]
            text=story()
            text['moments'][1]['text']='<i>Other test break</i>'
            server.community.run(dict(op='walk_submit',story=text,place='kyoto',consent=True),author,'test')
            reader.click('#tu-sync')
            reader.wait_for_selector('.correspondence[aria-busy=false]')
            self.assertIsNone(reader.query_selector('[data-voice]'))
            moderate(path,'approve-walk',2)
            reader.click('#tu-sync')
            reader.wait_for_selector('#tu-chorus')
            self.assertEqual(reader.inner_text('#tu-body h2'),'WalkAuthor')
            reader.click('#tu-chorus')
            reader.wait_for_selector('[data-voice="1"]')
            reader.click('[data-instant="1"]')
            self.assertIn('Other test break',reader.inner_text('[data-voice="0"]'))
            self.assertIsNone(reader.query_selector('[data-voice] i'))
            check_reader()
            reader.click('[data-voice="1"]')
            self.assertEqual(reader.locator('.walk-entries .noted').count(),1)
            self.assertEqual(reader.inner_text('#tu-body h2'),'WalkAuthor')
            self.assertEqual(reader.inner_text('.noted p'),words[1])
            check_reader()
            self.assertNotIn('WalkAuthor',reader.url)
            self.assertNotIn('WalkAuthor',reader.evaluate('JSON.stringify([localStorage,sessionStorage])'))
            server.community.run(dict(op='walk_remove',id=2,place='kyoto'),author,'test')
            reader.on('dialog', lambda d: d.accept())
            reader.click('#tu-invite')
            reader.wait_for_selector('[data-room]')
            self.assertIsNone(reader.query_selector('[data-act=send]'))
            reader.click('#tu-body summary')
            reader.click('#tu-report')
            reader.wait_for_selector('#tu-blank')
            sender.click('#tu-sync')
            sender.wait_for_selector('#tu-status:text("Hidden")')
            sender.on('dialog', lambda d: d.accept())
            sender.click('#tu-remove')
            sender.wait_for_selector('#tu-text')
            sender.click('#tu-scene')
            sender.wait_for_url('**/*scene=street*')
            self.assertIn('id=kyoto', sender.url)
            self.assertEqual(errors, [])
            b.close()


if __name__ == '__main__':
    unittest.main()
