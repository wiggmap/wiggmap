"""Last step of a day. No publication or server/account changes.

Run with a local pilot as for test_kyoto.py. This test injects an isolated
day result into the real in-app handoff, never a post or community member.
"""
from urllib.parse import urlparse, parse_qs

from test_kyoto import base, check, errors, which, sync_playwright


def trial(browser, lang, width, height, topic, ask, view, start):
    p=browser.new_page(viewport=dict(width=width,height=height), reduced_motion='reduce',
                       has_touch=width<=780, service_workers='block')
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(12000)
    hit=p.tap if width<=780 else p.click
    paths=[]
    calls=[]

    def fake(r):
        calls.append(r.request.post_data_json)
        if lang=='es':
            r.fulfill(status=503,body='{}')
        else:
            r.fulfill(json={'enabled':True,'me':None,'matches':[]})

    def enter(screen):
        p.evaluate("""([screen,topic])=>{
            const url=new URL(location.href)
            url.searchParams.set('id','kyoto')
            url.searchParams.set('via','kyoto-day')
            url.searchParams.set('view',screen)
            url.searchParams.set('topic',topic)
            history.pushState({within:true},'',url)
            dispatchEvent(new PopStateEvent('popstate'))
        }""",[screen,topic])

    def pick():
        hit('#kyoto-origin button')
        p.fill('#search','Berlin')
        hit('#results [data-open=berlin]')

    p.route('**/api/**',fake)
    p.goto(base+'?lang='+lang+'&lite')
    p.wait_for_selector('#planet[data-engine]')
    p.on('request',lambda r:paths.append(r.url))
    proposal={
        'fr':'En sortant du travail, quel bus évites-tu à Kyoto les jours de pluie ?',
        'en':'Which costs would you check first before renting a flat for a year in Kyoto?',
        'es':'¿En qué momento de la semana te gusta parar para tomar un té en Kioto?'
    }[lang]
    if lang=='es':
        p.evaluate("Object.defineProperty(window,'sessionStorage',{get:()=>{throw Error('disabled')}})")
    handoff="""async data=>(await import('./lib/kyoto-letter.js')).handoffKyoto(data)"""
    data=dict(question=proposal,origin=start,topic=topic)
    p.evaluate(handoff,data)
    enter(view)
    if view=='connect':
        assert start is None
        p.wait_for_selector('#kyoto-origin')
        assert not p.locator('#join').count()
        pick()
        p.wait_for_selector('#join')
        assert proposal in p.inner_text('.mirror-note p')
        hit('#back-hub')
    p.wait_for_selector('#kyoto-question')
    p.wait_for_selector('#feed .visitor')
    p.locator('.local-cover > img').evaluate('image=>image.decode()')
    assert proposal==p.input_value('#kyoto-question')
    assert not p.is_visible('#guest-compose')
    check(p,'letter-'+lang)
    edited='PRIVATE </textarea><img id="unsafefield"> '+proposal
    p.fill('#kyoto-question',edited)
    hit('#kyoto-more')
    assert p.is_visible('#phrase-language')
    hit('.air-letter:not(.kyoto-sheet) > button:first-child')
    assert p.input_value('#kyoto-question')==edited
    p.evaluate("Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true})")
    hit('#kyoto-copy')
    assert p.input_value('.kyoto-sheet .copy-manual')==edited
    if lang!='es':
        hit('#kyoto-review')
        assert p.input_value('#guest-compose textarea')==edited
    else:
        assert not p.is_visible('#kyoto-review')
    hit('#mirror-from')
    if not start and view!='connect':
        pick()
    p.wait_for_selector('#join')
    assert not p.is_visible('#route-example')
    assert 'berl' in p.inner_text('[data-stop="0"]').lower()
    assert p.input_value('[name=ask]')==ask
    assert p.is_disabled('#publish')
    assert edited in p.inner_text('.mirror-note p')
    assert not p.locator('#unsafefield').count()
    p.select_option('[name=ask]','work')
    assert edited not in p.inner_text('.mirror-note p')
    p.select_option('[name=ask]',ask)
    assert edited in p.inner_text('.mirror-note p')
    check(p,'mirror-day-'+lang)
    hit('#back-hub')
    p.wait_for_selector('#kyoto-question')
    assert p.input_value('#kyoto-question')==edited
    assert not p.locator('#unsafefield').count()
    assert 'PRIVATE' not in p.evaluate("JSON.stringify(localStorage)")
    assert 'berlin' not in p.url and 'PRIVATE' not in p.url
    assert not any('berlin' in path.lower() or 'PRIVATE' in path for path in paths),paths
    if lang!='es':
        p.reload()
        p.wait_for_selector('#kyoto-question')
        assert p.input_value('#kyoto-question')==edited
        assert 'berlin' not in p.evaluate("sessionStorage.getItem('wm:kyoto:letter:1')")
    hit('#kyoto-report')
    p.wait_for_url('**/*scene=today*')
    qs=parse_qs(urlparse(p.url).query)
    assert qs.get('view')==['place'] and qs.get('id')==['kyoto'] and not qs.get('topic'),qs
    p.evaluate(handoff,data)
    enter('community')
    p.wait_for_selector('#kyoto-question')
    assert p.input_value('#kyoto-question')==edited
    hit('#kyoto-erase')
    assert p.input_value('#kyoto-question')==''
    assert p.is_disabled('#kyoto-copy')
    if lang!='es':
        assert 'PRIVATE' not in p.evaluate("JSON.stringify(sessionStorage)")
    p.evaluate(handoff,data)
    p.evaluate("async ()=>(await import('./lib/kyoto-letter.js')).clearKyotoLetter()")
    enter('community')
    p.wait_for_selector('#mirror-from')
    assert not p.locator('#kyoto-question').count()
    assert all(c['op']=='read' and 'from' not in c and 'text' not in c for c in calls),calls
    p.close()


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-webgl'])
        for args in [('fr',390,844,'transport','transit','community','berlin'),
                     ('en',1366,800,'housing','home','connect',None),
                     ('es',320,640,'culture','social','community',None)]:
            trial(browser,*args)
        browser.close()
        assert not errors,errors
