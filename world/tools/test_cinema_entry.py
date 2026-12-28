"""Verify the paths from the atlas and the return to full Kyoto on localhost."""
from test_kyoto import base, check, errors, page, which, sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    p=page(browser,1180,720)
    p.set_default_timeout(45000)
    for city in ('new-york','lisbon','bangkok'):
        p.goto(base+'?lang=fr&view=place&id='+city)
        p.locator('.atlas-gates a.street-entry').click()
        p.wait_for_selector('#scene[data-mode="3d"]')
        assert p.url==base+'studio.html?city='+city+'&lang=fr'
        check(p,'first-'+city)
    p.goto(base+'?lang=fr')
    p.locator('#head [data-action=menu]:visible').first.click()
    p.locator('#modal [data-nav=cinema]').first.click()
    p.wait_for_selector('[data-workshop]')
    assert {'new-york','lisbon','bangkok'} <= set(p.locator('[data-workshop]').evaluate_all('(a)=>a.map(b=>b.dataset.workshop)'))
    check(p,'cities')
    p.locator('[data-workshop="lisbon"]').click()
    p.wait_for_selector('#scene[data-mode="3d"]')
    p.locator('#choose').click()
    p.locator('#cities a[href*="id=kyoto"]').click()
    p.wait_for_selector('#street[data-at="start"] .k-ready')
    p.wait_for_selector('.k-scene[data-space=true]')
    check(p,'back-in-kyoto')
    assert not errors,errors
    browser.close()
