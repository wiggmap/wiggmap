"""City window — run with the localhost pilot. Optional --axe and --shots."""
import argparse
from datetime import datetime, timedelta, timezone
from pathlib import Path
from shutil import which
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright


def main():
    base = 'http://localhost:3000/world/'
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--axe', type=Path)
    cli.add_argument('--shots', type=Path)
    args = cli.parse_args()
    if args.shots:
        args.shots.mkdir(exist_ok=True, parents=True)
    errors = []
    cities = {'kyoto': 'Asia/Tokyo', 'rio-de-janeiro': 'America/Sao_Paulo'}
    instant = datetime(2026, 12, 31, 16, 15, 20, tzinfo=timezone.utc)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for lang, width, height in [('fr', 1366, 800), ('es', 360, 780), ('en', 768, 1024)]:
            page = browser.new_page(viewport=dict(width=width, height=height), reduced_motion='reduce',
                                    timezone_id='Europe/Paris')
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') and not r.url.startswith('http://localhost:3000/') else None)
            page.set_default_timeout(20000)
            page.clock.set_fixed_time(instant)
            page.goto(base+'?lite&lang='+lang+'&view=archive', wait_until='domcontentloaded')
            page.wait_for_selector('.shelf button')
            if not page.locator('link[href$="window-city.css"]').count():
                page.add_style_tag(url=base+'window-city.css')
            if args.axe:
                page.route(base+'axe-test.js', lambda r: r.fulfill(content_type='application/javascript', body=args.axe.read_text()))
                page.add_script_tag(url=base+'axe-test.js')
            for slug, zone in cities.items():
                # Exercise the exported module against the application's actual db and modal.
                awaitable = page.evaluate("""async slug=>{
                  const {cityWindow}=await import('./lib/window-city.js')
                  const {db,button,names,esc}=await import('./lib/catalog.js')
                  return cityWindow(db[slug],(title,html)=>{
                    const modal=document.getElementById('modal')
                    modal.innerHTML='<div class="spread"><h2 id="modal-title">'+esc(title)+'</h2>'+button('close','x',names.close)+'</div>'+html
                    modal.showModal()
                    modal.scrollTop=0
                  })
                }""", slug)
                assert awaitable
                page.wait_for_selector('.cw-picture img')
                page.eval_on_selector('.cw-picture img', 'img=>img.decode()')
                page.evaluate('document.fonts.ready')
                assert page.inner_text('[data-cw-time]') == instant.astimezone(ZoneInfo(zone)).strftime('%H:%M')
                assert page.locator('.city-window a').count() == 5
                assert page.locator('.city-window iframe,.city-window video').count() == 0
                assert page.eval_on_selector_all('.city-window a', """links=>links.every(a=>a.protocol==='https:'&&
                    a.relList.contains('noopener')&&a.relList.contains('noreferrer')&&a.target==='_blank')""")
                assert page.eval_on_selector('#modal', 'd=>d.scrollWidth<=d.clientWidth+1'), (width, slug)
                if args.shots:
                    page.screenshot(path=args.shots/f'{lang}-{slug}.jpg', quality=89)
                if args.axe:
                    issues = page.evaluate("""async()=> (await axe.run(document.querySelector('#modal'),{
                        runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
                      })).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,6)])""")
                    if issues:
                        errors.append((lang, slug, issues))
                for kind in ['rise', 'set']:
                    page.click('[data-cw-choice='+kind+']')
                    assert page.get_attribute('[data-cw-choice='+kind+']', 'aria-pressed') == 'true'
                    stamp = page.get_attribute('[data-cw-home]', 'datetime')
                    assert page.get_attribute('[data-cw-day]', 'datetime') == stamp
                    when = datetime.fromisoformat(stamp)
                    assert instant < when < instant + timedelta(hours=25)
                    here = when.astimezone(ZoneInfo(zone))
                    assert (4 <= here.hour <= 9) if kind == 'rise' else (15 <= here.hour <= 20)
                    assert here.strftime('%H:%M') in page.inner_text('[data-cw-day]')
                    assert when.astimezone(ZoneInfo('Europe/Paris')).strftime('%H:%M') in page.inner_text('[data-cw-home]')
                with page.expect_download() as downloaded:
                    page.click('#cw-calendar')
                text = downloaded.value.path().read_text()
                assert 'DTSTART:'+when.strftime('%Y%m%dT%H%M%SZ') in text
                assert 'DTEND:'+(when+timedelta(minutes=15)).strftime('%Y%m%dT%H%M%SZ') in text
                assert 'CLASS:PRIVATE' in text and 'TRANSP:TRANSPARENT' in text
                assert 'URL:'+page.get_attribute('.cw-main','href') in text
                assert 'ATTENDEE' not in text and 'VALARM' not in text and 'Europe/Paris' not in text
                if args.shots and width < 800:
                    page.screenshot(path=args.shots/f'{lang}-{slug}-event.jpg', quality=89)
                page.keyboard.press('Escape')
                assert not page.locator('#modal').is_visible()
                print(lang, width, slug, 'OK', flush=True)
            page.close()
        browser.close()
    if errors:
        raise AssertionError(errors)


if __name__ == '__main__':
    main()
