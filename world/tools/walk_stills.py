"""Render the 32 lightweight alternatives from the same geometry and camera marks."""
from base64 import b64decode
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

folder = Path("world/media/doors")
folder.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    for city in ('kyoto','rio-de-janeiro'):
        page=browser.new_page()
        page.goto('http://localhost:3000/world/?view=saved')
        page.wait_for_selector('.notebook')
        page.evaluate("""async id=>{
          const {sets,cameraAt}=await import('./lib/legacy-cameras.js')
          const {district}=await import('./lib/walk-mesh.js')
          const {camera}=await import('./lib/walk-light.js')
          const canvas=document.createElement('canvas'),rio=id!=='kyoto'
          canvas.width=1280;canvas.height=832
          const scene=camera(canvas,district(rio),rio)
          window.frame=([k,hour])=>{
            scene.render(cameraAt(sets[id],k),hour,0,1.48,canvas.width/canvas.height)
            return canvas.toDataURL('image/webp',.84).split(',')[1]
          }
        }""",city)
        for hour in range(4):
            for stop in range(4):
                data=b64decode(page.evaluate('args=>frame(args)',[stop,hour]))
                assert data[:4]==b'RIFF' and len(data)>6000
                (folder/f'{city}-{stop}-{hour}.webp').write_bytes(data)
            print(city,hour)
        page.close()
    browser.close()
