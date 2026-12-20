"""Browser checks for the five decisions in An hour of your own.

Run against pilot/server.py on 3000, optionally with AXE_JS and WIGG_SHOTS.
"""
import os
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:3000/world/'
AXE = os.getenv('AXE_JS')
SHOTS = os.getenv('WIGG_SHOTS')

def inspect(page, name, audit=False):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), name
    assert page.locator('#lived h1').inner_text().strip()
    if SHOTS:
        page.wait_for_timeout(580)
        page.screenshot(path=str(Path(SHOTS) / ('ld-' + name + '.jpg')), quality=85, full_page=True)
    if audit and AXE:
        if not page.evaluate('!!window.axe'):
            page.route(BASE+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=Path(AXE).read_text()))
            page.add_script_tag(url=BASE+'axe-test.js')
        issues=page.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',
          values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])""")
        assert not issues, issues

def run(page, city, lang, width, height, role, choices, expected):
    page.set_viewport_size(dict(width=width,height=height))
    page.goto(BASE+f'?view=place&scene=trial&id={city}&lang={lang}&lite')
    page.wait_for_selector('#lived img')
    page.select_option('#lived select', str(role))
    name = page.locator('#lived option:checked').inner_text()
    inspect(page, city+'-0',city=='kyoto')
    if city!='bangkok':
        page.click('.ld-archive')
        page.wait_for_selector('.cn-doc .cn-credits a')
        assert 'doc=' not in page.url
        page.click('[data-doc-action=close]')
        assert page.locator('#lived option:checked').inner_text()==name
    page.click('.ld-local')
    page.wait_for_selector('#modal[open] .ld-info a')
    page.keyboard.press('Escape')
    for i,choice in enumerate(choices):
        if i==4:
            assert page.locator('.ld-free').inner_text().splitlines()[-1].startswith(str(expected)+' ')
            if not expected:
                assert page.locator('.ld-option').count()==1
        page.locator(f'[data-path="{choice}"]').press('Enter')
        if not i:
            page.click('.ld-prev')
            page.click(f'[data-path="{choice}"]')
            page.click('.ld-local')
            assert page.locator('#modal .ld-info a').get_attribute('href').startswith('https://')
            page.keyboard.press('Escape')
        page.wait_for_selector(f'#lived[data-step="{i+1}"]')
        if i==1:
            assert name in page.locator('.ld-print').inner_text()
        if i==2 and city=='kyoto':
            page.wait_for_selector('img[data-image=market]')
            page.click('.ld-archive')
            page.wait_for_selector('.cn-screen[data-file=gion] .cn-original')
            assert not page.locator('video').count()
            assert 'Gion' in page.text_content('.cn-sub')
            page.keyboard.press('Escape')
            assert page.locator('#lived[data-step="3"]').count()
        if i in (0,3,4):
            inspect(page,city+'-'+str(i+1),city=='bangkok' and i==4)
    page.wait_for_selector('img[data-image=night]')
    assert str(expected)+' min' in page.locator('.ld-totals span').inner_text()
    page.click('.ld-proof')
    assert page.locator('#modal[open] .ld-info a').count()==3
    if city=='bangkok':
        assert 'THB 18' in page.locator('#modal .ld-info').inner_text()
    page.keyboard.press('Escape')
    page.click('.ld-summary summary')
    assert page.locator('.ld-summary li').count()==5
    with page.expect_download() as downloaded:
        page.click('.ld-download')
    text=downloaded.value.path().read_text()
    assert name in text and 'https://' in text and '06:45' in text
    page.click('[data-revisit="2"]')
    page.wait_for_selector('#lived[data-step="2"]')
    for choice in choices[2:]:
        page.click(f'[data-path="{choice}"]')
    page.click('.ld-retry')
    assert page.locator('#lived option:checked').inner_text()==name
    if city=='kyoto':
        # Profiles must actually change the noon decision. Check all seven in place.
        assert page.evaluate('''() => {
            const select=()=>document.querySelector('#lived select')
            const noon=new Set()
            for(let role=0;role<7;role++) {
                select().value=String(role)
                select().dispatchEvent(new Event('change'))
                document.querySelector('[data-path="1"]').click()
                document.querySelector('[data-path="1"]').click()
                noon.add(document.querySelector('#lived h1').textContent)
                document.querySelector('.ld-prev').click()
                document.querySelector('.ld-prev').click()
            }
            return noon.size
        }''')==7
    page.click('.ld-budget')
    page.wait_for_selector('#trial')
    assert 'scene=calculator' in page.url
    assert not page.locator('body.in-lived').count()
    print(city, lang, width, height, expected, 'min')

if __name__=='__main__':
    errors=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-webgl'])
        page=browser.new_page(reduced_motion='reduce')
        page.set_default_timeout(45000)
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('request',lambda r: errors.append(r.url) if r.resource_type=='media' or r.url.endswith(('.mp4','.webm','.ogv')) else None)
        page.on('response',lambda r: errors.append((r.status,r.url)) if r.status>=400 else None)
        run(page,'kyoto','fr',1440,880,3,[0,1,0,1,0],30)
        run(page,'bangkok','en',390,844,2,[0,0,0,0,0],0)
        run(page,'rio-de-janeiro','es',768,1024,6,[1,1,1,1,1],60)
        browser.close()
    assert not errors, errors
    print('Lived day checks passed.')
