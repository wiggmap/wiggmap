"""Exercise the three streets, Earth and the in-country handoff on the local pilot."""
import os
import sys
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

base = 'http://localhost:3000/world/'
shots = os.getenv('WIGG_SHOTS')
errors = []
axe = Path(sys.argv[1]).read_text() if len(sys.argv) > 1 else None


def inspect(p, name):
    assert p.evaluate('document.body.scrollWidth <= innerWidth'), name
    assert 'undefined' not in p.inner_text('body')
    if shots:
        p.screenshot(path=str(Path(shots) / f'{p.viewport_size["width"]}-{name}.jpg'), quality=90)
    if axe:
        if not p.evaluate('Boolean(window.axe)'):
            p.add_script_tag(url=base+'axe-test.js')
        result = p.evaluate("""async()=> (await axe.run(document,{
            runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
        })).violations.map(v=>[v.id,v.nodes.map(n=>n.target[0]).slice(0,4)])""")
        if result:
            errors.append((name, result))


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    for lang,w,h,mode in [('fr',1440,900,'no-preference'), ('fr',390,844,'no-preference'),
                          ('es',320,640,'reduce'), ('en',768,1024,'reduce')]:
        p = browser.new_page(viewport=dict(width=w,height=h), reduced_motion=mode, has_touch=w<800)
        p.set_default_timeout(12000)
        if axe:
            p.route(base+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=axe))
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('response',lambda r: errors.append((r.status,r.url)) if r.status>=400 else None)
        url=base+'?lang='+lang+'&band=street'+('&lite' if mode=='reduce' else '')
        p.goto(url)
        p.wait_for_selector('#planet[data-engine]')
        p.wait_for_timeout(1200)
        inspect(p, 'street')
        p.click('#skyline-link')
        p.wait_for_selector('.rx-ridge:not(:empty)')
        assert 'id=kyoto' in p.url and 'at=rise' in p.url
        p.go_back()
        p.wait_for_selector('#taste')
        p.click('#altitude')
        p.wait_for_selector('[data-scale=orbit]')
        assert 'band=orbit' in p.url
        p.wait_for_timeout(1150)
        inspect(p, 'orbit')
        p.click('[data-action=following-scene]')
        p.wait_for_selector('[data-edition=rio]')
        p.wait_for_selector('#pins .major[data-open="rio-de-janeiro"]')
        p.reload()
        p.wait_for_selector('[data-edition=rio][data-scale=orbit]')
        p.click('#altitude')
        p.wait_for_selector('[data-scale=street]')
        assert 'band=street' in p.url
        p.wait_for_timeout(1150)
        inspect(p, 'beach')
        p.click('#taste')
        p.wait_for_selector('#trial')
        assert 'id=rio-de-janeiro' in p.url and 'scene=trial' in p.url
        p.go_back()
        p.wait_for_selector('[data-edition=rio]')
        p.click('#head [data-nav=community]')
        p.wait_for_selector('#auth')
        assert 'id=rio-de-janeiro' in p.url
        p.go_back()
        p.wait_for_selector('[data-edition=rio]')
        p.click('#head [data-action=menu]')
        p.click('#modal [data-nav=compare]')
        p.wait_for_selector('#calculator')
        assert 'id=rio-de-janeiro' in p.url
        p.go_back()
        p.wait_for_selector('[data-edition=rio]')
        p.click('[data-action=following-scene]')
        p.wait_for_selector('[data-edition=fjord]')
        assert p.locator('#skyline-link').is_hidden()
        p.click('#taste')
        p.wait_for_selector('#trial[data-country=NO]')
        assert 'id=norway' in p.url
        p.goto(url+'&view=globe&id=kyoto&pose=horizon&at=rise')
        p.wait_for_selector('.rx-ridge:not(:empty)')
        assert not p.locator('#planet[data-engine]').count()
        p.click('[data-survey=exit]')
        p.wait_for_selector('#planet[data-engine]')
        print(lang,w,'street, orbit, handoffs, cold panorama and globe OK',errors)
        p.close()
    browser.close()
assert not errors,errors
