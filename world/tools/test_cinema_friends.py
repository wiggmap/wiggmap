"""Use the pilot server and WIGG_PORT as in test_kyoto.py. Pass --webkit
for an additional renderer. WIGG_SHOTS optionally saves a contact sheet.
"""
import os
from pathlib import Path
from shutil import which
import sys
from playwright.sync_api import sync_playwright


def check(browser, name):
    p = browser.new_page(viewport={"width": 1800, "height": 900})
    p.goto("http://127.0.0.1:" + os.getenv("WIGG_PORT", "3000") + "/world/lib/kyoto-procession.js")
    result = p.evaluate("""async()=>{
      const {costume,pedestrians}=await import('./kyoto-procession.js')
      const asset=async file=>{
        const img=new Image()
        img.src='../media/kyoto/'+file+'.webp'
        await img.decode()
        return img
      }
      const atlas={friends:await asset('crossing/friends'),original:await asset('presence/figures')}
      const sheet=document.createElement('canvas'),s=sheet.getContext('2d')
      sheet.width=1800;sheet.height=900
      sheet.style='position:fixed;inset:0'
      document.body.replaceChildren(sheet)
      s.fillStyle='#938579'
      s.fillRect(0,0,1800,900)
      let worst=0,frames=0
      for(const small of [true,false]){
        for(const actor of pedestrians(0,1.09).slice(1)){
          const figure=costume(actor.kind,small)
          const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true})
          const [,,w,h]=figure.box
          c.width=w;c.height=h
          function pose(angle,depth){
            g.clearRect(...figure.box)
            figure.paint(g,atlas,1.09,actor,{angle,depth})
            if(!g.getTransform().isIdentity)throw Error('leaked transform')
            frames++
            return g.getImageData(0,0,w,h).data
          }
          const signatures=new Set()
          // Inspect the exact locations of the former texture and rig cuts.
          for(const [i,bearing] of [-Math.PI,-2.24,-1.17,-.49,0,.49,1.17,2.24,Math.PI].entries()){
            for(const distance of [.68,4]){
              const a=pose(bearing-.0001,distance)
              const b=pose(bearing+.0001,distance)
              let total=0,difference=0,ink=0
              for(let k=3;k<a.length;k+=4){
                if(a[k]>128||b[k]>128){
                  total++
                  ink+=a[k-2]
                  if(Math.abs(a[k]-b[k])+Math.abs(a[k-2]-b[k-2])>45)difference++
                }
              }
              if(total<.27*figure.scale**2)throw Error('empty silhouette')
              if(distance===4)signatures.add(ink)
              worst=Math.max(worst,difference/total)
            }
            if(!small){
              const y=actor.kind==='coat'?0:450
              // WebKit can defer sampling a mutable source until the end of
              // this loop. Each panel needs the pixels from its own pose.
              const still=document.createElement('canvas')
              still.width=w;still.height=h
              still.getContext('2d').putImageData(g.getImageData(0,0,w,h),0,0)
              s.drawImage(still,w/2-.5*figure.scale,0,figure.scale,2.25*figure.scale,i*200,y,200,450)
            }
          }
          if(signatures.size<8)throw Error('camera failed to turn')
        }
      }
      return {worst,frames}
    }""")
    print(name, result)
    assert result["worst"] < .03, result
    if os.getenv("WIGG_SHOTS"):
        p.screenshot(path=Path(os.environ["WIGG_SHOTS"]) / ("friends-" + name + ".png"))
    p.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which("chromium"))
        check(browser, "chromium")
        browser.close()
        if "--webkit" in sys.argv:
            browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
            check(browser, "webkit")
            browser.close()
