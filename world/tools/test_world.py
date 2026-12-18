"""Integration suite. Start pilot/server.py on localhost:3000 first."""
import unittest
from shutil import which
from playwright.sync_api import sync_playwright

BASE='http://localhost:3000/world/?'
class World(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pw=sync_playwright().start()
        cls.browser=cls.pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
    def setUp(self):
        self.err=[]
        self.page=self.browser.new_page(reduced_motion='reduce')
        self.page.set_default_timeout(10000)
        self.page.on('pageerror',lambda e:self.err.append(str(e)))
        self.page.on('response',lambda r:self.err.append(r.url+' '+str(r.status)) if r.status>=400 else None)
    def tearDown(self):
        self.page.close()
        self.assertEqual(self.err,[])
    def test_journey(self):
        p=self.page
        for l,w in [('fr',1350),('en',768),('es',390)]:
            p.set_viewport_size(dict(width=w,height=835))
            p.goto(BASE+'lang='+l+'&lite')
            p.wait_for_selector('#planet[data-engine="2d"]')
            p.click('.find')
            p.fill('#search','lisbon')
            p.click('#results [data-open=lisbon]')
            self.assertEqual(p.locator('.city-row button').count(),3)
            p.click('[data-tab=read]')
            self.assertGreater(len(p.inner_text('#excerpt')),60)
            p.click('#dossier .mark')
            p.click('.pair [data-nav=compare]')
            p.fill('#pay','2000')
            p.fill('#costs','400')
            self.assertIn('500',p.inner_text('#bars'))
            p.check('#local')
            self.assertIn('300',p.inner_text('#bars'))
            p.uncheck('#local')
            p.click('#keep')
            p.click('#journal')
            p.wait_for_selector('#resume')
            p.click('.bookshelf .mark')
            p.click('#resume')
            self.assertEqual(p.locator('#short .tile').count(),3)
            p.click('#calculator [data-nav=match]')
            p.wait_for_selector('.match')
            p.fill('#ceiling','10')
            self.assertEqual(p.locator('.match').count(),0)
            p.fill('#ceiling','800')
            p.click('.match:first-child [data-duo]')
            p.click('[data-action=flight]')
            p.wait_for_selector('.journey-line')
            p.click('#pairing')
            p.click('[data-action=parallel-compare]')
            self.assertEqual(p.locator('#short .tile').count(),2)
            self.assertEqual(p.evaluate('document.documentElement.scrollWidth'),w)
            self.assertNotIn('2000',p.url)
            self.assertFalse(p.evaluate("Object.entries(localStorage).some(([k,v])=>v.includes('2000'))"))
    def test_projection_and_layers(self):
        p=self.page
        p.goto(BASE+'lang=fr')
        p.wait_for_selector('#planet[data-engine="3d"]')
        err=p.evaluate("""async()=>{
          const {unproject,project,wrap}=await import('./lib/planet.js')
          let error=0
          for(let lat=-80;lat<=80;lat+=10)for(let lon=-180;lon<=180;lon+=10){
            const [x,y,z]=project({lat,lon},29,171)
            if(z<.01)continue
            const inv=unproject(x,y,29,171)
            error=Math.max(error,Math.abs(wrap(inv.lon-lon)),Math.abs(inv.lat-lat))
          }
          return error
        }""")
        self.assertLess(err,0.00001)
        p.click('#tools [data-action=layers]')
        p.check('#borders')
        p.click('[data-layer=rent]')
        p.wait_for_selector('.spectrum')
        p.click('.mapbar [data-action=layers]')
        p.check('#sunlight')
        p.click('[data-action=close]')
        p.locator('#time').press('ArrowRight')
        self.assertEqual(p.input_value('#time'),'10')
        p.click('[data-action=plus]')
        p.click('[data-action=reset]')
        p.focus('#planet')
        p.keyboard.press('ArrowDown')
        p.keyboard.press('Enter')
        p.wait_for_selector('#dossier')
        self.assertIn('id=sudan',p.url)
        p.goto(BASE+'lang=fr&view=place&id=france&lite')
        p.click('.stat:first-child')
        self.assertIn('2,800',p.inner_text('.stat:first-child'))
        p.click('[data-tab=read]')
        p.wait_for_selector('#excerpt p')
        p.click('[data-action=lang]')
        p.click('[data-lang=es]')
        p.wait_for_selector('html[lang=es] #dossier')
        self.assertEqual(p.inner_text('h1'),'Francia')
    def test_sun_and_time(self):
        p=self.page
        p.goto(BASE+'lang=fr&view=parallel&id=lisbon&to=kyoto')
        p.wait_for_selector('#scrub')
        p.fill('#date','2030-01-03')
        p.locator('#scrub').press('Home')
        self.assertEqual(p.locator('.hh').all_inner_texts(),['00:00','09:00'])
        p.fill('#date','2030-07-03')
        self.assertEqual(p.locator('.hh').all_inner_texts(),['01:00','09:00'])
        p.click('#nextSlot')
        with p.expect_download() as save:
            p.click('#calendar')
        text=save.value.path().read_text()
        self.assertIn('DTSTART:20300703T070000Z',text)
        self.assertIn('DTEND:20300703T071500Z',text)
        self.assertNotIn('ATTENDEE',text)
        check=p.evaluate("""async()=>{
            const {sundays}=await import('./lib/compass.js')
            const {clock}=await import('./lib/catalog.js')
            return ['Europe/Paris','America/Vancouver','Australia/Sydney','Asia/Tokyo'].every(zone=>
            sundays(zone,18).every(time=>clock(zone,time)==='18:00'&&new Intl.DateTimeFormat('en',{weekday:'short',timeZone:zone}).format(time)==='Sun'))
        }""")
        self.assertTrue(check)
    def test_daily_and_passport(self):
        p=self.page
        p.goto(BASE+'lang=fr&view=game&lite')
        p.wait_for_selector('#attempt')
        key=p.evaluate("""async()=>{
          const {cities}=await import('./lib/catalog.js')
          return cities.find(p=>p.photo===document.querySelector('.clue img').getAttribute('src')).id
        }""")
        p.click('#attempt')
        p.fill('#search',key)
        p.click('#results [data-open="'+key+'"]')
        p.wait_for_selector('#another')
        p.reload()
        p.wait_for_selector('#another')
        p.click('#duel')
        for _ in range(5):
            p.click('[data-choice="0"]')
            p.wait_for_selector('#comparePair')
            p.click('#more')
        p.keyboard.press('Escape')
        p.click('#journal')
        p.wait_for_selector('.stamp')
        self.assertEqual(p.get_attribute('.stamp','data-open'),key)
    def test_stories_and_work(self):
        p=self.page
        p.goto(BASE+'lang=fr&lite')
        p.click('[data-action=menu]')
        p.click('.page-menu [data-nav=stories]')
        p.wait_for_selector('.story-frame')
        self.assertEqual(p.locator('[data-story]').count(),76)
        p.fill('#word','Bairro Alto')
        p.click('[data-story=lisbon]')
        self.assertIn('Lisbonne',p.inner_text('.plate'))
        p.click('[data-action=next-story]')
        self.assertNotIn('Lisbonne',p.inner_text('.plate'))
        p.click('[data-action=prev-story]')
        p.click('[data-action=menu]')
        p.click('.page-menu [data-nav=work]')
        p.wait_for_selector('[data-work]')
        self.assertEqual(p.locator('[data-work]').count(),160)
        self.assertIn('Portugal',p.inner_text('#work-feature'))
        p.fill('#sector','robotique')
        p.wait_for_selector('[data-work=japan]')
        self.assertEqual(p.locator('[data-work]').count(),1)
        p.click('#add-lead')
        p.fill('#profession','Testlocal123')
        with p.expect_download() as save:
            p.click('#export')
        text=save.value.path().read_text()
        self.assertIn('Testlocal123',text)
        self.assertIn('Japon',text)
        self.assertFalse(p.evaluate("JSON.stringify(localStorage).includes('Testlocal123')"))
        p.click('#work-connect')
        p.wait_for_selector('#join')
        self.assertEqual(p.input_value('select[name=ask]'),'work')
        self.assertNotIn('Testlocal123',p.content())
        p.go_back()
        p.fill('#sector','robotique')
        p.click('#apply-work')
        p.uncheck('#every')
        p.fill('#ceiling','10000')
        p.locator('#winter').press('Home')
        self.assertGreater(p.locator('.match').count(),0)
        self.assertTrue(all('Japon' in s for s in p.locator('.match').all_inner_texts()))
        p.uncheck('#industry')
        self.assertGreater(p.locator('.match').count(),20)
        p.goto(BASE+'lang=es&view=place&id=turkey&lite')
        p.wait_for_selector('#dossier')
        self.assertEqual(p.inner_text('h1'),'Turquía')

    def test_inputs(self):
        p=self.page
        p.goto(BASE+'lang=fr&view=compare')
        p.wait_for_selector('#pay')
        blocked=p.evaluate("""async()=>{
            const {number,db,countries}=await import('./lib/catalog.js')
            return [number(db.france,'salary'),number(db.sudan,'rent'),number(db.vatican,'rent'),number(db.lisbon,'rent'),countries.filter(c=>c.review.avg_salary).length]
        }""")
        self.assertEqual(blocked,[None,None,None,1100,144])
        p.click('#add')
        p.fill('#search','<img onerror=alert()>')
        self.assertEqual(p.locator('#results img').count(),0)
        p.keyboard.press('Escape')
        p.click('#add')
        p.click('#results button')
        self.assertEqual(p.locator('#short .tile').count(),4)
        p.click('#short .tile:first-child .mark-remove')
        self.assertEqual(p.locator('#short .tile').count(),3)
        p.click('[data-pool=countries]')
        self.assertEqual(p.locator('.rank').count(),158)

if __name__=='__main__':unittest.main()
