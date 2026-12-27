"""Test the geographic descent, including its landing on the city guide.

Run against the local pilot on :3000, or set WIGGMAP_TEST_URL to a packed
preview served locally. Optional first argument is a local axe-core file.
Illustrated street routes have their own tests; no Reality or film is needed.
"""
from pathlib import Path
from shutil import which
import os
import sys
from playwright.sync_api import sync_playwright

base=os.environ.get('WIGGMAP_TEST_URL','http://localhost:3000/world/')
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
        assert not errors,errors

    def open_globe(query):
        p.goto(base+'?view=globe&'+query)
        if len(sys.argv)>1:p.add_script_tag(url=base+'axe-test.js')

    for lang,w,h,city in [('fr',1366,800,'kyoto'),('es',360,742,'rio-de-janeiro'),('en',768,1024,'lisbon')]:
        p.set_viewport_size(dict(width=w,height=h))
        open_globe('id='+city+'&lang='+lang)
        p.wait_for_selector('[data-atlas=street]')
        p.evaluate('document.fonts.ready')
        inspect(lang+' globe')
        p.click('[data-atlas=street]')
        # A selected city needs no secondary chooser to start the flight.
        p.wait_for_selector('#flyin[data-leg="0"][data-playing=false]')
        for k in (1,2,3):
            p.click('[data-air=play]')
            p.wait_for_selector(f'#flyin[data-leg="{k}"][data-playing=false]')
            if k==1:
                tile=p.locator('#flyin .air-atlas')
                assert tile.evaluate('el=>getComputedStyle(el).opacity==1 && el.getContext("2d").getImageData(0,0,el.width,el.height).data.some(value=>value>0)')
            inspect(lang+' step '+str(k))
        p.click('[data-stop="1"]')
        p.locator('.fly-rail input').press('Home')
        p.wait_for_selector('#flyin[data-leg="0"]')
        p.click('[data-air=return]')
        p.wait_for_selector('[data-atlas=street]')
        assert not p.locator('#system').evaluate('el=>el.inert')

    p.set_viewport_size(dict(width=768,height=1024))
    p.emulate_media(reduced_motion='no-preference')
    open_globe('lang=en&id=rio-de-janeiro&pose=flyin&lite')
    p.wait_for_selector('#flyin[data-playing=true][data-render=map]')
    p.click('[data-air=play]')
    p.wait_for_selector('#flyin[data-playing=false]')
    p.click('[data-air=play]')
    p.wait_for_selector('#dossier #to-city-flight')
    assert 'id=rio-de-janeiro' in p.url and 'view=place' in p.url and 'scene=street' not in p.url
    inspect('automatic landing')
    p.emulate_media(reduced_motion='reduce')
    p.click('#to-city-flight')
    p.wait_for_selector('#flyin[data-playing=false]')
    p.click('[data-air=skip]')
    p.wait_for_selector('#dossier #to-city-flight')
    assert 'view=place' in p.url and 'scene=' not in p.url
    for pose in ['atlas','region','horizon']:
        place='japan' if pose=='atlas' else 'kyoto'
        open_globe('lang=en&lite&pose='+pose+'&id='+place)
        p.click('.street-entry')
        if pose=='atlas':
            p.wait_for_selector('.landing-choice [data-flyin=kyoto]')
            p.click('.landing-choice [data-flyin=kyoto]')
        p.wait_for_selector('#flyin[data-playing=false]')
        p.click('[data-air=skip]')
        p.wait_for_selector('#dossier #to-city-flight')
        assert 'id=kyoto' in p.url and 'view=place' in p.url and 'scene=' not in p.url
        # Keep historic URLs, without a game link on the guide.
        assert p.locator('#dossier [data-street=kyoto]').count()==0
    assert not errors,errors
    print('Geographic flight, city landing, skip, direct and reduced-motion routes passed.')
    b.close()
