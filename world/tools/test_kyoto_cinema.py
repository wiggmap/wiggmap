"""Walk both directions on every edge, inspect the projected camera and test failure paths.

Start the pilot server, then python world/tools/test_kyoto_cinema.py
Pass --all to click through all 108 directed edges as well. --webkit adds
a second browser for the stationary texture and touch regression tests.
"""
import sys
from test_kyoto import check, errors, go, k, page, reached, start, street
from playwright.sync_api import sync_playwright
from shutil import which

def switches(browser):
    p=page(browser,940,690)
    start(p,street+'fr&engine=gl&at=curtain&look=-90&via=tea')
    p.wait_for_selector('.k-scene canvas[data-projector=webgl2][data-detail]')
    before=p.locator('.k-bearing').inner_text()
    p.evaluate("""()=>document.querySelector('.k-scene canvas').getContext('webgl2')
        .getExtension('WEBGL_lose_context').loseContext()""")
    p.wait_for_selector('.k-scene canvas[data-projector=canvas][data-detail]')
    assert before==p.locator('.k-bearing').inner_text()
    assert p.locator('.k-guide').get_attribute('data-move')=='door'
    k(p,'about').click()
    assert 'WebGL' in p.locator('.k-about [role=status]').inner_text()
    check(p,'context')
    p.click('[data-k=quality][data-engine="360"]')
    p.wait_for_selector('.k-scene[data-mode="360"] canvas[data-ready]')
    go(p,'door')
    k(p,'about').click()
    p.click('[data-k=quality][data-engine="light"]')
    p.wait_for_selector('.k-scene[data-mode=light] canvas[data-ready]')
    go(p,'tea')
    k(p,'peek').click()
    p.wait_for_selector('.k-peek[data-state=read]')
    k(p,'peek').click()
    p.click('[data-yen="756"]')
    for _ in range(3):p.click('[data-step="1"]')
    assert p.locator('[data-step="1"]').is_disabled()
    assert ''.join(x for x in p.locator('.k-taste output strong').inner_text() if x.isdigit())=='3024'
    check(p,'bill')
    k(p,'close').click()
    p.goto(street+'en')
    p.wait_for_selector('.k-scene[data-mode=light] canvas[data-ready]')
    assert not errors,errors
    p.close()

def savings(browser):
    p=page(browser,320,568)
    p.add_init_script("""Object.defineProperty(navigator,'connection',{value:{saveData:true}})""")
    start(p,street+'es&at=water')
    k(p,'story').click()
    assert p.locator('.k-taste [data-yen="1200"]').count()==2
    assert 'Murin-an' in p.locator('.k-taste').inner_text()
    check(p,'saver')
    k(p,'close').click()
    go(p,'water1')
    assert not p.evaluate("performance.getEntriesByType('resource').some(r=>r.name.includes('kyoto/detail/'))")
    p.close()

def drag(browser):
    p=page(browser,1120,700,'no-preference')
    start(p,street+'en&engine=light')
    p.mouse.move(955,350)
    p.mouse.down()
    p.mouse.move(130,350,steps=14)
    p.mouse.up()
    p.wait_for_selector('[data-detail~="start-east"]')
    before=p.locator('.k-bearing').inner_text()
    p.keyboard.press('r')
    p.wait_for_selector('[data-detail~="start-west"]')
    assert p.locator('.k-bearing').inner_text()!=before
    check(p,'rotated')
    p.close()

def tour(browser,width=390,height=844):
    p=page(browser,width,height)
    goals=['tea','garden','water','shop','tower']
    start(p,street+'fr&engine=light&via='+'.'.join(goals))
    for _ in range(45):
        if not goals:break
        step=p.locator('.k-guide')
        stop=step.get_attribute('data-move')
        step.tap()
        reached(p,stop)
        if stop!=goals[0]:continue
        goals.pop(0)
        for read in [False,True]:
            cue=p.locator('.k-peek')
            if not read and cue.get_attribute('data-state')=='read':continue
            if read:p.wait_for_selector('.k-peek[data-state=read]')
            assert cue.evaluate("""cue=>{
                const r=cue.getBoundingClientRect()
                return [...document.querySelectorAll('.k-way,.k-float button:not([hidden])')].every(b=>{
                    const q=b.getBoundingClientRect()
                    return !q.width||r.right<=q.left||r.left>=q.right||r.top>=q.bottom||r.bottom<=q.top
                })
            }"""),(stop,read,width)
            cue.tap()
        p.wait_for_selector('dialog[open]')
        k(p,'close').tap()
    assert not goals,goals
    check(p,'tour-'+str(width))
    p.close()

def stationary(browser):
    p=page(browser,1024,680)
    start(p,street+'fr&engine=gl&at=tea&look=-90')
    p.wait_for_selector('canvas[data-detail~="tea-west"]')
    k(p,'peek').click()
    p.wait_for_selector('canvas[data-detail~="tea"]')
    p.wait_for_timeout(500)
    # WebKit used to present black or the old preview after decoding the
    # second image. Check the idle buffer without requesting a new draw.
    assert p.locator('.k-scene canvas').first.evaluate("""canvas=>{
        const gl=canvas.getContext('webgl2')
        if(!gl)return false
        const pixels=new Uint8Array(64*64*4)
        gl.readPixels(480,308,64,64,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        return pixels.some((channel,i)=>i%4===0&&channel>60)
    }""")
    check(p,'stationary')
    p.close()

def walk_all(browser):
    p=page(browser,390,844)
    start(p,street+'fr')
    visits=p.evaluate("""async()=>{
      const {byId}=await import('./lib/kyoto-plan.js')
      const edges=new Set(),walk=[]
      function visit(a){
        for(const b of a.links){
          const key=[a.id,b.id].sort().join('/')
          if(edges.has(key))continue
          edges.add(key)
          walk.push(b.id);visit(b);walk.push(a.id)
        }
      }
      visit(byId.start);return walk
    }""")
    assert len(visits)==108
    for i,stop in enumerate(visits):
        go(p,stop)
        if i%18==17:
            assert not errors,errors
            print('edges',i+1,flush=True)
    reached(p,'start')
    k(p,'map').click()
    assert '51 / 51' in p.locator('.k-grid small').inner_text()
    check(p,'all')
    p.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    switches(browser)
    savings(browser)
    drag(browser)
    tour(browser)
    if '--all' in sys.argv:tour(browser,320,568)
    if '--all' in sys.argv:walk_all(browser)
    browser.close()
    if '--webkit' in sys.argv:
        browser=pw.webkit.launch(executable_path=pw.webkit.executable_path)
        stationary(browser)
        tour(browser)
        browser.close()
    assert not errors,errors
