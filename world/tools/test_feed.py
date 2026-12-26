"""The home feed and the simple city page, 76 cities in three languages.
Needs the pilot server: python3 -B pilot/server.py"""
import sys
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:3000/world/?lite&lang='
bad=[]
def check(ok,what):
    if not ok:bad.append(what);print('FAIL',what,flush=True)
root=__import__('pathlib').Path(__file__).resolve().parents[1]
words=lambda f,a:__import__('re').search(a,(root/f).read_text(),16)[1].split()
check(words('boot.js',r"doors='(.*?)'")==words('lib/scenes.js',r'order=`(.*?)`')[:12],'boot.js and lib/scenes.js open with the same twelve cities')
sizes=[(390,844),(320,568),(844,390),(1440,900)]
fits="""async()=>{const out=[],box=document.querySelector('.feed'),pause=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  for(const [i,c] of [...document.querySelectorAll('.fc')].entries()){box.scrollTo({top:i*box.clientHeight,behavior:'instant'});await pause();await pause()
    const t=c.querySelector('.fc-text').getBoundingClientRect(),h=c.querySelector('h2')
    if(!c.classList.contains('here')||!c.querySelector('.fc-scene').textContent||!c.querySelector('img')||t.top<54||h.scrollWidth>h.clientWidth+2)out.push(c.dataset.city+' top '+Math.round(t.top)+' '+h.scrollWidth+'/'+h.clientWidth)}
  return out}"""
with sync_playwright() as p:
    b=p.chromium.launch()
    for lang in('fr','en','es'):
        g=b.new_page(viewport={'width':390,'height':844});errors=[]
        g.on('pageerror',lambda e:errors.append(str(e)));g.on('response',lambda r:r.status>=400 and errors.append(r.url))
        for w,h in sizes:
            g.set_viewport_size({'width':w,'height':h})
            g.goto(base+lang);g.wait_for_selector('.fc.here .fc-scene:not(:empty)')
            over=g.evaluate(fits);check(not over,f'{lang} {w}x{h}: {over}')
        ids=g.evaluate("[...document.querySelectorAll('.fc')].map(n=>n.dataset.city)")
        lands=['japan'];check(len(set(ids))==76+len(lands),f'{lang}: {len(set(ids))} cards in the feed')
        ids=[i for i in ids if i not in lands]
        g.set_viewport_size({'width':320,'height':640})
        for id in ids:
            g.goto(base+lang+'&view=place&id='+id);g.wait_for_selector('.cy-list:not([aria-busy])',timeout=15000)
            s=g.evaluate("""()=>({n:document.querySelectorAll('.cy-list>details').length,lead:document.querySelector('.cy-scene').textContent.trim().length,
              empty:[...document.querySelectorAll('.cy-list>details')].filter(d=>d.querySelector('.cy-body').textContent.trim().length<40||!d.querySelector('summary span').textContent).map(d=>d.querySelector('b').textContent),
              wide:document.documentElement.scrollWidth-innerWidth})""")
            check(s['n']>=(1 if id=='perth' else 4) and s['lead']>90 and not s['empty'] and s['wide']<=0,f'{lang} {id}: {s}')
        check(not errors,f'{lang}: {errors[:4]}')
        g.close();print(lang,'done',flush=True)
    # A visitor's path: swipe, go in, open a chapter, next city, back.
    g=b.new_page(viewport={'width':1280,'height':800});g.goto(base+'fr');g.wait_for_selector('.fc.here')
    g.keyboard.press('ArrowDown');g.wait_for_timeout(900);second=g.evaluate("document.querySelector('.fc.here').dataset.city")
    check(second==g.evaluate("document.querySelectorAll('.fc')[1].dataset.city"),'arrow key')
    g.mouse.click(900,300);g.wait_for_selector('.cy-list:not([aria-busy])');check('id='+second in g.url,'tap on the picture')
    g.click('.cy-list>details>summary');check(g.evaluate("document.querySelector('.cy-list details').open"),'chapter opens')
    if g.query_selector('.cy-field input'):
        g.fill('.cy-field input','2000');g.wait_for_selector('.cy-mine output:not(:empty)');check('2000' not in g.url,'income stays out of the address')
    g.click('.cy-next');g.wait_for_timeout(700);third=g.evaluate("new URL(location).searchParams.get('id')");check(third!=second,'next city')
    g.click('.cy-back');g.wait_for_selector('.fc.here');check(g.evaluate("document.querySelector('.fc.here').dataset.city")==third,'back to the same card')
    g.go_back();g.wait_for_selector('.city');g.click('[data-full]');g.wait_for_selector('#vista');check('full=1' in g.url,'full record')
    g.goto(base+'fr&view=place&id=portugal');g.wait_for_selector('#vista');check(not g.query_selector('.city'),'other countries keep their page')
    for old in('community','globe','match','compare','stories','game','saved'):
        g.goto(base+'fr&view='+old);g.wait_for_timeout(900);check(len(g.inner_text('#stage')+g.inner_text('#tools'))>20,'view '+old)
    b.close()
print('ok' if not bad else f'{len(bad)} problems');sys.exit(bool(bad))
