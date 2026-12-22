"""Local journey tests. No account, external request or publication required."""
from test_kyoto import base, check, errors, page, which, sync_playwright


def run(browser, w, h, lang, phrase):
    p = page(browser, w, h)
    p.set_default_timeout(22000)
    hit = p.tap if w <= 780 else p.click
    url = base+'?lite&lang='+lang
    p.goto(url)
    p.wait_for_selector('#gateway')
    check(p, 'welcome-'+lang)
    hit('[data-intent=visit]')
    hit('#gateway')
    p.fill('#gateway','Kyôto')
    p.wait_for_selector('#waypoints [aria-selected=true]')
    check(p, 'finder-'+lang)
    if w <= 780:
        hit('#waypoints [role=option]:first-child')
    else:
        p.keyboard.press('Escape')
        assert p.locator('#waypoints').is_hidden()
        p.keyboard.press('ArrowDown')
        p.keyboard.press('Enter')
    hit('#vista [data-nav=reperage]')
    p.wait_for_selector('[data-mode-choice=holiday][aria-pressed=true]')
    hit('.brand')
    p.wait_for_selector('[data-intent=visit][aria-pressed=true]')
    hit('[data-intent=move]')
    p.fill('#gateway', phrase)
    p.keyboard.press('Enter')
    p.wait_for_selector('#life-conclusion')
    assert p.input_value('#life-words') == phrase
    assert phrase not in p.url and 'match' in p.url
    p.wait_for_selector('.spotlight [data-nav=reperage]')
    p.go_back()
    p.wait_for_selector('[data-intent=move][aria-pressed=true]')
    hit('[data-choice="1"]')
    hit('#close-up [data-nav=community]')
    p.wait_for_selector('body[data-view=community]')
    assert 'id=kyoto' in p.url
    for city, status in (('lisbon','no'),('kyoto','unknown')):
        p.goto(url+'&view=reperage&id='+city)
        hit('[data-rp=begin]')
        hit('[data-mark-choice='+status+']')
        p.fill('#rp-note','<img id="unsafe" src=x> '+city)
        hit('#journal')
        p.wait_for_selector('#projects [data-state='+status+']')
    hit('#projects summary')
    assert p.locator('#unsafe').count() == 0
    assert 'kyoto' in p.inner_text('#projects details')
    check(p, 'projects-'+lang)
    hit('#weigh-trips')
    p.wait_for_selector('#short [data-city-edit]')
    assert p.locator('#short [data-city-edit]').evaluate_all('(a)=>a.map(e=>e.dataset.cityEdit)') == ['kyoto','lisbon']
    assert 'unsafe' not in p.url
    p.goto(url+'&view=reperage&id=bangkok&mode=holiday')
    hit('[data-rp=begin]')
    hit('[data-mark-choice=yes]')
    hit('#journal')
    p.wait_for_selector('#projects select')
    assert not p.locator('#weigh-trips').count()
    p.select_option('#projects [data-pair="0"]','lisbon')
    p.wait_for_selector('#weigh-trips')
    check(p,'select-projects-'+lang)
    hit('.brand')
    hit('#start-links [data-nav=reperage]')
    p.wait_for_selector('[data-mark-choice=yes][aria-pressed=true]')
    assert 'id=bangkok' in p.url
    assert not errors,errors
    p.close()


def vacation_to_move(browser):
    p = page(browser, 390,844)
    p.goto(base+'?lang=fr&lite&view=reperage&id=kyoto&mode=holiday')
    p.tap('[data-rp=begin]')
    p.fill('#rp-note','Deux jours')
    for vote in ['yes','yes','unknown']:
        p.tap('[data-mark-choice='+vote+']')
        p.tap('[data-rp=advance]')
    p.tap('[data-rp=other]')
    p.wait_for_selector('[data-mode-choice=move][aria-pressed=true]')
    p.tap('[data-rp=begin]')
    assert p.input_value('#rp-note') == ''
    p.fill('#rp-note','Deux ans')
    p.tap('[data-mark-choice=no]')
    p.tap('#journal')
    p.wait_for_selector('.trip-pair')
    assert p.locator('.trip-pair tbody tr:first-child [data-state]').evaluate_all('a=>a.map(e=>e.dataset.state)') == ['no','yes']
    assert p.locator('#weigh-trips').count()==0
    check(p,'double')
    p.tap('#projects [data-question]')
    p.wait_for_selector('body[data-view=community]')
    assert 'id=kyoto' in p.url and 'topic=transport' in p.url and 'Deux' not in p.url
    p.go_back()
    p.tap('#projects [data-mode=move]')
    p.tap('[data-rp=clear]')
    p.tap('[data-rp=erase]')
    p.tap('#journal')
    p.wait_for_selector('#projects [data-mode=holiday]')
    assert p.locator('#projects [data-mode=move]').count()==0
    p.tap('#projects summary')
    assert 'Deux jours' in p.inner_text('#projects details')
    assert 'Deux ans' not in p.inner_text('#projects details')
    p.tap('.brand')
    p.fill('#gateway','Belem')
    p.tap('#waypoints [role=option]:has-text("Reality")')
    p.wait_for_selector('#modal [data-type=photos][aria-pressed=true]')
    p.wait_for_selector('#modal [data-walk=lisbon]')
    p.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'),args=['--disable-webgl'])
        vacation_to_move(browser)
        for args in [(1366,768,'fr','Je télétravaille au bord de la mer, je parle espagnol.'),
                     (390,844,'en','Remote work near the sea, I speak Spanish.'),
                     (320,640,'es','Teletrabajo cerca del mar, hablo español.')]:
            run(browser,*args)
        browser.close()
