"""Spatial walkthrough QA against the local pilot. No submissions or external navigation.

python world/tools/test_kyoto.py             # Canvas path
python world/tools/test_kyoto.py --webgl     # force the GPU path even in software
python world/tools/test_kyoto.py --pair      # two isolated private contexts
python world/tools/test_kyoto.py --details   # solve the viewfinder game
python world/tools/test_kyoto.py --motion    # normal motion and CPU throttling
WIGG_ENGINE=light WIGG_AXE=/path/to/axe.js WIGG_SHOTS=/tmp python world/tools/test_kyoto.py
"""
import os
import sys
from pathlib import Path
from shutil import which
from urllib.parse import urlparse, parse_qs

from playwright.sync_api import sync_playwright

base='http://127.0.0.1:'+os.getenv('WIGG_PORT','3000')+'/world/'
street=base+'?view=place&id=kyoto&scene=street&lang='
axe=os.getenv('WIGG_AXE')
shots=os.getenv('WIGG_SHOTS')
engine='&engine='+os.getenv('WIGG_ENGINE','360')
errors=[]

def check(p,key):
    assert not errors,errors
    assert not p.locator('video').count()
    assert 'undefined' not in p.locator('body').inner_text()
    assert p.evaluate('document.body.scrollWidth <= innerWidth')
    if shots:
        p.screenshot(path=str(Path(shots)/('kyoto-'+key+'.jpg')),quality=95,timeout=60000)
    if axe:
        if not p.evaluate('!!window.axe'):
            p.route(base+'axe-test.js',lambda r:r.fulfill(content_type='application/javascript',path=axe))
            p.add_script_tag(url=base+'axe-test.js')
        result=p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}))
          .violations.map(v=>[v.id,v.nodes.slice(0,4).map(n=>n.target)])""")
        if result:errors.append((key,result))
    print(key,'ok',flush=True)

def page(browser,w,h,motion='reduce'):
    p=browser.new_page(viewport=dict(width=w,height=h),reduced_motion=motion,has_touch=w<=780)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
    p.set_default_timeout(12000)
    return p

def k(p,key):
    return p.locator('[data-k="'+key+'"]:visible').last

def go(p,stage):
    p.locator('[data-move="'+stage+'"]').click()
    reached(p,stage)

def reached(p,stage):
    p.wait_for_selector('#street[data-at="'+stage+'"] .k-ready')

def start(p,url):
    p.goto(url)
    p.wait_for_selector('.k-ready')
    print('ready ms',int(p.evaluate('performance.now()')),flush=True)

def journey(browser):
    for w,h,l in [(390,844,'fr'),(1060,770,'es'),(320,580,'en')]:
        p=page(browser,w,h)
        p.context.grant_permissions(['clipboard-read','clipboard-write'])
        start(p,street+l+engine)
        check(p,l+'-start')
        k(p,'keep').click()
        p.keyboard.press('ArrowUp')
        reached(p,'lantern')
        go(p,'curtain')
        go(p,'door')
        go(p,'tea')
        check(p,l+'-tea')
        k(p,'keep').click()
        k(p,'story').click()
        check(p,l+'-story')
        assert p.locator('article > a').first.get_attribute('href').startswith('https://kyoto.travel/')
        k(p,'storybook').click()
        p.wait_for_url('**view=reader**')
        p.go_back()
        reached(p,'tea')
        k(p,'map').click()
        assert p.locator('[data-pin]').count()==51
        check(p,l+'-map')
        k(p,'send').click()
        k(p,'itinerary').click()
        href=p.evaluate('navigator.clipboard.readText()')
        q=parse_qs(urlparse(href).query)
        assert sorted(q)==['at','id','lang','look','scene','via','view'] and q['via']==['tea'],q
        start(p,href+engine)
        for stop in ['lantern','curtain','door','tea']:
            p.locator('.k-guide').click()
            reached(p,stop)
        assert not p.locator('.k-guide').count()
        k(p,'map').click()
        p.locator('[data-pin=garden]').click()
        k(p,'jump').click()
        reached(p,'garden')
        k(p,'sound').click()
        p.wait_for_selector('[data-k=sound][aria-pressed=true]')
        k(p,'sound').click()
        k(p,'wide').click()
        assert not k(p,'menu').count()
        k(p,'restore').click()
        k(p,'menu').click()
        k(p,'real').click()
        p.wait_for_selector('.kr-walk canvas[data-ready]')
        check(p,l+'-photo')
        p.locator('[data-kr=next]').click()
        p.wait_for_selector('[data-photo=amazuka-top] canvas[data-ready]')
        p.locator('[data-kr=close]').click()
        reached(p,'garden')
        k(p,'menu').click()
        k(p,'saved').click()
        p.locator('[data-stop=tea]').click()
        reached(p,'tea')
        k(p,'story').click()
        k(p,'ask').click()
        p.wait_for_selector('form[data-act=publish] textarea')
        assert len(p.locator('form[data-act=publish] textarea').input_value())>15
        p.close()
    assert not errors,errors

def three(browser):
    p=page(browser,760,475)
    p.set_default_timeout(60000)
    start(p,street+'fr&engine=3d')
    assert p.locator('.k-scene').get_attribute('data-mode')=='3d'
    check(p,'gl')
    for stage in ['lantern','curtain','door','tea']:
        go(p,stage)
    check(p,'gl-tea')
    # Resume in spherical mode after real loss of this WebGL context.
    p.evaluate("""()=>document.querySelector('.k-scene canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()""")
    p.wait_for_selector('.k-scene[data-mode="light"] canvas[data-projector="canvas"][data-ready]')
    reached(p,'tea')
    k(p,'about').click()
    assert 'WebGL' in p.locator('.k-about [role=status]').inner_text()
    k(p,'close').click()
    check(p,'gl-resume')
    p.close()

def pairing(browser):
    a=page(browser,390,780)
    b=page(browser,780,700)
    start(a,street+'fr'+engine)
    k(a,'menu').click()
    k(a,'duo').click()
    k(a,'openduo').click()
    a.wait_for_selector('.k-duo input')
    link=a.locator('.k-duo input').input_value()
    assert urlparse(link).fragment.startswith('walk=')
    k(a,'close').click()
    go(a,'lantern')
    start(b,link)
    assert not urlparse(b.url).fragment
    assert b.locator('.k-duo[open]').count()
    assert not a.locator('.k-guest').count()
    k(b,'openduo').click()
    k(b,'meet').click()
    reached(b,'lantern')
    go(b,'curtain')
    a.wait_for_selector('.k-float [data-k=duo]:has-text("03")')
    check(a,'duo')
    k(a,'duo').click()
    k(a,'meet').click()
    reached(a,'curtain')
    k(b,'duo').click()
    k(b,'endduo').click()
    a.wait_for_selector('.k-float [data-k=duo]',state='hidden')
    assert not a.locator('.k-guest').count()
    # Exactly one poll by the other client observes the revoked capability.
    assert errors==[(404,base+'api/walk')],errors
    errors.clear()
    a.close();b.close()
    print('pair ok',flush=True)

def details(browser):
    p=page(browser,390,844)
    start(p,street+'fr'+engine+'&challenge=kyoto')
    check(p,'goals')
    for goal in ['tea','garden','tower','shop','bank']:
        p.locator('[data-goal="'+goal+'"]').click()
        for i in range(25):
            if p.locator('.k-framing').count():
                break
            before=p.locator('#street').get_attribute('data-at')
            p.locator('.k-guide').click()
            p.wait_for_function('id=>document.querySelector("#street").dataset.at!==id',arg=before)
        reached(p,goal)
        p.wait_for_selector('.k-framing')
        # Solve by looking at the same instructions that a visitor sees.
        commands={'À droite':'ArrowRight','À gauche':'ArrowLeft','Plus bas':'ArrowDown','Plus haut':'ArrowUp'}
        for i in range(60):
            tip=p.locator('.k-shutter span').inner_text()
            if tip not in commands:break
            p.keyboard.press(commands[tip])
            p.wait_for_timeout(55)
        p.wait_for_selector('.k-aligned')
        check(p,'object-'+goal)
        k(p,'snap').click()
        p.wait_for_selector('.k-postcard')
        check(p,'print-'+goal)
        with p.expect_download() as downloading:
            p.locator('.k-card a[download]').click()
        photo=downloading.value
        assert photo.suggested_filename=='WiggMap-Kyoto-'+goal+'.jpg'
        data=photo.path().read_bytes()
        assert len(data)>20000 and data.startswith(b'\xff\xd8')
        k(p,'focus').click()
    assert '5 / 5' in p.locator('.k-focus small').inner_text()
    p.close()

def motion(browser):
    for w,h,lang in [(1440,900,'fr'),(360,740,'es'),(768,1024,'en')]:
        p=page(browser,w,h,'no-preference')
        p.set_default_timeout(30000)
        if w==360:
            p.context.new_cdp_session(p).send('Emulation.setCPUThrottlingRate',{'rate':4})
        start(p,street+lang+engine)
        print(w,'bytes at first view',p.evaluate("""performance.getEntriesByType('resource')
          .reduce((sum,resource)=>sum+resource.transferSize,0)"""))
        p.click('.k-mini')
        p.click('[data-pin=tea]')
        k(p,'guide').click()
        for stop in ['lantern','curtain','door','tea']:
            p.click('.k-guide')
            reached(p,stop)
        assert not p.locator('.k-guide').count()
        k(p,'menu').click()
        k(p,'game').click()
        p.click('[data-mode=more]')
        p.click('#kyoto-lens')
        p.wait_for_selector('.k-focus[open]')
        p.click('[data-goal=garden]')
        p.wait_for_selector('.k-guide')
        assert not errors, errors
        p.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
        if '--webgl' in sys.argv:three(browser)
        elif '--pair' in sys.argv:pairing(browser)
        elif '--details' in sys.argv:details(browser)
        elif '--motion' in sys.argv:motion(browser)
        else:journey(browser)
        browser.close()
        assert not errors,errors
