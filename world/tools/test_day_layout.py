"""Run axe-core from a local file, plus overflow and accessible control checks."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
import sys
axe=Path(sys.argv[1]).read_text()
base='http://localhost:3000/world/'
problems=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    for lang,w,h in [('fr',1440,900),('en',768,1024),('es',390,844),('fr',320,740)]:
        p=browser.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce')
        p.set_default_timeout(12000)
        p.route(base+'axe-test.js',lambda route:route.fulfill(content_type='application/javascript',body=axe))
        p.on('pageerror',lambda e:problems.append(str(e)))
        p.goto(base+'?lang='+lang+'&view=day&id=kyoto&date=2027-05-18')
        p.wait_for_selector('.habit-year')
        p.add_script_tag(url=base+'axe-test.js')
        def check(view):
            info=p.evaluate("""()=>[
              document.body.scrollWidth,
              [...document.querySelectorAll('svg')].some(i=>i.textContent.includes('undefined')),
              [...document.querySelectorAll('.ordinary *,dialog[open] *')].filter(e=>{
                const r=e.getBoundingClientRect()
                return r.right>innerWidth+3||r.left< -3
              }).map(e=>e.id||e.className||e.tagName).slice(0,7),
              document.querySelector('dialog[open]')?.scrollWidth>innerWidth
            ]""")
            if info[0]>w or any(info[1:]):problems.append((lang,w,view,info))
            issues=p.evaluate("""async()=> (await axe.run(document,{
               runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
            })).violations.map(i=>[i.id,i.nodes.map(n=>n.target[0]).slice(0,4)])""")
            if issues:problems.append((lang,w,view,issues))
        check('day')
        for action,selector in [('#day-setup','#routine'),('#send-card','#download-card:enabled'),('#habit-change','#custom-ritual'),('[data-ritual-month="4"]','.ritual-list'),('#habit-week','.week-table')]:
            p.click(action)
            p.wait_for_selector(selector)
            check(selector)
            p.click('[data-action=close]')
        for tab,selector in [('year','.season-bars'),('climate','#heat'),('housing','#alternative'),('find','.rank-time')]:
            p.click('[data-section='+tab+']')
            p.wait_for_selector(selector)
            check(tab)
        p.close()
        print(lang,w,'10 states',flush=True)
    browser.close()
if problems:raise AssertionError(problems)
print('OK')
