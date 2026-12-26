"""The living Tuesday in Bangkok: play it, leave, come back, change a decision,
keep the numbers right, and keep the visitor's own figures private."""
import os
from playwright.sync_api import sync_playwright
base=os.environ.get('WIGG','http://127.0.0.1:3000/world/')
ready='.lv:not(.moving) .lv-options [data-pick]'
digits=lambda s:''.join(x for x in s if x.isdigit())
THB=36.267

def need(g):return int(digits(g.inner_text('.lv-need .lv-big')))
def hour(g):return g.inner_text('.lv-hour')[:5]
def spent(g):return digits(g.inner_text('.lv-wallet b'))
def pick(g,name):g.wait_for_selector(f'.lv:not(.moving) [data-pick={name}]',timeout=40000);g.click(f'[data-pick={name}]')

def run():
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        for w,h,lang,lite in ((1440,810,'fr',False),(390,844,'en',True),(812,375,'es',False),(320,640,'fr',True)):
            c=b.new_context(viewport={'width':w,'height':h},is_mobile=w<900,has_touch=w<900,timezone_id='Asia/Tokyo')
            g=c.new_page();g.set_default_timeout(20000);errs=[]
            g.on('pageerror',lambda e:errs.append(str(e)))
            g.on('response',lambda r:errs.append(r.url) if r.status>=400 and '/api/' not in r.url else None)
            url=base+'?lang='+lang+'&view=place&id=bangkok&scene=living'+('&lite' if lite else '')
            g.goto(url)
            for i,name in enumerate(('near','stall','boat','cook','table')):
                g.wait_for_selector(ready,timeout=40000)
                # The story keeps its replies when motion is off.
                assert g.locator('.lv-echo').count()==(1 if i else 0)
                hidden=g.evaluate("""()=>[...document.querySelectorAll('.lv-spots button:not(.off) i')].filter(i=>{const r=i.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !i.closest('button').contains(e)&&!e?.closest('.lv-card')}).length""")
                assert not hidden,(w,i,'covered spot')
                for n in range(g.locator('.lv-facts [data-fact]').count()):
                    g.evaluate("n=>document.querySelectorAll('.lv-facts [data-fact]')[n].click()",n)
                    note=g.inner_text('.lv-note')
                    assert note.strip() and 'undefined' not in note and 'NaN' not in note
                    g.click('.lv-close')
                box=g.locator('.lv-card').bounding_box()
                assert box['y']>=38 and box['y']+box['height']<=h,(w,i,box)
                assert not g.evaluate('document.documentElement.scrollWidth>innerWidth')
                if i==2:
                    # Closing the page mid-day: offered to carry on, at the right hour.
                    before=spent(g);g.reload();g.click('[data-resume]');g.wait_for_selector(ready,timeout=40000)
                    assert hour(g)=='07:50' and spent(g)==before,(hour(g),spent(g))
                pick(g,name)
            g.wait_for_selector('.lv-end')
            text=g.inner_text('.lv-end')
            assert 'undefined' not in text and 'NaN' not in text
            assert not g.evaluate('document.documentElement.scrollWidth>innerWidth')
            # 26000 + 30*(65+65+120) + 22*2*18
            assert need(g)==round(34292/THB),need(g)
            # Another address with the same day: 12 000 baht less, 22 more hours.
            assert digits(g.inner_text('.lv-hourly .lv-big'))==str(round(12000/22/THB))
            g.click('[data-swap=river][data-to=train]')
            assert digits(g.inner_text('.lv-hourly .lv-big'))==str(round(11208/(70*22/60)/THB))
            g.click('[data-swap=home][data-to=far]')
            assert need(g)==round(24360/THB),need(g)
            # Breakfast at home is cheaper, not free. 30*(65-40)
            g.click('[data-swap=street][data-to=skip]');assert need(g)==round(23610/THB);g.click('[data-swap=street][data-to=stall]')
            g.click('[data-swap=home][data-to=near]');g.click('[data-swap=river][data-to=boat]')
            left=lambda:g.inner_text('.lv-compare tbody tr:nth-child(2) td:last-child')
            for typed,gives in (('1825',879),('1 825,00' if lang!='en' else '1,825.00',879),('0',-946)):
                g.fill('[data-now=income]',typed)
                assert digits(left())==str(abs(gives)),(typed,left())
                assert g.locator('#lv-wrong').is_hidden()
            assert '-' in left() or '−' in left()
            g.fill('[data-now=income]','abc');assert g.locator('#lv-wrong').is_visible()
            g.fill('[data-now=income]','');assert g.locator('.lv-compare table').count()==0 and g.locator('#lv-wrong').is_hidden()
            g.fill('[data-now=income]','1825');g.fill('[data-now=minutes]','50')
            g.click('[data-local="1"]');assert digits(left())==str(round((34292-19932)/THB));g.click('[data-local="0"]')
            assert '1825' not in g.url
            assert not g.evaluate("[...Object.values(localStorage),...Object.values(sessionStorage)].some(v=>v.includes('1825'))")
            # Ask someone, come back: same summary, same figures, same question.
            g.fill('.lv-ask textarea','Ma question à moi ?')
            g.click('[data-answer=ask]');g.wait_for_selector('body[data-view=community]')
            g.wait_for_timeout(900)
            assert 'Ma question' not in g.url and '1825' not in g.url
            assert g.evaluate("[...document.querySelectorAll('textarea')].some(t=>t.value==='Ma question à moi ?')"),'question lost'
            g.go_back();g.wait_for_selector('.lv-end')
            assert need(g)==round(34292/THB) and g.input_value('[data-now=income]')=='1825'
            # The neighbour is still there in the evening.
            g.click('[data-again]');g.wait_for_selector(ready,timeout=40000)
            assert hour(g)=='06:40' and spent(g)=='0'
            for name in ('far','skip','train'):pick(g,name)
            pick(g,'cook');g.wait_for_selector('[data-pick=call]',timeout=40000)
            assert {'fr':'voisine','en':'neighbour','es':'vecina'}[lang] in g.inner_text('.lv-card').lower()
            assert not errs,errs
            c.close();print(w,lang,'OK',flush=True)
        b.close()
if __name__=='__main__':run()
