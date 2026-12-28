"""Reproject each authored walk with the actual renderer, off the public site.

Run python3 world/tools/cinema-views.py.
Use --output DIR for private contact sheets. The optional module mounted in
the test page is the project's own renderer. No network outside localhost.
"""
import argparse
import base64
import pathlib
import shutil
from playwright.sync_api import sync_playwright
from cinema_local import open_scene

args = argparse.ArgumentParser()
args.add_argument('--full-only', action='store_true')
args.add_argument('--actors', action='store_true', help='Exercise pedestrians as well as transit')
args.add_argument('cities', nargs='*')
args.add_argument('--output', type=pathlib.Path)
args.add_argument('--port', type=int, default=3000)
settings = args.parse_args()
if settings.output:
    settings.output.mkdir(parents=True, exist_ok=True)
root = f'http://127.0.0.1:{settings.port}/world/'
cases = sorted(p.stem for p in (pathlib.Path(__file__).resolve().parents[1] / 'destinations').glob('*.json'))

if settings.cities:
    if not set(settings.cities) <= set(cases):
        args.error('unknown district')
    cases = settings.cities

test = """async ([city,low,output,actors])=>{
  const {streetSpace}=await import('./lib/cinema-space.js')
  const canvas=document.createElement('canvas')
  document.body.appendChild(canvas)
  const quality=actors?(low?'low':'high'):undefined
  const space=await streetSpace(canvas,'media/workshop/'+city+'/set.json',{low,quality})
  const gl=canvas.getContext('webgl2')
  const samples=[]
  const W=low?288:640,H=low?512:360
  const frames=[]
  function render(pose,time=0){
    const lens={pitch:-.02,...pose,fov:low?74:59}
    if(space.animate)space.animate(lens,time,W,H)
    else {space.view(lens,W,H);space.compose()}
    if(actors&&space.set.people?.length){
      if(space.crowd?.length!==space.set.people.length)throw Error('Missing ground contacts')
      if(!space.crowd.every(a=>Number.isFinite(a.s)&&Number.isFinite(a.x)))
        throw Error('Invalid ground contact')
    }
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
  const {route,rooms,store}=space.set
  const cameras=route.slice()
  if(store){
    const [x,s,heading]=rooms[0].target
    cameras.push({x:store.x,s,heading,y:1.56+rooms[0].height/2},
                 {x,s,heading,y:1.56+rooms[0].height,pitch:-.054})
  }
  const first=render(route[0])
  let traffic=null
  try{
    for(const pose of cameras){
      const pixels=render(pose)
      if(output)frames.push(canvas.toDataURL('image/jpeg',.91))
      const moved=render({...pose,x:pose.x+.68})
      const reverse=render({...pose,heading:pose.heading+Math.PI})
      const lateral=change(pixels,moved),turn=change(pixels,reverse)
      if(lateral<1||turn<1)throw Error('Blank or static scene')
      samples.push([lateral,turn])
    }
    if(space.set.motion?.length){
      if(!space.animate)throw Error('Missing transit animation')
      const boat=space.set.motion.some(m=>m.kind==='boat')
      const station=boat?route.at(-1):route[0]
      traffic=change(render(station,0),render(station,1.3))
      if(traffic<.01)throw Error('Transit did not change image')
    }
    const back=render(route[0])
    if(first.some((c,i)=>c!==back[i]))throw Error('Same pose changed after round trip')
  }finally{
    space.stop()
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return {frames,traffic,count:cameras.length,min:Math.min(...samples.flat()).toFixed(2)}
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    for city in cases:
        for low in ([False] if settings.full_only else [False, True]):
            page = browser.new_page(service_workers='block')
            open_scene(page, root)
            result = page.evaluate(test, [city, low, bool(settings.output), settings.actors])
            tier = 'low' if low else 'full'
            for i, frame in enumerate(result['frames']):
                target = settings.output / f'{city}-{tier}-{i}.jpg'
                target.write_bytes(base64.b64decode(frame.split(',', 1)[1]))
            print(city, tier, result['count'], 'stops. Min green deviation', result['min'], 'of 255. Exact return.',
                  'Motion change' if settings.actors else 'Transit change', round(result['traffic'], 3) if result['traffic'] is not None else 'n/a', flush=True)
            page.close()
    browser.close()
