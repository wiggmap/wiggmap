"""Reproject each authored walk with the actual renderer, off the public site.

Run the pilot locally on port 3000, then python3 world/tools/cinema-views.py.
Use --output DIR for private contact sheets. The optional module mounted in
the test page is the project's own renderer. No network outside localhost.
"""
import argparse
import base64
import pathlib
import shutil
from playwright.sync_api import sync_playwright

args = argparse.ArgumentParser()
args.add_argument('--output', type=pathlib.Path)
args.add_argument('--port', type=int, default=3000)
settings = args.parse_args()
if settings.output:
    settings.output.mkdir(parents=True, exist_ok=True)
root = f'http://127.0.0.1:{settings.port}/world/'
cases = sorted(p.stem for p in (pathlib.Path(__file__).resolve().parents[1] / 'destinations').glob('*.json'))

test = """async ([city,low,output])=>{
  const {streetSpace}=await import('./lib/cinema-space.js')
  const canvas=document.createElement('canvas')
  const space=await streetSpace(canvas,'media/workshop/'+city+'/set.json',{low})
  const gl=canvas.getContext('webgl2')
  const samples=[]
  const W=low?288:640,H=low?512:360
  const frames=[]
  function render(pose){
    space.view({...pose,pitch:-.02,fov:low?74:59},W,H)
    space.compose()
    const img=new Uint8Array(W*H*4)
    gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,img)
    if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('GPU error')
    return img
  }
  function change(a,b){
    let delta=0
    for(let i=0;i<a.length;i+=4)delta+=Math.abs(a[i+1]-b[i+1])
    return delta/(W*H)
  }
  const route=space.set.route
  const first=render(route[0])
  try{
    for(const pose of route){
      const pixels=render(pose)
      if(output)frames.push(canvas.toDataURL('image/jpeg',.91))
      const moved=render({...pose,x:pose.x+.68})
      const reverse=render({...pose,heading:pose.heading+Math.PI})
      const lateral=change(pixels,moved),turn=change(pixels,reverse)
      if(lateral<1||turn<1)throw Error('Blank or static scene')
      samples.push([lateral,turn])
    }
    const back=render(route[0])
    if(first.some((c,i)=>c!==back[i]))throw Error('Same pose changed after round trip')
  }finally{
    space.stop()
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return {frames,count:route.length,min:Math.min(...samples.flat()).toFixed(2)}
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    for city in cases:
        for low in (False, True):
            page = browser.new_page()
            page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(root) else r.abort())
            page.route(root+'cinema-test', lambda r: r.fulfill(status=200, content_type='text/html', body='<!doctype html>'))
            page.goto(root+'cinema-test')
            result = page.evaluate(test, [city, low, bool(settings.output)])
            tier = 'low' if low else 'full'
            for i, frame in enumerate(result['frames']):
                target = settings.output / f'{city}-{tier}-{i}.jpg'
                target.write_bytes(base64.b64decode(frame.split(',', 1)[1]))
            print(city, tier, result['count'], 'stops. Min green deviation', result['min'], 'of 255. Exact return.')
            page.close()
    browser.close()
