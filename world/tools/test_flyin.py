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
        assert not errors,errors

    def open_globe(query):
        p.goto(base+'?view=globe&'+query)
        if len(sys.argv)>1:p.add_script_tag(url=base+'axe-test.js')

    for lang,w,h,city in [('fr',1366,800,'kyoto'),('es',360,742,'rio-de-janeiro')]:
        p.set_viewport_size(dict(width=w,height=h))
        open_globe('id='+city+'&lang='+lang)
        p.wait_for_selector('.street-entry')
        p.evaluate('document.fonts.ready')
        inspect(lang+' globe')
        p.click('.street-entry')
        inspect(lang+' choices')
        p.click('[data-flyin='+city+']')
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
        p.wait_for_selector('.street-entry')
        assert not p.locator('#system').evaluate('el=>el.inert')

    p.set_viewport_size(dict(width=768,height=1024))
    p.emulate_media(reduced_motion='no-preference')
    open_globe('lang=en&id=rio-de-janeiro&pose=flyin&lite')
    p.wait_for_selector('#flyin[data-playing=true][data-render=map]')
    p.click('[data-air=play]')
    p.wait_for_selector('#flyin[data-playing=false]')
    p.click('[data-air=play]')
    p.wait_for_selector('#street[data-render=cinema] .cinema[data-at=beach]')
    assert 'id=rio-de-janeiro' in p.url and 'scene=street' in p.url
    assert p.locator('.cn-scape img').last.evaluate('img=>img.complete && img.naturalWidth>1000')
    p.go_back()
    p.wait_for_selector('#flyin[data-playing=false][data-leg="3"]')
    p.click('[data-air=skip]')
    p.wait_for_selector('#street[data-render=cinema] .cinema[data-at=beach]')
    for pose in ['atlas','region','horizon']:
        place='japan' if pose=='atlas' else 'kyoto'
        open_globe('lang=en&lite&pose='+pose+'&id='+place)
        p.click('.street-entry')
        assert p.locator('.street-choice').count()==1
        p.click('[data-walk=kyoto]')
        p.click('[data-k=menu]')
        p.click('[data-prints]')
        p.wait_for_selector('#street[data-render=cinema] .cinema[data-at=lane]')
        assert 'id=kyoto' in p.url and 'scene=street' in p.url
        assert p.locator('[data-stand]').count()>=5
        p.click('[data-point=tea]')
        p.wait_for_selector('.cinema[data-at=tea]')
        assert 'stand=1' in p.url
        assert not p.evaluate("performance.getEntriesByType('resource').some(i=>i.name.endsWith('/flyin.js'))")
    assert not errors,errors
    print('Flight, skip, back, direct and reduced-motion routes passed.')
    b.close()
