"""Integration with a local pilot only. Never contact imaging providers.
Run with Python, Playwright and a Chromium install. Optional WIGG_AXE, WIGG_SHOTS.
"""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
from urllib.parse import urlsplit, parse_qs

from test_kyoto import base, check, errors, page, shots, sync_playwright, which

world=Path(__file__).resolve().parents[1]
read=lambda p:json.loads((world/p).read_text())
tracks=read('references/reality-tracks.json')
tracks={i:r for i,r in tracks.items() if (world/'media/reality'/i/'cover.webp').is_file()}
legacy=read('references/reality.json')


def settled(p,number=None):
    value='' if number is None else f'="{number}"'
    p.wait_for_selector(f'#view[aria-busy=false][data-index{value}] .arrive canvas')
    return int(p.locator('#view').get_attribute('data-index'))


def visible_arrows(p):
    p.wait_for_timeout(200)
    result=p.eval_on_selector_all('#arrows button',"""els=>els.filter(b=>{
      const r=b.getBoundingClientRect()
      return !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }).map(b=>b.outerHTML.slice(0,100))""")
    assert not result,(p.url,result)


def walk(browser,key,lang,w,h):
    cfg=tracks[key]
    city=cfg.get('city',key)
    study=read('media/reality/'+key+'/data.json')
    notes=legacy.get(key) or read('references/tracks/'+key+'.json')
    root=base+'reality.html?city='+city+'&walk='+key+'&lang='+lang+'&quality=low'
    start=study['start']
    neighbors=[set() for _ in study['nodes']]
    for a,b in study['edges']:
        neighbors[a].add(b)
        neighbors[b].add(a)
    p=page(browser,w,h)
    loc=p.locator
    hit=lambda s:loc(s).tap() if w<781 else loc(s).click()
    def offline(r):
        if r.request.url.startswith(base):return r.continue_()
        errors.append(('external',r.request.url))
        r.abort()
    p.route('**/*',offline)
    def close():
        p.keyboard.press('Escape')
        p.wait_for_selector('dialog',state='hidden')
    def land(url,at):
        p.goto(url)
        settled(p,at)
        expected=study['area']
        if cfg.get('district') and at!=start:
            roads=read('references/streets/'+key+'.json')['streets']
            expected=next(name for name,spans in roads if any(a<=at<=b for a,b in spans))
        assert loc('#area').inner_text()==expected
        assert set(loc('#arrows button').evaluate_all('els=>els.map(b=>+b.dataset.to)'))==neighbors[at]
    try:
        land(root,start)
        check(p,key+'-arrival')
        assert loc('#prev').is_disabled()
        visible_arrows(p)
        hit('#notes')
        for n in notes:
            hit('[data-kind="'+n['kind']+'"]')
            assert loc('#sheet h3').inner_text()==n['title'][lang]
            assert loc('#sheet a.by').first.get_attribute('href')==n['url']
            assert loc('.money').count()==int('fare' in n)
            assert all(loc('a[href*="view='+view+'"]').count() for view in ('reader','community','compare','match','game'))
        close()
        hit('#map')
        assert loc('.forks button').count()==sum(len(n)>2 for n in neighbors)
        hit('.stops [data-stop="'+str(notes[-1]['stop'])+'"]')
        if notes[-1]['stop']!=start:assert 'm' in loc('#distance').inner_text()
        close()
        hit('#settings')
        flight=loc('#sheet a[href*="pose=reality"]').get_attribute('href')
        if city!=key:
            assert 'walk='+key in flight
        close()
        if key=='new-york-south':
            hit('[data-to="25"]')
            settled(p,25)
            hit('[data-to="0"]')
            settled(p,0)
            assert loc('#prev').is_disabled()
        for i,adjacent in enumerate(neighbors):
            if len(adjacent)<3:continue
            land(root+'&at='+str(i),i)
            for j in sorted(adjacent):
                hit('#next')
                assert loc('[data-exit] canvas').count()==len(adjacent)
                assert loc('[data-exit] canvas').first.evaluate("c=>c.width===212 && c.getContext('2d').getImageData(105,72,1,1).data[3]===255")
                hit('[data-exit="'+str(j)+'"]')
                settled(p,j)
                hit('#prev')
                settled(p,i)
                assert loc('#prev').is_disabled()
            assert int(loc('#steps span').inner_text().split('/')[0])==len(adjacent)+1
        if key=='paris' and browser.browser_type.name=='chromium':
            land(root+'&yaw=74&pitch=6&fov=78',start)
            dev=p.context.new_cdp_session(p)
            for op,d in [('touchStart',38),('touchMove',48),('touchMove',70),('touchEnd',None)]:
                pts=[] if d is None else [dict(x=w*.5+j*d,y=h*.23,id=j+1) for j in (-1,1)]
                dev.send('Input.dispatchTouchEvent',dict(type=op,touchPoints=pts))
            p.keyboard.press('ArrowRight')
            hit('#pin')
            assert loc('#pin').get_attribute('aria-pressed')=='true'
            hit('#cities')
            hit('#sheet a[href*="view=saved"]')
            frame=loc('a[href*="reality.html"][href*="fov="]').first
            frame.wait_for()
            href=frame.get_attribute('href')
            args=parse_qs(urlsplit(href).query)
            assert float(args['fov'][0])<65 and abs(float(args['yaw'][0])-81)<1
            frame.click()
            settled(p,start)
            assert '081°' in loc('#heading span').text_content()
            assert 'true'==loc('#pin').get_attribute('aria-pressed')
            hit('#pin')
            assert 'false'==loc('#pin').get_attribute('aria-pressed')
        hit('#mission')
        hit('#dailyHunt')
        p.wait_for_selector('#hunt canvas')
        hit('#snapshot')
        source=loc('#matchSource').get_attribute('href')
        assert source in [n['source'] for n in study['nodes']]
        hit('#snapshot')
        check(p,key+'-hunt')
        for step in range(6):
            visible_arrows(p)
            hit('#tip')
            p.wait_for_timeout(130)
            if loc('#capture').is_visible():
                hit('#capture')
                break
            arrow=loc('#arrows .warmer')
            destination=int(arrow.get_attribute('data-to'))
            assert destination in neighbors[settled(p)]
            arrow.tap() if w<781 else arrow.click()
            settled(p,destination)
        p.wait_for_selector('#keepGoing')
        assert 2<=step<=5
        assert loc('#sheet a.by').first.get_attribute('href')==source
        assert datetime.now(timezone.utc).date().isoformat() in loc('#shareHunt').inner_text()
        if key=='paris':assert loc('#learnHere').is_visible()
        hit('#again')
        p.wait_for_selector('#hunt canvas')
        assert loc('#matchSource').get_attribute('href')!=source
        hit('#quit')
        assert not loc('#hunt').is_visible()
        assert not errors,errors
        print(key,lang,w,h,'ok',flush=True)
    except Exception:
        if shots:p.screenshot(path=str(Path(shots)/(key+'-failed.jpg')))
        print('FAILED',p.url,errors,flush=True)
        raise
    finally:
        p.context.close()


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('walks',nargs='*')
    args.add_argument('--webkit',action='store_true')
    a=args.parse_args()
    with sync_playwright() as pw:
        browser=pw.webkit.launch(executable_path=pw.webkit.executable_path) if a.webkit else pw.chromium.launch(executable_path=which('chromium'),args=['--disable-webgl'])
        try:
            for i,key in enumerate(a.walks or tracks):
                lang=['fr','en','es'][i%3]
                size=(390,844) if key=='paris' else [(1280,720),(375,680),(667,320),(320,568)][i%4]
                walk(browser,key,lang,*size)
        finally:
            browser.close()
