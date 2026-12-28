"""Test WiggMatch counterfactuals on the local pilot."""
import unittest
from shutil import which
from playwright.sync_api import sync_playwright

BASE='http://localhost:3000/world/?view=match&lite&lang='

class Pivots(unittest.TestCase):
    def test_browser_and_order(self):
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
            errors=[]
            p=browser.new_page(reduced_motion='reduce')
            p.set_default_timeout(18000)
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
            for lang,width in [('fr',1440),('fr',390),('en',320),('es',820)]:
                p.set_viewport_size(dict(width=width,height=870))
                p.goto(BASE+lang)
                p.wait_for_selector('#pivot')
                self.assertEqual(p.evaluate('document.documentElement.scrollWidth'),width)
                if lang=='fr':
                    self.assertFalse(p.locator('#pivot-try').count())
                    p.click('#winter-trial')
                    self.assertNotEqual(p.input_value('#cold'),'5')
                    before=p.get_attribute('.spotlight [data-open]','data-open')
                    alternate=p.get_attribute('#pivot [data-try-city]','data-try-city')
                    self.assertNotEqual(before,alternate)
                    p.click('#pivot-try')
                    self.assertEqual(p.get_attribute('.spotlight [data-open]','data-open'),alternate)
                    p.click('.spotlight [data-try-city]')
                    p.wait_for_selector('#trial')
                    p.go_back()
                    p.wait_for_selector('#pivot-undo')
                    self.assertEqual(p.get_attribute('.spotlight [data-open]','data-open'),alternate)
                    p.click('#pivot-undo')
                    self.assertEqual(p.get_attribute('.spotlight [data-open]','data-open'),before)
                    p.click('#winter-undo')
                    self.assertEqual(p.input_value('#cold'),'5')
                    p.fill('#cold','17')
                    self.assertEqual(p.get_attribute('#pivot-try','data-key'),'language')
                    p.click('#pivot-try')
                    p.click('#pivot-try')
                    self.assertFalse(p.locator('#pivot-undo').count())
                    first=p.get_attribute('.spotlight [data-open]','data-open')
                    p.click('.spotlight [data-try-city]')
                    p.wait_for_selector('#trial')
                    self.assertIn('id='+first,p.url)
                    self.assertIn('scene=trial',p.url)
                else:
                    p.click('#tune')
                    p.locator('[data-weight=sea]').press('End')
                    self.assertEqual(p.evaluate('document.documentElement.scrollWidth'),width)
            result=p.evaluate("""async()=>{
              const {pivots}=await import('./lib/pivot.js')
              const fit=(id,w,ok)=>({p:{id},km:id==='B'?2:1,lines:[
                {key:'climate',ok:w,w:3},{key:'language',ok:ok,w:3}]})
              const tie=[fit('A',true,false),fit('B',false,true)]
              const actual=[fit('A',true,false),fit('B',false,true),fit('C',false,true)]
              actual.forEach(r=>r.lines[0].w=4)
              const start=JSON.stringify(actual)
              const out=pivots(actual)
              const missing=[fit('A',true,null),fit('B',false,true)]
              return [pivots(tie).length,pivots(missing).length,out.length,out[0].key,out[0].next.length,JSON.stringify(actual)===start]
            }""")
            self.assertEqual(result,[0,0,1,'language',2,True])
            self.assertEqual(errors,[])
            browser.close()

if __name__=='__main__':unittest.main()
