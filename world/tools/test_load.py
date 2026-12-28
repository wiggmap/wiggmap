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
            day:a.filter(e=>e.name.includes('/lib/day.js')||e.name.includes('/ridges/')||e.name.includes('/day.css')).length,
            legacy:a.filter(e=>e.name.includes('/data/countries')||e.name.includes('/lib/cities-')).length,
            longTasks:window.delays||[],firstContent:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime)
          }
        }""")
        sample['ready']=ready
        print(width,json.dumps(sample),flush=True)
        assert not sample['external'] and not sample['legacy'] and not sample['day']
        assert sample['engine']==('2d' if lite else '3d')
        page.close()
        page=browser.new_page(viewport=dict(width=width,height=height),reduced_motion='reduce')
        page.add_init_script("""new PerformanceObserver(l=>{
          window.delays=[...(window.delays||[]),...l.getEntries().map(e=>Math.round(e.duration))]
        }).observe({type:'longtask',buffered:true})""")
        page.goto('http://localhost:3000/world/?lang=fr&view=day&id=kyoto&date=2027-05-18')
        page.wait_for_selector('#lookout[data-ready]')
        hero=page.evaluate('Math.round(performance.now())')
        page.wait_for_selector('.habit-year')
        sample=page.evaluate("""()=>{
          const a=performance.getEntriesByType('resource')
          return {
            ready:Math.round(performance.now()),
            requests:a.length,bytes:a.reduce((s,v)=>s+v.decodedBodySize,0),
            external:a.filter(e=>new URL(e.name).origin!==location.origin).length,
            climate:a.filter(e=>e.name.includes('/daily.json')).length,
            globe:!!document.querySelector('#planet[data-engine]'),
            ridges:a.filter(e=>e.name.includes('/ridges/')).length,
            longTasks:window.delays||[],firstContent:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime)
          }
        }""")
        assert not sample['climate'] and not sample['globe'] and not sample['external']
        assert sample['ridges']==1
        sample['hero']=hero
        start=page.evaluate('performance.now()')
        page.click('#habit-find')
        page.wait_for_selector('.rank-time')
        sample['rankingMs']=round(page.evaluate('performance.now()')-start)
        print(width,'day',json.dumps(sample),flush=True)
        page.close()
    browser.close()
