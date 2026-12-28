"""Test the source notes, local review/download workflow and 90/180 arithmetic.

Run from repository root with the pilot on localhost:3000. Pass an optional
local axe-core JS file for WCAG A/AA checks on the active review states.
"""
from pathlib import Path
from shutil import which
import sys
from playwright.sync_api import sync_playwright

base = 'http://localhost:3000/world/'
errors = []


def inspect(page, state):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), state
    assert page.evaluate("""() => [...document.querySelectorAll('dialog[open]')]
              .every(el=>el.scrollWidth<=el.clientWidth+1)"""), state
    if len(sys.argv) > 1:
        if not page.evaluate('Boolean(window.axe)'):
            page.add_script_tag(url=base+'axe-test.js')
        issues = page.evaluate("""async()=> (await axe.run(document,{
            runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
          })).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,5)])""")
        if issues:
            errors.append((lang, state, issues))


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for lang, width, height in [('fr', 1366, 800), ('es', 360, 800), ('en', 768, 1024)]:
        page = browser.new_page(viewport=dict(width=width, height=height), reduced_motion='reduce')
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('response', lambda r: errors.append(str(r.status)+' '+r.url) if r.status >= 400 else None)
        page.set_default_timeout(25000)
        if len(sys.argv) > 1:
            page.route(base+'axe-test.js', lambda r: r.fulfill(content_type='application/javascript', body=Path(sys.argv[1]).read_text()))
        url = base+'?lite&lang='+lang+'&view=reader&story='
        page.goto(url+'portugal', wait_until='domcontentloaded')
        page.wait_for_selector('#chapter')
        if lang == 'fr':
            # Independent reference, checking each civil day against all prior days.
            page.evaluate("""async()=>{
              const {shortStay} = await import('./lib/reading.js')
              for (let first=1; first<=90; first+=3) {
                for (let gap=0;gap<=183;gap+=3) {
                  const before=Array.from({length:first},(_,i)=>i)
                  const next=Array.from({length:43},(_,i)=>first+gap+i)
                  const days=before.concat(next)
                  const counts=days.map(d=>days.filter(x=>x<=d&&x>=d-179).length)
                  const exceed=days[counts.findIndex(n=>n>90)]
                  const result=shortStay([[next[0],next.at(-1)],[0,first-1]])
                  if(result.over!==exceed||(!exceed&&result.peak!==Math.max(...counts)))throw Error([first,gap])
                }
              }
              if(shortStay([[0,0],[0,8]]).error!=='overlap')throw Error('overlap')
              if(shortStay([[10,9]]).error!=='dates')throw Error('negative length')
              if(shortStay([[0,500]]).over!==90)throw Error('continuous')
              if(shortStay([[0,0]]).count!==1)throw Error('single day')
            }""")
        paragraph = page.locator('#chapter p').filter(has_text='760').first
        page.uncheck('#show-review-markers')
        assert not paragraph.locator('.review-flag').is_visible()
        page.check('#show-review-markers')
        paragraph.locator('.review-flag[data-kind=update]').click()
        assert '920' in page.inner_text('.review-dialog')
        page.click('[data-review-toggle]')
        page.click('[data-review-list]')
        with page.expect_download() as downloaded:
            page.click('[data-export-review]')
        text = downloaded.value.path().read_text()
        assert '760' in text and '920' in text and 'pordata.pt' in text
        page.click('[data-review-id]')
        page.click('[data-review-back]')
        assert page.evaluate("document.activeElement.matches('.review-flag')")
        page.click('[data-count-stay]')
        page.locator('#stay-rows input').first.fill('2028-01-01')
        page.locator('#stay-rows input').last.fill('2028-03-30')
        assert '90 / 90' in page.inner_text('#stay-count')
        page.click('#more-stays')
        inputs = page.locator('#stay-rows input')
        inputs.nth(2).fill('2028-03-31')
        inputs.nth(3).fill('2028-03-31')
        assert '91 / 90' in page.inner_text('#stay-count')
        inspect(page, 'calculator')
        inputs.nth(2).fill('2028-03-30')
        assert page.locator('#stay-count b').count() == 0
        assert '2028-03-31' not in page.evaluate('JSON.stringify(localStorage) + location.href')
        page.keyboard.press('Escape')
        page.goto(url+'united-kingdom', wait_until='domcontentloaded')
        page.wait_for_selector('.review-proof')
        visible = page.inner_text('#reading-review')
        assert '2027' in visible and '700' in visible
        assert page.locator('.review-proof a[href^="https://www.gov.uk/"]').count() == 4
        page.locator('#chapter .review-flag[data-kind=update]').first.click()
        inspect(page, 'UK note')
        page.keyboard.press('Escape')
        page.goto(url+'kyoto', wait_until='domcontentloaded')
        page.wait_for_selector('#kyoto-pass')
        assert page.locator('#chapter .erratum').count() == 2
        page.locator('#chapter .review-flag[data-kind=update]').last.click()
        assert '2024' in page.inner_text('.review-dialog')
        print(lang, width, 'OK', flush=True)
        page.close()
    browser.close()
if errors:
    raise AssertionError(errors)
print('1,860 rolling-period cases and 3 language routes passed.')
