"""Every living city, in three languages: sheets are complete, both extremes
play through, no target hides behind the words. New cities are picked up."""
import os,sys
from playwright.sync_api import sync_playwright
base=os.environ.get('WIGG','http://127.0.0.1:3000/world/')
only=sys.argv[1:]
SHEET='''async()=>{const {scripts}=await import('./lib/living-cities.js'),c=await import('./lib/catalog.js'),f=await import('./lib/facts.js');
 const out={};for(const id in scripts){const {script:s}=await scripts[id](),bad=[],p=c.db[id];
  const near={},far={};for(const x of s.scenes){near[x.id]=x.options[0].id;far[x.id]=x.options.at(-1).id}
  const say=(x,ctx)=>typeof x==='function'?x(ctx):x;
  if(!s.scenes[0].options.some(o=>o.id==='near')||!s.scenes[0].options.some(o=>o.id==='far'))bad.push('home needs near and far')
  if(!(s.rate>0&&s.wage.value>0&&s.daily.amount>0&&s.scenes.some(x=>x.id===s.daily.at)))bad.push('money')
  for(const picks of [near,far]){const ctx={p,home:c.db.paris,climate:f.climate(p),numeric:f.numeric,picks}
   const m=s.sums(picks),k=s.trade(picks);if(!Object.values(m).every(Number.isFinite)||!(k.money>0)||!(k.hours>0))bad.push('sums '+JSON.stringify([m,k]))
   const words=[s.story(ctx),s.question(picks),s.method(ctx)]
   for(const x of s.scenes){words.push(say(x.title,ctx),say(x.text,ctx),say(x.place,ctx));if(!x.facts.length)bad.push(x.id+' has no fact')
    for(const o of x.options)words.push(...[o.label,o.short,o.cost,o.after].map(w=>say(w,ctx)))
    for(const q of x.facts){words.push(say(q.label,ctx),say(q.text,ctx),String(say(q.big,ctx)??''));if(!/^https:/.test(q.source?.href||'')||!q.source.when)bad.push(x.id+' fact without a source')
     if(!q.at.every(n=>n>=0&&n<=1))bad.push('spot')}}
   for(const h of s.hard){words.push(say(h.text,ctx));if(!h.source)bad.push('hard without source')}
   words.forEach((w,i)=>{if(w==null||/undefined|NaN|null/.test(w)||w===''&&0)bad.push('words '+i+': '+w)})}
  out[id]=bad}return out}'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    for lang in('fr','en','es'):
        g=b.new_page();g.goto(base+'?lite&view=about&lang='+lang);g.wait_for_timeout(900)
        sheets=g.evaluate(SHEET);g.close()
        assert not any(sheets.values()),(lang,sheets)
    print(len(sheets),'sheets OK',flush=True)
    for city in only or sheets:
        for w,h,lang,pick in((1366,768,'fr',0),(390,844,'en',-1),(320,640,'es',0)):
            g=b.new_page(viewport={'width':w,'height':h});errs=[]
            g.on('pageerror',lambda e:errs.append(str(e)));g.on('response',lambda r:errs.append(r.url) if r.status>=400 and '/api/' not in r.url else None)
            g.goto(f'{base}?lang={lang}&view=place&scene=living&id={city}'+('' if w>1000 else '&lite'))
            for i in range(5):
                g.wait_for_selector('.lv:not(.moving) .lv-options [data-pick]',timeout=40000);g.wait_for_timeout(150)
                box=g.locator('.lv-card').bounding_box();assert box['y']>=38 and box['y']+box['height']<=h,(city,w,i,box)
                over=g.evaluate("""()=>{const c=document.querySelector('.lv-card').getBoundingClientRect();return [...document.querySelectorAll('.lv-spots button:not(.off) i')].filter(e=>{const r=e.getBoundingClientRect();return r.x<c.right&&r.right>c.x&&r.bottom>c.y+4&&r.y<c.bottom}).length}""")
                assert not over,(city,w,i,'target over the words')
                if w>1000:assert g.locator('.lv-spots button:not(.off)').count(),(city,i,'no target in view')
                g.locator('[data-pick]').nth(pick).click()
            g.wait_for_selector('.lv-end');text=g.inner_text('.lv-end')
            assert 'NaN' not in text and 'undefined' not in text and not g.evaluate('document.documentElement.scrollWidth>innerWidth')
            assert not errs,errs
            g.close()
        print(city,'OK',flush=True)
    b.close()
