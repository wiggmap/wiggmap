"""Premiers pas. Real Chromium playback on a private pilot, no external traffic.
WIGG_PORT=3000 python3 world/tools/test_voyage.py [--full]
Optional WIGG_SHOTS directory and WIGG_AXE axe-core JS file.
"""
import os
import sys
import time
from pathlib import Path
from shutil import which
from urllib.request import urlopen, Request
from urllib.error import HTTPError

from playwright.sync_api import sync_playwright

base='http://127.0.0.1:'+os.getenv('WIGG_PORT','3000')+'/world/'
errors=[]
shots=os.getenv('WIGG_SHOTS')
axe=os.getenv('WIGG_AXE')
full='--full' in sys.argv

def shot(p,key):
    if shots:
        p.screenshot(path=str(Path(shots)/(key+'.jpg')),quality=82)
    if axe:
        if not p.evaluate('!!window.axe'):
            p.route(base+'axe-test.js',lambda r:r.fulfill(content_type='application/javascript',path=axe))
            p.add_script_tag(url=base+'axe-test.js')
        result=p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}))
          .violations.map(v=>[v.id,v.nodes.slice(0,4).map(n=>n.target)])""")
        if result:errors.append((key,result))
    assert p.evaluate('document.body.scrollWidth <= innerWidth')
    assert 'undefined' not in p.locator('body').inner_text()

def playing(p,seconds,timeout=12):
    until=time.monotonic()+timeout
    video=p.locator('video')
    while time.monotonic()<until:
        if video.evaluate('v=>v.currentTime')>seconds:return
        p.wait_for_timeout(70)
    raise AssertionError(p.locator('#voyage').inner_text())

def serve(city):
    url=base+'media/voyages/'+city+'.mp4'
    with urlopen(Request(url,method='HEAD')) as r:
        assert r.status==200 and r.headers['Content-Type']=='video/mp4'
        size=int(r.headers['Content-Length'])
    for header,n in [('0-4095',4096),('-9',9),(str(size-3)+'-',3)]:
        with urlopen(Request(url,headers={'Range':'bytes='+header})) as r:
            assert r.status==206 and len(r.read())==n and str(size)==r.headers['Content-Range'].split('/')[-1]
    try:
        urlopen(Request(url,headers={'Range':f'bytes={size}-'}))
        raise AssertionError('Expected unsatisfiable range')
    except HTTPError as err:
        assert err.code==416

def page(b,w,h,reduced=False):
    p=b.new_page(viewport=dict(width=w,height=h),has_touch=w<800,reduced_motion='reduce' if reduced else 'no-preference')
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response',lambda r: errors.append((r.url,r.status)) if r.status>=400 else None)
    p.set_default_timeout(12000)
    return p

def run(b,city,w,h,lang):
    serve(city)
    p=page(b,w,h)
    hit=p.tap if w<800 else p.click
    key=city+'-'+lang
    films=[]
    p.on('request',lambda r:films.append(r.url) if '.mp4' in r.url else None)
    p.goto(base+'?view=voyage&lang='+lang+'&id='+city)
    p.wait_for_selector('#planet[data-engine]')
    p.wait_for_timeout(400)
    assert len(p.locator('.vy-strip button').all())==3
    shot(p,key+'-ready')
    hit('#vy-info')
    assert p.locator('dialog[open] .vy-notes a').count()>=8
    p.keyboard.press('Escape')
    assert not films
    hit('#vy-audio')
    assert p.locator('#vy-audio').get_attribute('aria-pressed')=='true'
    hit('#vy-start')
    p.wait_for_timeout(710)
    hit('#vy-switch')
    p.wait_for_selector('#vy-continue')
    hit('#vy-continue')
    if shots:
        p.wait_for_timeout(1640)
        p.screenshot(path=str(Path(shots)/(key+'-descent.jpg')),quality=82)
    playing(p,5.75)
    shot(p,key+'-title')
    hit('#vy-switch')
    elapsed=p.locator('video').evaluate('v=>v.currentTime')
    p.wait_for_timeout(340)
    assert p.locator('video').evaluate('v=>v.paused && v.currentTime')==elapsed
    hit('#vy-fit')
    assert p.locator('video').evaluate("v=>getComputedStyle(v).objectFit")=='contain'
    hit('#vy-fit')
    hit('#vy-continue')
    if not full:p.locator('video').evaluate('v=>v.playbackRate=8')
    else:
        playing(p,14.1,30)
        if shots:p.screenshot(path=str(Path(shots)/(key+'-human.jpg')),quality=82)
    p.wait_for_selector('.vy-end',timeout=25000)
    p.wait_for_timeout(750)
    shot(p,key+'-end')
    print(key,'ended',p.locator('video').evaluate("""v=>{const q=v.getVideoPlaybackQuality()
      return [v.duration,q.totalVideoFrames,q.droppedVideoFrames]}"""),flush=True)
    assert p.locator('video').evaluate('v=>v.ended&&v.videoWidth===1280&&v.videoHeight===720')
    assert films and all(r.split('?')[0].endswith('/'+city+'.mp4') for r in films)
    assert p.locator('video').evaluate('(v,seconds)=>Math.abs(v.duration-seconds)<.03&&!v.muted',30 if city=='bangkok' else 18)
    hit('#vy-replay')
    p.wait_for_selector('[data-phase=orbit]')
    hit('#vy-skip')
    hit('.vy-end .cta')
    p.wait_for_selector('#street' if city=='kyoto' else 'body[data-view=reperage]')
    assert 'id='+city in p.url and ('scene=today' in p.url if city=='kyoto' else 'view=reperage' in p.url)
    assert p.locator('video').count()==0 and not p.locator('#planet').evaluate('e=>e.inert')
    p.close()

def reduced(b):
    p=page(b,390,844,True)
    p.goto(base+'?lang=fr')
    p.wait_for_selector('.ky-shortcut .film-link')
    shot(p,'home-voyage')
    p.tap('.ky-shortcut .film-link')
    p.wait_for_selector('#vy-start')
    for city in ('lisbon','bangkok','kyoto'):
        p.tap('[data-reel='+city+']')
        p.wait_for_selector('[data-reel='+city+'][aria-current]')
    p.tap('#vy-start')
    playing(p,4.7,4)
    p.set_viewport_size(dict(width=844,height=390))
    p.tap('#vy-skip')
    p.wait_for_timeout(300)
    shot(p,'land-end')
    p.tap('.vy-guide')
    p.wait_for_selector('#vista .film-link')
    shot(p,'vista-link')
    p.tap('#vista .film-link')
    p.wait_for_selector('#vy-start')
    p.goto(base+'?view=globe&id=bangkok&lang=es')
    p.tap('.mapfoot .film-link')
    p.wait_for_selector('[data-reel=bangkok][aria-current]')
    p.route('**/bangkok.mp4*',lambda r:r.abort())
    p.tap('#vy-start')
    p.wait_for_selector('#voyage[data-phase=error]')
    p.unroute('**/bangkok.mp4*')
    p.tap('#vy-continue')
    playing(p,4.7,4)
    p.tap('#voyage [data-action=exit]')
    p.wait_for_selector('body[data-view=globe]')
    assert not p.locator('#planet').evaluate('e=>e.inert')
    p.close()
    print('Reduced motion, entry, rotation, retry and cleanup OK',flush=True)

if __name__=='__main__':
    start=time.monotonic()
    with sync_playwright() as pw:
        for mode,cases in [('--enable-unsafe-swiftshader',[('kyoto',1366,800,'fr'),('bangkok',390,844,'en')]),
                           ('--disable-webgl',[('lisbon',360,740,'es')])]:
            b=pw.chromium.launch(executable_path=which('chromium'),args=[mode])
            for case in cases:run(b,*case)
            if mode=='--disable-webgl':reduced(b)
            b.close()
    assert not errors,errors
    print('OK',round(time.monotonic()-start,1),'s')
