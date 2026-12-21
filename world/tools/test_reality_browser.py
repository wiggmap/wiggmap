"""Local-only journeys through the four Reality streets.

Run the pilot on WIGG_PORT (default 3000), then run this file with Python 3,
Playwright and Pillow. Use --motion to enable standard animation timing.
Optional WIGG_SHOTS and WIGG_AXE are shared with test_kyoto.py.
Chromium GPU and --disable-webgl paths are exercised by default.
"""
import argparse
from io import BytesIO
import json
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from PIL import Image, ImageStat

from test_kyoto import base, check, errors, page, shots, sync_playwright, which

world = Path(__file__).resolve().parents[1]
cases = {
    'kyoto': ('fr', 1280, 780),
    'bangkok': ('en', 390, 844),
    'lisbon': ('es', 740, 390),
    'new-york': ('fr', 320, 570),
}
book = json.loads((world/'references/reality.json').read_text())


def journey(browser, engine, city, motion):
    lang,w,h = cases[city]
    data = json.loads((world/'media/reality'/city/'data.json').read_text())
    nodes = data['nodes']
    start = data['start']
    tag = 'reality-'+engine+'-'+city
    level = 'low' if engine=='canvas' else 'high'
    p = page(browser, w, h, 'no-preference' if motion else 'reduce')
    p.set_default_timeout(20000)
    local = set()
    def offline(r):
        url = r.request.url
        if url.startswith(base):
            local.add(url)
            r.continue_()
        else:
            errors.append(('external request',url))
            r.abort()
    p.route('**/*', offline)
    p.on('console', lambda m: errors.append((tag, m.text)) if m.type=='error' else None)
    loc = p.locator
    hit = lambda selector: loc(selector).tap() if w<781 else loc(selector).click()

    def settled(i):
        p.wait_for_selector(f'#view[data-index="{i}"][aria-busy="false"] .arrive[data-renderer="{engine}"] canvas')
        assert parse_qs(urlsplit(p.url).query)['at']==[str(i)]
        assert loc('#steps .here').count()==1
        assert loc('#prev').is_disabled()==(i==0)
        assert loc('#next').is_disabled()==(i==len(nodes)-1)
        assert nodes[i]['credit'] in loc('#credit').inner_text()
        assert nodes[i]['date'][:4] in loc('#archive').inner_text()
        assert not errors, errors

    def close():
        p.keyboard.press('Escape')
        p.wait_for_selector('dialog', state='hidden')

    def validate_view():
        p.wait_for_timeout(500 if motion else 80)
        image = Image.open(BytesIO(p.screenshot()))
        x,y = image.size
        # A texture can fail silently while the surrounding UI is intact.
        crop = image.crop((x//5,y//4,4*x//5,y//2))
        assert max(ImageStat.Stat(crop).stddev)>6, 'Unexpectedly flat panorama'
        assert p.evaluate('document.body.scrollWidth <= innerWidth')
        return crop.tobytes()

    def audit(name):
        check(p,tag+'-'+name)
        assert not errors,errors

    try:
        forced = '&engine=canvas' if engine=='canvas' and browser.browser_type.name=='webkit' else ''
        p.goto(f'{base}reality.html?city={city}&lang={lang}&quality={level}'+forced)
        settled(start)
        assert p.locator('html').get_attribute('lang')==lang
        assert 'noindex' in loc('meta[name=robots]').get_attribute('content')
        assert loc('#area').inner_text()==nodes[start].get('area',data['area'])
        assert loc('#earth').get_attribute('href').find('view=globe')>=0
        prefix = base+'media/reality/'+city+'/'
        assert prefix+('lite/' if level=='low' else '')+nodes[start]['file'] in local
        assert sum(u.endswith('.webp') for u in local)<=3
        first = validate_view()
        audit('arrival')
        hit('#next')
        settled(start+1)
        assert first!=validate_view()
        hit('#prev')
        settled(start)
        hit('#credit')
        links = loc('#sheet a').evaluate_all('(links)=>links.map(a=>a.getAttribute("href"))')
        for k in ('licenseUrl','source','original'):
            if k in nodes[start]:
                assert nodes[start][k] in links
        assert 'CC BY-SA' in loc('#sheet').inner_text()
        close()
        hit('#cities')
        assert loc('#sheet a[href*="reality.html"]').count()==4
        close()

        hit('#map')
        assert loc('#large').is_visible()
        assert 'ODbL' in loc('#sheet').inner_text()
        canvas = loc('#large')
        canvas.click(position={'x':canvas.bounding_box()['width']*.75,'y':45})
        slider = loc('#sheet input')
        slider.press('End')
        assert int(slider.input_value())==len(nodes)
        if city=='kyoto':
            audit('plan')
        hit('#direct')
        settled(len(nodes)-1)
        hit('#steps')
        slider.press('Home')
        hit('#direct')
        settled(0)
        # Activate a real projected direction. The first shot may initially
        # face a side street, so rotate until the exit arrow enters the lens.
        for _ in range(55):
            if loc('#arrows button[data-to="1"]').is_visible():
                break
            p.keyboard.press('ArrowRight')
            p.wait_for_timeout(40)
        hit('#arrows button[data-to="1"]')
        settled(1)
        hit('#play')
        p.wait_for_selector('#play[aria-pressed=true]')
        p.keyboard.press('ArrowLeft')
        p.wait_for_selector('#play[aria-pressed=false]')
        if city=='kyoto':
            hit('#map')
            slider.press('ArrowRight')
            hit('#guide')
            p.wait_for_selector('#play[aria-pressed=true]')
            settled(2)
            p.wait_for_selector('#play[aria-pressed=false]')

        hit('#notes')
        for note in book[city]:
            hit('[data-kind="'+note['kind']+'"]')
            assert loc('#sheet h3').inner_text()==note['title'][lang]
            assert loc('#sheet a.by').first.get_attribute('href')==note['url']
            if note['kind']=='daily':
                assert loc('#sheet a[href*="view=work"]').count()==1
                peer='kyoto' if city!='kyoto' else 'lisbon'
                loc('#peer').select_option(peer)
                assert loc('#sheet a[href*="view=compare"]').get_attribute('href').endswith('&to='+peer)
                if city=='new-york':
                    audit('daily')
            if note.get('fare'):
                fare = note['fare']
                def amount(n):
                    value = min(n*fare['unit'],fare.get('cap',float('inf')))
                    expected = p.evaluate("""([v,l,c])=>new Intl.NumberFormat(l,{
                        style:'currency',currency:c}).format(v)""", [value,lang,fare['currency']])
                    assert loc('.money output').text_content()==expected
                    month = p.evaluate("""([v,l,c])=>new Intl.NumberFormat(l,{
                        style:'currency',currency:c}).format(v*4)""", [value,lang,fare['currency']])
                    assert loc('.projection').text_content().endswith(month)
                amount(2)
                loc('.money input').press('End')
                amount(24)
                if city=='bangkok':
                    audit('transit')
        assert loc('#sheet a[href*="view=community"]').count()==1
        assert loc('#sheet a[href*="view=compare"]').count()==1
        assert loc('#sheet a[href*="engine=free"],#sheet a[href*="studio.html"]').count()==1
        close()

        hit('#mission')
        puzzle = next(n for n in book[city] if n.get('clue'))
        settled(puzzle['index'])
        assert loc('#clue').inner_text()==puzzle['clue'][lang]
        for key in ('w','s'):
            p.keyboard.press(key)
            settled(puzzle['index'])
        hit('#found')
        assert loc('#seek').is_visible() and loc('#notice').inner_text()
        for _ in range(13):
            p.keyboard.press('ArrowRight')
        for _ in range(round(abs(puzzle['pitch'])/7)):
            p.keyboard.press('ArrowUp' if puzzle['pitch']>=0 else 'ArrowDown')
        hit('#found')
        p.wait_for_selector('dialog .tag')
        assert loc('#mission').get_attribute('aria-pressed')=='true'
        close()
        hit('#settings')
        assert loc('#quality').input_value()==level
        assert loc('#sheet a[href*="pose=reality"]').count()==1
        close()
        if loc('#full').is_visible():
            hit('#full')
            p.wait_for_function('!!document.fullscreenElement')
            hit('#full')
            p.wait_for_function('!document.fullscreenElement')
        prior = validate_view()
        # Move the camera by dragging across the sky, clear of the projected
        # arrows. Chromium's touch protocol generates real pointer capture.
        if w<781 and browser.browser_type.name=='chromium':
            dev = p.context.new_cdp_session(p)
            for kind,x in [('touchStart',w*.45),('touchMove',w*.52),
                           ('touchMove',w*.7),('touchEnd',None)]:
                pts = [] if x is None else [dict(x=x,y=h*.36)]
                dev.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=pts))
        else:
            p.mouse.move(w*.45,h*.36)
            p.mouse.down()
            p.mouse.move(w*.7,h*.36,steps=4)
            p.mouse.up()
        assert validate_view()!=prior
        settled(puzzle["index"])
        p.set_viewport_size(dict(width=h,height=w))
        validate_view()
        assert not errors,errors
        print(tag, 'steps, map, arrows, credit, ticket, game and resize OK',flush=True)
    except Exception:
        print(tag, 'FAILED', errors, p.url, loc('#view').get_attribute('data-index'),flush=True)
        if shots:
            p.screenshot(path=str(Path(shots)/(tag+'-error.jpg')),quality=80)
        raise
    finally:
        p.context.close()


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--city', choices=cases)
    parser.add_argument('--engine', choices=['webgl','canvas'])
    parser.add_argument('--motion', action='store_true')
    parser.add_argument('--webkit', action='store_true')
    args = parser.parse_args()
    with sync_playwright() as pw:
        for engine in ([args.engine] if args.engine else ['canvas','webgl']):
            if args.webkit:
                browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
            else:
                flags = ['--disable-webgl'] if engine=='canvas' else ['--enable-unsafe-swiftshader']
                browser = pw.chromium.launch(executable_path=which('chromium'),args=flags)
            try:
                for city in [args.city] if args.city else cases:
                    journey(browser,engine,city,args.motion)
            finally:
                browser.close()
