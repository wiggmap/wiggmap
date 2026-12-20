"""Only dummy accounts and temporary directories. The HTTP tests run on ephemeral ports."""
import contextlib
import io
import tempfile
import threading
import unittest
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from server import Handler, Server
from community import Community, Denied, connect, moderate
import test_community

prompts = ['work', 'walk', 'culture']
answers = ['First reply', '', 'A question for a neighbour']


class PrivateMail(unittest.TestCase):
    setUp = test_community.Members.setUp
    send = test_community.Members.send
    create = test_community.Members.create
    def reject(self, status, *args, **kwargs):
        with self.assertRaises(Denied) as ctx:
            self.send(*args, **kwargs)
        self.assertEqual(ctx.exception.status, status)

    def invite(self):
        return self.send(self.a, 'card_create', consent=True, prompts=prompts)['invitation']

    def respond(self, code, member=None):
        return self.send(member, 'card_reply', consent=True, answers=answers, code=code)['withdrawal']

    def test_isolation_and_withdrawal(self):
        code = self.invite()
        self.assertEqual(self.send(None), {'enabled': True})
        self.assertEqual(self.send(self.b)['cards'], [])
        self.assertEqual(self.send(self.a, place='porto')['cards'], [])
        self.assertNotIn(code, str(self.send(self.a)))
        self.reject(404, self.a, 'card_view', code=code)
        self.reject(404, None, 'card_view', place='porto', code=code)
        self.reject(404, self.b, 'card_remove', id=1)
        self.reject(404, self.b, 'card_report', id=1)
        self.reject(404, self.a, 'card_remove', place='porto', id=1)
        detail = self.send(None, 'card_view', code=code)
        self.assertEqual(set(detail), {'prompts', 'expires'})
        self.assertEqual(detail['prompts'], prompts)
        self.reject(403, None, 'card_reply', code=code, answers=answers)
        self.reject(400, None, 'card_reply', consent=True, code=code, answers=['too few'])
        self.reject(400, None, 'card_reply', consent=True, code=code, answers=['']*3)
        self.reject(422, None, 'card_reply', consent=True, code=code, answers=['name@example.net']*3)
        retract = self.respond(code)
        self.reject(404, self.b, 'card_view', code=code)
        self.reject(404, None, 'card_reply', consent=True, code=code, answers=answers)
        self.reject(404, self.b, 'card_report', id=1)
        self.assertEqual(self.send(self.a)['cards'][0]['answers'], answers)
        self.assertNotIn(retract, str(self.send(self.a)))
        self.assertNotIn(answers[0], str(self.send(self.b)))
        self.reject(404, None, 'card_withdraw', code=code)
        self.reject(404, None, 'card_withdraw', place='porto', code=retract)
        self.send(None, 'card_withdraw', code=retract)
        self.reject(404, None, 'card_withdraw', code=retract)
        self.assertEqual(self.send(self.a)['cards'], [])

    def test_moderation(self):
        code = self.invite()
        self.send(self.a, 'block', id=2)
        self.reject(404, self.b, 'card_view', code=code)
        self.reject(404, self.b, 'card_reply', consent=True, code=code, answers=answers)
        self.send(self.a, 'unblock', id=2)
        self.respond(code, self.b)
        self.assertNotIn('Lou_test', str(self.send(self.a)['cards']))
        self.send(self.a, 'block', id=2)
        self.assertEqual(self.send(self.a)['cards'], [])
        self.respond(self.invite())
        self.send(self.a, 'card_report', id=2)
        self.assertNotIn(answers[0], str(self.send(self.a)))
        with contextlib.redirect_stdout(io.StringIO()) as review:
            moderate(self.path, 'queue')
        self.assertIn(answers[0], review.getvalue())
        moderate(self.path, 'discard-card', 2)
        self.assertEqual(self.send(self.a)['cards'], [])
        pending = self.invite()
        moderate(self.path, 'suspend', 1)
        self.reject(404, None, 'card_view', code=pending)

    def test_expiry_erasure_and_consent(self):
        self.reject(401, None, 'card_create', consent=True, prompts=prompts)
        self.reject(403, self.a, 'card_create', consent=False, prompts=prompts)
        for invalid in [[], ['work', 'work'], ['care']+prompts, ['Hello'], 'work', None]:
            self.reject(400, self.a, 'card_create', consent=True, prompts=invalid)
        code = self.invite()
        with contextlib.closing(connect(self.path)) as conn, conn:
            conn.execute('UPDATE postcard SET expires=0')
        self.reject(404, None, 'card_view', code=code)
        with contextlib.closing(connect(self.path)) as conn:
            self.assertEqual(conn.execute('SELECT count(*) FROM postcard').fetchone()[0], 0)
        self.respond(self.invite(), self.b)
        self.send(self.b, 'delete', password=self.pw)
        self.assertEqual(self.send(self.a)['cards'], [])
        code = self.invite()
        self.send(self.a, 'delete', password=self.pw)
        self.reject(404, None, 'card_view', code=code)


class Browser(unittest.TestCase):
    def screen(self, p, title):
        self.assertEqual(p.evaluate('document.documentElement.scrollWidth'), p.viewport_size['width'], title)

    def test_guest_author_and_recipient(self):
        with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
            server = Server(('127.0.0.1', 0), Handler)
            server.community = Community(Path(tmp)/'test.sqlite')
            self.addCleanup(server.server_close)
            threading.Thread(target=server.serve_forever, daemon=True).start()
            self.addCleanup(server.shutdown)
            b = pw.chromium.launch(executable_path=which('chromium'))
            sender = b.new_page(viewport={'width': 1380, 'height': 850}, reduced_motion='reduce')
            local = b.new_page(viewport={'width': 360, 'height': 820}, reduced_motion='reduce')
            errors, calls = [], []
            for p in (sender, local):
                p.set_default_timeout(10000)
                p.on('pageerror', lambda e: errors.append(str(e)))
            local.on('request', lambda r: calls.append(r.post_data_json) if r.url.endswith('/api/community') else None)
            base = 'http://localhost:'+str(server.server_port)+'/world/'
            sender.goto(base+'?lang=fr&view=community&id=kyoto&topic=work')
            sender.wait_for_selector('#toggle-auth')
            self.screen(sender, 'letter-home')
            sender.click('#air-compose')
            sender.click('[data-subject=walk]')
            sender.click('[data-subject=housing]')
            self.assertTrue(sender.locator('[data-subject=paper]').is_disabled())
            self.screen(sender, 'desk')
            sender.select_option('#mail-desk select', 'ja')
            sender.click('#link-basic')
            url = sender.input_value('#basic-url input')
            self.assertTrue(url.endswith('#field-ask=ja.work.walk.housing'))
            local.goto(url)
            local.wait_for_selector('#field-reply')
            self.assertNotIn('#field-', local.url)
            self.assertFalse(local.locator('.mail-phrase').first.inner_text().isascii())
            self.screen(local, 'recipient-ja')
            local.select_option('#reply-letter select', 'es')
            local.fill('[name=line0]', 'Respuesta de prueba')
            local.click('#field-reply button')
            self.assertEqual(calls, [])
            sender.click('#toggle-auth')
            sender.fill('#auth [name=alias]', 'Sender_Test')
            sender.fill('#auth [name=password]', 'never-a-real-password')
            sender.check('#auth [name=consent]')
            sender.click('#auth button')
            sender.wait_for_selector('#compose')
            sender.click('#private-envelope summary')
            sender.check('#private-envelope input[type=checkbox]')
            sender.click('#private-envelope button.cta')
            sender.wait_for_selector('#private-url input')
            invitation = sender.input_value('#private-url input')
            self.assertNotIn('Sender_Test', invitation)
            self.screen(sender, 'owner')
            local.goto(invitation.replace('lang=fr', 'lang=es'))
            local.wait_for_selector('#field-reply')
            self.assertNotIn('Sender_Test', local.inner_text('body'))
            self.assertNotIn('#field-', local.url)
            self.assertEqual([r['op'] for r in calls], ['card_view'])
            local.select_option('#reply-letter select', 'es')
            local.fill('[name=line0]', '<b>Esto es una prueba</b>')
            local.click('#field-reply button')
            self.assertEqual(len(calls), 1)
            local.check('#field-reply input[type=checkbox]')
            local.click('#field-reply button')
            local.wait_for_selector('#withdraw-now')
            withdrawal = local.input_value('#withdraw-link input')
            self.screen(local, 'receipt')
            sender.click('#refresh-mail')
            sender.wait_for_selector('#field-mail blockquote', state='attached')
            sender.click('.mail-item summary')
            self.assertEqual(sender.locator('#field-mail blockquote').inner_text(), '<b>Esto es una prueba</b>')
            self.assertIsNone(sender.query_selector('#field-mail blockquote b'))
            self.assertIsNone(sender.query_selector('#feed article'))
            self.assertIsNone(sender.query_selector('#private-url input'))
            local.goto(invitation)
            local.wait_for_selector('.mail-content [role=alert]')
            self.assertNotIn('Esto es una prueba', local.inner_text('body'))
            local.goto(withdrawal)
            local.on('dialog', lambda d: d.accept())
            local.click('#withdraw-now')
            local.wait_for_selector('#reply-withdrawn')
            sender.click('#refresh-mail')
            sender.wait_for_selector('#field-mail', state='detached')
            self.assertEqual(errors, [])
            b.close()


if __name__ == '__main__':
    unittest.main()
