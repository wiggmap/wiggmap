"""Walk through the three workshop storefronts on the local pilot (WIGG_PORT).

python3 world/tools/test_cinema_shops.py
python3 world/tools/test_cinema_shops.py --webkit
WIGG_SHOTS=/tmp python3 world/tools/test_cinema_shops.py --city lisbon --motion

The test observes the renderer in the browser response only. No app debug
hooks, camera overrides, mocked motion, uploads or external requests.
"""
import argparse
import json
import math
from pathlib import Path

from test_kyoto import base, errors, page, shots, sync_playwright, which

WORLD = Path(__file__).resolve().parents[1]
CASES = {
    'lisbon': (1, 'fr', 860, 514),
    'new-york': (1, 'en', 390, 844),
    'bangkok': (2, 'es', 740, 410),
}

# The production set uses world.view for both still and moving frames.
# Capture immutable samples, since the renderer reuses its pose object.
def observe(route):
    response = route.fetch()
    body = response.text()
    hook = 'view(pose,w,h){'
    assert body.count(hook) == 1, 'Update cinema-space.js observer'
    body = body.replace(hook, hook + """
        ;(window.samples??=[]).push([pose.x,pose.s,pose.heading])
    """)
    route.fulfill(response=response, body=body)


WATCH = """()=>{
    const scene=document.querySelector('#scene')
    const canvas=document.querySelector('#real')
    const preview=document.querySelector('#preview')
    const lost=[]
    const indoors=[scene.dataset.indoors]
    function inspect(){
        if(canvas!==document.querySelector('#real')||!canvas.isConnected||canvas.hidden||
            !preview.hidden||scene.dataset.mode!=='3d')lost.push('viewer replaced or hidden')
        if(indoors.at(-1)!==scene.dataset.indoors)indoors.push(scene.dataset.indoors)
    }
    canvas.addEventListener('webglcontextlost',()=>lost.push('context lost'))
    new MutationObserver(inspect).observe(scene,{childList:true,subtree:true,
        attributes:true,attributeFilter:['hidden','data-mode','data-indoors']})
    window.audit=()=>{inspect();return {lost,indoors}}
    window.eye=()=>samples.at(-1)
    window.still=()=>{
        const tile=document.createElement('canvas'),ctx=tile.getContext('2d')
        tile.width=24;tile.height=16
        ctx.drawImage(canvas,0,0,tile.width,tile.height)
        return Array.from(ctx.getImageData(0,0,24,16).data).filter((_,i)=>i%4===1)
    }
}"""


def arrived(p, pose, inside):
    # A threshold flag alone isn't an arrival. Wait for the camera to reach
    # the commanded mark. Bearings can differ by any number of full turns.
    p.wait_for_function("""([x,s,h,inRoom])=>{
        const [u,v,a]=eye()
        return document.querySelector('#scene').dataset.indoors===String(inRoom)&&
          Math.hypot(u-x,v-s)<.002&&Math.cos(a-h)>.99999
    }""", arg=[*pose, inside])


def snap(p, tag):
    if shots:
        p.screenshot(path=str(Path(shots)/(tag+'.jpg')), quality=92)
    values = p.evaluate('still()')
    assert max(values)-min(values)>9, (tag, 'flat or blank frame')
    return values


def walk(p, key, target):
    begin = p.evaluate('samples.length - 1')
    p.keyboard.down(key)
    try:
        p.wait_for_function("""([inside,x])=> {
            const state=document.querySelector('#scene').dataset.indoors
            return state===String(inside)&&(inside?eye()[0]<=x:eye()[0]>=x)
        }""", arg=[key=='w', target])
    finally:
        p.keyboard.up(key)
    path = p.evaluate('i=>samples.slice(i)', begin)
    # Recorded positions are in metres. The room must be reached by walking,
    # even with reduced motion, which only skips guided camera transitions.
    jumps = [math.dist(a[:2],b[:2]) for a,b in zip(path,path[1:])]
    assert jumps and max(jumps)<.55, (key, 'manual camera jump', path)
    assert all(math.cos(h + math.pi/2)>.9999 for _,_,h in path), (key, 'bearing changed')
    return len(path)


def turn(p, w, h):
    # Drag across the interior, then undo the same gesture before reversing.
    start = p.evaluate('eye()')
    for a,b in ((.3,.7),(.7,.3)):
        p.mouse.move(round(w*a),h//2)
        p.mouse.down()
        p.mouse.move(round(w*b),h//2,steps=3)
        p.mouse.up()
        if a<b:
            p.wait_for_function('h=>Math.abs(eye()[2]-h)>.1',arg=start[2])
    arrived(p,start,True)


def verify(browser, engine, city, motion):
    i,lang,w,h=CASES[city]
    data=json.loads((WORLD/'media/workshop'/city/'set.json').read_text())
    assert data.get('store') and data.get('rooms'), city+' needs its shop bake'
    store,room=data['store'],data['rooms'][0]
    x,s=store['x'],store['s']
    inside=room['target']
    assert math.isclose(room['threshold'],x) and inside[0]<x<0
    outside=[0,s,-math.pi/2]
    zones=[data['bounds']['x']+data['bounds']['s'],*room['bounds']]
    tag='shop-'+engine+'-'+city
    p=page(browser,w,h,'no-preference' if motion else 'reduce')
    p.set_default_timeout(45000)
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
    p.route(base+'lib/cinema-space.js',observe)
    def press(selector):
        button=p.locator(selector)
        if w<=780:
            button.tap()
        else:
            button.click()

    try:
        p.goto(f'{base}studio.html?city={city}&lang={lang}&stop={i}&quality=low')
        p.wait_for_selector('#scene[data-mode="3d"][data-indoors="false"]')
        p.evaluate(WATCH)
        arrived(p,outside,False)
        p.keyboard.press('p')
        assert p.locator('#animate').is_checked()!=motion
        p.keyboard.press('p')
        assert p.locator('#animate').is_checked()==motion
        press('.c-stick')
        arrived(p,[0,s,math.pi/2],False)
        p.keyboard.press('r')
        arrived(p,outside,False)
        start=snap(p,tag+'-outside')
        entry=walk(p,'w',inside[0]+.1)
        interior=snap(p,tag+'-inside')
        assert sum(abs(a-b) for a,b in zip(start,interior))>len(start), 'unchanged storefront'
        turn(p,w,h)
        back=walk(p,'s',-.12)
        press('#route button:nth-child('+str(i+1)+')')
        arrived(p,outside,False)

        press('#enter')
        arrived(p,inside,True)
        snap(p,tag+'-guided')
        press('#enter')
        arrived(p,[0,s,0],False)

        # Move directly to a different station from inside. A guided path
        # must leave via the entrance rather than cutting through the wall.
        press('#route button:nth-child('+str(i+1)+')')
        arrived(p,outside,False)
        press('#enter')
        arrived(p,inside,True)
        other=data['route'][i+1]
        press('#route button:nth-child('+str(i+2)+')')
        arrived(p,[other['x'],other['s'],other['heading']],False)
        p.wait_for_selector('#route button:nth-child('+str(i+2)+')[aria-current]')
        audit=p.evaluate('audit()')
        assert audit['lost']==[],audit
        assert audit['indoors']==['false','true','false','true','false','true','false'],audit
        for u,v,_ in p.evaluate('samples'):
            assert any(a-.001<=u<=b+.001 and c-.001<=v<=d+.001 for a,b,c,d in zones), (city,'through wall',u,v)
        assert not errors,errors
        print(tag,entry,'in,',back,'out, turn, guided round trip and next stop OK',flush=True)
    except Exception:
        print(tag,'recent poses',p.evaluate('window.samples?.slice(-5)'),errors,flush=True)
        if shots:
            p.screenshot(path=str(Path(shots)/(tag+'-failure.jpg')))
        raise
    finally:
        p.context.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--city',choices=CASES)
    parser.add_argument('--webkit',action='store_true')
    parser.add_argument('--motion',action='store_true',help='Use animated station changes')
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=(pw.webkit.launch(executable_path=pw.webkit.executable_path) if args.webkit else
                 pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader']))
        try:
            for city in [args.city] if args.city else CASES:
                verify(browser,browser.browser_type.name,city,args.motion)
        finally:
            browser.close()
