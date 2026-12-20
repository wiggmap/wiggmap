"""Run with the development pilot on localhost:3000 and optional AXE_JS."""
import os
from pathlib import Path
from shutil import which
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

base='http://localhost:3000/world/'
axe_path=os.environ.get('AXE_JS')
errors=[]
scans=[]

def check(p):
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), p.url
    if not axe_path:return
    if not p.evaluate('!!window.axe'):
        p.route(base+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=Path(axe_path).read_text()))
        p.add_script_tag(url=base+'axe-test.js')
    issues=p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',
      values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])""")
    scans.append(issues)
    if issues:print(p.url,issues)

def calendar(p):
    result=p.evaluate("""async()=>{
      const {skyMission}=await import('./lib/game-light.js')
      const {atDate,stride,serial}=await import('./lib/rhythm.js')
      const seen=new Set(),pairs=new Set(),days=new Set()
      let narrow=Infinity,wide=0
      for(let d=0;d<366;d++){
        const key=atDate(serial('2028-01-01')+d),m=skyMission(key),choices=[]
        for(const c of m.pair)seen.add(c.id)
        pairs.add(m.pair.map(c=>c.id).sort().join('/'))
        days.add(m.slots.count*stride)
        if(m.win(m.start)||m.day!==serial(key)+2||m.pair[0]===m.pair[1])throw Error(key)
        for(let i=0;i<m.slots.count;i++)if(m.win(i))choices.push(i)
        if(choices.length<7)throw Error(key)
        narrow=Math.min(narrow,choices.length)
        wide=Math.max(wide,choices.length)
        for(const k of [choices[0],choices.at(-1)]){
          const t=m.instant(k),frames=m.frames(k)
          for(const [index,c] of m.pair.entries()){
            const f=frames[index]
            if(t<f.sun.rise||t+30>f.sun.set)throw Error(key+' sun')
            for(let step=0;step<30;step++){
              const s=f.spans.find(x=>t+step>=x.start&&t+step<x.end)
              const clock=(t+step+s.bias)%1440
              if(clock<480||clock>=1320)throw Error(key+' clock')
            }
          }
        }
      }
      // A separate edition covers the autumn clock change in Madrid.
      if(skyMission('2023-10-27').slots.count!==300)throw Error('Missing 25th hour')
      return {cities:seen.size,pairs:pairs.size,narrow,wide,days:[...days]}
    }""")
    print('Calendar 2028',result)
    assert result['cities']>=50 and result['pairs']>=200

def answer(p,key):
    return p.evaluate("""async key=>{
      const {skyMission}=await import('./lib/game-light.js')
      const {atDate}=await import('./lib/rhythm.js')
      const m=skyMission(key),choice=m.slots.parts.find(x=>x.size>=12)
      return [m.start,choice.k+3,m.slots.count-1,m.pair.map(p=>p.id),atDate(m.day)]
    }""",key)

def play(p,lang,w):
    p.goto(base+'?view=game&lang='+lang+'&lite&private=avoid')
    p.click('[data-mode=more]')
    p.click('[data-alt-game=light]')
    p.wait_for_selector('.sky-pair [data-ready=true]:nth-child(2)')
    assert not p.locator('#planet[data-engine]').count()
    key=p.evaluate("new Date().toISOString().slice(0,10)")
    start,target,maximum,pair,date=answer(p,key)
    slider=p.locator('#sky-time')
    assert int(slider.input_value())==start
    assert p.locator('#sky-walk').is_hidden()
    assert p.locator('[data-condition=moon]').count()>=1
    assert p.locator('#sky-time').get_attribute('aria-valuetext')
    assert p.locator('.sky-view').evaluate_all("els=>els.map(el=>el.dataset.guide)")==pair
    check(p)
    p.click('#sky-source')
    assert 'NOAA' in p.inner_text('dialog')
    p.keyboard.press('Escape')
    p.click('#sky-hint')
    assert p.locator('.sky-beam i').first.is_visible()
    if start:
        p.click('#sky-prev')
        assert int(slider.input_value())==max(0,start-3)
    else:
        assert p.locator('#sky-prev').is_disabled()
    p.click('#sky-next')
    slider.press('ArrowRight')
    before=p.locator('.sky-view canvas').first.evaluate('c=>c.toDataURL().slice(-8000)')
    # Exercise the native control as a real pointer gesture. The browser
    # rounds positions to pixels, so retain the precise chosen index.
    box=slider.bounding_box()
    thumb=slider.evaluate("e=>parseFloat(getComputedStyle(e).getPropertyValue('--thumb'))")
    x=lambda k:box['x']+thumb/2+(box['width']-thumb)*k/maximum
    y=box['y']+box['height']/2
    p.mouse.move(x(int(slider.input_value())),y)
    p.mouse.down()
    p.mouse.move(x(target),y,steps=6)
    p.mouse.up()
    p.wait_for_selector('#sky-walk')
    idx=int(slider.input_value())
    assert abs(idx-target)<=2,(w,idx,target)
    p.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))')
    assert p.locator('.sky-view canvas').first.evaluate('c=>c.toDataURL().slice(-8000)')!=before
    assert p.locator('[data-condition=check]').count()==2
    assert p.inner_text('#game-book b')=='2'
    check(p)
    p.click('#challenge')
    q=parse_qs(urlparse(p.evaluate('navigator.clipboard.readText()')).query)
    assert q==dict(view=['game'],lang=[lang],challenge=['light.'+key]),q
    p.reload()
    p.wait_for_selector('#sky-walk')
    assert int(slider.input_value())==idx
    p.click('#sky-walk')
    p.wait_for_selector('#walk-time')
    assert p.input_value('#walk-date')==date and p.input_value('#walk-time')==str(idx)
    assert parse_qs(urlparse(p.url).fragment.split('?')[1])==dict(a=[pair[0]],b=[pair[1]],date=[date],at=[str(idx)])
    assert p.locator('#walk-ics').is_visible()
    p.go_back()
    p.click('#practice')
    p.wait_for_selector('#sky-time')
    p.click('#challenge')
    link=p.evaluate('navigator.clipboard.readText()')
    replay=parse_qs(urlparse(link).query)['challenge'][0]
    assert replay.startswith('light.'+key+'_r')
    assert p.locator('#sky-walk').is_hidden()
    replay_pair=p.locator('.sky-view').evaluate_all("els=>els.map(el=>el.dataset.guide)")
    p.goto(link)
    p.wait_for_selector('#sky-time')
    assert p.locator('.sky-view').evaluate_all("els=>els.map(el=>el.dataset.guide)")==replay_pair
    return pair

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    pairs=[]
    for lang,w,h in [('fr',1440,900),('fr',390,844),('es',320,640),('en',768,1000)]:
        print(lang,w)
        p=browser.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce',permissions=['clipboard-write','clipboard-read'])
        p.set_default_timeout(16000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('response',lambda r:errors.append((r.url,r.status)) if r.status>=400 else None)
        pairs.append(play(p,lang,w))
        if w==1440:calendar(p)
        p.close()
    browser.close()
    print('WCAG scans',len(scans),'errors',errors)
    assert not errors and not any(scans)
    assert all(pair==pairs[0] for pair in pairs)
