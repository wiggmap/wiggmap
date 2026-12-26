"""Home phrase and door, the picture beside the globe, one currency on city pages."""
import os
from playwright.sync_api import sync_playwright
base=os.environ.get('WIGG','http://127.0.0.1:3000/world/')+'?lite&lang='
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,h in((1366,768),(390,844),(320,640)):
        for lang,words in(('fr','Laquelle est la tienne'),('en','Which one is yours'),('es','Cuál es la tuya')):
            g=b.new_page(viewport={'width':w,'height':h});errs=[];g.on('pageerror',lambda e:errs.append(str(e)))
            for scene,goes in(('kyoto','id=kyoto'),('rio','id=rio-de-janeiro'),('fjord','id=norway')):
                g.goto(base+lang+'&scene='+scene);g.wait_for_selector('#doorway button')
                assert words in g.inner_text('#life-title')
                assert not g.evaluate('document.documentElement.scrollWidth>innerWidth'),(w,lang)
                right=g.evaluate("(()=>{const r=document.createRange();r.selectNodeContents(document.querySelector('#life-title em'));return r.getBoundingClientRect().right})()")
                assert right<=w,(w,lang,right)
                if w==1366:g.click('#doorway button');g.wait_for_timeout(1200);assert goes in g.url,(scene,g.url)
            for id in('kyoto','istanbul','portugal','ho-chi-minh-city'):
                g.goto(base+lang+'&view=globe&id='+id);g.wait_for_selector('.atlas-photo img');g.wait_for_timeout(700)
                assert g.evaluate("document.querySelector('.atlas-photo img').naturalWidth>0"),id
                assert g.inner_text('.atlas-photo small').strip()
                assert g.evaluate("(()=>{const a=document.querySelector('.atlas-photo').getBoundingClientRect(),b=document.querySelector('.atlas-copy h1 button').getBoundingClientRect();return a.bottom<=b.top+2||a.left>=b.right-2})()"),(w,lang,id,'covered name')
            if w==1366:
                for id in('kyoto','lisbon','austin','cancun','switzerland'):
                    g.goto(base+lang+'&view=place&id='+id);g.wait_for_selector('.essentials')
                    g.evaluate("document.querySelector('.essentials').scrollIntoView()")
                    for _ in range(40):
                        cells=g.locator('.es-cell>b').all_inner_texts()
                        if '…' not in cells:break
                        g.wait_for_timeout(200)
                    assert '€' in cells[0] and '€' in cells[1] and '$' not in ''.join(cells),(id,cells)
            assert not errs,errs
            g.close()
        print(w,'OK',flush=True)
    b.close()
