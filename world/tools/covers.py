"""Render the introductory frame with the same textures and camera as the atlas.
Run against the local pilot. No screenshot of a site or third party service.
"""
from pathlib import Path
from base64 import b64decode
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(reduced_motion='reduce')
    page.goto('http://localhost:3000/world/?view=saved')
    page.wait_for_selector('#head button')
    images = page.evaluate("""async()=>{
      const {gpu}=await import('./lib/planet.js')
      const canvas=document.createElement('canvas')
      const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,depth:false,preserveDrawingBuffer:true})
      const textures=await Promise.all(['daymap','nightmap','clouds'].map(async name=>createImageBitmap(await(await fetch('./media/'+name+'.webp')).blob())))
      const render=gpu(canvas,gl,textures,new Uint8Array(4096*2048))
      return [[20,113],[-26,-59],[47,-11]].map(([lat,lon])=>{
        render({lat,lon,zoom:1,highlight:0,size:576,dpr:1,palette:new Uint8Array(1024)},[-.773,.481,.414],false)
        return canvas.toDataURL('image/webp',.81).split(',')[1]
      })
    }""")
    for key, image in zip(('kyoto', 'rio', 'fjord'), images):
        data = b64decode(image)
        assert data[8:12] == b'WEBP' and len(data) > 8000
        (root/'media'/f'sphere-{key}.webp').write_bytes(data)
        print(key, len(data))
    browser.close()
