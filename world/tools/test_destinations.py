"""Run against the local WiggMap pilot. SHOTS and AXE_JS are optional."""
import os
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

base='http://localhost:3000/world/'
axe=os.getenv('AXE_JS')
shots=os.getenv('SHOTS')
sentences={
 'fr':"Je suis français, j'ai 35 ans, je souhaite vivre dans une ville proche de la mer, avec un climat agréable, un coût de la vie raisonnable, de bonnes opportunités professionnelles et une vraie qualité de vie.",
 'en':"I'm French, I'm 35, I would like to live in a city near the sea, with a pleasant climate, a reasonable cost of living, good job opportunities and a good quality of life.",
 'es':"Soy francés, tengo 35 años, quiero vivir en una ciudad cerca del mar, con un clima agradable, un coste de vida razonable, buenas oportunidades laborales y una buena calidad de vida."
}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    errors=[]
    for lang,width,height in [('fr',1440,900),('fr',390,844),('es',820,1100),('en',320,760)]:
        page=browser.new_page(viewport=dict(width=width,height=height),reduced_motion='reduce')
        page.on('pageerror',lambda e:errors.append(str(e)))
        if axe:
            page.route(base+'axe-test.js',lambda r:r.fulfill(content_type='application/javascript',body=Path(axe).read_text()))
        page.goto(base+'?view=match&lang='+lang+'&lite')
        page.fill('#life-words',sentences[lang])
        page.press('#life-words','Enter')
        assert page.input_value('#goal')=='work'
        assert page.input_value('#relative')=='same'
        assert page.input_value('#scope')=='all'
        assert page.input_value('[data-weight=language]')=='0'
        assert page.locator('.spotlight .fits .fit').count()==3
        assert page.locator('.match-paths [data-path]').count()>=2
        assert page.evaluate('document.documentElement.scrollWidth')==width
        assert 'WDI' in page.inner_text('.spotlight')
        if shots:
            page.screenshot(path=str(Path(shots)/f'work-{width}.jpg'),quality=92,full_page=True)
        if axe:
            page.add_script_tag(url=base+'axe-test.js')
            issues=page.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])""")
            if issues:errors.append((width,issues))
        target=page.locator('.match-paths [data-path]').last
        city=target.get_attribute('data-path')
        target.click()
        assert page.get_attribute('.spotlight [data-open]','data-open')==city
        page.click('#leave-city')
        page.click('[data-quality=air]')
        assert page.input_value('[data-weight=air]')=='3'
        page.click('#life-receipt [data-adjust=scope]')
        assert page.evaluate('document.activeElement.id')=='scope'
        page.click('#life-receipt [data-adjust=relative]')
        page.select_option('#relative','less')
        page.fill('#budget','2100')
        assert '≈' in page.inner_text('.spotlight .match-checks')
        page.fill('#max','1900')
        assert page.is_disabled('#relative')
        page.click('#jump-results')
        page.click('#undo-query')
        assert page.input_value('#goal')=='explore'
        assert page.input_value('#budget')=='2100'
        assert page.input_value('#relative')=='less'
        assert page.input_value('[data-weight=air]')=='0'
        print(lang,width,city,'OK',flush=True)
        page.close()
    browser.close()
    assert not errors,errors
