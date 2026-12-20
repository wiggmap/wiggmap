"""Photographs and panoramas without streaming. Includes legacy links and low power mode."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from shutil import which
import sys
import os

base='http://localhost:3000/world/'
shots=os.getenv('WIGG_SHOTS')
axe=Path(sys.argv[1]).read_text() if len(sys.argv)>1 else None
errors=[]

def check(p,key):
    assert p.evaluate('document.body.scrollWidth <= innerWidth')
    assert not p.locator('video,[data-doc-action=roll]').count()
    assert not any(term in p.inner_text('body').lower() for term in ('vidéo','vídeo','watch the film','voir le film','video archive'))
    if shots:
        p.screenshot(path=str(Path(shots)/(key+'.jpg')), quality=92)
    if not axe:return
    if not p.evaluate('!!window.axe'):
        p.route(base+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=axe))
        p.add_script_tag(url=base+'axe-test.js')
    issues=p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',
      values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])""")
    assert not issues,(key,issues)

def setup(b,width,height):
    p=b.new_page(viewport=dict(width=width,height=height),reduced_motion='reduce',
        permissions=['clipboard-write','clipboard-read'])
    p.set_default_timeout(14500)
    p.on('request',lambda r: errors.append(r.url) if r.resource_type=='media' or r.url.endswith(('.mp4','.webm','.ogv')) else None)
    p.on('response',lambda r: errors.append((r.url,r.status)) if r.status>=400 else None)
    p.on('pageerror',lambda e: errors.append(str(e)))
    return p

def registry(p):
    stops=p.evaluate("""async()=>{
      const {sets,walkable}=await import('./lib/street-places.js')
      const {sequence}=await import('./lib/film-journey.js')
      const {documentary}=await import('./lib/documentary.js')
      return walkable.map(id=>[id,sets[id],sequence(id),
        Object.fromEntries(documentary.filter(a=>a.city===id).map(a=>[a.id,a.type]))])
    }""")
    root=Path(__file__).resolve().parents[1]
    for city,info,scenes,files in stops:
        assert set(files.values()) <= {'panorama','photo'}
        keys={s['key'] for s in scenes}
        assert len(keys)==len(scenes) and scenes[0]['src']=='media/cinema/'+info['cover']+'.webp'
        for s in scenes:
            assert s['title'] and s['line'] and s['archive'] in files,(city,s)
            if s.get('compare'):assert files[s['compare']]=='photo'
            for image in ('src','thumb'):
                assert (root/s[image]).is_file(),s[image]
            for x,y,action,label in s['points']:
                assert 0<=x<=1 and 0<=y<=1 and label
                assert action in keys|{'culture','living','transit','day','archive'},(city,s,action)
                if action=='archive':assert files[s['archive']] in ('photo','panorama')

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-webgl'])
    p=setup(b,1366,768)
    p.goto(base+'?lang=fr&lite')
    p.wait_for_selector('#planet[data-engine]')
    registry(p)
    assert not p.evaluate("performance.getEntriesByType('resource').some(r=>r.name.includes('media/documentary'))")
    p.click('#keep-going')
    p.wait_for_function("""()=>[...document.querySelectorAll('.atlas-stops img')].every(i=>
      i.naturalWidth>=1200&&i.complete)""")
    check(p,'archive-entry')
    p.click('[data-archive=yasaka]')
    p.wait_for_selector('.cn-screen[data-file=yasaka] img')
    p.locator('.cn-original').evaluate('img=>img.decode()')
    check(p,'doc-kyoto')
    assert p.locator('.cn-credits a').count()==2
    p.click('[data-doc-action=sphere]')
    p.wait_for_selector('.cn-screen canvas[data-ready=true]')
    p.click('[data-doc-action=close]')
    assert 'doc=' not in p.url and p.locator('.cinema[data-at=lane]').count()
    p.click('[data-stand="2"]')
    p.wait_for_selector('.cinema[data-at=market]')
    p.click('[data-point=archive]')
    p.wait_for_selector('.cn-screen[data-file=gion] img')
    assert 'Gion' in p.text_content('.cn-sub')
    check(p,'archive-from-market')
    p.click('[data-doc-action=close]')
    assert p.evaluate("document.activeElement.dataset.point==='archive'")
    p.click('[data-stand="3"]')
    p.wait_for_selector('.cinema[data-at=river]')
    p.click('[data-point=archive]')
    p.wait_for_selector('.cn-screen[data-file=katsura] canvas[data-ready=true]')
    p.click('[data-doc-action=close]')
    p.click('[data-st=local]')
    p.wait_for_selector('#tu-body')
    assert 'topic=tuesday' in p.url
    check(p,'tuesday-city')
    p.close()
    p=setup(b,360,742)
    p.goto(base+'?lang=es&lite')
    p.click('[data-action=menu]')
    p.click('[data-nav=live-day]')
    p.click('[data-visit-city=kyoto]')
    p.wait_for_selector('#lived img')
    p.select_option('#lived select','3')
    p.click('.ld-archive')
    p.wait_for_selector('.cn-doc canvas[data-ready=true]')
    check(p,'cutaway')
    p.click('[data-doc-action=link]')
    p.wait_for_function("async()=> (await navigator.clipboard.readText()).includes('doc=katsura')")
    link=p.evaluate("navigator.clipboard.readText()")
    assert 'trial' not in link and 'scene=street' in link and 'role' not in link
    p.click('[data-doc-action=close]')
    assert p.locator('#lived select').input_value()=='3'
    p.goto(link)
    p.wait_for_selector('.cn-doc canvas[data-ready=true]')
    p.click('[data-document=gion]')
    p.wait_for_selector('.cn-screen[data-file=gion] img')
    check(p,'gion-mobile')
    p.click('[data-doc-action=close]')
    p.click('[data-stand="0"]')
    p.wait_for_selector('.cinema[data-at=lane]')
    p.click('[data-st=real]')
    p.click('[data-doc-action=pair]')
    check(p,'pair-mobile')
    p.close()
    p=setup(b,1024,760)
    for file,city,stop in [('katsura','kyoto','home'),('ipanema','rio-de-janeiro','beach')]:
        p.goto(base+'?lang=en&lite')
        # At tablet widths the header shortcut yields to native scrolling.
        p.locator('.archive-line').scroll_into_view_if_needed()
        p.click(f'[data-archive={file}]')
        p.wait_for_selector(f'.cn-screen[data-file={file}]')
        assert f'id={city}' in p.url and f'doc={file}' in p.url
        p.click('[data-doc-action=close]')
        p.wait_for_selector(f'.cinema[data-at={stop}]')
    for old,new in [('kamogawa','togetsu'),('sanjo','togetsu'),('sagano','katsura'),
                    ('fushimi','yasaka'),('nishiki','gion'),('arpoador','ipanema')]:
        city='rio-de-janeiro' if old=='arpoador' else 'kyoto'
        # Old links without a stand must also resolve and disclose the change.
        p.goto(base+f'?lang=en&view=place&id={city}&scene=street&doc={old}&lite')
        p.wait_for_selector(f'.cn-screen[data-file={new}]')
        assert f'doc={new}' in p.url
        assert 'withdrawn' in p.inner_text('.cn-credits [role=status]')
        if old=='fushimi':check(p,'archive-updated')
        assert not p.locator('video').count()
        p.click('[data-doc-action=close]')
        p.wait_for_selector('.cinema[data-at]')
    p.close();b.close()
assert not errors,errors
print('Photographs, 360°, old links, credits, sharing, Connect and mobile cutaways OK')
