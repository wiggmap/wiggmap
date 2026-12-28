"""From an idea to a private, reciprocal draft. No requests reach the pilot.

With WiggMap running locally: python -B world/tools/test_connect_compass.py
Optional WIGG_PORT / WIGG_AXE are shared with test_kyoto.
"""
from urllib.parse import urlparse, parse_qs

from test_kyoto import base, check, errors, which, sync_playwright


def trial(browser, lang, goal, w, h):
    p=browser.new_page(viewport=dict(width=w,height=h), reduced_motion='reduce',
                       has_touch=w<=780,service_workers='block')
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(12000)
    calls=[]

    def fake(r):
        calls.append(r.request.post_data_json)
        if lang=='fr':
            r.fulfill(status=503,body='{}')
        else:
            r.fulfill(json={'enabled':True,'me':None,'matches':[]})

    def pick(id):
        p.fill('#search',id)
        p.click(f'#results [data-open="{id}"]')

    def at(view,place):
        qs=parse_qs(urlparse(p.url).query)
        assert qs.get('view')==[view] and qs.get('id')==[place],qs

    p.route('**/api/**',fake)
    p.goto(base+'?view=community&lang='+lang)
    p.wait_for_selector('#find-place')
    check(p,'choose-'+lang)
    assert not calls,calls
    p.evaluate("value=>localStorage.setItem('wm:world:intention',JSON.stringify(value))",goal)
    if lang=='fr':
        p.click('#find-place')
        pick('kyoto')
    else:
        p.click('[data-pen=kyoto]')
    p.wait_for_selector('#mirror-from')
    at('community','kyoto')
    check(p,'city-'+lang)
    paths=[]
    p.on('request',lambda r:paths.append(r.url))
    p.click('#mirror-from')
    pick('berlin')
    p.wait_for_selector('#join')
    at('connect','kyoto')
    assert 'berlin' not in p.url and not p.is_visible('#route-example')
    assert all('berlin' not in url.lower() for url in paths),paths
    assert 'berl' in p.inner_text('[data-stop="0"]').lower()
    assert p.input_value('[name=ask]')=={'visit':'transit','move':'home','curious':'social'}[goal]
    check(p,'mirror-'+lang)
    assert p.is_disabled('#publish')
    if lang=='fr':
        assert not p.is_visible('#publish')
    else:
        p.check('#join input')
        assert p.is_enabled('#publish')
    draft=p.inner_text('.mirror-note p')
    p.select_option('[name=ask]','work')
    assert p.is_disabled('#publish') and p.inner_text('.mirror-note p')!=draft
    p.evaluate("Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true})")
    p.click('.mirror-note button')
    assert p.input_value('.mirror-note .copy-manual')==p.inner_text('.mirror-note p')
    p.click('[data-stop="0"]')
    pick('tokyo')
    assert 'tok' in p.inner_text('#route-copy').lower()
    p.click('#back-hub')
    p.wait_for_selector('#pen-trip')
    at('community','kyoto')
    p.click('#pen-trip')
    p.wait_for_selector('[data-rp=city]')
    at('reperage','kyoto')
    if goal=='visit':
        assert 'mode=holiday' in p.url
    p.goto(base+'?view=place&lang='+lang+'&id=lisbon')
    p.click('#head [data-nav=community]')
    p.wait_for_selector('#mirror-from')
    at('community','lisbon')
    assert all(c['op']=='read' and 'from' not in c for c in calls),calls
    assert 'berlin' not in p.evaluate("JSON.stringify(localStorage)").lower()
    p.close()


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-webgl'])
        for lang,goal,w,h in [('fr','visit',390,844),('en','move',1280,740),('es','curious',768,1024)]:
            trial(browser,lang,goal,w,h)
        browser.close()
        assert not errors,errors
