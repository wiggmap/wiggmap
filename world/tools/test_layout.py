"""Cross-language checks. Supply a local copy of axe-core 4.10.3 as argv[1].
No code is added to the shipped site. Run with the pilot on localhost:3000.
"""
import sys
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

base='http://localhost:3000/world/'
axe=Path(sys.argv[1]).read_text()
views=['home','place','globe','compare','parallel','connect','match','game','saved','seasons','stories','work','community','archive','reader&story=lisbon']
views+=['seasons&pace=pair&limit=5000','compare&pace=pair&limit=5000']
problems=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    p=browser.new_page(reduced_motion='reduce')
    p.on('pageerror',lambda e:problems.append(str(e)))
    p.set_default_timeout(10000)
    p.route(base+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=axe))
    for lang,w,h in [('fr',1366,800),('es',360,742),('en',768,1024)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.goto(base+'?lite&lang='+lang)
        p.wait_for_selector('#planet[data-engine]')
        p.add_script_tag(url=base+'axe-test.js')
        for view in views:
            if view!='home':
                p.evaluate("""v=>{
                  history.pushState({},'','?lite&view='+v+'&id=portugal&lang='+document.documentElement.lang)
                  dispatchEvent(new PopStateEvent('popstate'))
                }""",view)
                if view.startswith('seasons'):p.wait_for_selector('#year-months button')
                if view.startswith('compare&'):
                    p.fill('#pay','2300')
                    p.fill('#rent','1100')
                    p.fill('#transfer','100')
                    p.wait_for_selector('#annual-results b')
                if view=='connect':p.wait_for_selector('#join')
                if view=='reader&story=lisbon':p.wait_for_selector('#chapter')
                if view=='archive':p.wait_for_selector('.shelf button')
                if view=='match':p.wait_for_selector('.match')
                if view=='community':p.wait_for_selector('#auth')
                if view=='place':p.wait_for_selector('.geo-scene')
                if view=='work':p.wait_for_selector('#work-count:not(:empty)')
            info=p.evaluate("""()=>[
              document.body.scrollWidth,
              [...document.querySelectorAll('svg')].filter(i=>i.textContent.includes('undefined')).length,
              [...document.querySelectorAll('body *:not(#system *):not(.tiles *):not(.city-row *)')]
                .filter(e=>e.getBoundingClientRect().right>innerWidth+3).map(e=>e.id||e.className).slice(0,5)
            ]""")
            if info[0]>w or info[1] or info[2]:
                problems.append((lang,view,info))
            if lang=='fr' or 'pace=pair' in view or view in ['seasons','reader&story=lisbon','match','compare','community','place']:
                issues=p.evaluate("""async()=> (await axe.run(document,{
                  runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
                })).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])""")
                if issues:problems.append((lang,view,issues))
        print(lang,w,len(views),'screens',flush=True)
    browser.close()
if problems:raise AssertionError(problems)
print('OK')
