"""Pilot QA. Exercise the released controls. Measure the eye on the actual minimap,
not in a second simulation. Run with the pilot on WIGG_PORT (default 3000).
"""
from test_kyoto import (page, street, errors, start, go, k, check, reached,
                        which, sync_playwright)
from math import hypot
import sys
import time

def until(p,expr,arg=None):
    deadline=time.monotonic()+15
    while not p.evaluate(expr,arg):
        assert time.monotonic()<deadline,(expr,sample(p),errors)
        p.wait_for_timeout(24)

def load(browser, w, h, lang, motion='reduce', suffix=''):
    p=page(browser,w,h,motion)
    p.set_default_timeout(30000)
    p.add_init_script("""{
      window.trail=[]
      const save=SVGElement.prototype.setAttribute
      SVGElement.prototype.setAttribute=function(k,v){
        if(k==='transform'&&this.matches('.k-locator')){
          const [x,z,yaw]=v.slice(10,-1).replace(') rotate(',' ').split(' ').map(Number)
          trail.push({x,s:20-z,yaw,ms:performance.now()})
        }
        return save.call(this,k,v)
      }
    }""")
    start(p,street+lang+'&engine=free'+suffix)
    p.wait_for_selector('.k-scene[data-space=true] canvas[data-ready=true]:not([hidden])')
    return p

def sample(p):
    return p.evaluate('trail.at(-1)')

def street_walk(browser):
    p=load(browser,1280,780,'fr',motion='no-preference')
    p.keyboard.press('p')
    p.wait_for_timeout(380)
    check(p,'libre-start')
    p.evaluate('window.lens=document.querySelector(".k-scene canvas[data-ready=true]")')
    p.keyboard.down('z')
    # Under CPU contention the freeze keystroke can arrive seconds after
    # the walkers set off. Leave room to see both shoulders in the return.
    until(p,'trail.at(-1).s>14.5')
    p.keyboard.up('z')
    track=p.evaluate('trail')
    assert all(0<=b['s']-a['s']<.35 for a,b in zip(track,track[1:])),track
    assert len(track)>31
    print('continuous',len(track),'poses, median frame (ms)',
          sorted(round(b['ms']-a['ms']) for a,b in zip(track,track[1:]))[len(track)//2])
    p.keyboard.press('r')
    until(p,'trail.at(-1).yaw===180')
    p.wait_for_timeout(450)
    assert p.evaluate('lens===document.querySelector(".k-scene canvas[data-ready=true]")')
    assert p.locator('.k-actor[data-side=front]:not([hidden])').count()==3
    check(p,'libre-reverse')
    # No change of panorama, even with repeated changes of direction.
    assert not p.evaluate("""performance.getEntriesByType('resource').some(r=>r.name.includes('crossing/sphere'))""")
    p.keyboard.down('d')
    until(p,'trail.at(-1).x<-.65')
    p.keyboard.up('d')
    assert sample(p)['x']<-.65
    p.keyboard.press('m')
    p.wait_for_selector('dialog.k-map[open]')
    k(p,'close').click()
    k(p,'story').click()
    p.wait_for_selector('.k-local a[href^="https://"]')
    check(p,'libre-story')
    k(p,'close').click()
    p.evaluate("lens.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
    p.wait_for_selector('.k-scene[data-space=false] canvas[data-projector=canvas][data-ready=true]')
    assert not k(p,'orbit').count()
    assert sample(p)['yaw']==180
    k(p,'about').click()
    assert 'WebGL' in p.locator('dialog [role=status]').inner_text()
    p.close()

def bicycle(browser):
    p=load(browser,390,844,'es')
    k(p,'orbit').tap()
    p.wait_for_selector('.k-scene[data-orbit]')
    until(p,'trail.at(-1).s>2')
    p.wait_for_timeout(450)
    p.evaluate('trail=[]')
    p.keyboard.down('d')
    until(p,'trail.some(t=>t.yaw>160&&t.yaw<195)')
    p.keyboard.up('d')
    p.wait_for_timeout(430)
    assert p.locator('.k-actor[data-actor=walker]').get_attribute('data-side')=='front'
    check(p,'libre-portrait')
    p.keyboard.down('d')
    until(p,'trail.some(t=>t.yaw>340)')
    p.keyboard.up('d')
    poses=p.evaluate('trail')
    for a in poses:
        assert abs(hypot(a['x']-.81,a['s']-3.45)-1.38)<.002,a
    assert all(hypot(b['x']-a['x'],b['s']-a['s'])<.2 for a,b in zip(poses,poses[1:]))
    k(p,'orbit').tap()
    p.wait_for_selector('.k-scene:not([data-orbit])')
    stick=p.locator('.c-stick').bounding_box()
    x,y=stick['x']+stick['width']/2,stick['y']+stick['height']/2
    before=sample(p)
    cdp=p.context.new_cdp_session(p)
    def touch(kind,points):
        cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=points))
    touch('Start',[dict(x=x,y=y,id=1)])
    touch('Move',[dict(x=x-26,y=y,id=1)])
    until(p,'x=>trail.at(-1).x<x-.6',arg=before['x'])
    touch('End',[])
    p.wait_for_timeout(300)
    rest=sample(p)
    p.wait_for_timeout(430)
    assert sample(p)['x']==rest['x']
    assert p.evaluate("performance.getEntriesByType('resource').some(r=>r.name.includes('/free/low/'))")
    p.close()

def friends(browser):
    p=load(browser,1280,780,'fr')
    # Hit the rucksack in the first view. The camera approaches the group
    # and turns to see both faces, instead of selecting the adjacent stop.
    p.mouse.click(489,440)
    p.wait_for_selector('.k-scene[data-orbit]')
    until(p,'trail.at(-1).s>6')
    p.wait_for_timeout(480)
    p.keyboard.down('d')
    until(p,'trail.at(-1).yaw>158&&trail.at(-1).yaw<191')
    p.keyboard.up('d')
    p.wait_for_timeout(450)
    assert p.locator('.k-actor[data-side=front]:not([hidden])').count()>=2
    assert -2.31<=sample(p)['x']<0
    check(p,'libre-friends')
    p.keyboard.press('o')
    p.wait_for_selector('.k-scene:not([data-orbit])')
    p.close()

def doors(browser):
    p=load(browser,820,650,'en',suffix='&at=curtain&via=tea')
    assert p.locator('.k-guide').get_attribute('data-move')=='door'
    p.evaluate('window.lens=document.querySelector(".k-scene canvas[data-ready=true]")')
    for id in ['door','tea','door','curtain','lattice']:
        go(p,id)
        assert p.locator('.k-scene').get_attribute('data-space')=='true'
        assert p.evaluate('lens===document.querySelector(".k-scene canvas[data-ready=true]")')
        if id=='tea':
            k(p,'story').click()
            p.wait_for_selector('.k-local h3')
            assert 'garden' in p.locator('.k-local').inner_text().lower()
            k(p,'close').click()
    reached(p,'lattice')
    assert not errors,errors
    p.close()

def inside(browser):
    p=load(browser,390,844,'fr',suffix='&at=tea')
    check(p,'service-mobile')
    go(p,'door')
    go(p,'curtain')
    p.wait_for_selector('.k-scene[data-space=true] canvas[data-ready=true]:not([hidden])')
    p.wait_for_timeout(340)
    # From the doorway face east, turn west, walk directly into the door.
    p.keyboard.press('r')
    p.keyboard.down('w')
    reached(p,'door')
    p.keyboard.up('w')
    assert not errors,errors
    p.close()

def no_gpu(browser):
    p=page(browser,360,760)
    p.add_init_script("""{
      const ctx=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(t,...opts){
        return t==='webgl2'?null:ctx.call(this,t,...opts)
      }
    }""")
    start(p,street+'fr&engine=free')
    p.wait_for_selector('.k-scene[data-space=false] canvas[data-projector=canvas]')
    go(p,'lantern')
    assert not k(p,'orbit').count()
    k(p,'about').click()
    assert 'WebGL' in p.locator('dialog [role=status]').inner_text()
    check(p,'libre-fallback')
    p.close()

def through(browser):
    p=load(browser,1080,660,'fr',motion='no-preference',suffix='&at=curtain&look=-90')
    p.evaluate("""()=>{
        window.lens=document.querySelector('.k-scene canvas[data-ready=true]')
        window.bad=[]
        const surface=document.querySelector('.k-scene')
        new MutationObserver(()=>{
          if(surface.classList.contains('k-cut')||surface.classList.contains('k-shifting')||
             surface.dataset.space!=='true'||lens.hidden)bad.push(surface.className)
        }).observe(surface,{attributes:true,subtree:true})
    }""")
    for i,turn in enumerate([False,True]):
        if turn:
            p.keyboard.press('r')
            until(p,'trail.at(-1).yaw===90')
        p.evaluate('trail=[]')
        p.keyboard.down('z')
        until(p,'trail.length && trail.at(-1).x'+('>-.15' if turn else '<-7.63'))
        p.keyboard.up('z')
        samples=p.evaluate('trail')
        assert len(samples)>24
        assert all(abs(a['x']-b['x'])<.35 for a,b in zip(samples,samples[1:]))
        assert all(abs(a['s']-8)<.03 for a in samples)
        assert not p.evaluate('bad')
        assert p.evaluate('lens===document.querySelector(".k-scene canvas[data-ready=true]")')
        print('threshold',len(samples),'positions')
        reached(p,'curtain' if turn else 'tea')
        p.wait_for_timeout(490)
        check(p,'tea-out' if turn else 'tea-in')
    assert not p.evaluate("""performance.getEntriesByType('resource').some(r=>r.name.includes('crossing/sphere'))""")
    p.close()

def controls(browser):
    p=load(browser,390,844,'fr',suffix='&at=curtain')
    for w,h in [(320,568),(390,844),(740,810),(768,1024),(957,680),
                (1280,780),(568,320),(640,360),(812,375),(1024,600)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.wait_for_timeout(480)
        collisions=p.evaluate("""()=>{
          const buttons=Array.from(document.querySelectorAll('.k-walk button:not([hidden]),.k-titles h1,.k-over'))
              .filter(a=>a.offsetWidth&&a.offsetHeight)
          const name=a=>a.dataset.k||a.dataset.move||a.className
          return buttons.flatMap((a,i)=>buttons.slice(i+1).flatMap(b=>{
            const r=a.getBoundingClientRect(),s=b.getBoundingClientRect()
            const width=Math.min(r.right,s.right)-Math.max(r.left,s.left)
            const height=Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)
            return width>2&&height>2?[[name(a),name(b),width,height]]:[]
          }))
        }""")
        assert not collisions,(w,h,collisions)
    p.close()

def wardrobe(browser):
    p=load(browser,960,700,'fr',suffix='&at=lantern')
    k(p,'orbit').click()
    until(p,'trail.at(-1).s>6')
    p.wait_for_timeout(480)
    p.keyboard.down('d')
    until(p,'trail.at(-1).yaw>244&&trail.at(-1).yaw<277')
    p.keyboard.up('d')
    p.wait_for_timeout(620)
    # A deferred canvas draw in WebKit once sampled the navy skirt instead
    # of the light blouse. Check the torso directly in the composed frame.
    rgb=p.locator('.k-scene canvas[data-ready=true]:visible').first.evaluate("""c=>{
      const gl=c.getContext('webgl2'),pixels=new Uint8Array(24*24*4)
      gl.readPixels(c.width*.5-12,c.height*.36-12,24,24,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error')
      return [0,1,2].map(j=>pixels.reduce((n,x,i)=>i%4===j?n+x:n,0)/576)
    }""")
    print('blouse',rgb)
    assert rgb[0]>108 and rgb[0]>rgb[2],rgb
    check(p,'libre-'+browser.browser_type.name)
    p.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
        for test in (street_walk,bicycle,friends,doors,inside,through,no_gpu,wardrobe,controls):
            if len(sys.argv)==1 or test.__name__ in sys.argv[1:]:
                test(browser)
                print(test.__name__,'ok')
        browser.close()
        if '--webkit' in sys.argv:
            browser=pw.webkit.launch(executable_path=pw.webkit.executable_path)
            if 'through' in sys.argv:
                through(browser)
            wardrobe(browser)
            browser.close()
        assert not errors,errors
