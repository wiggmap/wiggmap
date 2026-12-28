"""The page takes the light of the place, and the ink never changes."""
from playwright.sync_api import sync_playwright
import os
base=os.environ.get('WIGG','http://127.0.0.1:3000/world/')
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page();errs=[]
    g.on('pageerror',lambda e:errs.append(str(e)))
    g.goto(base+'?lite&lang=fr&view=stories');g.wait_for_selector('.shelf')
    sky=lambda lat,lon,at:g.evaluate("async a=>(await import('./lib/light.js')).lightAt({lat:a[0],lon:a[1]},Date.parse(a[2]))",[lat,lon,at])
    assert sky(13.75,100.5,'2026-12-26T05:00:00Z')=='day'      # Bangkok, noon
    assert sky(13.75,100.5,'2026-12-26T17:00:00Z')=='night'    # Bangkok, midnight
    assert sky(13.75,100.5,'2026-12-26T11:00:00Z')=='dusk'     # Bangkok, 18:00
    assert sky(13.75,100.5,'2026-12-26T23:40:00Z')=='dawn'     # Bangkok, 06:40
    assert sky(69.65,18.96,'2026-12-26T11:00:00Z') in('dawn','dusk')  # Tromso, polar night at noon
    # Every place has its own colours, and ink stays readable on all of them.
    bad=g.evaluate("""async()=>{
      const {palettes}=await import('./lib/palettes.js'),{db}=await import('./lib/catalog.js'),{dress}=await import('./lib/light.js')
      const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),box=document.body.appendChild(document.createElement('i'));box.style.background='var(--poster)'
      const lum=([r,g,b])=>[r,g,b].map(x=>(x/=255)<=.03928?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)
      const bad=[]
      for(const p of Object.values(db)){
        if(!palettes[p.id]){bad.push(p.id);continue}
        dress(p);c.fillStyle=getComputedStyle(box).backgroundColor;c.fillRect(0,0,1,1)
        if((lum(c.getImageData(0,0,1,1).data)+.05)/(lum([84,67,91])+.05)<5)bad.push(p.id)
      }
      return bad}""")
    assert not bad,bad
    assert not errs,errs
    print('light OK')
