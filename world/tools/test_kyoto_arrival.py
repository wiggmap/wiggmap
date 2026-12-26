"""Private Kyoto screening. Start pilot/server.py and enable the approved local edition.
Usage: python3 world/tools/test_kyoto_arrival.py http://127.0.0.1:6236/world/
"""
import shutil
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:6236/world/'
assert base.startswith(('http://127.0.0.1:', 'http://localhost:'))
errors=[]
def check_page(b,w,h,reduced=False):
    g=b.new_page(viewport=dict(width=w,height=h),is_mobile=w<800,has_touch=w<800,
                 reduced_motion='reduce' if reduced else 'no-preference')
    g.set_default_timeout(12000)
    g.on('pageerror',lambda e: errors.append(str(e)))
    g.on('response',lambda r: errors.append(str(r.status)+' '+r.url[:180]) if r.status>=400 else None)
    return g

def playing(g):
    g.wait_for_selector('.watch video.on')
    v=g.locator('video.film')
    v.evaluate('v=>v.seeking ? new Promise(r=>v.addEventListener("seeked",()=>r(),{once:true})):0')
    g.wait_for_timeout(120)
    assert v.evaluate('v=>!v.paused && Math.abs(v.duration-24.4)<.05')
    assert g.evaluate('document.documentElement.scrollWidth===innerWidth')
    return v

def act(g,selector):
    if g.viewport_size['width']<800:g.tap(selector)
    else:g.click(selector)

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--disable-dev-shm-usage','--disable-webgl'])
    for lang,w,h in [('fr',390,844),('en',1366,768),('es',320,568)]:
        g=check_page(b,w,h)
        g.goto(base+'?lang='+lang+'&view=place&id=japan')
        g.wait_for_selector('.country .tr-book')
        g.fill('.ct-budget input','1800')
        g.wait_for_selector('.bd-list li:nth-child(4)')
        act(g,'[data-town=kyoto]')
        v=playing(g)
        assert v.evaluate('v=>v.muted')
        assert v.evaluate('v=>v.videoWidth')==(608 if h>w else 1280)
        act(g,'[data-k=sound]')
        assert not v.evaluate('v=>v.muted')
        act(g,'[data-k-cue="2"]')
        playing(g)
        act(g,'[data-k=toggle]')
        g.wait_for_selector('.ka-still [data-k=next]')
        assert v.evaluate('v=>v.paused&&v.currentTime>=6.19&&v.currentTime<10')
        assert g.locator('.cy-shot').inner_text()=='Kintetsu-Tambabashi'
        act(g,'[data-k=info]')
        g.wait_for_selector('#modal[open] .film-credits li:nth-child(7)')
        g.keyboard.press('Escape')
        g.wait_for_selector('#modal', state='hidden')
        assert v.evaluate('v=>v.paused')
        g.keyboard.press('Escape')
        assert not g.query_selector('.watch')
        act(g,'.cy-play')
        v=playing(g)
        assert 6<=v.evaluate('v=>v.currentTime')<10
        g.keyboard.press('ArrowRight')
        playing(g)
        assert g.locator('[aria-current=step]').get_attribute('data-k-cue')=='3'
        if lang=='fr':
            g.touchscreen.tap(w//2,h//2)
            act(g,'[data-k=next]')
            act(g,'.cy-ask [data-nav=community]')
            g.wait_for_selector('form[data-act=publish] textarea')
            assert 'Eizan' in g.input_value('form[data-act=publish] textarea')
            assert 'Eizan' not in g.url
            g.go_back()
            g.wait_for_selector('.ky-film')
            assert not g.query_selector('.watch')
            act(g,'.cy-play')
            v=playing(g)
        v.evaluate('v=>v.currentTime=24.1')
        g.wait_for_selector('.ka-done')
        act(g,'[data-k=budget]')
        g.wait_for_timeout(850)
        assert g.input_value('.cy-mine input')=='1800'
        assert g.locator('.cy-mine').bounding_box()['y']>=48
        assert '1800' not in g.url
        act(g,'.tr-book[data-read="1966-japon"]')
        g.wait_for_selector('#chapter .to-place')
        g.go_back()
        g.wait_for_selector('.ky-film')
        assert not g.query_selector('.watch')
        print(lang,w,'Japan → Kyoto → rent → train → budget → 1966 → Kyoto OK',flush=True)
        g.close()
    for reduced in (True,False):
        g=check_page(b,844,390,reduced)
        g.goto(base+'?lang=fr&view=place&id=kyoto'+('' if reduced else '&lite'))
        g.wait_for_selector('.ky-film .cy-play')
        assert not g.query_selector('video.film')
        g.click('.cy-play');v=playing(g)
        assert (v.evaluate('v=>v.currentTime')>=6)==reduced
        g.click('.cy-close')
        assert g.is_visible('.cy-play')
        g.close()
    print('Reduced motion, lite, skip OK',flush=True)
    if '6236/' in base:
        g=check_page(b,390,844)
        g.route('**/kyoto-arrival-tall.mp4',lambda r:r.abort())
        g.goto(base+'?lang=fr&view=place&id=kyoto')
        g.wait_for_selector('.ka-error:not([hidden])')
        assert not g.query_selector('.watch')
        g.unroute('**/kyoto-arrival-tall.mp4')
        g.click('.cy-play')
        playing(g)
        g.close()
        print('Missing film → guide → retry OK')
    b.close()
assert not errors,errors[:10]
