"""Private Paris itinerary including the two new four-way junctions.
Never submits data. Uses the local pilot and the installed Paris study.
"""
from pathlib import Path
import sys
import json
from test_kyoto import base, check, errors, page, which, sync_playwright
from test_reality_network import settled, visible_arrows

world=Path(__file__).resolve().parents[1]
folder=world/'media/reality/paris'
street=base+'reality.html?city=paris&lang='
guide=json.loads((world/'references/streets/paris.json').read_text())
study=json.loads((folder/'data.json').read_text())
directions={(x,y) for a,b in study['edges'] for x,y in [(a,b),(b,a)]}


def excursion(browser,lang,width,height,engine):
    p=page(browser,width,height,'no-preference')
    p.set_default_timeout(20000)
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
    speed='high' if width>900 else 'low'
    tap=lambda selector:(p.tap if width<=780 else p.click)(selector)
    p.goto(street+lang+'&quality='+speed+('&engine=canvas' if engine=='canvas' else ''))
    settled(p,2)
    assert p.locator('.arrive').get_attribute('data-renderer')==engine
    p.evaluate("""() => {
      const room=document.querySelector('#view')
      window.path=[2]
      new MutationObserver(()=>{if(path.at(-1)!==+room.dataset.index)path.push(+room.dataset.index)})
        .observe(room,{attributes:true,attributeFilter:['data-index']})
    }""")
    tap('#passage')
    settled(p,0)
    assert p.evaluate('path')==[2,1,0]
    visible_arrows(p)
    tap('#passage')
    assert set(p.locator('[data-exit]').evaluate_all('a=>a.map(e=>Number(e.dataset.exit))'))=={1,22,83,84}
    check(p,'turenne-'+lang)
    tap('[data-along="83"]')
    settled(p,79)
    assert p.locator('#area').inner_text()=='Rue de Turenne'
    tap('#passage')
    tap('[data-along="119"]')
    settled(p,115)
    tap('[data-to="105"]')
    settled(p,105)
    check(p,'marche-'+lang)
    tap('#passage')
    settled(p,115)
    actual=p.evaluate('path')
    assert all(pair in directions for pair in zip(actual,actual[1:]))
    assert actual[-11:]==[105,106,107,108,109,110,111,112,113,114,115],actual
    tap('#prev')
    settled(p,114)
    tap('#map')
    tap('#overview')
    tap('#enlarge')
    p.select_option('#where','92')
    check(p,'plan-'+lang)
    tap('#direct')
    settled(p,92)
    assert p.locator('#prev').is_disabled()
    assert p.locator('#arrows button').count()==4
    tap('#notes')
    tap('#nearby')
    assert p.locator('[data-story]').count()==8
    tap('[data-story="56"]')
    p.locator('.money input').press('End')
    diff=p.locator('#savings').inner_text()
    assert '52' in diff,diff
    check(p,'loyer-'+lang)
    tap('#placeLook')
    settled(p,56)
    tap('#sight')
    assert 'Birague' in p.inner_text('#title')
    tap('#resumeStreet')
    assert p.locator('[data-exit]').count()==2
    tap('#close')
    tap('#detail')
    tap('#placeMap')
    assert p.locator('#guide').is_disabled()
    tap('#close')
    assert not errors,errors
    print(lang,engine,len(actual)-1,'connected steps',p.evaluate("""() => {
      const imgs=performance.getEntriesByType('resource').filter(x=>x.name.endsWith('.webp'))
      return [imgs.length,imgs.reduce((n,r)=>n+r.encodedBodySize,0)]
    }"""),flush=True)
    p.context.close()


def detour(browser):
    p=page(browser,390,844,'no-preference')
    p.goto(street+'fr&quality=low&engine=canvas')
    settled(p,2)
    p.tap('#notes')
    p.tap('#nearby')
    p.tap('#compose')
    p.tap('[data-theme-walk="1"]')
    assert p.locator('.tour-picks input:checked').count()==3
    assert 'Carnavalet' in p.inner_text('#threadInfo')
    check(p,'balade')
    p.tap('#threadStart')
    p.wait_for_selector('[data-to="1"].threaded')
    p.wait_for_timeout(800)
    check(p,'balade-depart')
    p.tap('[data-to="3"]')
    settled(p,3)
    p.wait_for_selector('[data-to="2"].threaded')
    p.tap('#passage')
    p.wait_for_selector('[data-exit="2"].threaded')
    p.tap('[data-exit="2"]')
    settled(p,2)
    p.tap('#passage')
    p.tap('[data-along="1"]')
    settled(p,0)
    p.wait_for_selector('[data-to="22"].threaded')
    p.tap('#passage')
    p.tap('[data-along="22"]')
    settled(p,27)
    assert '2 / 3' in p.inner_text('#thread')
    assert 'Lamoignon' in p.inner_text('#thread')
    p.tap('#thread')
    p.tap('#threadStop')
    assert not p.locator('#thread').is_visible()
    assert p.locator('.threaded').count()==0
    p.tap('#map')
    p.tap('#planWalk')
    p.tap('.tour-picks input[value="30"]')
    p.tap('#threadStart')
    for i in [28,29,30]:
        p.tap('#arrows .threaded')
        settled(p,i)
    assert not p.locator('#thread').is_visible()
    assert 'Lamoignon' in p.inner_text('#detail')
    assert not errors,errors
    print('reroute, stop, custom destination OK',flush=True)
    p.context.close()


def main():
    if not (folder/'cover.webp').is_file():
        print('Paris photos withheld. Skipping private visual tests.')
        return
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
        try:
            if len(sys.argv)==1 or 'detour' in sys.argv[1:]:detour(browser)
            for loc,w,h,engine in [('fr',1366,768,'webgl'),('es',390,844,'canvas'),('en',667,375,'canvas')]:
                if len(sys.argv)==1 or loc in sys.argv[1:]:excursion(browser,loc,w,h,engine)
        finally:
            browser.close()


if __name__=='__main__':main()
