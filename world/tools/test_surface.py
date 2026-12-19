"""Compare rendered pixels on worker, page and failed canvas transfer paths."""
import io
from shutil import which
from PIL import Image,ImageChops,ImageStat
from playwright.sync_api import sync_playwright

def difference(a,b):
    return sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3

def capture(p):
    p.wait_for_timeout(500)
    image=Image.open(io.BytesIO(p.screenshot())).convert('RGB')
    box=p.locator('#planet').bounding_box()
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    r=min(130,box['width']/4)
    center=image.crop((round(x-r),round(y-r),round(x+r),round(y+r)))
    assert max(ImageStat.Stat(center).stddev)>15
    return center

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    for width,height,engine in [(1366,800,'3d'),(390,844,'2d')]:
        errors=[]
        for mode in ['worker','inline','failed']:
            p=browser.new_page(viewport=dict(width=width,height=height),reduced_motion='reduce')
            p.on('pageerror',lambda e: errors.append(str(e)))
            p.set_default_timeout(10000)
            if mode=='inline':
                p.add_init_script('HTMLCanvasElement.prototype.transferControlToOffscreen=undefined')
            if mode=='failed':
                p.add_init_script("""HTMLCanvasElement.prototype.transferControlToOffscreen=function(){
                    throw new Error('test fallback')
                }""")
            p.goto('http://localhost:3000/world/?lang=fr&view=globe'+('&lite' if engine=='2d' else ''))
            p.wait_for_selector('#planet[data-engine="'+engine+'"]')
            assert p.get_attribute('#planet','data-thread')==('worker' if mode=='worker' else 'page')
            p.evaluate('document.fonts.ready')
            first=capture(p)
            p.focus('#planet')
            for _ in range(5):p.keyboard.press('ArrowRight')
            second=capture(p)
            contrast=difference(first,second)
            assert contrast>8,(engine,mode,contrast)
            if mode=='worker':ref=(first,second)
            diffs=[round(difference(a,b),3) for a,b in zip(ref,(first,second))]
            print(engine,mode,'rotation',round(contrast,2),'worker difference',diffs,flush=True)
            assert max(diffs)<3,(engine,mode,diffs)
            p.close()
        assert not errors,errors[:5]
    browser.close()
