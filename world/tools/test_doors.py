"""Critical route on independent browser engines. Use e.g. test_doors.py webkit."""
import os
import sys
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

base='http://127.0.0.1:3000/world/'
shots=os.getenv('WIGG_SHOTS')
with sync_playwright() as pw:
    for engine in sys.argv[1:] or ['chromium']:
        opts={'executable_path':which('chromium'),'args':['--enable-unsafe-swiftshader']} if engine=='chromium' else {'executable_path':getattr(pw,engine).executable_path}
        b=getattr(pw,engine).launch(**opts)
        for width,height,lang,day in [(390,844,'fr',20),(1024,768,'es',21),(320,640,'en',20)]:
            p=b.new_page(viewport=dict(width=width,height=height),reduced_motion='reduce')
            errors=[]
            p.on('pageerror',lambda e: errors.append(str(e)))
            p.on('response',lambda r: errors.append((r.status,r.url)) if r.status>=400 else None)
            def capture(name):
                assert not errors,errors
                assert not p.evaluate('document.body.scrollWidth>innerWidth')
                assert 'undefined' not in p.inner_text('body')
                if shots:p.screenshot(path=str(Path(shots)/f'{engine}-{width}-{name}.jpg'),quality=92)
            p.goto(base+'?lang='+lang+'&lite')
            p.wait_for_selector('#planet[data-engine]')
            p.click('#enter-street')
            p.wait_for_selector('#flyin[data-playing=false]')
            p.click('[data-air=play]')
            p.wait_for_selector('#flyin[data-leg="1"]')
            capture('air')
            p.click('[data-air=skip]')
            p.wait_for_selector('#street[data-render=still]')
            p.click('[data-stand="1"]')
            p.click('[data-light="3"]')
            p.locator('.st-poster').evaluate('el=>el.decode()')
            capture('room')
            p.click('[data-st=guide]')
            p.click('[data-st-act=people]')
            p.wait_for_selector('#tu-body')
            capture('tuesday')
            p.click('#head [data-nav=match]')
            p.click('[data-phrase="0"]')
            p.wait_for_selector('#life-receipt:not(:empty)')
            capture('match')
            soft=engine!='chromium' or width==320
            url=base+'?lang='+lang+'&view=game&challenge=mystery.2026-12-'+str(day)+('&lite' if soft else '')
            p.goto(url)
            p.click('[data-lens="1"]')
            p.click('[data-inspect="2"]')
            capture('clues')
            p.click('#case-walk')
            p.wait_for_selector('dialog#street[data-render="'+('still' if soft else '3d')+'"]')
            p.click('[data-st=guide]')
            p.wait_for_timeout(650)
            capture('investigate')
            if width<500:
                p.set_viewport_size(dict(width=height,height=width))
                p.click('[data-stand="2"]')
                p.wait_for_timeout(700)
                capture('landscape')
            p.keyboard.press('Escape')
            p.wait_for_selector('#street',state='detached')
            assert p.url==url
            assert not errors,errors
            print(engine,b.version,width,lang,'OK')
            p.close()
        b.close()
