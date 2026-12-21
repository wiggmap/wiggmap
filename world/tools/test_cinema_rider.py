"""Regression for a close pass around the woman walking her bicycle.

Start the pilot on WIGG_PORT (default 3000). Set WIGG_BROWSER=webkit to run
the same measurements in WebKit. Only the body is sampled; the cycle supplies
its actual steering and grip coordinates, without hiding any detached limbs.
"""
import os
from shutil import which

from playwright.sync_api import sync_playwright


def main():
    with sync_playwright() as pw:
        browser = (pw.webkit.launch() if os.getenv('WIGG_BROWSER') == 'webkit'
                   else pw.chromium.launch(executable_path=which('chromium')))
        page = browser.new_page()
        port = os.getenv('WIGG_PORT', '3000')
        page.goto(f'http://127.0.0.1:{port}/world/lib/kyoto-rider.js')
        reports = page.evaluate("""async () => {
          const {rider} = await import('./kyoto-rider.js')
          const {cycle} = await import('./kyoto-cycle.js')
          const img = new Image()
          img.src = '../media/kyoto/crossing/rider.webp'
          await img.decode()
          const canvas = document.createElement('canvas')
          canvas.width = 410
          canvas.height = 652
          const ctx = canvas.getContext('2d',{willReadFrequently:true})
          function difference(a,b) {
            let sum=0
            for(let i=0;i<a.length;i++) sum += Math.abs(a[i]-b[i])
            return sum / a.length
          }
          // These exact bearings used to swap the shoes, calves and hand.
          const turns=[Math.asin(.38),Math.PI-Math.asin(.47),Math.PI-Math.asin(.62),
            Math.acos(-.05),Math.PI/2,Math.PI]
          return [1.38,1.8].map(depth=>{
            let minContact=25, worst=0, least=Infinity
            function frame(angle,d=2.3) {
              const t=2
              const [x,y,z] = cycle(ctx,t,d,depth,angle,false)
              if(!Number.isFinite(x+y+z)) throw Error('missing 3D grip')
              ctx.clearRect(0,0,410,652)
              ctx.save()
              ctx.translate(205,462)
              ctx.scale(304,304)
              rider(ctx,img,t,d,depth,angle,[x,y,z])
              ctx.restore()
              const contact=ctx.getImageData(Math.round(205+x*304)-2,Math.round(462+y*304)-2,5,5).data
              let n=0
              for(let i=3;i<contact.length;i+=4) if(contact[i]>128)n++
              minContact=Math.min(minContact,n)
              return ctx.getImageData(0,50,410,602).data
            }
            const seam=difference(frame(-Math.PI),frame(Math.PI))
            for(const a of turns) for(const sign of [-1,1]) {
              const q=a*sign
              worst=Math.max(worst,difference(frame(q-.0002),frame(q+.0002)))
            }
            for(let i=0;i<32;i++) {
              const pixels=frame(Math.PI*(i/16-1),1.12*i/32)
              let n=0
              for(let j=3;j<pixels.length;j+=4) if(pixels[j]>128)n++
              least=Math.min(least,n)
            }
            return {depth,seam,worst,minContact,least}
          })
        }""")
        browser.close()
    for r in reports:
        print(r)
        assert r['seam'] < .05
        assert r['worst'] < .24
        assert r['minContact'] > 12
        assert r['least'] > 20000


if __name__ == '__main__':
    main()
