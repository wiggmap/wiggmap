"""Integration scenarios against the local pilot. No visits to third parties."""
from test_kyoto import base, check, errors, page, which, sync_playwright

def test_entry():
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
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
                assert p.locator('#pins button').count()==4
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
        p.locator('#head [data-action=menu]:visible').first.click()
        p.locator('#modal [data-nav=cinema]').first.click()
        p.wait_for_selector('#modal [data-workshop]')
        assert p.locator('#modal [data-reality]').count()==4
        check(p,'reality-menu')
        assert not errors,errors
        browser.close()

if __name__=='__main__':
    test_entry()
