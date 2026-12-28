"""Globe-to-city handoffs and measurable national layers, using the local pilot."""
import sys
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

base='http://localhost:3000/world/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    errors=[]
    for lang,w,h in [('fr',1366,800),('es',360,742),('en',768,1024)]:
        p=browser.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce')
        p.set_default_timeout(45000)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
        if len(sys.argv)>1:
            axe=Path(sys.argv[1]).read_text()
            p.route(base+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=axe))
        p.goto(base+'?view=globe&lang='+lang+('' if lang=='fr' else '&lite'))
        p.wait_for_selector('#planet[data-engine]')
        p.wait_for_selector('.atlas-copy button[data-open=kyoto]')
        p.evaluate('document.fonts.ready')
        if len(sys.argv)>1:p.add_script_tag(url=base+'axe-test.js')
        def check(view):
            assert p.evaluate('document.body.scrollWidth')==w
            assert not p.evaluate('document.body.innerText.includes("undefined")')
            if len(sys.argv)>2:
                p.wait_for_timeout(700)  # let the worker present its final frame
                p.screenshot(path=f'{sys.argv[2]}/globe-{lang}-{view}.jpg',quality=84)
            if len(sys.argv)>1:
                violations=p.evaluate("""async()=> (await axe.run(document,{
                    runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
                })).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])""")
                print(lang,view,violations,flush=True)
                errors.extend(violations)
        check('intro')
        p.click('[data-atlas=next]')
        p.wait_for_selector('.atlas-copy [data-open=rio-de-janeiro]')
        p.click('.atlas .mark')
        p.click('.mapbar [data-action=layers]')
        check('menu')
        p.click('[data-layer=saved]')
        assert p.locator('#pins button').count()==1
        p.click('.mapbar [data-action=layers]')
        p.click('[data-layer=walk]')
        assert p.locator('#pins button').count()==2
        p.click('[data-atlas=next]')
        p.wait_for_selector('.atlas-copy [data-open=kyoto]')
        p.click('.mapbar [data-action=layers]')
        p.click('[data-layer=wage]')
        p.wait_for_selector('.atlas-reading')
        assert 'pose=stat-wage' in p.url and 'id=japan' in p.url
        check('wage')
        p.click('[data-atlas=source]')
        assert 'OECD' in p.inner_text('#modal')
        p.click('#modal [data-action=close]')
        slider=p.locator('.atlas input')
        slider.press('Home')
        low=slider.get_attribute('aria-valuetext')
        slider.press('End')
        assert low != slider.get_attribute('aria-valuetext')
        assert slider.input_value()==slider.get_attribute('max')
        p.click('[data-atlas=picker]')
        p.fill('#search','japan')
        p.click('#results [data-open=japan]')
        p.click('.mapbar [data-action=layers]')
        p.click('[data-layer=annual]')
        assert p.locator('.atlas-missing').count()==1
        p.click('[data-atlas=clear]')
        p.click('[data-atlas=cities]')
        p.click('#results [data-open=kyoto]')
        p.click('[data-atlas=street]')
        p.wait_for_selector('#flyin')
        print(lang,'city, saved, immersive, wage, missing data, country, flight OK')
        p.close()
    assert not errors,errors[:5]
    browser.close()
