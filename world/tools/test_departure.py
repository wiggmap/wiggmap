"""Cinematic entry, menu, daylight invitations and the WiggLife handoff.

Run the local pilot on 3000. Optional first argument is a local axe-core script.
Each context is empty and closed after its route. No external publication.
"""
import datetime as dt
import sys
import os
import struct
from pathlib import Path
from shutil import which
from urllib.parse import urlsplit, parse_qs
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright

base = 'http://localhost:3000/world/'
errors = []
axe = Path(sys.argv[1]).read_text() if len(sys.argv)>1 else None


def audit(p, state):
    size = p.evaluate('document.body.scrollWidth-innerWidth')
    assert size <= 0, (state, size)
    assert not p.locator('svg').evaluate_all("els=>els.some(el=>el.textContent.includes('undefined'))")
    if not axe:
        return
    if not p.evaluate('!!window.axe'):
        p.add_script_tag(url=base+'axe-test.js')
    violations = p.evaluate("""async()=> (await axe.run(document,{
        runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
    })).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,5)])""")
    if violations:
        errors.append((state,violations))


def clocks(p):
    return p.locator('.walk-view time').evaluate_all("""els=>els.map(el=>[el.dateTime,el.lastChild.textContent])""")


def journey(p, lang, width):
    p.set_default_timeout(12000)
    p.on('response', lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    p.on('pageerror', lambda e:errors.append(str(e)))
    if axe:
        p.route(base+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=axe))
    url=base+'?lang='+lang+'&lite&band=street'
    p.goto(url)
    p.wait_for_selector('#planet[data-engine]')
    assert not p.evaluate("performance.getEntriesByType('resource').some(r=>/community[.]js|connect[.]js|\\/ridges\\//.test(r.name))")
    # The compact screen opens on the landscape. Call up its globe first.
    if p.locator('#planet').evaluate('el=>el.inert'):
        p.click('#altitude')
    p.wait_for_selector('#pins .major:visible')
    assert p.locator('#pins .major:visible').count()==1
    assert p.locator('#pins button:visible').count() <= 5
    for scene,location in [('rio','rio-de-janeiro'),('fjord','norway'),('kyoto','kyoto')]:
        p.click('[data-action=following-scene]')
        p.wait_for_selector('.departure[data-edition='+scene+']')
        p.wait_for_selector('#pins .major[data-open="'+location+'"]')
        assert 'scene='+scene in p.url and p.locator('[data-scene][aria-pressed=true]').count()==1
    p.wait_for_timeout(850)
    assert p.locator('.skyline img').count()==1
    if not p.locator('#behind').is_visible():
        p.click('#altitude')
    p.click('#behind')
    p.wait_for_selector('dialog[open]')
    p.keyboard.press('Escape')
    p.click('#gateway')
    p.click('#waypoints [role=option]:last-child')
    p.click('.more-results')
    assert p.locator('#results .result[data-open]').count()==36
    p.fill('#search','  Kyôto')
    assert p.locator('#results button').first.get_attribute('data-open')=='kyoto'
    p.keyboard.press('Escape')
    p.click('[data-action=menu]')
    await_menu=p.locator('.departure-menu [data-nav]')
    assert await_menu.count()==11
    assert await_menu.evaluate_all("els => els.some(e=>e.dataset.nav==='reperage')")
    await_menu.last.scroll_into_view_if_needed()
    await_menu.first.scroll_into_view_if_needed()
    await_menu.first.focus()
    audit(p,'menu '+lang)
    p.click('.other-tools summary')
    p.click('[data-nav=walk]')
    p.wait_for_selector('#next-life[data-status=ready]')
    p.click('[data-window="1"]')
    p.fill('#search','lisbon')
    p.click('#results [data-open=lisbon]')
    p.wait_for_selector('.walk-view canvas[style*="opacity: 1"]')
    audit(p,'walk '+lang)

    p.goto(url+'#evening?a=paris&b=kyoto&date=2028-05-01')
    p.wait_for_selector('#walk-time')
    p.click('#walk-weekend')
    p.wait_for_selector('#walk-weekend:enabled')
    p.wait_for_selector('#walk-ics:visible')
    first,second=clocks(p)
    assert first[0]==second[0]
    time=dt.datetime.fromisoformat(first[0])
    for zone,pair in [('Europe/Paris',first),('Asia/Tokyo',second)]:
        civil=time.astimezone(ZoneInfo(zone))
        assert civil.strftime('%H:%M')==pair[1]
        assert civil.weekday()>=5
        assert civil.hour>=8 and civil.hour<22
    with p.expect_download() as downloaded:
        p.click('#walk-ics')
    text=downloaded.value.path().read_bytes()
    stamp=lambda x:x.strftime('%Y%m%dT%H%M%SZ').encode()
    assert b'DTSTART:'+stamp(time)+b'\r\n' in text
    assert b'DTEND:'+stamp(time+dt.timedelta(minutes=30))+b'\r\n' in text
    assert b'CLASS:PRIVATE' in text and b'ATTENDEE' not in text
    p.click('#walk-print:enabled')
    p.wait_for_selector('#save-print:enabled')
    audit(p,'postcard '+lang)
    with p.expect_download() as downloaded:
        p.click('#save-print')
    data=downloaded.value.path().read_bytes()
    assert struct.unpack('>II',data[16:24])==(1200,1500) and len(data)>120000
    if folder:=os.environ.get('WIGG_SHOTS'):
        (Path(folder)/f'walk-{width}.png').write_bytes(data)
    p.keyboard.press('Escape')
    p.click('#walk-share')
    shared=p.evaluate('navigator.clipboard.readText()')
    assert set(parse_qs(urlsplit(shared).query))=={'lang'}
    p.goto(shared)
    p.wait_for_selector('#walk-time')
    assert clocks(p)==[first,second]
    p.click('#walk-day')
    p.wait_for_selector('#lookout[data-ready]')
    assert 'id=kyoto' in p.url and 'to=paris' not in p.url, p.url
    assert first[1] in p.inner_text('#now-home'), p.inner_text('#now-home')
    assert second[1] in p.inner_text('#day-now')
    p.goto(url+'&view=parallel&id=paris&to=kyoto')
    p.click('#stage [data-nav=walk]')
    p.wait_for_selector('#walk-time')
    assert 'b=kyoto' in p.url
    for date,slots in [('2028-03-26',276),('2028-10-29',300),('2028-02-29',288)]:
        p.fill('#walk-date',date)
        p.dispatch_event('#walk-date','change')
        assert int(p.get_attribute('#walk-time','max'))+1==slots
        p.locator('#walk-time').press('End')
        left,right=clocks(p)
        assert left[0]==right[0] and left[1]=='23:55'
        assert p.locator('#walk-ics').is_hidden()
    p.click('.brand')
    if p.locator('#planet').evaluate('el=>el.inert'):
        p.click('#altitude')
    p.click('#pins .major')
    p.wait_for_selector('#dossier')
    assert 'id=kyoto' in p.url
    print(lang,width,'3 scenes, menu, walk, weekend, calendar, sharing, local day, 23/24/25 h and pin OK',flush=True)


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    for lang,width,height in [('fr',1440,900),('en',768,1024),('es',360,800),('fr',320,640)]:
        p=browser.new_page(viewport=dict(width=width,height=height),reduced_motion='reduce',
                           permissions=['clipboard-write','clipboard-read'])
        journey(p,lang,width)
        p.close()
    browser.close()
if errors:
    raise AssertionError(errors[:8])
print('OK')
