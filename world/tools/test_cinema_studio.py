"""Private, localhost-only 3D and Canvas checks for the five pilot walks.

Run with the repo served on port 3000. WIGG_SHOTS and WIGG_AXE are optional.
Use --panorama for Canvas-only coverage, --gl for WebGL2 only.
"""
import json
from pathlib import Path
import sys
from test_kyoto import base, check, errors, page, sync_playwright, which

root=Path(__file__).resolve().parents[1]
catalog=json.loads((root/'media/workshop/index.json').read_text())
stories=json.loads((root/'references/local-life.json').read_text())
sizes=[('fr',1280,800),('en',320,570),('es',390,844),('fr',770,390),('es',900,720)]
keys=['high','low','medium']


def visit(browser,city,config,tier,pano):
    lang,w,h=config
    recipe=json.loads((root/'media/workshop'/city/'set.json').read_text())
    p=page(browser,w,h)
    p.set_default_timeout(45000)
    p.goto(base+'studio.html?city='+city+'&lang='+lang+'&quality='+tier)
    if pano:
        p.wait_for_selector('#preview[data-ready]')
        assert p.locator('#real').is_hidden()
        assert p.locator('.c-stick').is_hidden()
    else:
        p.wait_for_selector('#scene[data-mode="3d"]')
        assert p.locator('.c-stick').is_visible()
        assert p.locator('#real').is_visible()
    tag='studio-'+city+('-360' if pano else '-3d')
    assert p.locator('html').get_attribute('lang')==lang
    assert 'noindex' in p.locator('meta[name="robots"]').get_attribute('content')
    assert p.locator('h1').inner_text()==recipe['title'][lang]
    assert p.locator('#route button').count()==len(recipe['route'])
    assert p.locator('#story').is_visible()
    check(p,tag)
    p.locator('#choose').click()
    assert p.locator('#cities [aria-current]').count()==1
    assert p.locator('#cities a').count()==len(catalog)
    if city!='kyoto':
        full=p.locator('#cities a[href*="id=kyoto"]').get_attribute('href')
        assert '&scene=street' in full and ('engine=light' if pano else 'engine=free') in full
    p.wait_for_function("()=>[...document.querySelectorAll('#cities img')].every(i=>i.naturalWidth)")
    if city=='bangkok':
        check(p,tag+'-menu')
    p.keyboard.press('Escape')

    stops=p.locator('#route button')
    for k in range(1,len(recipe['route'])+1):
        i=k%len(recipe['route'])
        stop=stops.nth(i)
        if w<500:
            stop.tap()
        else:
            stop.click()
        p.wait_for_function('t=>document.querySelector("#label").textContent===t',arg=stop.get_attribute('title'))
        current=next((v for v in stories[city] if v['stop']==i),None)
        assert bool(current)==p.locator('#story').is_visible()
        if current:
            assert p.locator('#story').inner_text()==current['title'][lang]
    p.locator('#story').click()
    p.wait_for_selector('dialog[open]')
    assert p.locator('#facts article a[href^="https://"]').count()==len(stories[city])
    if city=='kyoto':
        walk=p.locator('#walk').get_attribute('href')
        assert ('engine=light' if pano else 'engine=free') in walk
        assert '&scene=street' in walk and '&at=start' in walk
    assert all('&id='+city in url for url in p.locator('#links a').evaluate_all('(links)=>links.map(a=>a.href)'))
    check(p,tag+'-notes')
    p.keyboard.press('Escape')
    p.wait_for_selector('dialog',state='hidden')
    if 'store' in recipe:
        store=recipe['store']
        p.locator('#enter').click()
        p.wait_for_selector('#scene[data-indoors="true"]')
        note=next(v for v in stories[city] if v.get('indoor'))
        assert p.locator('#story').inner_text()==note['title'][lang]
        assert p.locator('h1').inner_text()==store['name'][lang]
        if pano: p.wait_for_selector('#preview[data-station="room"]')
        check(p,tag+'-room')
        p.locator('#story').click()
        assert p.locator('#facts h3').first.inner_text()==note['title'][lang]
        p.keyboard.press('Escape')
        p.locator('#enter').click()
        p.wait_for_selector('#scene[data-indoors="false"]')
        stops.first.click()
        p.wait_for_selector('#route button:first-child[aria-current]')
    p.locator('#settings').click()
    assert p.locator('#quality').input_value()==tier
    assert p.locator('#display').input_value()==('360' if pano else '3d')
    check(p,tag+'-settings')
    p.locator('#focus').click()
    p.wait_for_selector('#show')
    p.keyboard.press('Escape')
    p.wait_for_selector('#show',state='hidden')
    if not pano and recipe.get('motion'):
        p.locator('#sound').click()
        p.wait_for_selector('#sound[aria-pressed=true]')
        p.locator('#sound').click()
        p.wait_for_selector('#sound[aria-pressed=false]')
    if not pano and recipe.get('ambience'):
        p.locator('#light').click()
        p.wait_for_selector('#light[aria-pressed=true]')
        p.wait_for_timeout(240)
        check(p,tag+'-blue')
    if city=='bangkok':
        if pano:
            p.keyboard.press('ArrowUp')
            p.wait_for_selector('#route button:nth-child(2)[aria-current]')
        else:
            p.keyboard.down('ArrowUp')
            p.wait_for_selector('#route button:nth-child(2)[aria-current]')
            p.keyboard.up('ArrowUp')
            loc=p.locator('.c-stick').bounding_box()
            p.mouse.move(loc['x']+loc['width']/2,loc['y']+.88*loc['height'])
            p.mouse.down()
            p.wait_for_selector('#route button:first-child[aria-current]')
            p.mouse.up()
        initial=p.locator('#scene').screenshot()
        p.mouse.move(w*.65,h*.5)
        p.mouse.down()
        p.mouse.move(w*.35,h*.51,steps=4)
        p.mouse.up()
        assert initial!=p.locator('#scene').screenshot()
        if not pano:
            p.evaluate('document.querySelector("#real").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()')
            p.wait_for_selector('#scene[data-mode="360"]')
            p.wait_for_selector('#preview[data-ready]')
            p.locator('#next').click()
            p.wait_for_selector('#route button:nth-child(2)[aria-current]')
        else:
            p.locator('#settings').click()
            p.locator('#lang').select_option('fr')
            p.locator('#apply').click()
            p.wait_for_url('**/*lang=fr*&mode=360')
            p.wait_for_selector('#route button:nth-child(2)[aria-current]')
    if not pano and city=='lisbon':
        p.locator('#settings').click()
        p.locator('#animate').check()
        p.keyboard.press('Escape')
        encoded='document.querySelector("#real").toDataURL()'
        first=p.evaluate(encoded)
        p.wait_for_timeout(650)
        assert first!=p.evaluate(encoded)
        p.locator('#settings').click()
        p.locator('#animate').uncheck()
        p.keyboard.press('Escape')
        p.wait_for_timeout(300)
        still=p.evaluate(encoded)
        p.wait_for_timeout(450)
        assert still==p.evaluate(encoded)
        p.locator('#settings').click()
        p.locator('#quality').select_option('low')
        p.locator('#apply').click()
        p.wait_for_url('**/*quality=low*')
        p.wait_for_selector('#scene[data-mode="3d"]')
    p.close()
    assert not errors,errors


with sync_playwright() as pw:
    for pano in [True,False]:
        if (pano and '--gl' in sys.argv) or (not pano and '--panorama' in sys.argv):
            continue
        browser=pw.chromium.launch(executable_path=which('chromium'),
            args=['--disable-webgl'] if pano else ['--enable-unsafe-swiftshader'])
        for i,item in enumerate(catalog):
            visit(browser,item['id'],sizes[(i+2*pano)%len(sizes)],keys[i%3],pano)
        browser.close()
    assert not errors,errors
