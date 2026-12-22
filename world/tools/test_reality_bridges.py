"""Saved perspectives across home, city guide, Reality and decision tools.

Use the local pilot and test_kyoto's optional WIGG_SHOTS and WIGG_AXE.
Never send a request to a photo provider or a community server.
"""
from urllib.parse import urlsplit, parse_qs

from test_kyoto import base, check, errors, page, which, sync_playwright


def query(link):
    return {k: v[0] for k, v in parse_qs(urlsplit(link).query).items()}


def test_bridges():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'), args=['--disable-webgl'])
        for w, h, lang in [(1366, 768, 'fr'), (390, 844, 'es'), (667, 375, 'en')]:
            p = page(browser, w, h)
            p.set_default_timeout(39000)
            requests = []

            def route(r):
                uri = r.request.url
                assert urlsplit(uri).netloc == urlsplit(base).netloc, uri
                if uri.startswith(base + 'api/community'):
                    requests.append(r.request.post_data_json)
                    r.fulfill(json={'enabled': False})
                else:
                    r.continue_()

            p.route('**/*', route)
            p.goto(base + '?lang=' + lang)
            p.wait_for_selector('#open-reality')
            loc = p.locator
            hit = p.tap if w <= 780 else p.click
            initial = query(loc('#open-reality').get_attribute('href'))['city']
            if initial == 'paris':
                assert 'Marais' in loc('#open-reality').inner_text()
            assert not p.evaluate("performance.getEntriesByType('resource').some(r=>r.name.includes('media/reality/'))")
            other = p.evaluate("""async() => {
              const {tracks}=await import('./lib/reality-cities.js')
              const id=tracks['lisbon-centre']?'lisbon-centre':'lisbon'
              const {toggleFrame}=await import('./lib/reality-journal.js')
              toggleFrame(id,0,{yaw:127.4,pitch:9,fov:66})
              toggleFrame('lisbon',1,{yaw:50,pitch:5,fov:60})
              return id
            }""")
            hit('#open-reality')
            p.wait_for_selector('#view[data-index][aria-busy=false]')
            p.keyboard.press('ArrowRight')
            hit('#pin')
            hit('#cities')
            hit('#sheet a[href*="view=saved"]')
            p.wait_for_selector('.frame-lens canvas')
            assert loc('#journal i').count() == 1
            assert loc('#frame-select option').count() == 3
            assert loc('#frame-peer').input_value() == 'lisbon'
            assert loc('.frame-credit a[href*="creativecommons.org"]').count() == 1
            first_url = loc('.frame-photo').get_attribute('href')
            assert query(first_url)['city'] == initial
            p.eval_on_selector('#photo-book', 'e=>e.scrollIntoView({block:"center"})')
            check(p, 'bridges-' + lang)
            hit('[data-frame-prev]')
            p.wait_for_selector('.frame-lens canvas')
            assert loc('.frame-lens canvas').count() == 1
            pose = query(loc('.frame-photo').get_attribute('href'))
            assert pose['city'] == 'lisbon' and pose.get('walk', 'lisbon') == other
            assert (pose['at'], pose['yaw'], pose['pitch'], pose['fov']) == ('0', '127.40', '9.00', '66.0')
            assert loc('#frame-peer').input_value() == initial
            assert loc('.frame-credit a').first.get_attribute('href') == p.evaluate("""async track=>
              (await (await fetch('./media/reality/'+track+'/data.json')).json()).nodes[0].source""", other)
            assert query(loc('.frame-tools a[href*="view=reader"]').get_attribute('href'))['story'] == 'lisbon'
            assert query(loc('.frame-tools a[href*="hunt="]').get_attribute('href')).get('walk', 'lisbon') == other
            hit('[data-frame-next]')
            hit('.frame-notes h2 a')
            p.wait_for_selector('.atlas-gates .frame-return')
            assert loc('.frame-return').get_attribute('href') == first_url
            assert loc('.atlas-gates > a[data-reality]').evaluate('a=>a.getBoundingClientRect().bottom<=document.querySelector(".frame-return").getBoundingClientRect().top')
            hit('.frame-return')
            p.wait_for_selector('#view[data-index][aria-busy=false]')
            assert loc('#pin').get_attribute('aria-pressed') == 'true'
            assert 'lang=' + lang in p.url
            p.goto(base + '?view=saved&lang=' + lang)
            p.select_option('#frame-peer', 'bangkok')
            hit('#frame-compare')
            p.wait_for_selector('#short [data-city-edit]')
            assert loc('#short [data-city-edit]').evaluate_all('(a)=>a.map(e=>e.dataset.cityEdit)') == [initial, 'bangkok']
            p.go_back()
            p.select_option('#frame-select', '2')
            if lang == 'fr':
                hit('.frame-notes h2 a')
                assert query(loc('.frame-return').get_attribute('href')) == pose
                p.go_back()
                p.wait_for_selector('.frame-lens canvas')
                hit('.frame-tools a[href*="view=reader"]')
                p.wait_for_selector('.reader')
                assert query(p.url)['story'] == 'lisbon'
            elif lang == 'es':
                hit('.frame-tools a[href*="view=community"]')
                p.wait_for_selector('#guest-compose', state='attached')
                assert [(r['op'], r['place']) for r in requests] == [('read', 'lisbon')]
            else:
                hit('.frame-tools a[href*="hunt="]')
                p.wait_for_selector('#hunt canvas')
                assert query(p.url).get('walk', 'lisbon') == other
            p.go_back()
            p.wait_for_selector('.frame-lens canvas')
            assert loc('#frame-select').input_value() == '2'
            p.close()
        browser.close()
        assert not errors, errors


if __name__ == '__main__':
    test_bridges()
