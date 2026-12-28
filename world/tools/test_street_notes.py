"""Two districts and three languages. Use localhost:3000 and optional AXE_PATH.
The isolated modal uses the same popup contract as app.js without a WebGL dependency.
"""
from pathlib import Path
from os import getenv
from shutil import which
from playwright.sync_api import sync_playwright

base='http://localhost:3000/world/'
errors=[]
def inspect(p,suffix):
    assert p.evaluate("modal=>modal.scrollWidth<=modal.clientWidth+1",p.query_selector('#modal')),suffix
    assert 'undefined' not in p.inner_html('#modal')
    if getenv('LANE_SHOTS'):
        p.screenshot(path='/tmp/notes-'+suffix+'.jpg',quality=92)
    if getenv('AXE_PATH'):
        issues=p.evaluate('''async()=> (await axe.run(document.querySelector('#modal'),
            {runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations
            .map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])''')
        if issues:
            print(suffix,issues)
            errors.append((suffix,issues))

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    for lang,w,h in [('fr',1440,900),('es',375,812),('en',768,1024)]:
        print(lang,w)
        p=browser.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce')
        p.set_default_timeout(22000)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.goto(base+'?lang='+lang+'&view=place&lite&id=kyoto')
        p.wait_for_selector('.landed')
        if getenv('AXE_PATH'):
            p.route(base+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=Path(getenv('AXE_PATH')).read_text()))
            p.add_script_tag(url=base+'axe-test.js')
        assert p.evaluate('''async()=>{
          const {visits,calendar}=await import('./lib/street-calendar.js')
          const {db}=await import('./lib/catalog.js')
          const pair=visits(db.kyoto,'2028-02-29',10),other=visits(db['rio-de-janeiro'],'2028-02-29',10)
          if(pair[1].day!=='2028-03-05'||pair[0].at!==Date.parse('2028-02-29T01:00Z')||
             other[0].at!==Date.parse('2028-02-29T13:00Z')||visits(db.kyoto,'2028-02-28',10).length)return false
          const text=calendar(db.kyoto,pair,'京都','é'.repeat(100))
          return text.split('\\r\\n').every(row=>new TextEncoder().encode(row).length<=75)
        }''')
        for place in ['kyoto','rio-de-janeiro']:
            p.evaluate('''async city=>{
              const {streetNotes}=await import('./lib/street-notes.js')
              const {$,db,esc,button,names}=await import('./lib/catalog.js')
              const modal=$('#modal')
              const popup=(title,html)=>{
                modal.innerHTML='<div class="spread"><h2 id="modal-title">'+esc(title)+'</h2>'+button('close','x',names.close)+'</div>'+html
                if(!modal.open)modal.showModal()
                modal.scrollTop=0
              }
              window.calls=[]
              streetNotes(db[city],'home',{popup,go:(...args)=>window.calls.push(args)})
            }''',place)
            prefix=lang+'-'+place
            inspect(p,prefix+'-home')
            p.click('#lane-tool summary')
            p.select_option('#lane-hour','15')
            p.select_option('#lane-week',index=1)
            day=p.input_value('#lane-week')
            with p.expect_download() as downloaded:
                p.click('.lane-calendar')
            text=downloaded.value.path().read_text()
            assert text.count('BEGIN:VEVENT')==2 and 'ATTENDEE' not in text and 'VALARM' not in text
            p.click('#lane-trial')
            assert p.evaluate('calls.at(-1)')==['place',place,False,dict(scene='trial',date=day)]
            p.click('#lane-ask')
            assert p.evaluate('calls.at(-1)')==['community',place,False,dict(topic='tuesday')]
            p.click('.lane-note .mark')
            assert p.get_attribute('.lane-note .mark','aria-pressed')=='true'
            assert p.evaluate("id=>JSON.parse(localStorage['wm:world:saved']).includes(id)",place)
            p.click('[data-leaf=culture]')
            p.click('#lane-tool summary')
            inspect(p,prefix+'-culture')
            p.click('#lane-trial')
            assert p.evaluate('calls.at(-1)')==['reader','',False,dict(story=place)]
            p.click('[data-leaf=transit]')
            p.click('[data-ride="1"]')
            assert p.get_attribute('[data-ride="1"]','aria-pressed')=='true'
            inspect(p,prefix+'-transit')
            p.click('#lane-ask')
            assert p.evaluate('calls.at(-1)')==['community',place,False,dict(topic='transport')]
            p.click('.lane-refs summary')
            assert p.locator('.lane-refs a[href^="https://"]').count()==2
            p.click('.lane-note .mark')
            assert p.get_attribute('.lane-note .mark','aria-pressed')=='false'
            p.keyboard.press('Escape')
        p.goto(base+'?lang='+lang+'&view=reader&lite&story=rio-de-janeiro')
        p.wait_for_selector('#check-rio-transit')
        assert p.locator('#check-rio-transit a').count()==2
        assert p.locator('#reader-walk').is_visible()
        p.click('#chapter .erratum')
        assert p.evaluate("document.activeElement.id==='check-rio-transit'")
        p.close()
    browser.close()
    assert not errors,errors
    print('Street notes OK')
