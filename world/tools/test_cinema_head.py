"""Isolated portrait regression. Start the pilot on WIGG_PORT (default 3000)."""
import os
from shutil import which

from playwright.sync_api import sync_playwright


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        page = browser.new_page()
        port = os.getenv('WIGG_PORT', '3000')
        page.goto(f'http://127.0.0.1:{port}/world/lib/cinema-head.js')
        reports = page.evaluate("""async () => {
          const {portraitHead} = await import('./cinema-head.js')
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 144
          const ctx = canvas.getContext('2d', {willReadFrequently:true})
          const focus = 646.4 / 1.5
          const reports = []
          const atlases = {}
          for (const [kind,file,beat] of [['walker','rider',2.27],['coat','friends',1.42],['pack','friends',2.67]]) {
            const img = atlases[file] ??= new Image()
            if (!img.src) img.src = '../media/kyoto/crossing/' + file + '.webp'
            await img.decode()
            function frame(angle,t=1) {
              ctx.clearRect(0,0,144,144)
              ctx.save()
              ctx.translate(72,123)
              ctx.scale(focus,focus)
              portraitHead(ctx,kind,img,angle,t,[0,0,1],[0,-.246,1])
              ctx.restore()
              return ctx.getImageData(0,0,144,144).data
            }
            function difference(a,b) {
              let sum=0
              for(let i=0;i<a.length;i++) sum += Math.abs(a[i]-b[i])
              return sum / a.length
            }
            const first=frame(-Math.PI)
            let previous=first, peak=0, total=0, least=Infinity
            for(let degree=-179;degree<=180;degree++) {
              const next=frame(degree*Math.PI/180)
              let area=0
              for(let a=3;a<next.length;a+=4) if(next[a]>128) area++
              least=Math.min(least,area)
              const delta=difference(next,previous)
              peak=Math.max(peak,delta)
              total+=delta
              previous=next
            }
            reports.push({kind,least,peak,mean:total/360,seam:difference(previous,first),
              lids:difference(frame(0),frame(0,beat))})
          }
          return reports
        }""")
        browser.close()
    for r in reports:
        print(r)
        # A nonempty visible head, smooth one-degree steps, same view on the
        # two sides of the wrap, and a real blink at a fixed viewing angle.
        assert r['least'] > 3200
        assert 0 < r['peak'] < 3 * r['mean']
        assert r['seam'] < .05
        assert r['lids'] > 0


if __name__ == '__main__':
    main()
