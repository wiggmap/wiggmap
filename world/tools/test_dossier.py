"""Atlas and private 60-day simulation, served on localhost:3000."""
from pathlib import Path
from os import getenv
from shutil import which
from playwright.sync_api import sync_playwright

base = 'http://localhost:3000/world/'
errors = []

def range_to(page, selector, value):
    page.eval_on_selector(selector, '''(e,value)=>{
      e.value=value
      e.dispatchEvent(new Event('input',{bubbles:true}))
      e.dispatchEvent(new Event('change',{bubbles:true}))
    }''', value)

def check_page(page, name):
    assert page.evaluate('document.body.scrollWidth <= innerWidth'), name
    assert 'undefined' not in page.inner_text('#facts')
    if getenv('DOSSIER_SHOTS'):
        page.locator('#tabs').evaluate('e=>e.scrollIntoView()')
        page.screenshot(path='/tmp/doss'+name+'.jpg')
    if getenv('AXE_PATH'):
        issues = page.evaluate('''async()=> (await axe.run(document.querySelector('.atlas-spread'),
          {runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations
          .map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])''')
        if issues:
            print(name,issues)
            errors.append((name, issues))

def check_calculations(page):
    assert page.evaluate('''async()=>{
      const {simulate}=await import('./lib/arrival.js')
      const a={cash:250000,move:10000,deposit:90000,rent:75000,living:60000,income:210000,first:30}
      const b=simulate(a),c=simulate({...a,first:31})
      if(b.needed!==235000||b.minimum!==15000||b.lowDay!==30||b.balance!==300000||b.shortDay)return false
      if(c.needed!==312000||c.minimum!==-62000||c.shortDay!==31||c.balance!==90000)return false
      if(simulate({...a,rent:-1})||simulate({...a,first:61})||simulate({...a,living:null}))return false
      for(let f=1;f<=60;f++){
        const d=simulate({...a,first:f,living:71387})
        const sum=items=>items.reduce((x,k)=>x+k.expense,0)
        if(sum(d.days.slice(0,30))!==71387||sum(d.days.slice(30))!==71387)return false
        if(d.days.filter(v=>v.pay).length!==(f<=30?2:1)||d.days[f-1].pay!==210000)return false
        if(simulate({...a,first:f,living:71387,cash:d.needed}).minimum!==0)return false
      }
      return true
    }''')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for lang,w,h,place in [('fr',1440,900,'japan'), ('en',768,1000,'lisbon'), ('es',375,812,'kyoto')]:
        print(lang,w,place)
        p = browser.new_page(viewport=dict(width=w,height=h), reduced_motion='reduce')
        p.set_default_timeout(22000)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.goto(base+'?lang='+lang+'&view=place&lite&date=2028-02-29&id='+place)
        p.wait_for_selector('.landed')
        if getenv('AXE_PATH'):
            p.route(base+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=Path(getenv('AXE_PATH')).read_text()))
            p.add_script_tag(url=base+'axe-test.js')
        check_calculations(p)
        p.click('#to-atlas')
        p.click('.es-more>summary')
        p.locator('#leave-day').scroll_into_view_if_needed()
        p.wait_for_selector('#leave-value time')
        assert p.get_attribute('#leave-value time','datetime')=='2028-02-29'
        if place=='japan':
            p.select_option('#leave-city','tokyo')
            assert p.get_attribute('#atlas-day [data-live]','data-live')=='tokyo'
            assert p.is_visible('.local-guide[data-open=tokyo]')
        p.select_option('#leave-time','990')
        range_to(p,'#year-cursor',0)
        assert p.input_value('#leave-day')=='0'
        range_to(p,'#leave-day',172)
        assert p.input_value('#year-cursor')=='172'
        assert 'date=2028-06-21' in p.url
        assert p.locator('#leave-value strong').is_visible()
        assert p.locator('.city-row [data-light]').first.inner_text().startswith('≈ ')
        check_page(p,'here'+lang)
        p.click('#open-arrival')
        assert not p.is_visible('#bank')
        for k,v in dict(cash=2500,move=100,deposit=900,rent=750,living=600,income=2100).items():
            p.fill('[data-arrival='+k+']',str(v))
        assert p.is_visible('#bank')
        assert not p.is_visible('#arrival-msg .negative')
        p.press('#arrival-first','ArrowRight')
        assert p.is_visible('#arrival-msg .negative')
        assert '620' in p.inner_text('#arrival-msg')
        assert p.input_value('#arrival-probe')=='31'
        check_page(p,'bank'+lang)
        range_to(p,'#arrival-probe',60)
        assert '900' in p.inner_text('#payday')
        assert '2500' not in p.evaluate('JSON.stringify(localStorage)+JSON.stringify(sessionStorage)+location.href')
        p.click('[data-tab=cost]')
        p.wait_for_selector('.stat')
        p.click('[data-tab=read]')
        p.wait_for_selector("#excerpt:not(:empty)")
        p.click('[data-tab=data]')
        check_page(p,'data'+lang)
        p.click('[data-tab=move]')
        assert p.input_value('[data-arrival=cash]')=='2500'
        p.click('#arrival-reset')
        assert not p.is_visible('#bank')
        p.click('[data-tab=overview]')
        p.click('.es-more>summary')
        p.locator('#leave-day').scroll_into_view_if_needed()
        p.wait_for_selector('#leave-value time')
        p.select_option('#leave-time','990')
        if place=='kyoto':
            p.select_option('#local-topic','paper')
            p.click('#ask-here')
            p.wait_for_url('**/*view=community*')
            assert 'id=japan' in p.url and 'topic=paper' in p.url
        else:
            p.click('#live-evening')
            p.wait_for_selector('#day-now')
            assert '16:30' in p.inner_text('#day-now'), (p.url,p.inner_text('#day-now'))
        p.close()
    browser.close()
    assert not errors,errors
    print('Dossiers OK')
