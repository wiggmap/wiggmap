"""Verify the visual clock and deep links with a fixed UTC edition."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from shutil import which
import sys,os

base='http://localhost:3000/world/'
errors=[]
edition='2026-12-19'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    reference=None
    for lang,w,h in [('fr',390,844),('es',320,640),('en',768,1024),('fr',1366,800)]:
        p=browser.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce',permissions=['clipboard-write','clipboard-read'])
        p.set_default_timeout(10000)
        p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.goto(base+'?lang='+lang+'&lite&edition='+edition+'&at=852#horizons')
        p.wait_for_selector('.firmament img')
        p.evaluate("Promise.all(Array.from(document.querySelectorAll('.firmament img'),img=>img.decode()))")
        p.evaluate('document.fonts.ready')
        if shots:=os.environ.get('WIGG_SHOTS'):
            p.screenshot(path=str(Path(shots)/('horizon'+str(w)+'.jpg')),quality=95)
        assert p.inner_text('.timeline output')=='14:12 UTC'
        assert p.evaluate("document.body.scrollWidth <= innerWidth")
        assert p.eval_on_selector('#instant',"el=>el.getBoundingClientRect().width")>120
        stops=p.locator('.sky-code').all_text_contents()
        assert reference is None or stops==reference
        reference=stops
        angles=lambda:[v.split('·')[-1].strip() for v in p.locator('.horizon-base span').all_text_contents()]
        assert angles()==['+9°','-49°','+8°'],angles()
        p.locator('#instant').press('Home')
        assert p.inner_text('.timeline output')=='00:00 UTC'
        updated=angles()
        assert updated!=['+9°','-49°','+8°']
        p.click('[data-action=sky-link]')
        link=p.evaluate('navigator.clipboard.readText()')
        assert parse_qs(urlsplit(link).query)=={'lang':[lang],'at':['0'],'edition':[edition]}
        assert urlsplit(link).fragment=='horizons'
        p.goto(link)
        p.wait_for_selector('.firmament img')
        assert angles()==updated
        p.click('[data-action=sky-about]')
        p.wait_for_selector('dialog[open]')
        p.click('[data-action=close]')
        if len(sys.argv)>1:
            p.route(base+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=Path(sys.argv[1]).read_text()))
            p.add_script_tag(url=base+'axe-test.js')
            issues=p.evaluate("""async()=> (await axe.run(document.querySelector('#horizons'),{
                runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
            })).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])""")
            if issues:errors.append((w,issues))
        p.click('[data-stop="1"]')
        p.wait_for_selector('#year-cursor')
        query=parse_qs(urlsplit(p.url).query)
        assert query['id']==['mongolia'] and query['date']==query['edition']==[edition]
        p.click('#next-view')
        p.wait_for_selector('[data-country=MX]')
        assert p.input_value('#year-cursor')=='352'
        print(lang,w,'UTC link, 3 elevations, 2 stops',errors)
        p.close()
    browser.close()
if errors:raise AssertionError(errors)
print('OK')
