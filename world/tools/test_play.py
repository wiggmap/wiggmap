"""Run against pilot/server.py on localhost:3000. Set AXE_JS for extra WCAG scans."""
import os
from pathlib import Path
from shutil import which
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:3000/world/'
AXE = os.getenv('AXE_JS')
errors = []
scans = []

def layout(p, scan=False):
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), p.url
    if scan and AXE:
        if not p.evaluate('!!window.axe'):
            p.route(BASE+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=Path(AXE).read_text()))
            p.add_script_tag(url=BASE+'axe-test.js')
        violations=p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',
          values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])""")
        scans.append(violations)
        if violations:print(p.url, violations)

def challenge(p, expected):
    p.click('#challenge')
    url=p.evaluate('navigator.clipboard.readText()')
    query=parse_qs(urlparse(url).query)
    assert query['challenge']==[expected] and set(query)<=set(('lang','view','challenge','id')),query
    return query

def duel(p,scan):
    p.wait_for_selector('.play-pick')
    assert not p.locator('#planet[data-engine]').count()
    layout(p,scan)
    today,rounds=p.evaluate("""async()=>{
        const {itinerary}=await import('./lib/game-rules.js')
        const {dayKey}=await import('./lib/catalog.js')
        return [dayKey(),itinerary(dayKey()).map(s=>[s.pair.indexOf(s.target),s.target.id,s.value(s.target)])]
    }""")
    challenge(p,'five.'+today)
    for i,(side,city,value) in enumerate(rounds):
        guess=1-side if i==1 else side
        p.locator(f'[data-choice="{guess}"]').press('Enter')
        p.wait_for_selector('#more')
        assert p.inner_text('.winner .pick-number')==value
        if not i:
            layout(p,scan)
            p.reload()
            p.wait_for_selector('#more')
            assert p.inner_text('.winner .pick-number')==value
        p.click('#play-source')
        assert len(p.inner_text('dialog'))>60
        p.keyboard.press('Escape')
        layout(p)
        p.click('#more')
    p.wait_for_selector('.play-finish')
    assert '4 / 5' in p.inner_text('.play-finish h1')
    assert p.locator('.arrival-book [data-live]').count()==5
    layout(p,scan)
    p.click('#again')
    p.wait_for_selector('.play-pick')
    assert 'challenge=five.r' in p.url
    p.click('#practice')
    p.wait_for_selector('.play-finish')
    p.click('#game-book')
    p.wait_for_selector('#trails')
    assert p.locator('.stamp').count()==4 and p.locator('#trails [data-open]').count()==5
    p.go_back()
    p.click('.arrival-book [data-live]:first-child')
    p.wait_for_selector('body[data-view=day]')
    assert 'id='+rounds[0][1] in p.url

def postcard(p, scan):
    p.click('[data-mode=post]')
    p.wait_for_selector('#peek')
    today,target=p.evaluate("""async()=>{
        const {investigation}=await import('./lib/game-rules.js')
        const {dayKey}=await import('./lib/catalog.js')
        return [dayKey(),investigation(dayKey()).target.id]
    }""")
    challenge(p,'post.'+today)
    layout(p,scan)
    assert p.locator('.turned').count()==3
    p.click('#peek')
    assert p.locator('.turned').count()==7
    p.click(f'[data-city-pick]:not([data-city-pick="{target}"])')
    assert p.locator('.turned').count()==11
    p.reload()
    p.wait_for_selector('.turned')
    assert p.locator('.turned').count()==11
    assert p.locator('[data-city-pick]:disabled').count()==1
    p.click('#peek')
    assert p.locator('.turned').count()==14
    assert p.locator('#peek').is_hidden()
    p.click(f'[data-city-pick="{target}"]')
    p.wait_for_selector('#another-card')
    assert p.locator('.turned').count()==16
    layout(p,scan)
    p.click('#post-source')
    assert 'NOAA' in p.inner_text('dialog')
    p.keyboard.press('Escape')
    p.click('#another-card')
    p.wait_for_selector('#peek')
    assert 'challenge=post.r' in p.url and p.locator('.turned').count()==3

def rules(p):
    stats=p.evaluate("""async()=>{
      const {itinerary,investigation}=await import('./lib/game-rules.js')
      const {atDate}=await import('./lib/rhythm.js')
      const {places}=await import('./lib/catalog.js')
      const cities=new Set(),routes=new Set()
      for(let n=0;n<366;n++){
        const key=atDate(Date.UTC(2028,0,1)/86400000+n),stops=itinerary(key),card=investigation(key)
        if(stops.length!==5||new Set(stops.flatMap(s=>s.pair)).size!==10||new Set(card.pair).size!==4||!card.pair.includes(card.target))throw Error(key)
        if(stops.some(s=>s.value(s.pair[0])===s.value(s.pair[1])||s.pair.some(p=>/NaN|undefined|—/.test(s.value(p)))))throw Error(key)
        cities.add(card.target.id)
        routes.add(stops.map(s=>s.pair.indexOf(s.target)).join(''))
      }
      for(const origin of places){
        const [first]=itinerary('2028-04-04',origin)
        if(first.pair.includes(origin)||!first.ask.includes(origin.name))throw Error(origin.id)
      }
      return [cities.size,routes.size,places.length]
    }""")
    print('Postcard subjects, answer sequences, origins',stats)
    assert stats[0]>50 and stats[1]==32

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    for lang,w,h in [('fr',1440,900),('en',768,1000),('fr',390,844),('es',320,640)]:
        print(lang,w)
        p=browser.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce',permissions=['clipboard-write','clipboard-read'])
        p.set_default_timeout(12000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('response',lambda r:errors.append((r.url,r.status)) if r.status>=400 else None)
        home=BASE+'?view=game&lang='+lang
        p.goto(home+'&challenge=five')
        duel(p,w in (390,1440))
        p.goto(home+'&id=kyoto&challenge=five.2028-04-04&extra=private')
        p.wait_for_selector('.play-pick')
        assert challenge(p,'five.2028-04-04')['id']==['kyoto']
        postcard(p,w in (390,1440))
        if w==1440:rules(p)
        p.close()
    browser.close()
    print('WCAG scans',len(scans),'errors',errors)
    assert not errors and not any(scans)
