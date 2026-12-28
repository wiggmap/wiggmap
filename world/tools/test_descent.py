"""Run with the local pilot on :3000. Optional first argument is local axe-core."""
from pathlib import Path
from shutil import which
import sys
from playwright.sync_api import sync_playwright

base='http://localhost:3000/world/'
errors=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    p=b.new_page(reduced_motion='reduce')
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    if len(sys.argv)>1:
        axe=Path(sys.argv[1]).read_text()
        p.route(base+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=axe))
    p.set_default_timeout(45000)
    def inspect(view):
        assert p.evaluate('document.body.scrollWidth')==p.viewport_size['width']
        assert not p.evaluate('document.body.innerText.includes("undefined")')
        if len(sys.argv)>1:
            violations=p.evaluate("""async()=> (await axe.run(document,{
              runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
            })).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])""")
            print(view,violations,flush=True)
            errors.extend(violations)
        place=p.inner_text('.descent h1').strip()
        p.click('.rx-head [data-survey=about]')
        assert not errors,errors
        p.wait_for_selector('#modal[open]')
        assert place in p.inner_text('#modal strong')
        assert 'Mapzen Terrarium' in p.inner_text('#modal')
        p.click('#modal [data-action=close]')
    for lang,w,h in [('fr',1366,800),('es',360,742),('en',768,1024)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.goto(base+'?lang='+lang+'&view=globe&id=japan&lite')
        p.wait_for_selector('#planet[data-engine]')
        if len(sys.argv)>1:p.add_script_tag(url=base+'axe-test.js')
        if lang=='fr':
            for i in range(3):p.click('#tools [data-action=plus]')
        else:p.click('.ground-link')
        p.wait_for_selector('.rx-map svg')
        inspect(lang+' map')
        p.click('.rx-locations [data-site=kyoto]')
        p.wait_for_selector('.rx-grid')
        before=p.inner_text('.rx-readout')
        p.locator('.rx-grid').press('ArrowRight')
        assert before!=p.inner_text('.rx-readout')
        inspect(lang+' relief')
        p.click('[data-next=horizon]')
        p.wait_for_selector('.rx-ridge:not(:empty)')
        p.click('[data-edge=rise]')
        t=p.inner_text('.rx-time')
        p.click('[data-edge=set]')
        assert t!=p.inner_text('.rx-time')
        p.locator('.rx-sky').press('ArrowRight')
        assert p.get_attribute('[data-survey=aim]','aria-pressed')=='false'
        p.click('[data-survey=eye]')
        p.fill('.rx-day input','2028-06-21')
        p.locator('.rx-line input').press('Home')
        assert p.inner_text('.rx-time')=='00:00'
        inspect(lang+' panorama')
        p.click('[data-survey=exit]')
        p.wait_for_selector('.ground-link')
        assert not p.evaluate('document.getElementById("system").inert')
        print('OK',lang,flush=True)
    b.close()
assert not errors,errors
