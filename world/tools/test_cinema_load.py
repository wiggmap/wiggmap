"""One local sample in Chromium without WebGL. Synthetic CPU pressure only."""
from shutil import which
from playwright.sync_api import sync_playwright
import json

base='http://localhost:3000/world/?lang=fr&view=place&id=kyoto&scene=street&stand=0&lite'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-webgl'])
    for width,height,rate in [(1366,768,1),(390,844,4)]:
        page=browser.new_page(viewport=dict(width=width,height=height),reduced_motion='reduce')
        devtools=page.context.new_cdp_session(page)
        devtools.send('Emulation.setCPUThrottlingRate',{'rate':rate})
        page.add_init_script("""window.visits=0
        const write=CanvasRenderingContext2D.prototype.putImageData
        CanvasRenderingContext2D.prototype.putImageData=function(...args){
          if(this.canvas?.closest('.cn-screen'))window.visits++
          return write.apply(this,args)
        }""")
        page.goto(base)
        page.wait_for_selector('.cinema[data-at=lane]:not([aria-busy])')
        sample=page.evaluate("""()=>{
          const a=performance.getEntriesByType('resource')
          return {
            ready:Math.round(performance.now()),requests:a.length,bytes:a.reduce((s,v)=>s+v.decodedBodySize,0),
            cinema:a.filter(e=>e.name.includes('/media/cinema/')).reduce((s,v)=>s+v.decodedBodySize,0),
            external:a.filter(e=>new URL(e.name).origin!==location.origin).length,
            archives:a.filter(e=>e.name.includes('/media/documentary/')).length,
            firstContent:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime)
          }
        }""")
        assert not sample['external'] and not sample['archives'] and 380000<sample['cinema']<500000,sample
        page.click('[data-st=real]')
        page.click('[data-doc-action=sphere]')
        page.wait_for_selector('.cn-screen canvas[data-ready]')
        page.wait_for_timeout(450)
        sample['panPerSecond']=page.evaluate("""()=>new Promise(resolve=>{
          const start=performance.now(), n=window.visits
          function turn(){
            const dt=performance.now()-start
            if(dt>=2400){ resolve(Math.round(1000*(window.visits-n)/dt));return }
            document.querySelector('.cn-screen canvas').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}))
            requestAnimationFrame(turn)
          }
          turn()
        })""")
        print(width,rate,json.dumps(sample),flush=True)
        assert sample['panPerSecond']>0
        page.wait_for_timeout(400)
        writes=page.evaluate('visits')
        page.wait_for_timeout(220)
        assert page.evaluate('visits')==writes
        page.close()
    browser.close()
