"""Trilingual WiggMatch in Chromium. Start pilot/server.py on port 3000.
See test_match_phrases.mjs for the scope and provenance of these 90 inputs.
Optionally set AXE_JS to the local path of axe-core. No submitted user data.
"""
import json
import os
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

base='http://localhost:3000/world/'
samples=json.loads(Path(__file__).with_name('match-phrases.json').read_text())
axe=os.environ.get('AXE_JS')
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-webgl'])
    for lang,w,h in [('fr',1366,800),('en',390,844),('es',320,640)]:
        page=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=390,reduced_motion='reduce')
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.on('dialog',lambda dialog:(errors.append('unexpected dialog'),dialog.dismiss()))
        page.set_default_timeout(12000)
        if axe:
            page.route(base+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=Path(axe).read_text()))
        page.goto(base+'?lang='+lang+'&lite&view=match')
        page.wait_for_selector('#life-words')
        if axe:page.add_script_tag(url=base+'axe-test.js')
        def check():
            if axe:
                issues=page.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])""")
                if issues:errors.append((lang,issues))
        for index,(phrase,reason,fields) in enumerate(samples[lang]):
            page.fill('#life-words',phrase)
            page.press('#life-words','Enter')
            state=page.evaluate("""()=>({
              prompt:document.querySelectorAll('.match-clarify h2').length,
              results:document.querySelectorAll('.match').length,
              markers:document.querySelectorAll('#field-stars circle').length,
              invite:!!document.querySelector('#try-kyoto'),
              destinations:document.querySelectorAll('#inspect-city option[value=kyoto]').length,
              width:document.documentElement.scrollWidth,
              private:JSON.stringify([localStorage,sessionStorage,location.href])
            })""")
            assert state['width']==w,(lang,index,phrase,state)
            assert phrase not in state['private'],phrase
            if reason:
                assert 1<=state['prompt']<=3 and not (state['results'] or state['markers'] or state['invite']),(phrase,state)
            else:
                assert state['results'] and state['markers'] and not state['prompt'],(phrase,state)
                if fields.get('excludeKyoto'):
                    assert not state['invite'] and not state['destinations'],(phrase,state)
                else:
                    # Kyoto is offered when named or when nothing speaks against it.
                    assert state['destinations'],(phrase,state)
                    if fields.get('kyoto'):assert state['invite'],(phrase,state)
            if index in (4,5):check()
        hit=page.tap if w<=390 else page.click
        hit('[data-clarify=sea]')
        assert page.is_visible('#try-kyoto')
        hit('#panel-switch')
        assert page.is_visible('#inspect-city')
        hit('#panel-switch')
        assert page.is_visible('#try-kyoto')
        page.fill('#life-words',samples[lang][19][0])
        page.press('#life-words','Enter')
        check()
        page.fill('#clarify-amount','1400')
        hit('#clarify-cost [type=submit]')
        assert page.input_value('#budget')=='1400' and page.input_value('#max')=='1600'
        assert page.is_visible('#try-kyoto')
        page.fill('#life-words','')
        page.press('#life-words','Enter')
        assert page.is_visible('.match-clarify') and not page.locator('.match').count()
        # The next submission must not inherit the previous answer. This
        # scenario combines a monthly comparison with a separate day cap.
        phrase=samples[lang][5][0]+' '+samples[lang][3][0]+', PRIVATE-7x <svg onload=alert()>'
        page.fill('#life-words',phrase)
        page.press('#life-words','Enter')
        assert page.input_value('[data-weight=sea]')=='0'
        hit('#try-kyoto')
        page.wait_for_url('**&id=kyoto')
        read="async()=> (await import('./lib/match-kyoto.js')).readKyotoMatch()"
        v=page.evaluate(read)
        assert v['goal']=='remote' and v['origin']==samples[lang][5][2]['origin'],(lang,v)
        assert v['dayYen']==samples[lang][5][2]['dayYen'] and v['max']==1800,v
        assert 'net' in [c['key'] for c in v['criteria']]
        local=page.evaluate("JSON.stringify([localStorage,sessionStorage,location.href])")
        assert 'PRIVATE-7x' not in local and '1800' not in local
        page.reload()
        page.wait_for_selector('#vista')
        v=page.evaluate(read)
        assert v['dayYen']==samples[lang][5][2]['dayYen'] and v['max'] is None,v
        assert all(c['key']!='cost' for c in v['criteria'])
        page.evaluate("async()=> (await import('./lib/match-kyoto.js')).clearKyotoMatch()")
        assert page.evaluate(read) is None
        page.close()
        print(lang,len(samples[lang]),'phrases in Chromium, clarification, Kyoto and storage OK',flush=True)
    browser.close()
assert not errors,errors
