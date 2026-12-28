"""Run from the root with the pilot on localhost:3000.
Add --boats CACHE to check two operator pages against original receipts.
Create CACHE/boat and CACHE/boats by downloading the URLs in city-editions.js
without modifying bytes. A new hash always requires a manual review.
"""
import argparse
import hashlib
import re
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright


def verify_boats(cache, receipts):
    from lxml import html
    for name, row in receipts.items():
        raw = (cache / name).read_bytes()
        assert hashlib.sha256(raw).hexdigest() == row['sha256'], (name, 'Operator page changed')
        tree = html.fromstring(raw.decode('utf-8'))
        for node in tree.xpath('//style|//script'):
            node.drop_tree()
        text = ' '.join(tree.text_content().replace('\u200b', ' ').split())
        for witness in row['passages']:
            assert witness in text, (name, witness)
    print('Two operator pages, dates and weekday fares OK', flush=True)


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--boats', type=Path)
parser.add_argument('--axe', type=Path)
parser.add_argument('--shots', type=Path)
args = parser.parse_args()
base = 'http://localhost:3000/world/'
pilots = ['kyoto', 'bangkok', 'rio-de-janeiro']
issues = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for lang, width in [('fr', 1366), ('es', 360), ('en', 768)]:
        page = browser.new_page(viewport=dict(width=width, height=800), reduced_motion='reduce')
        page.on('pageerror', lambda e: issues.append(str(e)))
        page.on('response', lambda r: issues.append((r.status, r.url)) if r.status >= 400 else None)
        page.goto(base + '?lite&lang=' + lang + '&view=archive', wait_until='domcontentloaded')
        page.wait_for_selector('.shelf button', timeout=60000)
        if args.axe:
            page.route(base + 'axe-test.js', lambda r: r.fulfill(
                content_type='application/javascript', body=args.axe.read_text()))
            page.add_script_tag(url=base+'axe-test.js')
        if args.boats and lang == 'fr':
            verify_boats(args.boats, page.evaluate("async()=> (await import('./lib/city-editions.js')).boatSources"))
        page.fill('#library-search', 'Osório')
        assert page.locator('.shelf [data-read=rio-de-janeiro]').count() == 1
        # The old HTML is immutable. Exercise pilot overlays on the actual inputs.
        conflicts = page.evaluate(r"""async ()=>{
            const {editArchive}=await import('./lib/editorial.js')
            const {fetchJSON,db,lang}=await import('./lib/catalog.js')
            const keys=['malaga','study-abroad-practical-guide-2026','george-town','miami','phuket','munich','hoi-an','mexico-city','study-abroad-europe-erasmus-2026']
            const reg=/most photographed|plus photographié|más fotografiad/i
            const bad=Object.keys(db).filter(k=>reg.test(db[k].lead))
            for(const k of keys){
                const src=await fetchJSON('./library/'+k+'-'+lang+'.json')
                const out=editArchive(k,src)
                if(out===src||reg.test(out))bad.push(k)
            }
            return bad
        }""")
        assert not conflicts, (lang, conflicts)
        for key in pilots:
            page.evaluate("""k=>{
              history.replaceState({},'','?lite&lang='+document.documentElement.lang+'&view=reader&story='+k)
              dispatchEvent(new PopStateEvent('popstate'))
            }""", key)
            page.wait_for_selector('.dispatch-lede')
            page.eval_on_selector('.portrait-lede img', 'img=>img.decode()')
            assert page.evaluate('document.body.scrollWidth <= innerWidth')
            assert not re.search(r'most photographed|plus photographié|más fotografiad|undefined',
                                 page.inner_text('.reader'), re.I)
            assert page.locator('#chapter .dispatch-links a[href^="https://"][rel~="noreferrer"]').count() >= 3
            if args.shots:
                args.shots.mkdir(parents=True, exist_ok=True)
                page.screenshot(path=args.shots/f'{key}-{lang}.jpg')
            for n in (0, 1):
                page.locator('.fork summary').nth(n).press('Enter')
                assert page.locator('.fork details[open]').count() == 1
                assert page.locator('.fork p').nth(n).is_visible()
            if key == 'bangkok':
                for action, expected in [('Home', 18), ('End', 414)]:
                    page.locator('#river-days').press(action)
                    assert f'{expected} THB' in page.inner_text('#river-total strong')
            else:
                assert page.locator('#reader-walk').is_visible()
                if key == 'rio-de-janeiro':
                    page.locator('#chapter .erratum').press('Enter')
                    assert page.evaluate("document.activeElement.id==='check-rio-transit'")
            if args.axe:
                checks = page.evaluate("""async()=> (await axe.run(document,{
                    runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
                  })).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,5)])""")
                if checks:
                    issues.append((lang, key, checks))
            print(lang, width, key, 'OK', flush=True)
        page.close()
    browser.close()
if issues:
    raise AssertionError(issues[:12])
