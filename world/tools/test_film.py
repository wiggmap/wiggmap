"""Playwright on the local pilot. Optional local axe-core script as argv[1].
Set WIGG_SHOTS to keep stills outside the checkout.
"""
import io,os,sys
from shutil import which
from pathlib import Path
from urllib.parse import parse_qs,urlsplit
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops,ImageStat

base='http://localhost:3000/world/'
shots=os.getenv('WIGG_SHOTS')
axe=Path(sys.argv[1]).read_text() if len(sys.argv)>1 else None
errors=[]
def watch(p):
    p.set_default_timeout(12000)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response',lambda r: errors.append([r.status,r.url]) if r.status>=400 else None)
    if axe:
        p.route(base+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=axe))
def checkpoint(p,name):
    if shots:p.screenshot(path=str(Path(shots)/(name+'.jpg')),quality=95)
    assert p.evaluate('document.body.scrollWidth <= innerWidth'),name
    assert not p.locator('svg').evaluate_all("items=>items.some(i=>i.textContent.includes('undefined'))"),name
def accessibility(p,name):
    checkpoint(p,name)
    sizes=p.evaluate("""()=>[...document.querySelectorAll('#vista .view-story, .view-tail, .reel, .inscription h1, .readouts, .sliders, .view-tools, .sun-year')].filter(el=>el.scrollWidth>el.clientWidth+4).map(el=>[el.className,el.scrollWidth,el.clientWidth])""")
    if sizes:errors.append((name,sizes))
    if not axe:return
    if not p.evaluate('!!window.axe'):p.add_script_tag(url=base+'axe-test.js')
    issues=p.evaluate("""async()=> (await axe.run(document,{
        runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
    })).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])""")
    if issues:errors.append((name,issues))
def until(p,condition):
    for _ in range(120):
        if p.evaluate(condition):return
        p.wait_for_timeout(65)
    raise AssertionError((p.url,condition,errors))
def click(p,selector,after):
    p.click(selector)
    p.wait_for_selector(after)
    until(p,'!document.documentElement.dataset.cut')
def pixels(p):
    p.wait_for_timeout(220)
    return Image.open(io.BytesIO(p.locator('#land-canvas').screenshot())).convert('RGB')
def different(a,b):
    return sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    print('Chromium',browser.version)
    p=browser.new_page(viewport=dict(width=1440,height=900),permissions=['clipboard-write','clipboard-read'])
    watch(p)
    p.add_init_script("""window.audioCount=0
        if(window.AudioContext)window.AudioContext=class extends window.AudioContext{
          constructor(...args){super(...args);window.audioCount++}
          close(){window.audioCount--;return super.close()}
        }""")
    p.goto(base+'?lang=fr')
    p.wait_for_selector('#planet[data-engine]')
    p.click('.find')
    p.fill('#search','japon')
    p.click('#results [data-open=japan]')
    p.wait_for_selector('[data-country=JP]')
    until(p,'!document.documentElement.dataset.cut')
    checkpoint(p,'flight')
    p.mouse.move(1320,312)
    until(p,"parseFloat(document.querySelector('#vista').style.getPropertyValue('--shift-x'))>2")
    p.click('[data-action=fx]')
    assert p.locator('#vista.still').count()==1
    assert p.evaluate('audioCount')==0
    p.click('[data-action=fx]')
    p.click('[data-action=sound]')
    assert p.evaluate('audioCount')==1
    p.click('#light-info')
    p.locator('[data-extreme]').first.click()
    date=parse_qs(urlsplit(p.url).query)['date'][0]
    assert date[5:7]=='06'
    light=p.inner_text('.solar-fact output')
    p.click('#vista .mark')
    assert p.locator('.mark[aria-pressed=true]').count()>=1
    click(p,'[data-relief=japan]','.sculpt[data-engine=webgl2]')
    p.wait_for_timeout(900)
    assert p.evaluate('audioCount')==0
    checkpoint(p,'fuji-check')
    first=pixels(p)
    assert max(ImageStat.Stat(first).stddev)>10
    p.click('#lines-toggle')
    assert different(first,pixels(p))>.1
    p.focus('#land-canvas canvas')
    p.keyboard.press('ArrowRight')
    p.keyboard.press('ArrowUp')
    p.wait_for_timeout(900)
    second=pixels(p)
    assert different(first,second)>2
    p.mouse.move(810,385)
    p.mouse.down();p.mouse.move(1070,447,steps=6);p.mouse.up()
    p.click('[data-action=closer]')
    p.locator('#sun-axis').press('Home')
    p.locator('#cut-row').press('End')
    p.locator('#cut-probe').press('Home')
    p.wait_for_timeout(850)
    assert different(second,pixels(p))>3
    values=p.inner_text('.readouts')
    p.click('[data-action=mesh-link]')
    link=p.evaluate('navigator.clipboard.readText()')
    params=parse_qs(urlsplit(link).query)
    assert set(params)=={'lang','view','id','date','pose'},params
    assert params['pose'][0].endswith('.120.0.256.0.1'),params
    print('Shared pose',params['pose'][0],date,light)
    p.goto(link)
    p.wait_for_selector('#cut-mid:not(:empty)')
    assert p.inner_text('.readouts')==values
    assert p.get_attribute('#lines-toggle','aria-pressed')=='true'
    p.click('#pose-switch')
    p.click('[data-action=restore]')
    until(p,"document.querySelector('#cut-row').value==='128'")
    p.click('[data-action=mesh-info]')
    p.click('[data-action=close]')
    p.eval_on_selector('#land-canvas canvas',"c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
    p.wait_for_selector('.sculpt[data-engine=plan]')
    assert p.locator('#pose-switch').is_hidden()
    assert max(ImageStat.Stat(pixels(p)).stddev)>8
    click(p,'#relief-back','#vista')
    assert light==p.inner_text('.solar-fact output')
    click(p,'#next-view','[data-country=BR]')
    assert date in p.url and p.inner_text('.solar-fact output')!=light
    click(p,'#next-view','[data-country=IS]')
    assert date in p.url
    click(p,'#next-view','.reel')
    click(p,'[data-reel=daily]','#vista')
    assert 'edition=' in p.url
    daily=p.url
    ids=[]
    for i in range(3):
        ids.append(parse_qs(urlsplit(p.url).query)['id'][0])
        if i<2:click(p,'#next-view',f'.chapter-name:has-text("0{i+2} / 03")')
    assert len(set(ids))==3
    print('Daily itinerary',ids)
    p.goto(daily)
    p.wait_for_selector('#vista')
    assert p.locator('#next-view b').inner_text()==p.evaluate("async id=>(await import('./lib/catalog.js')).db[id].name",ids[1])
    click(p,'#vista [data-action=exit]','.hero')
    p.wait_for_selector('#planet[data-engine]')
    p.click('.quick [data-nav=crossings]')
    p.wait_for_selector('.reel')
    p.go_back()
    p.wait_for_selector('.hero')
    p.wait_for_timeout(550)
    assert p.locator('#system').count()==1 and p.locator('#planet').is_visible()
    print('Flight, pointer, sound, daylight, terrain, loss of context, return and history OK')
    p.close()

    for w,h,lang in [(320,640,'es'),(390,844,'fr'),(820,1180,'en'),(1440,900,'fr')]:
        p=browser.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce')
        watch(p)
        p.goto(base+'?lang='+lang+'&view=crossings')
        p.wait_for_selector('.reel')
        accessibility(p,'reels'+str(w))
        for i,k in enumerate(['japan','brazil','iceland']):
            click(p,'[data-reel=sun]' if i==0 else '#next-view','[data-relief='+k+']')
            p.wait_for_selector('.landing.landed')
            assert p.locator('.still').count()==1
            assert not p.locator('#planet[data-engine]').count()
            accessibility(p,k+str(w))
        click(p,'[data-relief=iceland]','#cut-mid:not(:empty)')
        accessibility(p,'terrain'+str(w))
        p.goto(base+'?lang='+lang+'&view=place&id=kyoto&date=2028-02-29')
        p.wait_for_selector('.landed')
        p.wait_for_selector('#sky-hour')
        assert p.input_value('#year-cursor')=='59'
        assert p.get_attribute('#year-cursor','max')=='365'
        accessibility(p,'city'+str(w))
        p.click('#sky-hour')
        p.click('[data-hour="3"]')
        stamp=p.inner_text('#sky-hour').strip()
        assert stamp=='01:00' and 'at=12' in p.url,(stamp,p.url)
        p.reload()
        p.wait_for_selector('#sky-hour')
        assert p.inner_text('#sky-hour').strip()==stamp
        p.click('#sky-hour')
        p.click('[data-hour="1"]')
        stamp=p.inner_text('#sky-hour').strip()
        assert stamp!='01:00'
        p.click('#to-atlas')
        p.click('#atlas-day [data-live]')
        p.wait_for_selector('#lookout[data-ready]')
        assert 'date=2028-02-29' in p.url
        assert p.inner_text('#day-now')==stamp,(stamp,p.url)
        print(lang,w,'6 screens, leap day + WiggLife',errors[-2:])
        p.close()
    browser.close()
if errors:raise AssertionError(errors[:20])
print('OK')
