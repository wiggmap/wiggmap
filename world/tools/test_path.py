"""Home > Japan > Kyoto > a chronicle > a place, in three languages.
Needs the pilot server: python3 -B pilot/server.py"""
import sys
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:3000/world/?lang=';bad=[]
def check(ok,what):
    if not ok:bad.append(what);print('FAIL',what,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch()
    for lang in('fr','en','es'):
        for w,h in((390,844),(320,568),(1440,900)):
            g=b.new_page(viewport={'width':w,'height':h});errors=[];at=f'{lang} {w}'
            g.on('pageerror',lambda e:errors.append(str(e)));g.on('response',lambda r:r.status>=400 and errors.append(r.url))
            wide=lambda where:check(g.evaluate('document.documentElement.scrollWidth-innerWidth')<=0,f'{at}: {where} wider than the screen')
            g.goto(base+lang+'&lite&view=place&id=japan');g.wait_for_selector('.country .tr-book');wide('japan')
            check(g.evaluate("document.querySelectorAll('.ct-fact').length>=5&&!/undefined|NaN|null/.test(document.querySelector('.country').textContent)"),at+': facts')
            check(g.evaluate("[...document.querySelectorAll('.ct-src a')].every(a=>/^https:/.test(a.href)&&a.textContent)"),at+': sources')
            g.fill('.ct-budget input','1800');g.wait_for_selector('.bd-list li:nth-child(4)');check('1800' not in g.url,at+': income stays out of the address');wide('budget')
            g.click('.rail button:last-child');g.wait_for_timeout(900);check(g.evaluate("document.querySelector('.rail button:last-child').hasAttribute('aria-current')"),at+': menu follows')
            g.click('[data-town=kyoto]');g.wait_for_selector('.cy-list:not([aria-busy])');g.wait_for_selector('.city .tr-book');g.wait_for_timeout(150);wide('kyoto')
            check(g.evaluate("![...document.querySelectorAll('.rail button')].some(b=>b.hidden||b.hasAttribute('aria-current')&&b!==document.querySelector('.rail button'))"),at+': menu starts at the top')
            g.click('.cy-play');g.wait_for_timeout(500);check(g.evaluate("(()=>{const r=document.querySelector('.cy-top').getBoundingClientRect();return r.top===0&&Math.round(r.height)===innerHeight})()"),at+': film fills the screen')
            check(g.inner_text('.cy-shot')!='',at+': shot name');g.keyboard.press('Escape');check(not g.query_selector('.watch'),at+': escape closes the film')
            g.click('[data-credits]');g.wait_for_selector('.film-credits li:nth-child(6)');g.keyboard.press('Escape')
            g.click('.tr-book[data-read="1966-japon"]');g.wait_for_selector('.rd-more:not([hidden])');wide('chronicle')
            check(g.evaluate("document.querySelectorAll('#chapter .to-place').length")>=5,at+': doors in the text')
            g.click('#chapter .to-place >> nth=0');g.wait_for_selector('.country,.city');check('view=place' in g.url,at+': door opens')
            check(not errors,f'{at}: {errors[:4]}');g.close()
    # Without &lite the film starts by itself, muted.
    g=b.new_page(viewport={'width':390,'height':844});g.goto(base+'fr&view=place&id=kyoto');g.wait_for_selector('.film.on',timeout=20000)
    check(g.evaluate("document.querySelector('.film').muted"),'film is muted')
    # Every chronicle opens, with its places at the end.
    keys=g.evaluate("fetch('./library/fr.json').then(r=>r.json()).then(Object.keys)");few=[]
    for k in keys:
        g.goto(base+'fr&lite&view=reader&story='+k)
        try:g.wait_for_selector('.rd-places:not([hidden]) .tr-place',timeout=9000)
        except Exception:check(False,k+': no places');continue
        n=g.evaluate("document.querySelectorAll('#chapter .to-place').length")
        if n<2:few.append(k)
    print('fewer than two doors in the text:',few);b.close()
print('ok' if not bad else f'{len(bad)} problems');sys.exit(bool(bad))
