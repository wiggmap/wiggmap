"""Exercise topic routes, official notes, signed plots, regional clocks, and keyboard navigation.

Run from repository root with pilot on port 3000. Optionally supply axe-core JS.
"""
from pathlib import Path
from shutil import which
import sys
from playwright.sync_api import sync_playwright

base = 'http://localhost:3000/world/'
violations = []
screens = 0


def check(page, name):
    global screens
    screens += 1
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), name
    if len(sys.argv) > 1:
        if not page.evaluate('Boolean(window.axe)'):
            page.add_script_tag(url=base+'axe-test.js')
        issues = page.evaluate("""async()=> (await axe.run(document,{
            runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
          })).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,5)])""")
        if issues:
            violations.append((lang, name, issues))


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for lang, width, height in [('fr', 1366, 800), ('en', 768, 1024), ('es', 360, 800)]:
        page = browser.new_page(viewport=dict(width=width, height=height), reduced_motion='reduce')
        page.on('pageerror', lambda e: violations.append(str(e)))
        page.on('response', lambda r: violations.append(str(r.status)+' '+r.url) if r.status >= 400 else None)
        page.set_default_timeout(12000)
        if len(sys.argv) > 1:
            page.route(base+'axe-test.js', lambda r: r.fulfill(content_type='application/javascript', body=Path(sys.argv[1]).read_text()))
        url = base+'?lite&lang='+lang+'&view='
        page.goto(url+'archive')
        page.wait_for_selector('.shelf button')
        assert page.locator('.shelf button').count() == 105
        check(page, 'archive')
        page.fill('#library-search', 'xyzzy')
        page.click('#reset-books')
        page.click('[data-set=future]')
        assert page.locator('.shelf button').count() == 1
        page.click('[data-set=city]')
        page.select_option('#book-topic', 'home')
        page.click('.shelf [data-read=lisbon]')
        page.wait_for_selector('#reader-lens')
        assert 'topic=home' in page.url
        assert page.locator('#reader-lens select').input_value() == 'home'
        assert page.locator('#chapter .located').count() == 1
        expected = page.evaluate("document.getElementById('chapter').textContent")
        page.click('[data-turn="1"]')
        assert page.inner_text('#reader-lens output').startswith('2 /')
        page.click('[data-turn="-1"]')
        page.click('[data-turn="-1"]')
        a, b = page.inner_text('#reader-lens output').split(' / ')
        assert a == b
        check(page, 'lens')
        for topic in page.locator('#reader-lens option').evaluate_all('options=>options.map(o=>o.value)'):
            page.select_option('#reader-lens select', topic)
            assert page.locator('#chapter mark.located').count() == 1
            assert page.evaluate("document.getElementById('chapter').textContent") == expected
        page.focus('#reader-lens select')
        page.keyboard.press('Escape')
        assert page.locator('#chapter mark').count() == 0
        assert page.evaluate("document.getElementById('chapter').textContent") == expected
        page.click('#magnify')
        assert page.locator('#chapter mark').count() > 10
        page.click('[data-end]')
        page.goto(url+'reader&story=japan')
        page.click('.official-guide summary')
        assert page.locator('.official-guide a').count() == 2
        page.click('#figures')
        page.locator('#context .stat').filter(has=page.locator('i.negative')).first.locator('summary').click()
        assert page.locator('#context .stat[open] i.negative').count() > 0
        check(page, 'negative figures')
        page.goto(url+'reader&story=portugal')
        page.click('.official-guide summary')
        assert page.locator('.official-guide a').count() == 1
        page.goto(url+'stories&id=lisbon')
        page.wait_for_selector('[data-visit]')
        assert page.locator('[data-story]').count() == 76
        check(page, 'stories')
        dest = page.locator('[data-visit]').first.get_attribute('data-visit')
        page.locator('[data-visit]').first.click()
        assert 'id='+dest in page.url
        page.click('[data-action=next-story]')
        page.click('[data-action=prev-story]')
        assert 'id='+dest in page.url
        page.click('#storymap')
        assert 'view=globe' in page.url
        print(lang, width, 'done', flush=True)
        page.close()
    browser.close()
if violations:
    raise AssertionError(violations)
print(screens, 'layouts OK')
