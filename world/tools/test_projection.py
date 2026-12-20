"""One optical archive, a five-shot sequence and reduced hardware profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from shutil import which
import sys
import os

base='http://localhost:3000/world/'
shots=os.getenv('WIGG_SHOTS')
axe=Path(sys.argv[1]).read_text() if len(sys.argv)>1 else None
errors=[]

def check(p,key):
    assert p.evaluate('document.body.scrollWidth <= innerWidth')
    if shots:
        p.screenshot(path=str(Path(shots)/(key+'.jpg')), quality=92)
    if not axe:return
    if not p.evaluate('!!window.axe'):
        p.route(base+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=axe))
        p.add_script_tag(url=base+'axe-test.js')
    issues=p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',
      values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])""")
    assert not issues,(key,issues)

def setup(b,width,height):
    p=b.new_page(viewport=dict(width=width,height=height),reduced_motion='reduce',
        permissions=['clipboard-write','clipboard-read'])
    p.set_default_timeout(14500)
    p.on('response',lambda r: errors.append((r.url,r.status)) if r.status>=400 else None)
    p.on('pageerror',lambda e: errors.append(str(e)))
    return p

def registry(p):
    stops=p.evaluate("""async()=>{
      const {sets,walkable}=await import('./lib/street-places.js')
      const {sequence}=await import('./lib/film-journey.js')
      const {documentary}=await import('./lib/documentary.js')
      return walkable.map(id=>[id,sets[id],sequence(id),
        Object.fromEntries(documentary.filter(a=>a.city===id).map(a=>[a.id,a.type]))])
    }""")
    root=Path(__file__).resolve().parents[1]
    for city,info,scenes,files in stops:
        keys={s['key'] for s in scenes}
        assert len(keys)==len(scenes) and scenes[0]['src']=='media/cinema/'+info['cover']+'.webp'
        for s in scenes:
            assert s['title'] and s['line'] and s['archive'] in files,(city,s)
            if s.get('compare'):assert files[s['compare']]=='photo'
            for image in ('src','thumb'):
                assert (root/s[image]).is_file(),s[image]
            for x,y,action,label in s['points']:
                assert 0<=x<=1 and 0<=y<=1 and label
                assert action in keys|{'culture','living','transit','day','film'},(city,s,action)
                if action=='film':assert files[s['archive']]=='video'

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-webgl'])
    p=setup(b,1366,768)
    p.goto(base+'?lang=fr&lite')
    p.wait_for_selector('#planet[data-engine]')
    registry(p)
    assert not p.evaluate("performance.getEntriesByType('resource').some(r=>r.name.includes('media/documentary'))")
    p.click('#keep-going')
    p.wait_for_function("""()=>[...document.querySelectorAll('.atlas-stops img')].every(i=>
      i.naturalWidth>=1200&&i.complete)""")
    check(p,'archive-entry')
    p.click('[data-archive=nishiki]')
    p.wait_for_selector('.cn-screen[data-file=nishiki] video')
    check(p,'doc-kyoto')
    p.click('[data-doc-action=roll]')
    for i,f in enumerate(['sagano','fushimi','nishiki','sanjo','kamogawa']):
        d=p.locator('.cn-screen[data-file="'+f+'"] video')
        d.wait_for()
        p.wait_for_function("()=>document.querySelector('.cn-screen video')?.currentTime>.08")
        assert p.locator('.cn-reel-note').is_visible()
        assert p.locator('.cn-credits a').count()==2
        if not i:
            check(p,'doc-first-cut')
            d.evaluate('v=>v.pause()')
            p.click('[data-doc-action=zoom]')
            assert d.evaluate('v=>v.paused')
            d.evaluate('v=>v.play()')
        d.evaluate('v=>v.currentTime=v.duration-.25')
    p.wait_for_selector('[data-doc-action=roll][aria-pressed=false]')
    assert not p.locator('.cn-doc.is-full').count()
    p.click('[data-doc-action=sphere]')
    p.wait_for_selector('canvas[data-ready=true]')
    p.click('[data-doc-action=close]')
    assert 'doc=' not in p.url and p.locator('.cinema[data-at=market]').count()
    p.click('[data-point=film]')
    p.wait_for_function("()=>document.querySelector('.cn-doc.is-full video')?.currentTime>.08")
    check(p,'film-from-market')
    p.locator('.cn-screen video').evaluate('v=>v.currentTime=v.duration-.25')
    p.wait_for_selector('.cn-doc:not(.is-full)')
    p.click('[data-doc-action=close]')
    assert p.evaluate("document.activeElement.dataset.point==='film'")
    p.click('[data-st=local]')
    p.wait_for_selector('#tu-body')
    assert 'topic=tuesday' in p.url
    check(p,'tuesday-city')
    p.close()
    p=setup(b,360,742)
    p.goto(base+'?lang=es&lite')
    p.click('[data-action=menu]')
    p.click('[data-nav=live-day]')
    p.click('[data-visit-city=kyoto]')
    p.wait_for_selector('#lived img')
    p.select_option('#lived select','3')
    p.click('.ld-archive')
    p.wait_for_selector('.cn-doc canvas[data-ready=true]')
    check(p,'cutaway')
    p.click('[data-doc-action=link]')
    p.wait_for_function("async()=> (await navigator.clipboard.readText()).includes('doc=katsura')")
    link=p.evaluate("navigator.clipboard.readText()")
    assert 'trial' not in link and 'scene=street' in link and 'role' not in link
    p.click('[data-doc-action=close]')
    assert p.locator('#lived select').input_value()=='3'
    p.goto(link)
    p.wait_for_selector('.cn-doc canvas[data-ready=true]')
    p.click('[data-document=nishiki]')
    check(p,'market-mobile')
    p.click('[data-doc-action=close]')
    p.click('[data-stand="0"]')
    p.wait_for_selector('.cinema[data-at=lane]')
    p.click('[data-st=real]')
    p.click('[data-doc-action=pair]')
    check(p,'pair-mobile')
    p.close();b.close()
assert not errors,errors
print('Album, five films, credits, pause, return, 360°, share, Connect and mobile cutaways OK')
