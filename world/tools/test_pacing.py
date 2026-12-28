"""One local animation scheduling sample per place, not a device benchmark.
Wait for the camera to settle both before and after the gesture. Check that
the full buffer comes back. Keep the 26-frame sequence for comparisons.
"""
from playwright.sync_api import sync_playwright
from shutil import which
from statistics import median

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    for dest in ['japan','iceland']:
        p=browser.new_page(viewport=dict(width=1440,height=900))
        p.goto('http://localhost:3000/world/?lang=fr&view=relief&id='+dest)
        p.wait_for_selector('.sculpt[data-engine=webgl2] #cut-mid:not(:empty)')
        p.wait_for_timeout(1700)
        steps=p.evaluate("""async()=>{
          const view=document.querySelector('canvas[role=application]')
          const list=[]
          let last=0
          for(let i=0;i<26;i++){
            view.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}))
            const ts=await new Promise(r=>requestAnimationFrame(r))
            if(last)list.push(ts-last)
            last=ts
          }
          return list
        }""")
        print(dest,'median ms',round(median(steps),1),'p90',round(sorted(steps)[22]),flush=True)
        p.wait_for_timeout(1600)
        assert p.eval_on_selector('#land-canvas canvas','c=>c.width===c.clientWidth && c.height===c.clientHeight')
        p.close()
    browser.close()
