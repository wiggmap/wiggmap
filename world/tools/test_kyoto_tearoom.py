"""Verify the live Kyoto set from the pavement to the tea garden and back.

python3 world/tools/test_kyoto_tearoom.py
WIGG_SHOTS=/tmp python3 world/tools/test_kyoto_tearoom.py --webkit
"""
import base64
import os
from pathlib import Path
from shutil import which
import sys

from playwright.sync_api import sync_playwright


root = 'http://127.0.0.1:' + os.getenv('WIGG_PORT', '3000') + '/world/'
probe = """async ([low,shots])=>{
    const {streetSpace}=await import('./lib/cinema-space.js')
    const canvas=document.createElement('canvas')
    const folder='media/kyoto/free/'
    const space=await streetSpace(canvas,folder+'set.json',{low,software:true})
    const gl=canvas.getContext('webgl2')
    const {rooms,panels,textures}=space.set
    const room=rooms.find(r=>r.id==='tea')
    const index=textures.indexOf('curtain.webp')
    const opening=panels.find(p=>p[9]===index)
    if(opening[0]!==room.threshold)throw Error('Door no longer on the facade')
    const door=new Image()
    door.src=folder+(low?'low/':'')+textures[index]
    await door.decode()
    const sample=document.createElement('canvas').getContext('2d')
    sample.canvas.width=door.width
    sample.canvas.height=door.height
    sample.drawImage(door,0,0)
    function alpha(s,y){
        return sample.getImageData((s-opening[2])*door.width/opening[5],
          (y-opening[1])*door.height/opening[7],1,1).data[3]
    }
    for(const s of [7.05,8,8.95])for(const y of [.22,1.56,1.93])
        if(alpha(s,y)>8)throw Error('Blocked entrance')
    if(alpha(6.6,1.6)<240||alpha(8,2.38)<240)throw Error('Missing doorframe')
    const frames=[],w=low?288:640,h=low?512:380
    const route=[
      ['outside',0,8,-90,-4],['threshold',-3.1,8,-90,-7],['inside',-3.8,8,-90,-8],
      ['table',-6.1,8,180,-15],['counter',-6.46,8,0,-12],
      ['window',-7.9,8,-90,-6],['garden',-8.74,7.53,-79,-12],
      ['return',-7.9,8,90,-7],['exit',-3.86,8,90,-3]
    ]
    function draw([tag,x,s,yaw,tilt]){
        if(x<room.threshold&&!room.bounds.some(([a,b,c,d])=>x>=a&&x<=b&&s>=c&&s<=d))
            throw Error('Camera outside room path')
        space.view({x,s,y:1.56+(x<room.threshold?room.height:0),
            heading:yaw*Math.PI/180,pitch:tilt*Math.PI/180,fov:low?78:60},w,h)
        space.compose()
        const buffer=new Uint8Array(w*h*4)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buffer)
        if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('WebGL draw failed')
        return buffer
    }
    try{
        const first=draw(route[0])
        let last
        for(const pose of route){
            const now=draw(pose)
            if(last){
                let change=0
                for(let i=1;i<now.length;i+=4)change+=Math.abs(now[i]-last[i])
                if(change<w*h)throw Error('Stationary image at '+pose[0])
            }
            if(shots)frames.push([pose[0],canvas.toDataURL('image/jpeg',.92)])
            last=now
        }
        const again=draw(route[0])
        if(again.some((p,i)=>p!==first[i]))throw Error('Different view after returning')
    } finally {
        space.stop()
        gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
    return {frames,count:route.length}
}"""


def verify(browser, low):
    shots = os.getenv('WIGG_SHOTS')
    page = browser.new_page()
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(root) else r.abort())
    page.route(root+'tea-test', lambda r: r.fulfill(body='<!doctype html>', content_type='text/html'))
    page.goto(root+'tea-test')
    result = page.evaluate(probe, [low, bool(shots)])
    tier = 'low' if low else 'full'
    for name, encoded in result['frames']:
        filename = Path(shots) / ('kyoto-tea-' + tier + '-' + name + '.jpg')
        filename.write_bytes(base64.b64decode(encoded.split(',', 1)[1]))
    print(tier, result['count'], 'poses, clear opening, exact return', flush=True)
    page.context.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = (pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv
                   else pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader']))
        try:
            for low in (False, True):
                verify(browser, low)
        finally:
            browser.close()
