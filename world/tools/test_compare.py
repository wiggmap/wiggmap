"""Run against pilot/server.py. Optional local axe-core script via AXE_JS."""
import os
import unittest
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

BASE='http://localhost:3000/world/'
PAIR='?lite&view=compare&id=kyoto&to=rio-de-janeiro'

class Compare(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pw=sync_playwright().start()
        cls.browser=cls.pw.chromium.launch(executable_path=which('chromium'))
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

    def test_quick_summary(self):
        p=self.page
        for lang,w,h,old in (
            ('fr',1366,800,'~$1 100/mois'),
            ('en',768,1024,'~$1,100/mo'),
            ('es',360,740,'~$1.100/mes'),
        ):
            p.set_viewport_size(dict(width=w,height=h))
            p.goto(BASE+'?view=compare&lang='+lang+'&lite')
            p.wait_for_selector('.quick-table')
            p.wait_for_function(
                "(value)=>document.querySelector('[data-quick-rent=lisbon]')?.innerText.includes(value)",arg=old
            )
            self.assertEqual(p.locator('.quick-place').count(),3)
            self.assertEqual(p.locator('.quick-table tbody tr').count(),6)
            self.assertEqual(p.evaluate('document.body.scrollWidth'),w)
            self.assertGreaterEqual(p.locator('.quick-table a').count(),2)
            self.assertEqual(p.locator('#quick-summary').get_attribute('role'),'region')
            p.click('[data-quick-swap=lisbon]')
            p.fill('#search','Bangkok')
            p.click('#results [data-open=bangkok]')
            self.assertEqual(p.locator('[data-quick-swap=bangkok]').count(),1)
            self.assertEqual(p.locator(':focus').get_attribute('data-quick-swap'),'bangkok')
            p.click('[data-quick-remove=bangkok]')
            self.assertEqual(p.locator('.quick-place').count(),2)
            self.assertIn(p.locator(':focus').get_attribute('data-quick-remove'),('kyoto','rio-de-janeiro'))
            p.click('#quick-add')
            p.fill('#search','Bangkok')
            p.click('#results [data-open=bangkok]')
            self.assertEqual(p.locator('.quick-place').count(),3)
            self.assertEqual(p.locator(':focus').get_attribute('data-quick-swap'),'bangkok')
            p.click('#quick-budget')
            self.assertEqual(p.locator(':focus').get_attribute('id'),'calculator')
            self.assertTrue(p.locator('#pay').is_visible())
            self.assertEqual(p.evaluate('document.body.scrollWidth'),w)

    def test_forecast(self):
        p=self.page
        p.goto(BASE+PAIR+'&lang=fr')
        p.wait_for_selector('#pay')
        plots='#forecast :is(.risk-ticks,.risk-board,.savings-plot)'
        self.assertEqual(p.locator(plots).count(),0)
        self.assertNotIn('payés',p.inner_text('#forecast'))
        p.select_option('#months','60')
        p.fill('#pay','1800')
        p.fill('#rent','850')
        p.fill('#cash','0')
        self.assertEqual(p.locator(plots).count(),0)
        self.assertIn('950',p.inner_text('#forecast'))
        p.fill('#move','0')
        self.assertEqual(p.locator('.read-balance').count(),2)
        p.check('#gross')
        self.assertEqual(p.locator(plots).count(),0)
        p.fill('#tax','25')
        self.assertEqual(p.locator('.read-balance').count(),2)
        p.fill('#cash','')
        self.assertEqual(p.locator(plots).count(),0)
        p.click('[data-city-edit=kyoto]')
        p.fill('[data-edit=cash]','500')
        p.click('#specific button')
        self.assertEqual(p.locator('.read-balance').count(),1)
        self.assertIn('Rio de Janeiro',p.inner_text('#forecast'))
        p.click('#reset-plan')
        self.assertEqual(p.locator(plots).count(),0)

    def test_transit(self):
        p=self.page
        p.goto(BASE+PAIR+'&lang=fr')
        p.wait_for_selector('#bench-range')
        cost=p.evaluate("""async()=>{
          const {tickets}=await import('./lib/fares.js')
          return [tickets('kyoto',20,'JPY'),tickets('rio-de-janeiro',20,'BRL'),tickets('lisbon',20,'EUR'),
          tickets('paris',20,'EUR'),tickets('kyoto',20,'EUR'),tickets('rio-de-janeiro',20,'EUR'),
          tickets('kyoto',20,'CHF'),tickets('bali',20,'EUR'),tickets('kyoto',-1,'EUR'),tickets('kyoto',20,'X')]
        }""")
        self.assertEqual(cost,[4600,158,38,51,26.61,26.01,round(4600*.9293/172.87,2),None,None,None])
        self.assertIn('26,61',p.inner_text('#short'))
        self.assertIn('26,01',p.inner_text('#short'))
        p.click('#bench-notes summary')
        self.assertEqual(p.locator('#bench-how a').count(),3)
        p.locator('#bench-range').press('ArrowRight')
        p.click('[data-use-fare=kyoto]')
        self.assertEqual(float(p.input_value('[data-edit=travel]')),round(21*230/172.87,2))
        p.keyboard.press('Escape')
        p.click('[data-city-edit=kyoto]')
        self.assertEqual(p.input_value('[data-edit=travel]'),'')
        p.keyboard.press('Escape')
        p.select_option('#currency','JPY')
        p.click('[data-use-fare=kyoto]')
        p.click('#specific button')
        self.assertIn('Au budget',p.inner_text('[data-use-fare=kyoto]'))
        self.assertEqual(p.input_value('#travel'),'')
        p.fill('#pay','8000')
        p.fill('#rent','1000')
        self.assertIn('2170',''.join(x for x in p.inner_text('#bars') if x.isdigit()))
        p.click('[data-city-edit=rio-de-janeiro]')
        self.assertEqual(p.input_value('[data-edit=travel]'),'')
        p.keyboard.press('Escape')
        self.assertNotIn('4830',p.url+p.evaluate('JSON.stringify(localStorage)'))

    def test_languages(self):
        p=self.page
        axe=os.environ.get('AXE_JS')
        if axe:p.route(BASE+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=Path(axe).read_text()))
        for lang,w,h in [('fr',1366,800),('en',768,1024),('es',360,740)]:
            p.set_viewport_size(dict(width=w,height=h))
            p.goto(BASE+PAIR+'&lang='+lang)
            p.wait_for_selector('#bench-range')
            if axe:p.add_script_tag(url=BASE+'axe-test.js')
            for topic in ('travel','basket','wage','climate'):
                p.click('[data-bench='+topic+']')
                p.click('#bench-notes summary')
                self.assertGreater(p.locator('#bench-how a').count(),0)
                self.assertEqual(p.evaluate('document.body.scrollWidth'),w)
                if topic=='basket':
                    self.assertIn('100',p.locator('.bench-figure strong').first.inner_text())
                    p.select_option('#basket-pivot','brazil')
                    self.assertIn('100',p.locator('.bench-figure strong').last.inner_text())
                if topic=='wage':
                    self.assertEqual(p.locator('.bench-figure strong').count(),1)
                if topic=='climate':
                    p.locator('#bench-range').press('Home')
                    self.assertIn('5.1',p.locator('.bench-figure strong').first.inner_text().replace(',','.'))
                    self.assertIn('27.4',p.locator('.bench-figure strong').last.inner_text().replace(',','.'))
                if axe:
                    issues=p.evaluate("""async()=> (await axe.run(document,{
                      runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
                    })).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])""")
                    self.assertEqual(issues,[],(lang,topic,issues))
            p.goto(BASE+'?view=compare&lang='+lang+'&lite')
            p.click('#add')
            p.click('#results button')
            self.assertEqual(p.locator('#short .tile').count(),4)
            self.assertEqual(p.evaluate('document.body.scrollWidth'),w)
            for _ in range(4):p.locator('#short .mark-remove').first.click()
            self.assertTrue(p.is_hidden('#glance'))
            p.click('#add')
            p.click('#results button')
            self.assertEqual(p.locator('#short .tile').count(),1)

if __name__=='__main__':unittest.main()
