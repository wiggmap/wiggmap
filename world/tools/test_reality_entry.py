"""Integration scenarios against the local pilot. No visits to third parties."""
from pathlib import Path
import json
world=Path(__file__).resolve().parents[1]
active={key for key,config in json.loads((world/'references/reality-tracks.json').read_text()).items()
        if 'city' not in config and (world/'media/reality'/key/'cover.webp').is_file()}
first='paris' if 'paris' in active else 'kyoto'
from test_kyoto import base, check, errors, page, which, sync_playwright

def photos(p):
    cities=p.evaluate("async () => Object.keys((await import('./lib/reality-cities.js')).realCities)")
    assert set(cities)==active
    return sorted(cities)


def front_door(browser):
    for w,h,lang in [(1366,768,'fr'),(390,844,'es'),(667,375,'en')]:
        p=page(browser,w,h)
        p.set_default_timeout(39000)
        p.goto(base+'?lang='+lang)
        link=p.locator('.street-actions #open-reality')
        link.wait_for()
        assert link.get_attribute('href')=='./reality.html?city='+first+'&lang='+lang
        # Photography is a secondary entry after the personal city search.
        assert p.locator('#gateway').is_visible()
        link.evaluate('el=>el.scrollIntoView({block:"center",behavior:"instant"})')
        p.wait_for_selector("body.below-hero")
        assert link.evaluate("""e=>{
          const {x,y,width,height}=e.getBoundingClientRect()
          return y>0 && y+height<=innerHeight && e.contains(document.elementFromPoint(x+width/2,y+height/2))
        }""")
        assert not p.evaluate("performance.getEntriesByType('resource').some(r=>r.name.includes('media/reality/'))")
        check(p,'home-reality-'+lang)
        if w<800:link.tap()
        else:link.press('Enter')
        p.wait_for_selector('#view[data-index]')
        assert 'city='+first in p.url and p.locator('html').get_attribute('lang')==lang
        assert p.locator('h1').inner_text() in (['Paris','París'] if first=='paris' else ['Kyoto','Kioto'])
        check(p,'direct-'+first+'-'+lang)
        p.close()


def test_entry():
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
        front_door(browser)
        for city,w,h,lang in [('kyoto',1190,720,'fr'),('lisbon',390,844,'es'),('bangkok',360,690,'en'),('new-york',1024,680,'fr')]:
            auto=city=='kyoto'
            p=page(browser,w,h,'no-preference' if auto else 'reduce')
            p.set_default_timeout(39000)
            p.goto(base+'?view=globe&id='+city+'&lang='+lang+('&pose=photos' if city=='bangkok' else ''))
            cta=p.locator('.atlas-cta [data-reality="'+city+'"]')
            cta.wait_for()
            if city=='lisbon':
                p.locator('.mapbar [data-action=layers]').click()
                p.locator('[data-layer=photos]').click()
                assert sorted(p.locator('#pins button').evaluate_all('els=>els.map(e=>e.dataset.open)'))==photos(p)
            p.wait_for_timeout(1150)
            check(p,'globe-'+city)
            cta.click()
            p.wait_for_selector('#flyin .fly-base')
            if not auto:
                check(p,'fly-'+city)
                p.locator('[data-air=skip]').click()
            p.wait_for_selector('#view[data-index]')
            assert 'city='+city in p.url and 'lang='+lang in p.url
            check(p,'landed-'+city)
            if city=='kyoto':
                p.locator('#play').click()
                p.wait_for_selector('#moment:visible')
                p.wait_for_timeout(1450)
                check(p,'reality-moment')
                p.locator('#moment').click()
                p.wait_for_selector('dialog[open] [data-kind=culture][aria-pressed=true]')
                p.keyboard.press('Escape')
            p.locator('#notes').click()
            p.locator('#sheet a[href*="studio.html"],#sheet a[href*="scene=street"]').click()
            p.wait_for_selector('.k-ready' if auto else '#scene[data-mode]')
            if not auto:
                p.locator('#notes').click()
                assert p.locator('#links a[href*="reality.html"]').count()==1
            p.goto(base+'?view=place&id='+city+'&lang='+lang)
            p.locator('.atlas-gates [data-reality]').click()
            p.wait_for_selector('#view[data-index]')
            p.locator('#notes').click()
            p.locator('[data-kind=daily]').click()
            peer='lisbon' if auto else 'kyoto'
            p.locator('#peer').select_option(peer)
            p.locator('#sheet a[href*="view=compare"]').click()
            p.wait_for_selector('#short [data-city-edit]')
            assert p.locator('#short [data-city-edit]').evaluate_all('(a)=>a.map(e=>e.dataset.cityEdit)')==[city,peer]
            p.close()
        p=page(browser,390,844)
        p.goto(base+'?lang=fr')
        p.locator('.find').click()
        p.locator('[data-type=photos]').click()
        p.fill('#search','BeLEM')
        p.locator('#search').press('ArrowDown')
        assert p.locator('[data-walk=lisbon]:focus').count()==1
        p.fill('#search',first)
        assert p.locator('[data-walk='+first+']').count()==1
        assert p.locator('[data-walk=lyon]').count()==0
        check(p,'reality-search')
        p.keyboard.press('Escape')
        p.locator('#head [data-action=menu]:visible').first.click()
        p.locator('#modal [data-nav=cinema]').first.click()
        p.wait_for_selector('#modal [data-workshop]')
        assert sorted(p.locator('#modal [data-reality]').evaluate_all('els=>els.map(e=>e.dataset.reality)'))==photos(p)
        check(p,'reality-menu')
        p.keyboard.press('Escape')
        p.locator('.find').click()
        p.locator('[data-type=photos]').click()
        p.fill('#search','Kioto')
        secondary=(world/'media/reality/kyoto-park/cover.webp').is_file()
        p.locator('[data-walk=kyoto-park]' if secondary else '[data-walk=kyoto]').click()
        p.wait_for_selector('#view[data-index]')
        assert 'city=kyoto' in p.url and ('walk=kyoto-park' in p.url)==secondary
        check(p,'reality-secondary')
        p.goto(base+'?lang=fr')
        p.locator('.find').click()
        p.fill('#search','Carnavalet')
        if 'paris' in active:
            p.locator('[data-walk=paris]').click()
            p.wait_for_selector('#view[data-index="27"]')
            p.locator('#detail').click()
            assert 'Carnavalet' in p.inner_text('#title')
        else:
            assert p.locator('[data-walk=paris]').count()==0
        assert not errors,errors
        browser.close()

if __name__=='__main__':
    test_entry()
