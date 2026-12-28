"""Generate offline 360° stills from the actual workshop scene renderer.

From the repository root run
python world/tools/cinema-panorama.py [city ...]. No external resources.
Kyoto already has matching stills from its offline ray tracer.
"""
import argparse
import base64
import json
import pathlib
import shutil
from playwright.sync_api import sync_playwright
from cinema_local import open_scene

parser = argparse.ArgumentParser()
parser.add_argument('cities', nargs='*')
parser.add_argument('--port', type=int, default=3000)
parser.add_argument('--output', type=pathlib.Path)
parser.add_argument('--covers', action='store_true', help='Only update the small city menu images')
args = parser.parse_args()
root = f'http://127.0.0.1:{args.port}/world/'
workshop = pathlib.Path(__file__).resolve().parents[1] / 'media/workshop'
cities = sorted(p.parent.name for p in workshop.glob('*/set.json'))

# Sample six overlapping rectilinear lenses per authored camera centre.
# Their extra border keeps bilinear reads away from the adjacent cube face.
capture = """async ([city,covers])=>{
  const {streetSpace}=await import('./lib/cinema-space.js')
  const canvas=document.createElement('canvas')
  const space=await streetSpace(canvas,'media/workshop/'+city+'/set.json')
  const gl=canvas.getContext('webgl2')
  const image=document.createElement('canvas')
  const w=image.width=1792,h=image.height=w/2
  const ctx=image.getContext('2d',{alpha:false})
  const pano=ctx.createImageData(w,h)
  const n=660,l=n/2-2,fov=360/Math.PI*Math.atan(n*.5/l)
  const views=[[0,0],[1,0],[2,0],[-1,0],[0,1],[0,-1]]
  const faces=views.map(()=>new Uint8Array(n*n*4))
  const frames=[]
  try{
    const start=space.set.route[0]
    space.view({...start,pitch:-.02,fov:43},652,222)
    space.compose()
    frames.push(canvas.toDataURL('image/webp',.79))
    if(covers||city==='kyoto')return frames
    const shots=[...space.set.route]
    if(space.set.store){
      const {target:[x,s],height}=space.set.rooms[0]
      shots.push({x,s,y:1.56+height})
    }
    for(const point of shots){
      for(const [i,[yaw,tilt]] of views.entries()){
        space.view({...point,heading:yaw*Math.PI/2,pitch:tilt*Math.PI/2,fov},n,n)
        space.compose()
        gl.readPixels(0,0,n,n,gl.RGBA,gl.UNSIGNED_BYTE,faces[i])
        if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('GPU error')
      }
      for(let j=0;j<h;j++){
        const latitude=Math.PI*(.5-(j+.5)/h)
        const y=Math.sin(latitude),r=Math.cos(latitude)
        for(let i=0;i<w;i++){
          const a=Math.PI*2*((i+.5)/w-.5)
          const x=r*Math.sin(a),z=r*Math.cos(a)
          const d=Math.max(Math.abs(x),Math.abs(y),Math.abs(z))
          let face,u,v
          if(d===Math.abs(y)){
            face=y>0?4:5
            u=x
            v=y>0?-z:z
          }else{
            v=y
            if(d===Math.abs(z)){face=z>0?0:2;u=z>0?x:-x}
            else {face=x>0?1:3;u=x>0?-z:z}
          }
          u=n*.5-.5+l*u/d
          v=n*.5-.5+l*v/d
          const p=Math.floor(u),q=Math.floor(v),fx=u-p,fy=v-q
          const src=faces[face],d0=(j*w+i)*4
          for(let c=0;c<3;c++){
            const t=4*(q*n+p)+c,b=t+4*n
            const top=src[t]+(src[t+4]-src[t])*fx
            const bottom=src[b]+(src[b+4]-src[b])*fx
            pano.data[d0+c]=top+(bottom-top)*fy
          }
          pano.data[d0+3]=255
        }
      }
      ctx.putImageData(pano,0,0)
      frames.push(image.toDataURL('image/webp',.81))
    }
    return frames
  }finally{
    space.stop()
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    for city in args.cities or cities:
        if city not in cities:
            parser.error('unknown scene')
        page = browser.new_page(service_workers='block')
        open_scene(page, root)
        frames = page.evaluate(capture,[city,args.covers])
        dest = (args.output or workshop)/city/'panorama'
        route = json.loads((workshop/city/'set.json').read_text())['route']
        dest.mkdir(exist_ok=True,parents=True)
        for i, frame in enumerate(frames):
            assert frame.startswith('data:image/webp;')
            content = base64.b64decode(frame.split(',',1)[1])
            file='cover.webp' if i==0 else 'room.webp' if i>len(route) else f'{i-1}.webp'
            (dest/file).write_bytes(content)
            print(city,file,len(content),'bytes',flush=True)
        page.close()
    browser.close()
