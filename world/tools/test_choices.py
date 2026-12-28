"""WiggMatch and WiggLife browser regression suite. Run pilot/server.py first."""
import json
from shutil import which
import unittest
from playwright.sync_api import sync_playwright

BASE='http://localhost:3000/world/?'

class Choices(unittest.TestCase):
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
        self.page.set_default_timeout(12000)
        self.page.on('pageerror',lambda e:self.err.append(str(e)))
        self.page.on('response',lambda r:self.err.append(r.url+' '+str(r.status)) if r.status>=400 else None)
    def tearDown(self):
        self.page.close()
        self.assertEqual(self.err,[])

    def test_decision_math(self):
        p=self.page
        p.goto(BASE+'lang=fr&view=compare')
        p.wait_for_selector('#pay')
        result=p.evaluate("""async()=>{
          const {plan,budget}=await import('./lib/plan.js')
          const {db}=await import('./lib/catalog.js')
          const {interruption,offerFloor,alternatives,compareFits}=await import('./lib/decision.js')
          const fit=(id,pref,secondary)=>({p:{id},km:id==='high'?1000:10,
            lines:[{key:'a',w:4,ok:pref},{key:'b',w:1,ok:secondary},{key:'c',w:1,ok:secondary}]})
          const picks=[fit('unknown',null,true),fit('high',true,false),fit('only',false,true)]
          const floor={...plan,rent:1000,saving:400,move:700,otherIncome:200,shock:10}
          const r=budget(db.paris,{...floor,gross:true,pay:2000,tax:20,cash:2400})
          const a=interruption(r,12,2,true,true)
          const b=interruption(r,12,2,false,true)
          const c=offerFloor(budget(db.paris,floor),12,2,10,true)
          const d=interruption(r,12,0,true,true)
          const e=offerFloor(r,12,12,10,true)
          // Compare closed-form slope minima with exhaustive monthly checks.
          let checked=0
          for(const months of [6,12,24,36,60])for(const cash of [0,899.99,3000,7000])for(const pay of [0,200,1500,3000]){
            const row=budget(db.paris,{...floor,pay,cash})
            let possible=-1
            for(let delay=0;delay<=months;delay++){
              const s=interruption(row,months,delay,true,true)
              if(s.path.every(v=>v>=0))possible=delay
            }
            if(possible===interruption(row,months,0,true,true).safe)checked++
          }
          return [picks.sort(compareFits).map(x=>x.p.id),alternatives(picks).get('a').map(x=>x.p.id),
           a.path.slice(0,4),a.required,a.gap,a.safe,a.firstGap,a.end,a.recovered,b.safe,b.required,c,d.end===r.end,e,checked]
        }""")
        self.assertEqual(result,[['high','unknown','only'],['only'],[1700,800,-100,600],2500,100,1,2,6900,6,None,None,{'salary':1630,'bridge':2500},True,None,80])

    def test_switch_and_rent_cap(self):
        p=self.page
        p.set_viewport_size(dict(width=390,height=844))
        p.goto(BASE+'lang=fr&view=compare&id=paris&to=kyoto')
        p.wait_for_selector('#pay')
        self.assertEqual(p.locator('.rank').count(),0)
        p.fill('#pay','2400')
        p.fill('#rent','850')
        p.fill('#food','230')
        p.fill('#travel','90')
        p.fill('#cash','3800')
        p.fill('#move','1400')
        p.click('[data-city-edit=kyoto]')
        p.fill('[data-edit=rent]','970')
        p.fill('[data-edit=move]','2100')
        p.click('#specific button')
        p.click('[data-wait="2"][data-stress="0"]')
        self.assertIn('880',p.inner_text('.risk-strips'))
        self.assertIn('Paris',p.inner_text('.decision-fork'))
        self.assertEqual(p.get_attribute('[data-try-rent=kyoto]','data-limit'),'530')
        p.click('.decision-alternative')
        self.assertEqual(p.input_value('#delay'),'3')
        self.assertIn('Aucune option',p.inner_text('.decision-fork'))
        p.locator('#risk-pointer').press('ArrowLeft')
        self.assertEqual(p.input_value('#delay'),'2')
        p.click('[data-try-rent=kyoto]')
        self.assertEqual(p.input_value('[data-edit=rent]'),'530')
        p.keyboard.press('Escape')
        p.click('[data-city-edit=kyoto]')
        self.assertEqual(p.input_value('[data-edit=rent]'),'970')
        p.keyboard.press('Escape')
        p.click('[data-try-rent=kyoto]')
        p.click('#specific button')
        self.assertIn('Kyoto',p.inner_text('.decision-fork > div'))
        p.click('[data-city-edit=kyoto]')
        p.fill('[data-edit=rent]','530.01')
        p.click('#specific button')
        self.assertIn('Paris',p.inner_text('.decision-fork > div'))
        p.click('[data-city-edit=kyoto]')
        p.fill('[data-edit=cash]','4200')
        p.click('#specific button')
        self.assertFalse(p.locator('.decision-fork').count())
        self.assertFalse(p.locator('[data-try-rent]').count())
        self.assertEqual(p.evaluate('document.documentElement.scrollWidth'),390)
        p.click('[data-wait="2"][data-stress="10"]')
        self.assertEqual(p.input_value('#shock'),'10')
        p.click('#reset-plan')
        self.assertEqual(p.input_value('#shock'),'0')
        self.assertEqual(p.input_value('#delay'),'0')
        self.assertNotIn('530.01',p.url)
        self.assertNotIn('530.01',p.evaluate('JSON.stringify(localStorage)'))

    def test_path_to_salary(self):
        p=self.page
        for lang,w in [('fr',1440),('en',390),('es',820)]:
            p.set_viewport_size(dict(width=w,height=870))
            p.goto(BASE+'view=match&lang='+lang)
            p.wait_for_selector('.spotlight')
            self.assertNotIn('/ 100',p.inner_text('#matches'))
            p.click('[data-fork=climate]')
            self.assertEqual(p.locator('.match').count(),p.locator('.match > .stack > .negative').count())
            self.assertEqual(p.get_attribute('[data-fork=climate]','aria-pressed'),'true')
            if w<800:p.click('#profile-jump')
            p.check('#abroad')
            if w<800:p.click('#jump-results')
            self.assertEqual(p.get_attribute('[data-fork=""]','aria-pressed'),'true')
            p.click('#method')
            p.click('#modal summary')
            self.assertGreaterEqual(p.locator('#modal .footnote a').count(),4)
            p.keyboard.press('Escape')
            p.click('[data-vs]')
            p.wait_for_selector('#pay')
            self.assertEqual(p.locator('#short .tile').count(),2)
            p.fill('#rent','1000')
            p.fill('#saving','400')
            p.fill('#move','700')
            p.locator('#delay').press('ArrowRight')
            p.locator('#delay').press('ArrowRight')
            self.assertEqual(p.locator('#negotiation strong').count(),2)
            self.assertEqual(p.locator('#read-time').count(),0)
            p.fill('#pay','3017')
            p.fill('#cash','2500')
            p.locator('#read-time').press('Home')
            self.assertEqual(p.input_value('#read-time'),'0')
            p.locator('#read-time').press('ArrowRight')
            self.assertEqual(p.inner_text('#read-month'),'M1')
            self.assertIn('800',p.locator('.read-balance').first.inner_text())
            self.assertEqual(p.evaluate('document.documentElement.scrollWidth'),w)
            self.assertNotIn('3017',p.url)
            self.assertNotIn('3017',p.evaluate('JSON.stringify(localStorage)'))
            p.click('#casebook')
            with p.expect_download() as save:p.click('#backup')
            export=json.loads(save.value.path().read_text())
            self.assertEqual(export['plan']['delay'],2)
            export['plan']['delay']=20
            p.set_input_files('#reload',dict(name='trial.json',mimeType='application/json',buffer=json.dumps(export).encode()))
            p.wait_for_selector('#preview-file:not(:empty)')
            self.assertTrue(p.is_disabled('#restore'))
            p.keyboard.press('Escape')
            p.click('#reset-plan')
            self.assertEqual(p.input_value('#delay'),'0')
            self.assertFalse(p.locator('#read-time').count())

if __name__=='__main__':unittest.main()
