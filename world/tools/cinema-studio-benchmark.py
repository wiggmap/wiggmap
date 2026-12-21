"""Local Chromium / SwiftShader. Measures submissions, not screen refresh.
Supply e.g. --city lisbon --quality high. Omit quality to test adaptation.
"""
import argparse
from test_kyoto import base, page, which, errors, sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument('--city',default='lisbon')
parser.add_argument('--quality',choices=['high','medium','low'])
parser.add_argument('--width',type=int,default=1280)
parser.add_argument('--height',type=int,default=780)
config=parser.parse_args()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    p=page(browser,config.width,config.height,'no-preference')
    p.set_default_timeout(45000)
    p.add_init_script("""{
      // The compositor presents exactly one result per scene frame.
      window.framesSent=[]
      const gl=WebGL2RenderingContext.prototype
      const bind=gl.bindFramebuffer
      gl.bindFramebuffer=function(target,object){
        if(!object && this.canvas.id==='real')
          framesSent.push([performance.now(),this.canvas.width,this.canvas.height])
        return bind.apply(this,arguments)
      }
    }""")
    url=base+'studio.html?lang=fr&city='+config.city
    if config.quality:
        url+='&quality='+config.quality
    p.goto(url)
    p.wait_for_selector('#scene[data-mode="3d"]')
    print(config.city,config.width,config.height,'ready ms',int(p.evaluate('performance.now()')))
    for phase in ('idle','walk','rest'):
        if phase=='walk':
            p.keyboard.down('ArrowUp')
        if phase=='rest':
            p.keyboard.up('ArrowUp')
        p.evaluate('framesSent=[]')
        p.wait_for_timeout(3200)
        data=p.evaluate('framesSent')
        times=[b[0]-a[0] for a,b in zip(data,data[1:])]
        assert times and not errors,errors
        print(phase,'submitted Hz',round(len(times)*1000/sum(times),1),
              'p90 ms',round(sorted(times)[int(.9*len(times))]),'last size',data[-1][1:])
    p.close()
    browser.close()
