"""Walk both sets, export a real JPG and test recovery on localhost:3000."""
import os
import sys
from pathlib import Path
from shutil import which
from urllib.parse import urlparse, parse_qs
from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright

base='http://localhost:3000/world/'
axe=Path(sys.argv[1]).read_text() if len(sys.argv)>1 else None
photos=os.getenv('WIGG_SHOTS')
errors=[]

def check(p,name):
    assert 'undefined' not in p.inner_text('body')
    assert p.evaluate("document.body.scrollWidth <= innerWidth && (!document.querySelector('#modal[open]') || modal.scrollWidth <= modal.clientWidth+1)")
    if photos:
        p.screenshot(path=str(Path(photos)/('walk-'+name+'.jpg')), quality=90)
    if axe:
        if not p.evaluate('!!window.axe'):
            p.add_script_tag(url=base+'axe-test.js')
        violations=p.evaluate("""async()=> (await axe.run(document,{
            runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
        })).violations.map(v=>[v.id,v.nodes.map(n=>n.target[0]).slice(0,5)])""")
        if violations:errors.append((name,violations))
    print(name,errors)

def postcard(p,name):
    p.click('[data-st=post]')
    p.wait_for_selector('#st-download')
    check(p,name+'-export')
    with p.expect_download() as save:
        p.click('#st-download')
    with Image.open(save.value.path()) as image:
        assert image.size==(1080,1350) and image.format=='JPEG'
        assert sum(ImageStat.Stat(image.crop((25,220,1050,930))).stddev)>10
    if photos:save.value.save_as(str(Path(photos)/('post-'+name+'.jpg')))
    p.context.grant_permissions(['clipboard-read','clipboard-write'])
    p.click('#st-copy')
    url=p.evaluate('navigator.clipboard.readText()')
    assert set(parse_qs(urlparse(url).query))=={'lang','view','id','scene','stand','light'}
    assert urlparse(url).fragment.startswith('shot=')==(name!='lite')
    p.click('#modal [data-action=close]')
    return url

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    for lang,w,h,city in [('fr',1160,750,'kyoto'),('es',390,844,'rio-de-janeiro')]:
        p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<600)
        p.on('response',lambda r: errors.append((r.status,r.url)) if r.status>=400 else None)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('request',lambda r: errors.append(r.url) if r.url.startswith('http') and not r.url.startswith(base) else None)
        if axe:p.route(base+'axe-test.js',lambda r:r.fulfill(content_type='application/javascript',body=axe))
        url=base+'?lang='+lang+'&view=place&id='+city+'&scene=street'
        p.goto(url)
        p.wait_for_selector('#street[data-render="3d"]')
        p.wait_for_timeout(900)
        check(p,city)
        box=p.locator('#street-canvas')
        before=box.screenshot()
        p.keyboard.down('ArrowUp')
        p.wait_for_timeout(480)
        p.keyboard.up('ArrowUp')
        p.keyboard.press('ArrowDown')
        p.mouse.move(w*.37,h*.38)
        p.mouse.down()
        p.mouse.move(w*.58,h*.435,steps=4)
        p.mouse.up()
        for way in ('up','left','right','down'):
            el=p.locator('[data-st='+way+']')
            el.tap() if w<600 else el.click()
        p.wait_for_timeout(700)
        assert before!=box.screenshot()
        p.click('[data-light="3"]')
        p.click('[data-stand="1"]')
        p.wait_for_selector('[data-stand="1"][aria-pressed=true]')
        assert 'light=3' in p.url and 'stand=1' in p.url
        p.wait_for_timeout(850)
        check(p,city+'-night')
        p.click('.st-place button')
        p.wait_for_selector('#modal[open] .lane-note')
        p.keyboard.press('Escape')
        p.click('[data-st=help]')
        p.wait_for_selector('#modal[open] [data-st-lite]')
        p.keyboard.press('Escape')
        p.click('[data-st=window]')
        href=p.locator('.cw-main').get_attribute('href')
        assert href.startswith('https://'+('global.kyoto.travel/' if city=='kyoto' else 'www.earthcam.com/'))
        p.keyboard.press('Escape')
        p.click('[data-st=guide]')
        check(p,city+'-guide')
        p.click('[data-st-note="culture"]')
        p.wait_for_selector('#modal[open] .lane-note .lane-fold')
        p.keyboard.press('Escape')
        link=postcard(p,city)
        if city=='kyoto':
            p.goto(link)
            p.reload()
            p.wait_for_selector('#street[data-render="3d"] [data-stand="1"][aria-pressed=true]')
            assert p.get_attribute('[data-light="3"]','aria-pressed')=='true'
        p.evaluate("document.getElementById('street-canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
        p.wait_for_selector('#street[data-render=still]')
        for i in range(4):
            p.click(f'[data-stand="{i}"]')
            p.click(f'[data-light="{i}"]')
            p.locator('.st-poster').evaluate('el=>el.decode()')
        check(p,city+'-fallback')
        p.click('[data-st=guide]')
        p.click('[data-st-act=people]')
        p.wait_for_selector('#auth')
        assert 'topic=tuesday' in p.url and 'id='+city in p.url
        p.close()
    p=browser.new_page(viewport=dict(width=320,height=660),reduced_motion='reduce')
    p.on('pageerror',lambda e: errors.append(str(e)))
    if axe:p.route(base+'axe-test.js',lambda r:r.fulfill(content_type='application/javascript',body=axe))
    p.goto(base+'?lang=en&lite')
    p.wait_for_selector('#planet[data-engine]')
    assert p.is_visible('[data-scale="orbit"]')
    p.click('#enter-street')
    p.wait_for_selector('#flyin[data-leg="0"][data-playing=false]')
    p.click('[data-air=skip]')
    p.wait_for_selector('#street[data-render=still]')
    check(p,'lite')
    postcard(p,'lite')
    p.click('[data-st=guide]')
    p.click('[data-st-act=change]')
    p.wait_for_selector('#street[data-render=still]')
    assert 'id=rio-de-janeiro' in p.url and 'Ipanema' in p.inner_text('#street h1')
    p.click('[data-st=guide]')
    p.click('[data-st-act=trial]')
    p.wait_for_selector('#trial')
    assert 'id=rio-de-janeiro' in p.url
    browser.close()
assert not errors,errors
print('Street navigation, two districts, transfers, postcard and fallback passed')
