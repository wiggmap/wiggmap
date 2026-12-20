"""Play the cinematic routes and documentary archives on localhost:3000.

Run with an optional local axe-core script. WIGG_SHOTS selects the screenshot directory.
"""
import os
import sys
from pathlib import Path
from shutil import which
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

base='http://localhost:3000/world/'
axe=Path(sys.argv[1]).read_text() if len(sys.argv)>1 else None
photos=os.getenv('WIGG_SHOTS')
if photos:Path(photos).mkdir(exist_ok=True,parents=True)
errors=[]

def check(p,name):
    p.wait_for_function("()=>!document.documentElement.hasAttribute('data-cut')")
    if p.is_visible('#modal'):
        # Wait for the opacity transition of the actual dialog before evaluating contrast.
        p.eval_on_selector('#modal','''el=>Promise.allSettled(el.getAnimations({subtree:true})
          .filter(a=>Number.isFinite(a.effect.getTiming().iterations)).map(a=>a.finished))''')
    if p.locator('.cn-scape').count():
        p.wait_for_selector('.cn-scape img:only-child',state='attached')
    assert 'undefined' not in p.inner_text('body')
    assert p.evaluate("""document.body.scrollWidth <= innerWidth &&
        [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)"""),name
    if photos:
        p.screenshot(path=str(Path(photos)/('walk-'+name+'.jpg')), quality=90)
    if axe:
        if not p.evaluate('!!window.axe'):
            p.add_script_tag(url=base+'axe-test.js')
        violations=p.evaluate("""async()=> (await axe.run(document,{
            runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
        })).violations.map(v=>[v.id,v.nodes.map(n=>[n.target[0],n.failureSummary]).slice(0,5)])""")
        if violations:errors.append((name,violations))
    print(name,errors,flush=True)

def page(browser,w,h,mode):
    p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<600,reduced_motion=mode)
    p.set_default_timeout(18000)
    p.on('response',lambda r: errors.append((r.status,r.url)) if r.status>=400 else None)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('request',lambda r: errors.append(r.url) if r.url.startswith('http') and urlparse(r.url)[:2]!=urlparse(base)[:2] else None)
    if axe:p.route(base+'axe-test.js',lambda r:r.fulfill(content_type='application/javascript',body=axe))
    return p

def scene(p,key):
    p.wait_for_selector('#street[data-render=cinema] .cinema[data-at="'+key+'"]:not([aria-busy])')
    frame=p.locator('.cn-scape img').last
    assert frame.evaluate("img=>img.complete && img.naturalWidth>=1200 && img.alt.length>12")
    assert frame.get_attribute('src').endswith('-'+key+'.webp')

def verify_link(p,selector):
    p.context.grant_permissions(['clipboard-read','clipboard-write'])
    p.click(selector)
    p.wait_for_function('async()=>await navigator.clipboard.readText()===location.href')
    link=p.evaluate('navigator.clipboard.readText()')
    url=urlparse(link)
    assert not url.fragment
    query=parse_qs(url.query)
    assert query['stand']==['0'] and 'light' not in query
    assert ('doc' in query)==('doc-action' in selector)
    return link

def archive(p,city):
    key='yasaka' if city=='kyoto' else 'ipanema'
    p.click('[data-st=real]')
    p.wait_for_selector('.cn-doc[open]')
    p.click('[data-document='+key+']')
    p.locator('.cn-original').evaluate('img=>img.decode()')
    assert p.locator('.cn-credits a').count()==2
    assert p.get_attribute('[data-document='+key+']','aria-pressed')=='true'
    assert p.get_attribute('.cn-original','alt')
    assert p.eval_on_selector_all('.cn-credits a',"""links=>links.every(a=>a.protocol==='https:'&&
      a.relList.contains('noopener')&&a.relList.contains('noreferrer')&&a.target==='_blank')""")
    p.click('[data-doc-action=pair]')
    p.locator('.cn-pair input').press('Home')
    assert p.eval_on_selector('.cn-pair',"el=>el.style.getPropertyValue('--divide')")== '0%'
    p.locator('.cn-pair input').press('ArrowRight')
    assert '99%' in p.get_attribute('.cn-pair input','aria-valuetext')
    p.fill('.cn-pair input','52')
    assert '48%' in p.get_attribute('.cn-pair input','aria-valuetext')
    assert 'stand=0' in p.url and 'doc='+key in p.url
    check(p,city+'-pair')
    if city=='kyoto':
        p.click('[data-document=katsura]')
        sphere=p.locator('.cn-screen canvas[data-ready=true]')
        sphere.wait_for()
        assert not p.locator('.cn-pair').count()
        # Verify changing pixels, not just clicks or CSS movement.
        pixels="""canvas=>{const x=canvas.width>>1,y=canvas.height>>1
          return Array.from(canvas.getContext('2d').getImageData(x,y,10,10).data).join(',')}"""
        before=sphere.evaluate(pixels)
        sphere.press('ArrowRight')
        p.wait_for_function("before=>("+pixels+")(document.querySelector('.cn-screen canvas'))!==before",arg=before)
        p.click('[data-doc-action=zoom]')
        p.wait_for_selector('.cn-doc.is-full')
        p.keyboard.press('Escape')
        p.wait_for_selector('.cn-doc:not(.is-full)')
        check(p,'kyoto-360')
        link=verify_link(p,'[data-doc-action=link]')
        p.click('[data-doc-action=close]')
        assert 'doc=' not in p.url and 'doc=katsura' in link
        p.goto(link)
        p.wait_for_selector('.cn-screen canvas[data-ready=true]')
    # Every film must decode and advance. Closing a clip releases the prior source.
    films=['kamogawa','nishiki','sagano','fushimi','sanjo'] if city=='kyoto' else ['arpoador']
    for i,film in enumerate(films):
        p.click('[data-document='+film+']')
        video=p.locator('.cn-screen video')
        assert video.evaluate("el=>el.paused && el.controls && el.muted && el.preload==='none'")
        video.evaluate("el=>el.play()")
        p.wait_for_function("()=>document.querySelector('.cn-screen video').currentTime>0.1")
        assert video.evaluate("el=>el.videoWidth>0 && el.duration>0")
        video.evaluate("el=>el.pause()")
        if i==0:check(p,city+'-movie')
        previous=video.element_handle()
        p.click('[data-document='+key+']')
        assert previous.evaluate("el=>el.paused && !el.hasAttribute('src') && !el.isConnected")
    if city=='kyoto':
        for photo in ['gion','togetsu']:
            p.click('[data-document='+photo+']')
            p.locator('.cn-original').evaluate('img=>img.decode()')
            assert p.get_attribute('.cn-original','alt')
    p.keyboard.press('Escape')
    p.wait_for_selector('.cn-doc',state='detached')
    assert 'doc=' not in p.url and p.evaluate("document.activeElement.dataset.st==='real'")

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    for lang,w,h,city,stops in [
        ('fr',1160,750,'kyoto',['lane','tea','market','river','night','home']),
        ('es',390,844,'rio-de-janeiro',['beach','street','night','home'])]:
        p=page(browser,w,h,'no-preference')
        url=base+'?lang='+lang+'&view=place&id='+city+'&scene=street'
        p.goto(url+'&light=3#shot=old')
        scene(p,stops[0])
        assert not p.evaluate("performance.getEntriesByType('resource').some(r=>r.name.includes('/media/documentary/'))")
        assert p.locator('[data-stand]').count()==len(stops)
        check(p,city)
        if w>600:verify_link(p,'[data-st=post]')
        assert 'light=' not in p.url and not urlparse(p.url).fragment
        image=p.locator('.cn-scape img').last
        width=image.bounding_box()['width']
        p.keyboard.press('ArrowUp')
        assert image.bounding_box()['width']>width
        p.click('[data-st=clean]')
        assert p.is_hidden('.cn-foot')
        old=image.get_attribute('style')
        p.mouse.move(w*.48,h*.38)
        p.mouse.down()
        p.mouse.move(w*.36,h*.34,steps=4)
        p.mouse.up()
        p.wait_for_function("old=>document.querySelector('.cn-scape img:last-child').getAttribute('style')!==old",arg=old)
        p.keyboard.press('Escape')
        p.click('[data-st=wide]')
        assert image.bounding_box()['width']<=w+.1 and image.bounding_box()['height']<=h+.1
        p.click('[data-st=wide]')
        p.keyboard.press('ArrowLeft')
        scene(p,stops[-1])
        p.keyboard.press('ArrowRight')
        scene(p,stops[0])
        archive(p,city)
        p.click('[data-point='+stops[1]+']')
        scene(p,stops[1])
        for i,key in enumerate(stops[2:],2):
            el=p.locator(f'[data-stand="{i}"]')
            el.tap() if w<600 else el.click()
            scene(p,key)
            assert el.get_attribute('aria-pressed')=='true' and 'stand='+str(i) in p.url
        check(p,city+'-home')
        p.click('[data-st=help]')
        p.wait_for_selector('#modal[open] p')
        p.keyboard.press('Escape')
        p.click('[data-st=window]')
        href=p.locator('.cw-main').get_attribute('href')
        assert href.startswith('https://'+('global.kyoto.travel/' if city=='kyoto' else 'www.earthcam.com/'))
        p.keyboard.press('Escape')
        p.click('[data-st=guide]')
        p.wait_for_selector('#modal[open] .lane-note')
        check(p,city+'-guide')
        p.click('[data-leaf=culture]')
        p.click('.lane-fold summary')
        assert p.is_visible('.lane-fold p')
        p.click('[data-leaf=home]')
        p.click('#lane-ask')
        p.wait_for_selector('#auth')
        assert 'topic=tuesday' in p.url and 'id='+city in p.url
        p.close()
    p=page(browser,320,660,'reduce')
    p.route('**/cinema/kyoto-lane.webp',lambda route:route.abort(),times=1)
    p.goto(base+'?lang=en&lite&view=place&id=kyoto&scene=street')
    retry=p.locator('.cn-retry')
    retry.wait_for()
    if photos:p.screenshot(path=str(Path(photos)/'walk-retry.jpg'), quality=90)
    print('Retry button',retry.bounding_box(),flush=True)
    retry.click()
    scene(p,'lane')
    check(p,'lite')
    p.click('[data-st=day]')
    p.wait_for_selector('#lived[data-step="0"] .ld-film img')
    check(p,'lite-day')
    p.click('.ld-budget')
    p.wait_for_selector('#trial')
    assert 'scene=calculator' in p.url
    browser.close()
assert not errors,errors
print('Street, sharing, film, 360°, recovery, guide and day passed')
