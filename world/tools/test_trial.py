"""Trial day. A portrait, four separate questions and a private field sheet."""
from os import getenv
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

base = 'http://localhost:3000/world/'
errors = []

def check(page, width, name):
    assert page.evaluate('document.body.scrollWidth') <= width
    assert 'undefined' not in page.inner_text('#trial')
    assert not page.evaluate("document.querySelector('#trial').innerHTML.includes('undefined')")
    if getenv('TRIAL_SHOTS'):
        page.screenshot(path='/tmp/trial-'+name+'.jpg',quality=92)
    if getenv('AXE_PATH'):
        issues = page.evaluate('''async()=> (await axe.run(document.querySelector('#trial'),
          {runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations
          .map(i=>[i.id,i.nodes.map(n=>[n.target[0],n.failureSummary]).slice(0,4)])''')
        if issues:
            print(name,issues)
            errors.append((name, issues))

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    for lang,w,h,place in [('fr',1440,900,'japan'), ('es',375,812,'iceland'), ('en',768,1024,'lisbon')]:
        print(place,w)
        p=browser.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce')
        p.set_default_timeout(28000)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.goto(base+'?lang='+lang+'&view=place&lite&date=2028-04-04&id='+place)
        p.click('#to-trial')
        p.wait_for_selector('#trial')
        if place!='iceland':
            p.wait_for_selector('#trial canvas[data-ready]')
        if getenv('AXE_PATH'):
            p.route(base+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=Path(getenv('AXE_PATH')).read_text()))
            p.add_script_tag(url=base+'axe-test.js')
        assert p.evaluate('''async()=>{
            const {estimateTrial,lightTrial,nextWalk}=await import('./lib/trial-model.js')
            const {db}=await import('./lib/catalog.js')
            const {localMinute}=await import('./lib/rhythm.js')
            const d={journey:24,rides:4,rent:1100,deposit:600,basket:92.5,fare:3.25,hour:1080,outside:45}
            const a=estimateTrial(d)
            if(a.travel!==5571||a.food!==39643||a.first!==170000||a.subtotal!==155214||a.weekly!==192)return false
            if(estimateTrial({...d,fare:''}).subtotal!==null||estimateTrial({...d,deposit:-1}).first!==null)return false
            if(estimateTrial({rides:0}).travel!==0||estimateTrial({}).food!==null)return false
            if(lightTrial(db.iceland,'2028-06-21',d)!==null)return false
            if(lightTrial(db.kyoto,'2028-12-21',d).free!==0||!lightTrial(db.kyoto,'2028-06-21',d).fits)return false
            const found=nextWalk(db.kyoto,'2028-01-01',d)
            if(!found||!lightTrial(db.kyoto,found,d).fits)return false
            if(nextWalk(db.kyoto,'2039-12-31',d)!==null)return false
            for(const date of ['2028-02-29','2028-03-26','2028-10-29']){
              const r=lightTrial(db.paris,date,d)
              if(localMinute(r.home,db.paris.zone)%1440!==1104)return false
            }
            return true
        }''')
        check(p,w,lang+'-morning')
        for k,v in [('journey','24'),('rides','4'),('fare','3.25')]:
            p.fill('[data-trial='+k+']',v)
        assert '3 h 12' in p.inner_text('#trial-result')
        p.click('#trial-next')
        p.fill('[data-trial=rent]','1100')
        p.fill('[data-trial=deposit]','600')
        p.click('#trial-next')
        p.fill('[data-trial=basket]','92.5')
        p.click('#trial-next')
        if place=='japan':
            p.fill('#trial-date','2028-01-01')
            p.press('#trial-date','Tab')
            p.click('#trial-find-date')
            p.click('#trial-find-date')
            assert p.input_value('#trial-date')>'2028-01-01'
            assert not p.locator('#trial-find-date').count()
        p.fill('#trial-date','2028-06-21')
        p.press('#trial-date','Tab')
        if place!='iceland':
            p.select_option('[data-trial=hour]','1050')
            assert '17:54' in p.inner_text('#trial-result')
        else:
            assert not p.locator('[data-trial=hour]').count()
        check(p,w,lang+'-evening')
        p.click('#trial-next')
        text='private-entry-<b>007</b>'
        p.fill('#trial-note',text)
        with p.expect_download() as downloaded:
            p.click('#trial-export')
        with TemporaryDirectory() as tmp:
            file=Path(tmp)/'trial.txt'
            downloaded.value.save_as(file)
            data=file.read_text()
            assert '2028-06-21' in data and text in data
        assert 'private-entry' not in p.evaluate('location.href+JSON.stringify(localStorage)+JSON.stringify(sessionStorage)')
        check(p,w,lang+'-summary')
        p.click('#trial-link')
        p.wait_for_selector('#trial-lease')
        assert p.input_value('[data-arrival=rent]')==''
        p.click('#trial-lease')
        assert p.input_value('[data-arrival=rent]')=='1100' and p.input_value('[data-arrival=deposit]')=='600'
        p.go_back()
        p.wait_for_selector('#trial-note')
        assert p.input_value('#trial-note')==text
        p.click('#clear-trial')
        p.click('#clear-trial')
        assert p.input_value('[data-trial=journey]')==''
        if place=='japan':
            p.select_option('#trial-city','tokyo')
            p.wait_for_url('**/*id=tokyo*')
            p.wait_for_selector('#trial canvas[data-ready]')
            p.click('#trial-link')
            p.wait_for_url('**/*view=community*')
            assert 'topic=transport' in p.url and 'id=tokyo' in p.url
        p.close()
    browser.close()
    assert not errors,errors
    print('Trial day OK')
