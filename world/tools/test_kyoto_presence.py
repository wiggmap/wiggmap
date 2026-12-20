"""Moving-cast regression. Use the same variables as test_kyoto.py.
Run against the local pilot. Pass --webkit to check the software projector
and --firefox to include Gecko.
"""
import sys
from shutil import which
from playwright.sync_api import sync_playwright
from test_kyoto import check, errors, go, k, page, reached, start, street

def performer(p,role):
    actor=p.locator('.k-actor[data-painted=true][data-actor="'+role+'"]:not([hidden])')
    actor.wait_for(state='attached')
    return actor

def ink(actor):
    # A pixel test also catches invisible/blank canvases. Use the weighted
    # position of the opaque pixels to avoid reading huge strings over CDP.
    return actor.evaluate("""c=>{
      const rgba=c.getContext('2d').getImageData(0,0,c.width,c.height).data
      let n=0,rgb=0,moment=0
      for(let i=3;i<rgba.length;i+=4)if(rgba[i]>127){
        n++;moment+=i;rgb+=rgba[i-2]
      }
      if(n<100)throw Error('empty actor '+c.dataset.actor)
      return [n,moment,rgb]
    }""")

def live(actor,p):
    before=ink(actor)
    # WebKit GTK can throttle RAF for the first seconds of a cold launch.
    for _ in range(10):
        p.wait_for_timeout(320)
        if ink(actor)!=before:return
    raise AssertionError('no motion for '+actor.get_attribute('data-actor'))

def lane(browser,w,h,engine,lang,case):
    p=page(browser,w,h,'no-preference')
    p.set_default_timeout(30000)
    p.add_init_script("""{
      window.marks=[]
      const clear=CanvasRenderingContext2D.prototype.clearRect
      CanvasRenderingContext2D.prototype.clearRect=function(...args){
        if(this.canvas.dataset?.performer==='walker')marks.push(performance.now())
        return clear.apply(this,args)
      }
    }""")
    start(p,street+lang+'&engine='+engine+('&look=-19' if case=='wk' else ''))
    group=performer(p,'walker')
    check(p,case+'-lane')
    for _ in range(60):
        if p.evaluate('marks.length>=5'):break
        p.wait_for_timeout(100)
    begin=p.evaluate('marks.length')
    live(group,p)
    if w>=900:live(performer(p,'shopkeeper'),p)
    p.wait_for_timeout(1200)
    count,span=p.evaluate('i=>[marks.length-i,marks.at(-1)-marks[i]]',begin)
    assert count>2
    print(case,'cast paints/s',round((count-1)*1000/span,1))
    p.keyboard.press('p')
    still=ink(group)
    p.wait_for_timeout(380)
    assert ink(group)==still
    p.keyboard.press('p')
    live(group,p)
    k(p,'menu').click()
    k(p,'freeze').click()
    k(p,'menu').click()
    check(p,case+'-menu')
    k(p,'replay').click()
    p.wait_for_timeout(600)
    live(group,p)
    p.keyboard.press('ArrowUp')
    reached(p,'lantern')
    live(performer(p,'pack'),p)
    check(p,case+'-lantern')
    p.keyboard.press('ArrowDown')
    reached(p,'start')
    live(performer(p,'walker'),p)
    for stop in ['lantern','curtain']:
        go(p,stop)
    check(p,case+'-curtain')
    for stop in ['door','tea']:
        go(p,stop)
    k(p,'peek').click()
    p.wait_for_timeout(1200)
    host=performer(p,'host')
    live(host,p)
    check(p,case+'-tea')
    k(p,'menu').click()
    k(p,'replay').click()
    live(host,p)
    start(p,street+lang+'&engine='+engine+'&at=shop&look=0')
    live(performer(p,'potter'),p)
    check(p,case+'-potter')
    assert not errors,errors
    p.close()

def overtake(browser,w,h,engine,case):
    p=page(browser,w,h,'no-preference')
    p.set_default_timeout(30000)
    start(p,street+'fr&engine='+engine)
    roles=['walker','pack','coat']
    performer(p,'walker')
    p.keyboard.press('p')
    for role in roles:
        assert performer(p,role).get_attribute('data-side')=='back'
    for stop in ['lantern','curtain','lattice','paper']:
        p.keyboard.press('ArrowUp')
        reached(p,stop)
    if w<800:k(p,'reverse').tap()
    else:p.keyboard.press('r')
    p.locator('.k-bearing',has_text='180°').wait_for()
    p.wait_for_selector('[data-detail~="paper-south"]')
    for role in roles:
        person=performer(p,role)
        assert person.get_attribute('data-side')=='front'
        ink(person)
    check(p,case+'-reverse')
    if engine=='gl':
        # A re-created camera at this stop would otherwise put the cast
        # back at their default marks and lose the held stride.
        p.evaluate("""()=>document.querySelector('.k-scene canvas').getContext('webgl2')
            .getExtension('WEBGL_lose_context').loseContext()""")
        p.wait_for_selector('[data-projector=canvas][data-detail]')
        for role in roles:
            assert performer(p,role).get_attribute('data-side')=='front'
        fixed=ink(performer(p,'coat'))
        p.wait_for_timeout(300)
        assert ink(performer(p,'coat'))==fixed
        check(p,case+'-reverse-software')
    p.keyboard.press('p')
    live(performer(p,'coat'),p)
    live(performer(p,'walker'),p)
    p.close()

def thresholds(browser):
    p=page(browser,1100,720)
    for stop,target,angle in [('door','curtain',90),('sill','kiln',-90)]:
        start(p,street+'fr&engine=light&at='+stop+'&look='+str(angle))
        actor=performer(p,'pack')
        ink(actor)
        assert actor.evaluate("c=>c.parentElement.style.clipPath.startsWith('polygon(')")
        check(p,stop+'-street')
        p.keyboard.press('r')
        p.wait_for_selector('[data-detail~="'+stop+'"]')
        assert p.locator('.k-actor[data-actor=pack]:not([hidden])').count()==0
        p.keyboard.press('r')
        ink(performer(p,'pack'))
        go(p,target)
        p.keyboard.press('r')
        p.wait_for_selector('[data-detail~="'+target+'"]')
        check(p,stop+'-return')
    p.close()

def rewind(browser):
    # Advance both clocks past the end of the walk while looking away.
    p=page(browser,1280,790,'no-preference')
    p.add_init_script("""{
     let original=performance.now.bind(performance)
     window.elapsed=0
     performance.now=()=>original()+window.elapsed
     const raf=window.requestAnimationFrame.bind(window)
     window.requestAnimationFrame=fn=>raf(t=>fn(t+window.elapsed))
    }""")
    start(p,street+'fr&engine=light')
    actor=performer(p,'walker')
    p.keyboard.press('p')
    p.wait_for_timeout(350)
    fixed=ink(actor)
    p.evaluate('window.elapsed+=10000')
    p.wait_for_timeout(450)
    assert ink(actor)==fixed
    p.keyboard.press('p')
    p.keyboard.press('r')
    p.wait_for_selector('[data-detail~="start-south"]')
    p.wait_for_timeout(300)
    p.evaluate('window.elapsed+=48000')
    p.keyboard.press('r')
    p.wait_for_selector('[data-detail~="start"]')
    p.wait_for_timeout(1250)
    assert not actor.count()
    k(p,'menu').click()
    k(p,'replay').click()
    live(performer(p,'walker'),p)
    print('rewind ok')
    p.emulate_media(reduced_motion='reduce')
    p.wait_for_timeout(220)
    still=ink(actor)
    p.wait_for_timeout(350)
    assert still==ink(actor)
    p.emulate_media(reduced_motion='no-preference')
    live(actor,p)
    print('accessibility change ok')
    assert not errors,errors
    p.close()

def reduced(browser):
    p=page(browser,390,844)
    start(p,street+'fr&engine=light')
    group=performer(p,'walker')
    still=ink(group)
    p.wait_for_timeout(475)
    assert ink(group)==still
    k(p,'menu').click()
    assert not k(p,'freeze').count() and not k(p,'replay').count()
    p.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
        reduced(browser)
        rewind(browser)
        thresholds(browser)
        overtake(browser,1360,844,'light','desktop')
        overtake(browser,390,844,'gl','mobile')
        lane(browser,1440,900,'light','fr','desktop')
        lane(browser,390,844,'gl','es','mobile')
        browser.close()
        for name,case in [('webkit','wk'),('firefox','ff')]:
            if '--'+name not in sys.argv:continue
            runner=getattr(pw,name)
            browser=runner.launch(executable_path=runner.executable_path)
            overtake(browser,980,700,'light',case)
            lane(browser,980,700,'light','en',case)
            browser.close()
        assert not errors,errors
