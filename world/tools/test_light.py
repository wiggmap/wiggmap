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
    for lum in ('dawn','day','dusk','night'):
        ink,ground=g.evaluate("s=>{document.documentElement.dataset.sky=s;document.body.style.transition='none';const c=getComputedStyle(document.body);return [c.color,c.backgroundColor]}",lum)
        assert ink=='rgb(42, 27, 48)',ink
        assert min(map(int,ground[4:-1].split(',')))>210,ground
    assert not errs,errs
    print('light OK')
