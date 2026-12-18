"""Optional Chromium smoke tests. Serve repository root on port 3000."""
from playwright.sync_api import sync_playwright
import json
from pathlib import Path
from shutil import which

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    page=browser.new_page()
    page.set_default_timeout(4500)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.route('https://**/*',lambda route:route.abort())
    for lang,width in [('fr',390),('en',1280),('es',768)]:
        page.set_viewport_size(dict(width=width,height=820))
        page.goto('http://localhost:3000/atlas.html?lang='+lang)
        if page.locator('#wcReject').count():page.click('#wcReject')
        page.click('#find')
        page.fill('input[type=search]','Porto')
        page.click('#results button:has-text("Portugal")')
        assert page.locator('#content a[href*="/villes/"]').count()==4
        page.click('#meet')
        page.select_option('[name=home]','france')
        for field,value in [('languages','fr, en'),('offer','Lyon'),('ask','Porto?')]:
            page.fill('[name='+field+']',value)
        with page.expect_download() as downloaded:
            page.click('#card button')
        card=json.loads(downloaded.value.path().read_text())
        assert card['target']=='portugal'
        card.update(home='portugal',target='france',offer='<b>Porto</b>')
        page.set_input_files('#received',dict(name='mirror.json',mimeType='application/json',buffer=json.dumps(card).encode()))
        assert '<b>Porto</b>' in page.inner_text('#mirror article')
        assert not page.locator('#mirror b').count()
        page.set_input_files('#received',dict(name='bad.json',mimeType='application/json',buffer=b'{}'))
        page.wait_for_selector('#mirror article',state='detached')
        page.keyboard.press('Escape')
        page.click('#random')
        assert page.inner_text('#heading')!='Portugal'
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        print(lang,'OK')
    assert not errors,errors
    browser.close()
for lang,countries in json.loads(Path('atlas/cities.json').read_text()).items():
    db=json.loads(Path('data/countries'+('' if lang=='en' else '.'+lang)+'.json').read_text())
    for slug in db:
        assert Path(f'countries/{slug}-{lang}.html').exists(),slug
        assert Path(f'assets/hero-{slug}.webp').exists()
    for rows in countries.values():
        for _,url in rows:assert Path(url[1:]).exists()
