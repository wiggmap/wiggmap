"""Mystery life integration. Run pilot/server.py and optionally set AXE_JS."""
import os
from pathlib import Path
from shutil import which
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

BASE='http://localhost:3000/world/'
AXE=os.getenv('AXE_JS')
errors=[]
scans=[]

def check(p):
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),p.url
    if not AXE:return
    if not p.evaluate('!!window.axe'):
        p.route(BASE+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=Path(AXE).read_text()))
        p.add_script_tag(url=BASE+'axe-test.js')
    issues=p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',
      values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])""")
    scans.append(issues)
    if issues:print(p.url,issues)

def calendar(p):
    editions=p.evaluate("""async()=>{
      const {assignment}=await import('./lib/game-mystery.js')
      const {context,climate}=await import('./lib/facts.js')
      const {serial,atDate}=await import('./lib/rhythm.js')
      const ids=[]
      for(let d=0;d<366;d++){
        const key=atDate(serial('2028-01-01')+d),{target,choices}=assignment(key)
        if(choices.length!==3||!choices.includes(target)||new Set(choices.map(c=>c.parent)).size!==3)throw Error(key)
        for(const a of choices)for(const b of choices){
          if(a===b)continue
          if(context(a).languages.some(l=>context(b).languages.includes(l)))throw Error('language '+key)
          if(Math.abs(a.lat-b.lat)<3||![0,6].every(i=>Number.isFinite(climate(a).months[i])))throw Error(key)
        }
        ids.push([target.id,...choices.map(c=>c.id)])
      }
      return ids
    }""")
    assert len(set(e[0] for e in editions))>=60
    assert {e[1:].index(e[0]) for e in editions}=={0,1,2}
    return editions

def solve(p,lang,w):
    page=BASE+'?lang='+lang+'&view=game&challenge=mystery&lite&extra=private'
    p.goto(page)
    p.wait_for_selector('.case-window[data-ready]')
    assert not p.locator('#planet[data-engine]').count()
    editions=calendar(p)
    key,city,other=p.evaluate("""async()=>{
      const {dayKey}=await import('./lib/catalog.js')
      const {assignment}=await import('./lib/game-mystery.js')
      const {target,choices}=assignment(dayKey())
      return [dayKey(),target.id,choices.find(p=>p!==target).id]
    }""")
    check(p)
    p.click('#challenge')
    q=parse_qs(urlparse(p.evaluate('navigator.clipboard.readText()')).query)
    assert q==dict(view=['game'],lang=[lang],challenge=['mystery.'+key]),q
    before=p.inner_text('#case-clock')
    p.click('#case-evening')
    assert before!=p.inner_text('#case-clock')
    p.click('#case-evening')
    assert before==p.inner_text('#case-clock')
    p.locator('#case-hour').press('Home')
    p.locator('#case-hour').press('ArrowRight')
    assert p.input_value('#case-hour')=='1'
    p.click('#case-source')
    assert 'NOAA' in p.inner_text('dialog')
    p.keyboard.press('Escape')
    p.click('[data-lens="1"]')
    p.locator('.case-print img').evaluate('el=>el.decode()')
    check(p)
    for i in [0,1]:
        p.click(f'[data-inspect="{i}"]')
        assert '°C' in p.inner_text('.case-readout b')
    p.click('[data-inspect="2"]')
    assert len(p.inner_text('.case-readout b'))>1
    p.click('#case-zoom')
    assert p.get_attribute('#case-zoom','aria-pressed')=='true'
    p.click(f'[data-mystery="{other}"]')
    assert ' km' in p.inner_text('#case-message')
    assert p.is_disabled(f'[data-mystery="{other}"]')
    p.reload()
    p.wait_for_selector('.case-words')
    assert p.is_disabled(f'[data-mystery="{other}"]')
    p.click('[data-lens="2"]')
    p.wait_for_selector('#case-right:enabled')
    p.wait_for_selector('#case-bearing:has-text("°")')
    check(p)
    direction=p.get_attribute('.case-camera','aria-valuenow')
    p.click('#case-right')
    p.wait_for_selector('.case-camera:not([aria-valuenow="'+direction+'"])')
    direction=p.get_attribute('.case-camera','aria-valuenow')
    p.locator('.case-camera').press('ArrowLeft')
    p.wait_for_selector('.case-camera:not([aria-valuenow="'+direction+'"])')
    p.click('[data-lens="0"]')
    assert p.input_value('#case-hour')=='1'
    assert '3 / 3' in p.inner_text('#case-count')
    p.locator(f'[data-mystery="{city}"]').press('Enter')
    p.wait_for_selector('#case-enter')
    p.locator('.case-poster img').evaluate('el=>el.decode()')
    check(p)
    assert p.inner_text('#game-book b')=='1'
    assert parse_qs(urlparse(p.url).query)['view']==['game']
    p.reload()
    p.wait_for_selector('#case-enter')
    assert p.inner_text('#game-book b')=='1'
    if w==1440:
        p.click('#case-terrain')
        p.wait_for_selector('.rx-sky')
        p.go_back()
        p.wait_for_selector('#case-enter')
    p.click('#case-trial' if city in ('kyoto','rio-de-janeiro') else '#case-enter')
    p.wait_for_selector('#lived' if city in ('kyoto','bangkok','rio-de-janeiro') else '#trial')
    assert parse_qs(urlparse(p.url).query)['id']==[city]
    p.go_back()
    p.click('#case-next')
    p.wait_for_selector('#case-hour')
    p.click('#challenge')
    link=p.evaluate('navigator.clipboard.readText()')
    replay=parse_qs(urlparse(link).query)['challenge'][0]
    assert replay.startswith('mystery.'+key+'_r'),replay
    order=p.locator('[data-mystery]').evaluate_all('els=>els.map(e=>e.dataset.mystery)')
    p.goto(link)
    p.wait_for_selector('#case-hour')
    assert p.locator('[data-mystery]').evaluate_all('els=>els.map(e=>e.dataset.mystery)')==order
    p.click('[data-mode=five]')
    p.wait_for_selector('[data-choice]')
    p.click('[data-mode=mystery]')
    p.wait_for_selector('#case-enter')
    assert p.inner_text('#game-book b')=='1'
    return editions

def streets(p,lang='fr'):
    for w in (1440,390):
        p.set_viewport_size(dict(width=w,height=900 if w==1440 else 844))
        day,target=('20','kyoto') if w==1440 else ('21','rio-de-janeiro')
        url=BASE+'?view=game&lang='+lang+'&challenge=mystery.2026-12-'+day+'&lite'
        p.goto(url)
        p.click('[data-lens="1"]')
        p.click('#case-walk')
        p.wait_for_selector('dialog#street[data-render=cinema] .cinema[data-at]')
        before=p.inner_text('.cn-title p')
        p.click('[data-st=guide]')
        assert before!=p.inner_text('.cn-title p')
        p.click('[data-stand="3"]')
        p.click('[data-st=zoom]')
        assert p.url==url
        assert not p.locator('#street [data-st=post], #street [data-st=window]').count()
        assert not any(name in p.inner_text('#street') for name in ['Kyoto','Higashiyama','Ipanema','Rio de Janeiro'])
        check(p)
        if w==1440:p.keyboard.press('Escape')
        else:p.click('[data-st=back]')
        p.wait_for_selector('dialog#street',state='detached')
        assert p.url==url
        p.click(f'[data-mystery="{target}"]')
        p.click('#case-more-foot')
        p.wait_for_selector('dialog#street[data-render=cinema] .cinema[data-at]')
        assert '_rwalk' in p.url and target not in p.url
        p.click('[data-st=back]')
        p.wait_for_selector('dialog#street',state='detached')
        p.go_back()
        p.click('#case-enter')
        p.wait_for_selector('[data-k=menu]' if target=='kyoto' else '#street .cinema[data-at]')
        q=parse_qs(urlparse(p.url).query)
        assert q['id']==[target] and q['scene']==['street']


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    all_editions=[]
    for lang,w,h in [('fr',1440,900),('fr',390,844),('es',320,640),('en',768,1000)]:
        print(lang,w)
        p=browser.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce',permissions=['clipboard-write','clipboard-read'])
        p.set_default_timeout(20000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('response',lambda r:errors.append((r.url,r.status)) if r.status>=400 else None)
        all_editions.append(solve(p,lang,w))
        p.close()
    p=browser.new_page(reduced_motion='reduce')
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append((r.url,r.status)) if r.status>=400 else None)
    streets(p)
    p.close()
    browser.close()
    assert all(v==all_editions[0] for v in all_editions)
    print('Distinct cities',len(set(e[0] for e in all_editions[0])))
    print('WCAG scans',len(scans),'errors',errors)
    assert not errors and not any(scans)
