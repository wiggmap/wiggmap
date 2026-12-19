"""Additional smoke checks. Install the selected Playwright browsers locally."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,os
base='http://127.0.0.1:3000/world/'
with sync_playwright() as pw:
    for name in sys.argv[1:] or ('webkit','firefox'):
        engine=getattr(pw,name)
        browser=engine.launch(executable_path=engine.executable_path,timeout=20000)
        print(name,browser.version,flush=True)
        for width,height,lang in [(390,844,'fr'),(1024,768,'es')]:
            p=browser.new_page(viewport=dict(width=width,height=height),reduced_motion='reduce')
            p.set_default_timeout(12000)
            errors=[]
            p.on('pageerror',lambda e: errors.append(str(e)))
            p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
            def check(view):
                assert p.evaluate('document.body.scrollWidth')<=width,(name,width,view)
                assert not errors,errors[:5]
                if os.environ.get('WIGG_SHOTS'):
                    p.screenshot(path=str(Path(os.environ['WIGG_SHOTS'])/(name+str(width)+view+'.jpg')))
            p.goto(base+'?lang='+lang+'&lite')
            p.wait_for_selector('#planet[data-engine="2d"]')
            check('home')
            p.click('.find')
            p.fill('#search','lisbon')
            p.click('#results [data-open=lisbon]')
            p.wait_for_selector('.landed')
            p.click('[data-action=slice]')
            check('lisbon')
            p.click('[data-month="6"]')
            p.click('[data-season=lisbon]')
            p.wait_for_selector('#year-months')
            p.click('#future-month')
            p.click('[data-band="4"]')
            check('seasons')
            p.click('#try-pair')
            p.fill('#km-limit','5000')
            check('split')
            p.click('#try-pair')
            p.fill('#pay','2800')
            p.fill('#rent','940')
            p.fill('#food','400')
            p.fill('#transfer','480')
            assert '17040' in ''.join(ch for ch in p.inner_text('#annual-results') if ch.isdigit())
            assert '1460' in ''.join(ch for ch in p.inner_text('#bars') if ch.isdigit()),p.inner_text('#bars')[:130]
            p.locator('#between').scroll_into_view_if_needed()
            check('life')
            p.goto(base+'?lang='+lang+'&view=reader&story=tokyo')
            p.wait_for_selector('#chapter')
            p.click('#magnify')
            p.wait_for_selector('.press-note')
            p.eval_on_selector('.portrait-lede img','img=>img.decode()')
            assert p.eval_on_selector('.portrait-lede img','img=>getComputedStyle(img).content')=='normal'
            check('reader')
            p.click('.reader [data-nav=community]')
            p.wait_for_selector('#auth')
            assert not p.inner_text('#toast')
            check('connect')
            p.close()
            print(name,width,lang,'7 screens OK',flush=True)
        browser.close()
