"""Disposable members, isolated database and HTTP port. Never contact preview or production."""
from pathlib import Path
import tempfile
import threading
import time
import unittest
from shutil import which
from playwright.sync_api import sync_playwright
from server import Handler,Server
from community import Community,Denied,connect,moderate

class Members(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path=Path(tmp.name)/'test.sqlite'
        self.db=Community(self.path)
        self.pw='test-only-password'
        self.a=self.create('Alex_test')
        self.b=self.create('Lou_test')
    def send(self,sid,op='read',place='lisbon',**rest):
        return self.db.run(dict(place=place,op=op,**rest),sid,'local')[0]
    def create(self,name):
        return self.db.run(dict(op='register',place='lisbon',alias=name,password=self.pw,consent=True),None,'local')[1]
    def reject(self,code,*args,**kw):
        with self.assertRaises(Denied) as ctx:self.send(*args,**kw)
        self.assertEqual(ctx.exception.status,code)
    def test_persistence(self):
        self.reject(401,None,'publish',text='hi',kind='ask')
        self.send(self.a,'profile',bio='Photographie')
        self.send(self.a,'publish',text='Tram ?',kind='ask')
        self.assertEqual({'enabled':True},self.send(None))
        self.assertEqual([],self.send(self.a,place='portugal')['notes'])
        self.db=Community(self.path)
        self.assertEqual('Photographie',self.send(self.b)['notes'][0]['bio'])
        self.reject(403,self.b,'remove',id=1)
        self.reject(404,self.b,'reply',id=1,place='paris',text='a')
        self.reject(422,self.b,'reply',id=1,text='a@example.com')
        self.send(self.b,'reply',id=1,text='Oui')
        self.reject(403,self.b,'help',id=2)
        self.send(self.a,'help',id=2)
        self.assertTrue(self.send(self.b)['notes'][0]['replies'][0]['helpful'])
        self.send(self.a,'logout')
        self.reject(401,self.a,'remove',id=1)
        self.reject(401,None,'login',alias='Alex_test',password='wrong password')
        info=self.send(None,'login',alias='Alex_test',password=self.pw)
        self.assertEqual('Photographie',info['me']['bio'])
        self.reject(403,self.b,'delete',password='wrong password')
        self.send(self.b,'delete',password=self.pw)
        self.assertEqual(self.send(self.b),{'enabled':True})
        self.assertEqual([],self.send(None,'login',alias='Alex_test',password=self.pw)['notes'][0]['replies'])
        c=connect(self.path)
        c.execute('UPDATE ticket SET expires=?',(int(time.time())-1,))
        c.commit()
        c.close()
        self.assertEqual(self.send(self.a),{'enabled':True})
    def test_channels(self):
        third=self.create('Other_test')
        self.send(self.a,'publish',kind='journal',text='Notes')
        self.send(self.b,'invite',id=1)
        self.reject(403,self.b,'send',id=1,text='Hey')
        self.reject(403,self.b,'accept',id=1)
        self.reject(404,third,'accept',id=1)
        self.send(self.a,'accept',id=1)
        self.send(self.b,'send',id=1,text='Secret')
        self.assertNotIn('Secret',str(self.send(third)))
        self.reject(404,third,'report',id=2)
        self.assertIn('Secret',str(self.send(self.a)))
        self.send(self.a,'report',id=2)
        self.assertEqual([],self.send(self.b)['rooms'])
        self.reject(404,self.b,'send',id=1,text='Again')
        self.assertEqual([],self.send(self.b)['notes'])
        self.send(self.a,'unblock',id=2)
        moderate(self.path,'allow',2)
        self.assertNotIn('Secret',str(self.send(third)))
    def test_moderation(self):
        third=self.create('Other_test')
        self.send(self.a,'publish',kind='journal',text='Notes')
        self.send(self.b,'report',id=1)
        self.assertEqual([],self.send(self.b)['notes'])
        self.send(third,'report',id=1)
        self.assertEqual([],self.send(self.a)['notes'])
        moderate(self.path,'allow',1)
        self.assertEqual(1,len(self.send(self.a)['notes']))
        self.send(self.b,'flagProfile',id=1)
        moderate(self.path,'suspend',1)
        self.assertNotIn('me',self.send(self.a))
        self.reject(401,None,'login',alias='Alex_test',password=self.pw)
        self.reject(400,self.b,'profile',bio=['bad'])
        for _ in range(21):self.send(self.b,'profile',bio='hey')
        self.reject(429,self.b,'profile',bio='hey')
class Browser(unittest.TestCase):
    def test_two_members(self):
        with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
            server=Server(('127.0.0.1',0),Handler)
            self.addCleanup(server.server_close)
            server.community=Community(Path(tmp)/'test.sqlite')
            threading.Thread(target=server.serve_forever,daemon=True).start()
            self.addCleanup(server.shutdown)
            b=pw.chromium.launch(executable_path=which('chromium'))
            errors=[]
            url='http://localhost:'+str(server.server_port)+'/world/'
            def member(name,width,lang):
                p=b.new_page(viewport={'width':width,'height':860},reduced_motion='reduce')
                p.on('pageerror',lambda e: errors.append(str(e)))
                p.set_default_timeout(5000)
                p.goto(url+'?view=community&id=lisbon&lang='+lang+'&topic=transport')
                p.click('#toggle-auth')
                p.fill('#auth [name=alias]',name)
                p.fill('#auth [name=password]','test-only-password')
                p.check('[name=consent]')
                p.click('#auth button')
                p.wait_for_selector('#compose')
                self.assertEqual(p.input_value('#compose textarea'),p.inner_text('.local-cover h2'))
                self.assertEqual(p.input_value('#compose select'),'ask')
                self.assertEqual(p.evaluate('document.body.scrollWidth'),width)
                cookie=next(c for c in p.context.cookies() if c['name']=='__Host-wm-member')
                self.assertTrue(cookie['httpOnly'] and cookie['secure'] and cookie['sameSite']=='Strict')
                self.assertNotIn('wm-member',p.evaluate('document.cookie'))
                return p
            a=member('Member_A',1366,'fr')
            self.assertIn('trajets',a.input_value('#compose textarea'))
            self.assertFalse(a.query_selector('#feed article'))
            a.fill('#compose textarea','<b>Bonjour</b> ?')
            a.click('#compose button')
            a.wait_for_selector('#feed article')
            c=member('Member_B',375,'es')
            self.assertEqual(c.locator('#feed article p').inner_text(),'<b>Bonjour</b> ?')
            self.assertEqual(c.locator('#feed article p b').count(),0)
            c.locator('#feed section>details>summary').click()
            c.fill('[data-act=reply] textarea','Olá')
            c.click('[data-act=reply] button')
            c.wait_for_selector('#feed article.self')
            c.click('[data-op=invite]')
            c.wait_for_selector('[data-room]')
            a.click('#refresh')
            a.click('[data-room]>summary')
            a.click('[data-op=accept]')
            a.fill('[data-act=send] textarea','Private')
            a.click('[data-act=send] button')
            a.wait_for_selector('.private-chat p')
            c.reload()
            c.click('[data-room]>summary')
            self.assertEqual(c.inner_text('.private-chat p'),'Private')
            a.click('[data-op=help]')
            a.wait_for_selector('#feed article b.accent')
            c.click('[data-hub=portugal]')
            c.wait_for_selector('#compose')
            self.assertFalse(c.query_selector('#feed article'))
            c.click('[data-op=logout]')
            c.wait_for_selector('#auth')
            self.assertEqual(c.request.post(url+'api/community',data={'op':'read','place':'lisbon'}).status,403)
            self.assertEqual(c.request.post(url+'api/community',headers={'Sec-Fetch-Site':'cross-site','X-Wigg-Request':'community'},data={'op':'read','place':'lisbon'}).status,403)
            self.assertEqual(errors,[])
            b.close()

if __name__=='__main__':unittest.main()
