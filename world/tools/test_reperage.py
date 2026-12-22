"""Private scouting trips. Serve the repository and run as for test_kyoto.py."""
from test_kyoto import base, check, errors, page, sync_playwright, which


def visit(p, city, lang='fr', mode='move'):
    p.goto(base+'?view=reperage&id='+city+'&lang='+lang+'&mode='+mode)
    p.wait_for_selector('.rp-page h2')


def action(p, name):
    p.locator('[data-rp="'+name+'"]').first.click()


def mark(p, value):
    p.locator('[data-mark-choice="'+value+'"]').click()


def read(p, city):
    return p.evaluate("async id=>(await import('./lib/reperage.js')).readVisit(id)", city)


def journey(browser):
    for w,h,lang,city in [(1366,768,'fr','kyoto'),(375,812,'es','paris'),(667,375,'en','new-york')]:
        p=page(browser,w,h)
        visit(p,city,lang,'holiday')
        assert p.locator('[data-mode-choice=holiday]').get_attribute('aria-pressed')=='true'
        assert read(p,city) is None
        check(p,'rp-'+lang+'-start')
        if p.locator('#rp-month').count():
            p.locator('.rp-proof summary').first.click()
            p.select_option('#rp-month','3')
            assert '°C' in p.inner_text('.rp-proof output')
        p.click('[data-priority=cost]')
        action(p,'begin')
        assert p.locator('[data-rp=advance]').is_disabled()
        p.click('.rp-context summary')
        p.fill('#rp-tickets','14')
        if city=='new-york':
            assert '$35.00' in p.inner_text('.rp-fare output')
        check(p,'rp-'+lang+'-fare')
        mark(p,'unknown')
        note='<img src=x id="untrusted-note" onerror="alert(1)"> & \n “Mi casa”'
        p.fill('#rp-note',note)
        p.reload()
        assert p.input_value('#rp-note')==note
        assert read(p,city)['done']==1
        assert p.locator('#rp-tickets').input_value()=='14'
        action(p,'advance')
        assert p.locator('[data-rp=advance]').is_disabled()
        action(p,'back')
        assert p.input_value('#rp-note')==note
        action(p,'advance')
        mark(p,'no')
        action(p,'advance')
        mark(p,'yes')
        action(p,'advance')
        assert not p.locator('#untrusted-note').count()
        assert note in p.locator('[data-rp-step="0"]').text_content()
        assert read(p,city)['done']==3
        assert p.locator('[data-rp=reader]').count()
        check(p,'rp-'+lang+'-results')
        p.click('[data-rp-step="1"]')
        mark(p,'yes')
        action(p,'advance')
        assert p.locator('[data-rp=compare]').count()
        action(p,'clear')
        action(p,'cancel')
        assert read(p,city)['done']==3
        action(p,'clear')
        action(p,'erase')
        assert read(p,city) is None
        p.close()
    p=page(browser,320,580)
    visit(p,'porto')
    action(p,'begin')
    mark(p,'yes')
    action(p,'advance')
    check(p,'rp-map')
    action(p,'city')
    p.fill('#search','Kyoto')
    p.locator('#results .result').first.click()
    p.wait_for_selector('.rp-plan')
    action(p,'begin')
    ids=p.evaluate("async ()=>(await import('./lib/reperage.js')).visits()")
    assert ids==['kyoto','porto']
    visit(p,'porto','es','holiday')
    saved=read(p,'porto')
    assert saved['mode']=='move' and saved['step']==1
    p.close()
    # Smoke-test every catalogue city in the same private context, including
    # geographies for which neither a nearby weather station nor a tour exists.
    p=page(browser,360,760)
    visit(p,'kyoto')
    count=p.evaluate("""async () => {
        const {cities}=await import('./lib/catalog.js')
        const {reperage,readVisit}=await import('./lib/reperage.js')
        const stage=document.querySelector('#stage')
        for (const p of cities) {
            reperage({stage,p})
            stage.querySelector('[data-rp=begin]').click()
            for(let i=0;i<3;i++){
                stage.querySelector('[data-mark-choice=yes]').click()
                stage.querySelector('[data-rp=advance]').click()
            }
            if(readVisit(p.id)?.done!==3 || !stage.querySelector('[data-rp=country]') ||
               /undefined|NaN/.test(stage.textContent)) throw Error('Trip failed for '+p.id)
        }
        return cities.length
    }""")
    print(count,'cities completed')
    p.close()
    assert not errors,errors


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-webgl'])
        journey(browser)
        browser.close()
