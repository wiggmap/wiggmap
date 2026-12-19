"""One local cold-load sample per viewport. No network shaping, no device claim."""
from playwright.sync_api import sync_playwright
from shutil import which
import json

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    for width,height,lite in [(1440,900,False),(390,844,True)]:
        page=browser.new_page(viewport=dict(width=width,height=height),reduced_motion='reduce')
        page.add_init_script("""new PerformanceObserver(l=>{
          window.delays=[...(window.delays||[]),...l.getEntries().map(e=>Math.round(e.duration))]
        }).observe({type:'longtask',buffered:true})""")
        page.goto('http://localhost:3000/world/?lang=fr'+('&lite' if lite else ''))
        page.wait_for_selector('#planet[data-engine]')
        ready=page.evaluate("Math.round(performance.now())")
        page.wait_for_timeout(1200)
        sample=page.evaluate("""()=>{
          const a=performance.getEntriesByType('resource')
          return {
            engine:document.querySelector('#planet').dataset.engine,
            thread:document.querySelector('#planet').dataset.thread,
            requests:a.length,bytes:a.reduce((s,v)=>s+v.decodedBodySize,0),
            external:a.filter(e=>new URL(e.name).origin!==location.origin).length,
            legacy:a.filter(e=>e.name.includes('/data/countries')||e.name.includes('/lib/cities-')).length,
            longTasks:window.delays||[],firstContent:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime)
          }
        }""")
        sample['ready']=ready
        print(width,json.dumps(sample),flush=True)
        assert not sample['external'] and not sample['legacy']
        assert sample['engine']==('2d' if lite else '3d')
        page.close()
    browser.close()
