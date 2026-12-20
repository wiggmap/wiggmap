"""Run against the local pilot on :3000. No user or service data needed."""
import unittest
from shutil import which
from playwright.sync_api import sync_playwright

BASE='http://localhost:3000/world/?view=globe&lite&lang='

class Expedition(unittest.TestCase):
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
        self.page.set_default_timeout(25000)
        self.page.on('pageerror',lambda e:self.err.append(str(e)))
        self.page.on('response',lambda r:self.err.append(r.url+' '+str(r.status)) if r.status>=400 else None)

    def tearDown(self):
        self.page.close()
        self.assertEqual(self.err,[])

    def test_geography_and_data(self):
        p=self.page
        p.goto(BASE+'fr')
        p.wait_for_selector('#expedition')
        result=p.evaluate("""async()=>{
          const {cities,db}=await import('./lib/catalog.js')
          const {climate}=await import('./lib/facts.js')
          const {echoes}=await import('./lib/expedition.js')
          const {arc,along}=await import('./lib/planet.js')
          const across=along(arc({lat:0,lon:175},{lat:0,lon:-175}),.5)
          const measured=cities.filter(c=>climate(c))
          const checks=measured.flatMap(a=>[false,true].map(flip=>{
            const ranked=echoes(a,cities,flip)
            return ranked.length>0&&ranked.every(({p,km,sum},i)=>{
              const calc=climate(a).months.reduce((s,x,j)=>s+Math.abs(x-climate(p).months[(j+(flip?6:0))%12]),0)
              return Math.abs(sum-calc*10)<1e-6&&p.parent!==a.parent&&
                 km>=3000&&(a.lat*p.lat<0)===flip&&(!i||ranked[i-1].sum<=sum)
            })
          }))
          return [across,checks.length,checks.every(Boolean),echoes(cities.find(c=>!climate(c)),cities).length]
        }""")
        self.assertEqual(abs(result[0]['lon']),180)
        self.assertGreaterEqual(result[1],136)
        self.assertEqual(result[2:],[True,0])

    def test_round_trip(self):
        p=self.page
        for lang,w,h in [('fr',1366,800),('en',768,1024),('es',360,742)]:
            p.set_viewport_size(dict(width=w,height=h))
            p.goto(BASE+lang+"&pose=mirrors")
            p.wait_for_selector('#planet[data-engine]')
            p.wait_for_selector('#expedition [data-open=vancouver]')
            p.click('[data-xp=next]')
            p.click('[data-xp=prev]')
            p.wait_for_selector('#expedition [data-open=vancouver]')
            p.click('[data-xp=base]')
            p.fill('#search','lisbon')
            p.click('#results [data-open=lisbon]')
            p.click('[data-xp=invert]')
            p.wait_for_selector('#expedition [data-open=buenos-aires]')
            p.click('.xp-title')
            p.locator('.xp-detail input').press('Home')
            self.assertEqual(p.locator('.xp-detail .xp-readout b').count(),2)
            p.click('#modal [data-action=close]')
            p.click('[data-xp=start]')
            p.wait_for_selector('.journey-line')
            self.assertEqual(p.get_attribute('#expedition [data-live]','data-season-month'),'7')
            self.assertEqual(p.input_value('.xp-flight input'),'0')
            p.locator('.xp-flight input').press('End')
            self.assertEqual(p.input_value('.xp-flight input'),'1000')
            p.wait_for_selector('#paths circle')
            self.assertTrue(p.locator('#planet.xp-near').count())
            p.click('[data-xp=reverse]')
            p.wait_for_url('**/*id=buenos-aires*')
            self.assertIn('to=lisbon',p.url)
            self.assertEqual(p.evaluate('document.body.scrollWidth'),w)
            p.click('#pairing')
            p.wait_for_selector('[data-action=parallel-compare]')
            self.assertEqual(p.locator('#expedition').count(),0)

    def test_animation_interrupt(self):
        p=self.page
        p.emulate_media(reduced_motion='no-preference')
        p.goto(BASE+'fr&id=tokyo&to=vancouver')
        p.wait_for_selector('#planet[data-engine]')
        p.click('.xp-flight button:first-child')
        p.wait_for_selector('#paths circle')
        p.click('[data-action=plus]')
        paused=p.input_value('.xp-flight input')
        p.wait_for_timeout(300)
        self.assertEqual(p.input_value('.xp-flight input'),paused)
        p.click('[data-xp=reset]')
        p.wait_for_selector('[data-xp=invert]')
        self.assertEqual(p.locator('.journey-line').count(),0)

if __name__=='__main__':
    unittest.main()
