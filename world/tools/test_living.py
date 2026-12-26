"""The living Tuesday in Bangkok: play it, change a decision, keep the numbers right."""
import os
from playwright.sync_api import sync_playwright
base=os.environ.get('WIGG','http://127.0.0.1:3000/world/')
ready='.lv:not(.moving) .lv-options [data-pick]:not([disabled])'

def month(g):return g.inner_text('.lv-line:first-child b')

def run():
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        for w,h,lang,lite in ((1440,810,'fr',False),(390,844,'en',True),(812,375,'es',True),(320,640,'fr',True)):
            c=b.new_context(viewport={'width':w,'height':h},is_mobile=w<900,has_touch=w<900,timezone_id='Asia/Tokyo')
            g=c.new_page();errs=[]
            g.on('pageerror',lambda e:errs.append(str(e)))
            g.on('response',lambda r:errs.append(r.url) if r.status>=400 else None)
            g.goto(base+'?lang='+lang+'&view=place&id=bangkok&scene=living'+('&lite' if lite else ''))
            for i in range(5):
                g.wait_for_selector(ready,timeout=40000)
                assert g.locator('.lv.flat').count()==(1 if lite else 0)
                for n in range(g.locator('.lv-facts [data-fact]').count()):
                    g.evaluate("n=>document.querySelectorAll('.lv-facts [data-fact]')[n].click()",n)
                    note=g.inner_text('.lv-note')
                    assert note.strip() and 'undefined' not in note and 'NaN' not in note
                    assert g.locator('.lv-note footer a').get_attribute('href').startswith('https://')
                    g.click('.lv-close')
                box=g.locator('.lv-card').bounding_box()
                assert box['y']>=40 and box['y']+box['height']<=h,(w,i,box)
                assert not g.evaluate('document.documentElement.scrollWidth>innerWidth')
                g.locator('.lv-options [data-pick]').first.click()
            g.wait_for_selector('.lv-end')
            text=g.inner_text('.lv-end')
            assert 'undefined' not in text and 'NaN' not in text
            digits=lambda s:''.join(x for x in s.split('·')[0] if x.isdigit())
            # 26000 + 30*(65+65+120) + 22*2*18
            assert digits(month(g))=='34292',month(g)
            g.click('[data-swap=home][data-to=far]')
            g.click('[data-swap=river][data-to=train]')
            # 14000 + 30*250 + 22*2*65
            assert digits(month(g))=='24360',month(g)
            g.fill('.lv-income input','1000')
            assert g.locator('.lv-line.mine').count()==1
            assert '1000' not in g.url and not g.evaluate("Object.values(localStorage).some(v=>v.includes('1000'))")
            g.reload();g.wait_for_selector(ready,timeout=40000)
            assert g.locator('[data-pick=far][aria-pressed=true]').count()==1
            assert not errs,errs
            c.close();print(w,lang,'OK',flush=True)
        b.close()
if __name__=='__main__':run()
