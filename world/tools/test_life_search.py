"""Real browser smoke tests. Start pilot/server.py on port 3000 before running.
Optionally set AXE_JS to a local axe-core copy and SHOTS to an existing directory.
"""
from pathlib import Path
from shutil import which
import os
from playwright.sync_api import sync_playwright

base='http://localhost:3000/world/'
axe=os.getenv('AXE_JS')
shots=os.getenv('SHOTS')
errors=[]
seen=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    for lang,width,height in [('fr',1440,900),('fr',390,844),('es',820,1100),('en',320,760)]:
        p=b.new_page(viewport=dict(width=width,height=height),reduced_motion='reduce')
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('request',lambda r: seen.append(r.url+' '+str(r.post_data)))
        p.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
        p.set_default_timeout(20000)
        if axe:
            p.route(base+'axe-test.js',lambda r:r.fulfill(content_type='application/javascript',body=Path(axe).read_text()))
        p.goto(base+'?view=match&lang='+lang+'&lite')
        p.wait_for_selector('#field-stars circle')
        if axe:p.add_script_tag(url=base+'axe-test.js')
        def check(screen):
            assert p.evaluate('document.documentElement.scrollWidth')==width,screen
            if shots:
                p.wait_for_timeout(140)
                p.screenshot(path=str(Path(shots)/f'choices-{screen}{width}.jpg'),quality=92)
            if axe:
                issues=p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])""")
                if issues:errors.append((screen,lang,width,issues))
        check('intro')
        # A click close to Rio must inspect that city, including on narrow screens.
        box=p.locator('.city-orbit').bounding_box()
        p.mouse.click(box['x']+box['width']*(180-43.17)/360,box['y']+box['height']*(70+22.9)/140)
        assert p.get_attribute('.spotlight [data-open]','data-open')=='rio-de-janeiro'
        p.click('#leave-city')
        p.click('[data-phrase="0"]')
        assert p.input_value('#goal')=='remote'
        assert p.input_value('[data-weight=sea]')=='3'
        assert p.get_attribute('[data-speech=es]','aria-pressed')=='true'
        p.click('#undo-query')
        assert p.input_value('#goal')=='explore'
        p.fill('#life-words',dict(fr='Je dépense 2 000 €, budget 1800 €',en='I spend €2000, budget €1800',es='Gasto 2000 €, presupuesto de 1800 €')[lang]+', PRIVATE-7x <svg onload=alert()>')
        p.press('#life-words','Enter')
        assert p.input_value('#budget')=='2000'
        assert p.input_value('#max')=='1800'
        assert 'PRIVATE-7x' in p.inner_text('#life-receipt')
        assert 'PRIVATE-7x' not in p.evaluate("JSON.stringify([localStorage,sessionStorage])")
        p.click('#undo-query')
        assert not p.input_value('#budget')
        p.select_option('#inspect-city','kyoto')
        assert p.locator('.match').count()==1
        assert p.get_attribute('.spotlight [data-open]','data-open')=='kyoto'
        check('selected')
        p.click('[data-pick-two=kyoto]')
        p.click('#together')
        p.select_option('#both-pick','rio-de-janeiro')
        assert p.input_value('#pair-export')=='WM1/kyoto,rio-de-janeiro'
        check('pair')
        p.fill('#pair-import','WM1/kyoto,other')
        p.click('#submit-code')
        assert p.inner_text('#pair-status')
        p.fill('#pair-import','WM1/paris,kyoto')
        p.click('#submit-code')
        assert p.locator('[data-pair-visit]').count()==1
        assert p.get_attribute('[data-pair-visit]','data-pair-visit')=='kyoto'
        p.click('#pair-mine')
        p.click('#pass-screen')
        assert not p.locator('#pair-export').count()
        p.select_option('#both-pick','rio-de-janeiro')
        p.click('#submit-pair')
        assert p.get_attribute('[data-pair-visit]','data-pair-visit')=='rio-de-janeiro'
        p.click('#clear-pair')
        assert p.input_value('#pair-export')==''
        p.keyboard.press('Escape')
        p.click('#leave-city')
        p.select_option('#inspect-city','rio-de-janeiro')
        p.click('[data-city-walk=rio-de-janeiro]')
        assert 'scene=street' in p.url and 'rio-de-janeiro' in p.url
        assert not any('PRIVATE-7x' in value or 'WM1/' in value for value in seen)
        print(lang,width,'OK',flush=True)
        p.close()
    b.close()
assert not errors,errors
