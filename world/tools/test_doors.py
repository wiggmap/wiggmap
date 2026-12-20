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
            p.set_default_timeout(22000)
            errors=[]
            p.on('pageerror',lambda e: errors.append(str(e)))
            p.on('response',lambda r: errors.append((r.status,r.url)) if r.status>=400 else None)
            def capture(name):
                assert not errors,errors
                assert not p.evaluate('document.body.scrollWidth>innerWidth')
                assert 'undefined' not in p.inner_text('body')
                if shots:p.screenshot(path=str(Path(shots)/f'{engine}-{width}-{name}.jpg'),quality=92)
            p.goto(base+'?lang='+lang+'&band=orbit&lite')
            p.wait_for_selector('#planet[data-engine]')
            p.click('#enter-street')
            p.wait_for_selector('#flyin[data-playing=false]')
            p.click('[data-air=play]')
            p.wait_for_selector('#flyin[data-leg="1"]')
            capture('air')
            p.click('[data-air=skip]')
            p.click('[data-k=menu]')
            p.click('[data-prints]')
            p.wait_for_selector('#street[data-render=cinema] .cinema[data-at=lane]')
            p.click('[data-st=real]')
            p.wait_for_selector('.cn-doc[open] [data-document=yasaka][aria-pressed=true]')
            p.click('[data-doc-action=pair]')
            p.locator('.cn-pair input').press('End')
            assert p.input_value('.cn-pair input')=='100'
            capture('pair')
            p.click('[data-document=katsura]')
            p.wait_for_selector('.cn-screen canvas[data-ready=true]')
            p.click('[data-doc-action=right]')
            capture('sphere')
            p.click('[data-doc-action=close]')
            assert 'doc=' not in p.url
            p.click('[data-stand="1"]')
            p.wait_for_selector('.cinema[data-at=tea]')
            capture('room')
            p.click('[data-st=guide]')
            p.wait_for_selector('#modal[open] [data-leaf=home][aria-pressed=true]')
            p.click('#lane-ask')
            p.wait_for_selector('#tu-body')
            capture('tuesday')
            p.go_back()
            p.wait_for_selector('.cinema[data-at=tea]')
            p.click('[data-st=day]')
            p.wait_for_selector('#lived[data-step="0"] .ld-film img')
            p.click('[data-path="1"]')
            p.wait_for_selector('#lived[data-step="1"]')
            capture('day')
            p.click('.ld-exit')
            p.wait_for_selector('#dossier')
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
            p.wait_for_selector('dialog#street[data-render=cinema] .cinema[data-at]')
            assert not p.locator('.cn-real,[data-st=day],[data-st=post]').count()
            p.click('[data-st=guide]')
            p.wait_for_selector('.cinema:not([aria-busy]) [data-stand="1"][aria-pressed=true]')
            capture('investigate')
            if width<500:
                p.set_viewport_size(dict(width=height,height=width))
                p.click('[data-stand="2"]')
                p.wait_for_selector('.cinema:not([aria-busy]) [data-stand="2"][aria-pressed=true]')
                capture('landscape')
            if width==320:p.keyboard.press('Escape')
            else:p.click('[data-st=back]')
            p.wait_for_selector('#street',state='detached')
            assert p.url==url
            assert not errors,errors
            print(engine,b.version,width,lang,'OK')
            p.close()
        b.close()
