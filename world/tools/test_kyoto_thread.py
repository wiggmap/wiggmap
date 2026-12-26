"""One private Kyoto morning. Real browser input only, no account, mail or network services.
WIGG_AXE and WIGG_SHOTS are optional. Start pilot/server.py on port 3000.
"""
import itertools
import json
from pathlib import Path
from test_kyoto import check, errors, which, base, sync_playwright
samples=json.loads(Path(__file__).with_name('match-phrases.json').read_text())
def check_costs(p):
    for tea,route,late,cap in itertools.product(['matcha','sencha','hojicha','skip'],['foot','bus'],[False,True],[0,1200,99999999]):
        x=p.evaluate("""async data=>{const {tally}=await import('./lib/kyoto-math.js');return tally(data)}""",
                     dict(tea=tea,transport=route,late=late,cap=cap))
        price={'matcha':972,'sencha':864,'hojicha':756,'skip':0}[tea]
        fare=230 if route=='bus' else 0
        arrival=8*60+15+(late*10)+5+(tea!='skip')*10+(15 if route=='bus' else 30)
        assert x['spent']==price+fare and x['remaining']==cap-price-fare
        assert x['arrival']==arrival and x['margin']==540-arrival
    print('48 independent cap / stop / delay / travel cases OK',flush=True)

def run(browser,lang,width,height,motion):
    ctx=browser.new_context(viewport=dict(width=width,height=height),reduced_motion=motion,has_touch=width<=780)
    ctx.set_default_timeout(12000)
    ctx.on('page',lambda q:q.on('pageerror',lambda e:errors.append(str(e))))
    ctx.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
    p=ctx.new_page()
    hit=p.tap if width<=780 else p.click
    def kd(name):
        hit('[data-kd='+name+']')
    def at(marker):
        p.wait_for_selector('#street[data-at="'+marker+'"] #kd-next:enabled')
        p.wait_for_selector('.k-shifting',state='detached')
        p.wait_for_timeout(120)
    def audit(name):
        p.wait_for_timeout(185)
        check(p,lang+'-'+name)
        assert not p.evaluate("""() => [...document.querySelectorAll('#kd-panel[open],.kd-room,.kd-report,.kd-options')].some(e=>e.scrollWidth>e.clientWidth+1)"""),name
        assert not errors,errors
    def read():
        return p.evaluate("async()=> (await import('./lib/kyoto-thread.js')).todaysPlan()")
    try:
        phrase,_,config=samples[lang][5]
        home=base+'?lang='+lang
        p.goto(home+'&view=match')
        p.fill('#life-words',phrase)
        p.press('#life-words','Enter')
        p.wait_for_selector('#try-kyoto')
        audit('match')
        hit('#try-kyoto')
        p.wait_for_selector('.ky-fit')
        assert 'kyoto' in p.url and '3000' not in p.url.split('?')[1]
        audit('why')
        hit('#vista [data-today]')
        p.wait_for_selector('.kd-room')
        assert read()['cap']==config['dayYen']
        audit('home')
        if lang=='fr':check_costs(p)
        kd('rent')
        p.select_option('#kd-size','2')
        kd('ward-kita')
        assert read()['ward']=='kita' and read()['size']==2
        audit('rent')
        hit('#kd-panel .kd-primary')
        kd('money')
        p.fill('#kd-cash input','1050')
        hit('#kd-panel .kd-primary')
        assert read()['cap']==1050
        kd('linger')
        at('lantern')
        audit('lane')
        for s in ('curtain','door','tea'):
            kd('next')
            at(s)
            if s=='curtain':
                p.reload()
                at(s)
        p.wait_for_timeout(970)
        audit('counter')
        if lang=='fr':hit('.k-peek[data-state=read]')
        else:kd('next')
        kd('tea-sencha')
        p.reload()
        p.wait_for_selector('[data-kd=tea-sencha][aria-pressed=true]')
        audit('tea')
        kd('order')
        assert read()['tea']=='sencha' and read()['cap']==1050
        for s in ('door','curtain','lattice','paper','cross'):
            kd('next')
            at(s)
        p.wait_for_timeout(940)
        audit('cross')
        if lang=='fr':hit('.k-peek[data-state=read]')
        else:kd('next')
        audit('transport')
        kd('route-bus')
        p.wait_for_selector('.kd-report')
        assert read()['transport']=='bus' and '08:55' in p.inner_text('.kd-main')
        assert '44' in p.inner_text('.kd-main>p:nth-child(3)')
        audit('result')
        kd('swap')
        assert read()['transport']=='foot' and '09:10' in p.inner_text('.kd-main')
        kd('swap')
        question=p.inner_text('.kd-letter blockquote')
        kd('question')
        p.wait_for_selector('#kyoto-question')
        assert p.input_value('#kyoto-question')==question
        assert 'yen' not in p.url and 'sencha' not in p.url
        hit('#kyoto-report')
        p.wait_for_selector('.kd-report')
        kd('mirror')
        hit('#kyoto-report')
        p.wait_for_selector('.kd-report')
        saved=read()
        # A fresh tab uses the same browser profile. No history state.
        p.close()
        new=ctx.new_page()
        new.goto(home+'&view=place&id=kyoto&full=1')
        new.click('#vista [data-today]')
        new.wait_for_selector('.kd-report')
        assert new.evaluate("async()=> (await import('./lib/kyoto-thread.js')).todaysPlan()")==saved
        new.click('[data-kd=clear]')
        new.click('[data-kd=erase]')
        new.wait_for_selector('.city')
        assert new.evaluate("async()=> (await import('./lib/kyoto-thread.js')).todaysPlan()") is None
        new.close()
        print(lang,'connect, mirror, new tab and reset OK',flush=True)
    except Exception:
        print(p.url,errors,'' if p.is_closed() else p.locator('body').inner_text()[:260],flush=True)
        raise
    finally:
        ctx.close()
with sync_playwright() as pw:
    for mode,cases in [('--disable-webgl',[('fr',390,844,'reduce'),('es',320,640,'reduce')]),
                       ('--enable-unsafe-swiftshader',[('en',1366,800,'no-preference')])]:
        b=pw.chromium.launch(executable_path=which('chromium'),args=[mode])
        for case in cases:run(b,*case)
        b.close()
assert not errors,errors
