"""One click on the real atlas, three mobile framing tracks, one in-place film switch."""
from test_voyage import base, errors, page, playing, shot, sync_playwright, which

def launch(browser,city,w,h,lang,selector):
    p=page(browser,w,h)
    click=p.tap if w<800 else p.click
    key=city+str(w)
    p.goto(base+'?view=globe&id='+city+'&lang='+lang)
    p.wait_for_selector('#planet[data-engine]')
    p.wait_for_timeout(1100)
    assert p.locator('.mapfoot .film-link').get_attribute('data-id')==city
    assert p.evaluate("""()=>{const r=s=>document.querySelector(s).getBoundingClientRect()
        return r('.atlas-browse').bottom<=r('.mapfoot .film-link').top+1}""")
    shot(p,key+'-base')
    click(selector)
    p.wait_for_selector('#voyage video',state='attached')
    assert 'via=globe' in p.url and 'id='+city in p.url
    playing(p,.22)
    shot(p,key+'-match')
    playing(p,5.7)
    shot(p,key+'-5.9')
    assert p.locator('.vy-signature').evaluate("e=>+getComputedStyle(e).opacity>.65")
    v=p.locator('video')
    assert v.evaluate("v=>v.muted&&!v.paused")
    for at in ((9.5,12.4,15.2,17.9,21,23.5,26,28.7,29.4) if city=='bangkok' else (10.55,14.95,17.4)):
        v.evaluate("""(v,t)=>new Promise(resolve=>{
            v.addEventListener('seeked',()=>v.requestVideoFrameCallback(()=>resolve(true)),{once:true})
            v.currentTime=t
        })""",at)
        shot(p,key+'-'+str(at))
    p.wait_for_selector('.vy-end')
    p.wait_for_timeout(650)
    shot(p,key+'-exit')
    other='lisbon' if city=='kyoto' else 'kyoto'
    click('#vy-audio')
    click('[data-reel='+other+']')
    playing(p,.15)
    assert v.evaluate("el=>el.currentSrc").split('?')[0].endswith('/'+other+'.mp4')
    assert v.evaluate("el=>!el.muted")
    click('#vy-skip')
    click('.vy-guide')
    p.wait_for_selector('body[data-view=place]')
    assert 'id='+other in p.url and p.locator('video').count()==0
    p.close()
    print('OK',city,lang,w,selector,flush=True)

def direct(browser):
    p=page(browser,1280,720)
    p.goto(base+'?view=voyage&id=kyoto&lang=fr&via=play')
    playing(p,.33)
    p.click('#vy-audio')
    assert p.locator('video').evaluate('v=>!v.muted')
    p.click('#vy-skip')
    p.wait_for_selector('.vy-end')
    p.goto(base+'?view=voyage&id=lisbon&lang=fr&via=play&lite')
    p.wait_for_selector('#vy-start')
    assert not p.locator('video').get_attribute('src')
    p.close()
    print('Direct link, opt-in and lite mode OK')

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-webgl'])
    for row in [('kyoto',1366,800,'fr','#pins [data-open=kyoto]'),('kyoto',390,844,'fr','#pins [data-open=kyoto]'),
                ('bangkok',390,844,'en','.atlas-copy h1 button'),('lisbon',360,740,'es','.mapfoot .film-link')]:
        launch(b,*row)
    direct(b)
    b.close()
assert not errors,errors
