"""Photo investigation, daily state and shareable editions on the local pilot."""
import os
from pathlib import Path
from shutil import which
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright

base='http://localhost:3000/world/'
axe=os.getenv('AXE_JS')
errors=[]
def check(p):
    assert p.evaluate("document.body.scrollWidth <= innerWidth")
    if not axe:return
    if not p.evaluate('!!window.axe'):
        p.add_script_tag(url=base+'test-axe.js')
    issues=p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',
      values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])""")
    assert not issues,issues

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-webgl'])
    for lang,w,h in [('fr',1366,800),('en',768,1024),('es',320,640)]:
        p=browser.new_page(viewport=dict(width=w,height=h),permissions=['clipboard-write','clipboard-read'],has_touch=w<500)
        p.set_default_timeout(12000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        if axe:p.route(base+'test-axe.js',lambda route:route.fulfill(content_type='application/javascript',body=Path(axe).read_text()))
        p.goto(base+'?lang='+lang+'&view=game&private=avoid')
        p.wait_for_selector('.gf-target')
        route=p.evaluate("""async()=>{
          const {frames}=await import('./lib/game-frames.js')
          const {dayKey}=await import('./lib/catalog.js')
          const cityIds=['kyoto','bangkok','rio-de-janeiro']
          const questions=new Map(cityIds.map(id=>[id,new Set()]))
          let previous={}
          for(let index=0;index<60;index++){
            const scenes=frames(new Date(Date.UTC(2026,11,index)).toISOString().slice(0,10))
            for(const scene of scenes){
              if(previous[scene.city]===scene.src||!scene.insight||!scene.source.href.startsWith('https://'))
                throw Error('Repeated frame or missing source at '+index)
              previous[scene.city]=scene.src
              questions.get(scene.city).add(scene.riddle)
            }
          }
          if([...questions.values()].some(q=>q.size!==3))throw Error('Missing local questions')
          return frames(dayKey())
        }""")
        assert len({s['city'] for s in route})==3
        p.click('#challenge')
        link=p.evaluate('navigator.clipboard.readText()')
        assert set(parse_qs(urlparse(link).query))=={'lang','view','challenge'}
        for i,s in enumerate(route):
            p.locator('.gf-shot img').evaluate('e=>e.decode()')
            assert p.get_attribute('.gf-shot img','src')==s['src']
            box=p.locator('.gf-target')
            box.click(position=dict(x=2,y=2))
            assert p.locator('.gf-aim.miss').count()
            if i==0:
                check(p)
                p.click('#gf-help')
                p.locator('#gf-help').press('Enter')
                p.keyboard.press('Enter')
            else:
                r=box.bounding_box()
                point=dict(x=r['width']*s['x'],y=r['height']*s['y'])
                if w<500:box.tap(position=point)
                else:box.click(position=point)
            p.wait_for_selector('[data-frame-city]')
            if i==1:
                p.reload()
                p.wait_for_selector('[data-frame-city]')
                check(p)
            other=next(a for a in s['choices'] if a!=s['city'])
            wrong=p.locator('[data-frame-city="'+other+'"]')
            wrong.click()
            assert wrong.is_disabled()
            p.click('[data-frame-city="'+s['city']+'"]')
            assert p.get_attribute('.gf-src','href')==s['source']['href']
            assert s['insight'] in p.inner_text('.gf-side')
            if not i:check(p)
            assert p.inner_text('#game-book b')==str(i+1)
            p.click('#gf-next')
        p.wait_for_selector('.gf-finale')
        check(p)
        p.locator('.gf-finale button').first.click()
        p.wait_for_selector('.in-street,.lv,#vista,.habit-year')
        p.go_back()
        p.wait_for_selector('.gf-finale')
        p.click('.gf-tail button')
        p.wait_for_selector('.gf-target')
        p.click('#challenge')
        link=p.evaluate('navigator.clipboard.readText()')
        assert '_r' in link and 'private' not in link
        src=p.get_attribute('.gf-shot img','src')
        p.goto(link)
        assert p.get_attribute('.gf-shot img','src')==src
        p.click('[data-mode=more]')
        p.click('[data-alt-game=post]')
        p.wait_for_selector('.post-cities')
        p.close()
        print(lang,w,'three rounds, keyboard, hints, retries, save, stamps, route, shared order OK',flush=True)
    browser.close()
assert not errors,errors
