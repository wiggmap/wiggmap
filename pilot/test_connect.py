"""Integration tests for the in-memory pilot. Uses an isolated ephemeral port."""
import threading
import time
from pathlib import Path
import unittest
from playwright.sync_api import sync_playwright
from shutil import which
from server import Handler, Server, ROOM, Room, Denied, matches

class Pilot(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server=Server(('127.0.0.1',0),Handler)
        threading.Thread(target=cls.server.serve_forever,daemon=True).start()
        cls.playwright=sync_playwright().start()
        cls.b=cls.playwright.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
        cls.url='http://localhost:'+str(cls.server.server_port)+'/world/'
    @classmethod
    def tearDownClass(cls):
        cls.b.close()
        cls.playwright.stop()
        cls.server.shutdown()
        cls.server.server_close()
    def test_roundtrip(self):
        errors=[]
        def user(lang,slug):
            p=self.b.new_page(reduced_motion='reduce')
            p.set_default_timeout(9000)
            p.on('pageerror',lambda e: errors.append(str(e)))
            p.goto(self.url+'?lang='+lang+'&view=connect&id='+slug)
            p.wait_for_selector('#join')
            return p
        a=user('fr','kyoto')
        b=user('en','paris')
        c=user('es','berlin')
        def post(page,**data):
            return page.evaluate("""async payload=>{
              const res=await fetch('./api/mirror',{method:'POST',headers:{'Content-Type':'application/json','X-Wigg-Request':'mirror'},body:JSON.stringify(payload)})
              return [res.status,await res.json()]
            }""",data)
        def join(page):
            page.check('#join input')
            page.click('#publish')
            page.wait_for_selector('[data-op=erase]')
            self.assertNotIn('__Host-wm-mirror',page.evaluate('document.cookie'))
            return post(page,op='read')[1]['me']['id']
        uid=join(a)
        vid=join(b)
        self.assertEqual(len(post(b,op='read')[1]['matches']),1)
        self.assertEqual(post(c,op='read')[1]['matches'],[])
        self.assertEqual(post(c,op='request',other=uid)[0],401)
        join(c)
        self.assertEqual(post(c,op='read')[1]['matches'],[])
        self.assertEqual(post(c,op='request',other=uid)[0],404)
        self.assertEqual(post(a,op='send',other=vid,text='hello')[0],403)
        a.click('[data-op=read]')
        a.click('[data-op=request]')
        self.assertEqual(post(a,op='accept',other=vid)[0],403)
        self.assertEqual(post(b,op='send',other=uid,text='test')[0],403)
        b.click('[data-op=read]')
        b.click('[data-op=accept]')
        b.wait_for_selector('[data-recipient]')
        self.assertEqual(post(b,op='thanks',other=uid)[0],403)
        self.assertEqual(post(b,op='send',other=uid,text='https://example.org')[0],422)
        b.fill('[name=text]','<b>Bonjour</b>')
        b.click('[data-recipient] button')
        b.wait_for_selector('.chat .own')
        a.click('[data-op=read]')
        a.wait_for_selector('[data-op=thanks]')
        self.assertEqual(a.locator('.chat b').count(),0)
        self.assertIn('<b>Bonjour',a.inner_text('.chat'))
        a.click('[data-op=thanks]')
        a.wait_for_selector('text=Aide confirmée')
        self.assertTrue(post(b,op='read')[1]['matches'][0]['thanked'])
        self.assertEqual(post(c,op='read')[1]['matches'],[])
        a.click('[data-op=report]')
        a.click('#confirm')
        a.wait_for_selector('.exchange',state='detached')
        self.assertEqual(post(b,op='read')[1]['matches'],[])
        self.assertEqual(post(b,op='send',other=uid,text='bonjour')[0],404)
        self.assertFalse(ROOM.links)
        self.assertTrue(ROOM.reports)
        b.click('[data-op=erase]')
        b.click('#confirm')
        b.wait_for_selector('#join')
        self.assertIsNone(post(b,op='read')[1]['me'])
        self.assertFalse(ROOM.reports)
        self.assertFalse(errors,errors)
        ROOM.expire(time.time()+86500)
        self.assertFalse(ROOM.people or ROOM.sessions)
        for p in [a,b,c]:p.close()
    def test_quarantine(self):
        room=Room()
        def join(origin,dest):
            snapshot,cookie=room.run(dict(op='join',to=dest,offer='cost',ask='paper',sector='',langs=['en'],
                                          consent=True,**{'from':origin}),None)
            return snapshot['me']['id'],cookie
        uid,user=join('paris','kyoto')
        _,a=join('kyoto','paris')
        _,b=join('tokyo','paris')
        for cookie in [a,b]:
            room.run({'op':'report','other':uid},cookie)
        self.assertIn(uid,room.quarantined)
        new,token=join('kyoto','paris')
        self.assertEqual(room.snapshot(new)['matches'],[])
        with self.assertRaises(Denied):
            room.run({'op':'request','other':new},user)
        room.run({'op':'erase'},user)
        self.assertFalse(room.quarantined)
        self.assertFalse(matches({'from':'porto','to':'lisbon'},{'from':'faro','to':'porto'}))
        self.assertTrue(matches({'from':'porto','to':'lisbon'},{'from':'lisbon','to':'porto'}))

    def test_boundaries(self):
        ctx=self.playwright.request.new_context()
        self.assertEqual(ctx.post(self.url+'api/mirror',data={'op':'read'}).status,403)
        self.assertEqual(ctx.get(self.url+'../pilot/server.py').status,404)
        self.assertEqual(ctx.get(self.url+'../.git/config').status,404)
        self.assertEqual(ctx.get(self.url+'lib/').status,404)
        ctx.dispose()

if __name__=='__main__':unittest.main()
