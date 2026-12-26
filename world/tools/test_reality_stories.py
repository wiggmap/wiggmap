"""Test the branch from a globe pin through the narrative and the decision tools."""
from test_kyoto import base, check, errors, page, which, sync_playwright
from pathlib import Path


def test_stories():
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-webgl'])
        for city,w,h in [('paris',1110,685),('lyon',390,823)]:
            if not (Path(__file__).parents[1]/'media/reality'/city/'cover.webp').exists():continue
            p=page(b,w,h)
            p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
            p.set_default_timeout(34000)
            p.goto(base+'?view=globe&id='+city+'&lang=fr&pose=photos')
            p.locator('#expedition [data-reality="'+city+'"]').click()
            p.locator('[data-air=skip]').click()
            p.wait_for_selector('#view[data-index]')
            p.click('#map')
            p.click('#stories')
            p.wait_for_selector('#play[aria-pressed=true]')
            p.wait_for_selector('#moment:visible')
            check(p,'stories-'+city)
            p.click('#moment')
            p.wait_for_selector('.tabs [aria-pressed=true]')
            assert p.locator('#play').get_attribute('aria-pressed')=='false'
            p.click('[data-kind=daily]')
            p.select_option('#peer','lisbon')
            p.locator('#sheet a[href*="view=compare"]').click()
            p.wait_for_selector('#short [data-city-edit]')
            assert p.locator('#short [data-city-edit]').evaluate_all('(a)=>a.map(e=>e.dataset.cityEdit)')==[city,'lisbon']
            print(city,'globe, narrated walk, daily life, comparison OK',flush=True)
            p.goto(base+'?view=game&lang=fr&id='+city)
            p.click('[data-mode=more]')
            p.click('#street-hunt')
            p.wait_for_selector('#hunt canvas')
            assert 'city='+city in p.url
            p.click('#quit')
            p.click('#settings')
            p.click('#tone')
            p.click('#rights')
            assert 'teinte chaude' in p.inner_text('#sheet')
            p.keyboard.press('Escape')
            p.click('#notes')
            p.click('a[href*="view=reader"]')
            p.wait_for_timeout(1450)
            check(p,'chronique-'+city)
            print(city,p.title(),p.url,flush=True)
            p.close()
        p=page(b,390,844)
        p.goto(base+'reality.html?city=tokyo&walk=paris&lang=fr')
        p.wait_for_selector('#loading.missing a.cta')
        assert not p.locator('#view').count()
        assert not errors,errors
        b.close()

if __name__=='__main__':
    test_stories()
