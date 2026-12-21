"""Local Chromium checks for the unreleased, noindex 3D sets."""
from test_kyoto import base, check, errors, page, sync_playwright, which

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    for city, lang, width, height, count in [
        ('bangkok','fr',1280,800,4),
        ('rio-de-janeiro','es',390,844,4),
        ('kyoto','en',320,570,5),
    ]:
        p = page(browser,width,height)
        p.set_default_timeout(30000)
        p.goto(base+'studio.html?city='+city+'&lang='+lang)
        p.wait_for_selector('#controls')
        assert p.locator('html').get_attribute('lang') == lang
        assert 'noindex' in p.locator('meta[name="robots"]').get_attribute('content')
        assert p.locator('#cities [aria-current]').count() == 1
        assert p.locator('#route button').count() == count
        check(p, 'studio-'+city)
        for k in range(1,count+1):
            stop = p.locator('#route button').nth(k%count)
            if width < 500:
                stop.tap()
            else:
                stop.click()
            p.wait_for_function('t=>document.querySelector("#label").textContent===t',arg=stop.get_attribute('title'))
        p.locator('#notes').click()
        p.wait_for_selector('dialog[open]')
        assert p.locator('#facts article a[href^="https://"]').count() == 3
        assert 'engine=free' in p.locator('#walk').get_attribute('href')
        check(p,'studio-notes-'+city)
        p.keyboard.press('Escape')
        p.wait_for_selector('dialog',state='hidden')
        if city=='bangkok':
            p.keyboard.down('ArrowUp')
            p.wait_for_selector('#route button:nth-child(2)[aria-current]')
            p.keyboard.up('ArrowUp')
            loc=p.locator('.c-stick').bounding_box()
            p.mouse.move(loc['x']+loc['width']/2,loc['y']+.88*loc['height'])
            p.mouse.down()
            p.wait_for_selector('#route button:first-child[aria-current]')
            p.mouse.up()
            initial=p.locator('canvas').screenshot()
            p.mouse.move(800,300)
            p.mouse.down()
            p.mouse.move(490,320,steps=4)
            p.mouse.up()
            assert initial!=p.locator('canvas').screenshot()
        p.close()
    p=page(browser,360,660)
    p.add_init_script('HTMLCanvasElement.prototype.getContext=()=>null')
    p.goto(base+'studio.html?city=unknown&lang=xx')
    p.wait_for_selector('#status a')
    assert not p.locator('#controls').is_visible()
    check(p,'studio-no-webgl')
    p.locator('#notes').click()
    p.wait_for_selector('dialog[open] article')
    assert 'engine=360' in p.locator('#walk').get_attribute('href')
    assert not errors, errors
    browser.close()
