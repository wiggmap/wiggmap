"""Sample the free camera on the local pilot in Chromium with SwiftShader.
Counts updates in the client. This is not a measurement of display refresh
or a physical phone benchmark. Use a quiet machine for comparable results.
"""
from test_kyoto import page, start, street, errors, which, sync_playwright


def run(browser, w, h):
    p = page(browser, w, h, "no-preference")
    p.set_default_timeout(30000)
    p.add_init_script("""{
      window.marks=[]; window.actorFrames=[]
      const clear=CanvasRenderingContext2D.prototype.clearRect
      CanvasRenderingContext2D.prototype.clearRect=function(...args){
        if(this.canvas.dataset?.performer==='walker')actorFrames.push(performance.now())
        return clear.apply(this,args)
      }
      const change=SVGElement.prototype.setAttribute
      SVGElement.prototype.setAttribute=function(k,v){
        if(k==='transform'&&this.matches('.k-locator'))marks.push(performance.now())
        return change.call(this,k,v)
      }
    }""")
    print(w,h)
    start(p,street+'fr&engine=free')
    assert p.locator('.k-scene').get_attribute('data-space')=='true'
    size=p.evaluate("""performance.getEntriesByType('resource')
         .filter(r=>r.name.includes('/media/kyoto/')).reduce((t,r)=>t+r.transferSize,0)""")
    print('Kyoto bytes including local response headers',size)

    def test(phase):
        p.evaluate('marks=[];actorFrames=[]')
        p.wait_for_timeout(2250)
        print(phase,p.evaluate("""() => {
          const rate=a=>a.length<2?0:Math.round((a.length-1)*10000/(a.at(-1)-a[0]))/10
          const ms=marks.slice(1).map((t,i)=>t-marks[i]).sort((a,b)=>a-b)
          return {actorHz:rate(actorFrames),cameraHz:rate(marks),
                  cameraP90ms:Math.round(ms[Math.floor(ms.length*.9)])||null,count:marks.length}
        }"""))
    test('idle')
    p.keyboard.down('w')
    test('walking')
    p.keyboard.up('w')
    p.keyboard.press('o')
    test('orbit')
    assert not errors,errors
    p.close()


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
        run(browser,1280,780)
        run(browser,390,844)
        browser.close()
