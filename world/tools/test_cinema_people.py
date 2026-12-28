"""Street actors on the pilot server. Set WIGG_PORT, WIGG_BROWSER or WIGG_SHOTS."""
import os
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright


SCRIPT = """async low=>{
  const {pavement}=await import('./cinema-pavement.js')
  const {stride}=await import('./cinema-drive.js')
  const {extras}=await import('./cinema-extras.js')
  const report=[]
  const sheet=document.createElement('canvas'),s=sheet.getContext('2d')
  sheet.width=1440;sheet.height=1200
  sheet.style='position:fixed;inset:0'
  document.body.replaceChildren(sheet)
  s.fillStyle='#938579'
  s.fillRect(0,0,sheet.width,sheet.height)
  for(const [row,id] of ['lisbon','bangkok','new-york'].entries()){
    const set=await (await fetch('../media/workshop/'+id+'/set.json')).json()
    const {people,bounds}=set
    const i=people.findIndex(a=>a.kind==='stroll')
    if(i<0)throw Error('Missing performer in '+id)
    const fit=people[i]
    // 117 simulated seconds. Cross the street at a walking and jogging
    // pace, then stand still in a lane during an oncoming encounter.
    let nearest=Infinity,separation=Infinity,speed=0,stops=0
    for(const x of [-.92,-.55,0,.72,.95])for(const v of [-1.7,0,1.75,2.4,'weave']){
      const {move,crowd}=pavement(people,bounds.s)
      const pose={x,s:v<0?bounds.s[1]:v?0:13,heading:0}
      for(let f=0;f<117*24;f++){
        if(v==='weave')Object.assign(pose,stride(pose,Math.sin(.87*f/24),1,1.75/24,bounds,crowd))
        else if(v)Object.assign(pose,stride(pose,0,Math.sign(v),Math.abs(v)/24,bounds,crowd))
        const prev=crowd.map(a=>[a.x,a.s])
        move(pose,f/24)
        for(const [j,a] of crowd.entries()){
          if(![a.x,a.s,a.d,a.heading,a.speed].every(Number.isFinite))throw Error('Invalid pose')
          if(a.opacity<=.2)continue
          if(a.speed===0)stops++
          nearest=Math.min(nearest,Math.hypot(a.x-pose.x,a.s-pose.s))
          for(let k=0;k<j;k++)separation=Math.min(separation,Math.hypot(a.x-crowd[k].x,a.s-crowd[k].s))
          if(f)speed=Math.max(speed,24*Math.hypot(a.x-prev[j][0],a.s-prev[j][1]))
        }
      }
    }
    const ac=new AbortController()
    const draw=await extras(sheet,set,low,ac.signal)
    const sample=(a,t)=>{
      const pose={x:fit.x+2.55*Math.sin(a),s:fit.at-2.55*Math.cos(a),heading:-a,pitch:0,fov:57}
      const ly=draw(pose,t).find(l=>l.canvas.dataset.actor==='passer-'+fit.face)
      if(!ly||!ly.matrix.every(Number.isFinite))throw Error('Missing view')
      return ly
    }
    const first=sample(0,0).canvas.toDataURL()
    const signatures=new Set()
    for(let n=0;n<8;n++){
      const layer=sample(n*Math.PI/4,.053*n)
      const {canvas:c,ctx}=layer
      const im=ctx.getImageData(0,0,c.width,c.height)
      let ink=0
      for(let k=3;k<im.data.length;k+=4)if(im.data[k]>150)ink+=im.data[k-2]
      if(ink<80000)throw Error('Empty frame')
      signatures.add(ink)
      // Snapshot mutable sources for WebKit before preparing the next pose.
      const copy=document.createElement('canvas')
      copy.width=c.width;copy.height=c.height
      copy.getContext('2d').putImageData(im,0,0)
      const unit=c.width/1.52
      s.drawImage(copy,c.width/2-unit*.5,0,unit,unit*2.22,180*n,row*400,180,400)
    }
    sample(0,1.3)
    const same=sample(0,0).canvas.toDataURL()===first
    ac.abort()
    if(draw({},4).length)throw Error('Aborted performer')
    report.push({id,nearest,separation,speed,stops,same,views:signatures.size})
  }
  return report
}"""


def main():
    name = os.environ.get('WIGG_BROWSER', 'chromium')
    with sync_playwright() as pw:
        browser = (pw.webkit.launch(executable_path=pw.webkit.executable_path) if name == 'webkit'
                   else pw.chromium.launch(executable_path=which('chromium')))
        page = browser.new_page(viewport={'width': 1440, 'height': 1200})
        port = os.environ.get('WIGG_PORT', '3000')
        page.goto(f'http://127.0.0.1:{port}/world/lib/cinema-extras.js')
        reports = page.evaluate(SCRIPT, bool(os.environ.get('WIGG_LOW')))
        if os.environ.get('WIGG_SHOTS'):
            page.screenshot(path=Path(os.environ['WIGG_SHOTS']) / f'people-{name}.jpg')
        browser.close()
    for item in reports:
        print(name, item)
        assert item['nearest'] >= .58 and item['separation'] >= .58
        assert item['speed'] < 3.3 and item['stops']
        assert item['same'] and item['views'] == 8


if __name__ == '__main__':
    main()
