"""Trip intentions, place guides and secondary artwork. Local server on :3000."""
from shutil import which
from playwright.sync_api import sync_playwright

base = 'http://localhost:3000/world/'
errors = []

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for lang, width, intent, ids in (
        ('fr', 1280, 'curious', ('kyoto', 'lisbon', 'rio-de-janeiro')),
        ('en', 768, 'move', ('new-york', 'paris')),
        ('es', 360, 'visit', ('bangkok', 'lyon'))
    ):
        page = browser.new_page(viewport=dict(width=width, height=820),
                                reduced_motion='reduce', has_touch=width <= 768)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.add_init_script(f'localStorage.setItem("wm:world:intention",JSON.stringify("{intent}"))')
        for city in ids:
            page.goto(f'{base}?lang={lang}&view=place&lite&id={city}')
            page.wait_for_selector('#street-note h3')
            assert page.locator('[data-angle][aria-pressed=true]').get_attribute('data-angle') == intent
            if city != 'bangkok': assert page.locator('#vista [data-nav=reperage]').get_attribute('data-id') == city
            if city != 'lyon':
                assert page.locator('#vista .cover-plate').evaluate('e=>e.decode().then(()=>e.naturalWidth>0)')
                page.click('#view-lens')
                page.wait_for_selector('#vista.drawing')
                page.click('#view-lens')
            page.click('#sky-hour')
            page.click('[data-hour="0"]')
            if city != 'lyon':
                page.wait_for_selector('#vista.drawing')
            page.click('#to-atlas')
            headlines = set()
            for angle in ('move', 'visit', 'curious'):
                page.click('[data-angle='+angle+']')
                assert page.get_attribute('#street-note a','href').startswith('https://')
                assert page.get_attribute('#street-note time','datetime')
                headlines.add(page.inner_text('#street-note h3'))
                assert page.evaluate('document.body.scrollWidth <= innerWidth'), (lang, width, city)
            assert len(headlines) == 3, (city, headlines)
            assert page.input_value('#local-topic') == 'culture'
            page.click(f'[data-angle={intent}]')
            if intent=='visit':
                assert page.get_attribute('.local-check [data-nav=reperage]', 'data-mode')=='holiday'
            page.click('[data-tab=data]')
            page.click('[data-tab=overview]')
            page.wait_for_selector('#street-note')
            assert page.locator('[data-angle][aria-pressed=true]').get_attribute('data-angle') == intent
            assert page.locator('#atlas-day [data-live]').count() == (city != 'bangkok')
            assert page.locator('#year-cursor').count() == 1
            if city == ids[-1]:
                page.click('#vista [data-nav=reperage]')
                page.wait_for_url('**/*view=reperage*')
                assert 'id='+city in page.url, page.url
                if intent == 'visit':
                    assert 'mode=holiday' in page.url
            print(city, lang, intent, 'OK')
        page.goto(f'{base}?lang={lang}&view=place&lite&id=tokyo')
        page.wait_for_selector('.local-guidebook summary')
        assert 'NOAA' in page.inner_text('.local-guidebook summary')
        assert not page.locator('#street-note').count()
        page.goto(f'{base}?lang={lang}&view=place&lite&id=japan')
        page.wait_for_selector('.city-row')
        assert not page.locator('#vista [data-nav=reperage]').count()
        page.close()
    assert not errors, errors
    browser.close()
