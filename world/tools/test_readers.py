"""Walk every translated reader route in Chromium using normal app navigation."""
from shutil import which
from playwright.sync_api import sync_playwright
base='http://localhost:3000/world/'
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    for lang,w,h in [('fr',360,800),('en',768,1024),('es',1366,800)]:
        page=browser.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce')
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
        page.goto(base+'?lang='+lang+'&view=archive')
        page.wait_for_selector('.shelf button')
        result=page.evaluate("""async()=>{
           const {countries,fetchJSON,db}=await import('./lib/catalog.js')
           const lang=document.documentElement.lang
           const index=await fetchJSON('./library/'+lang+'.json')
           const editorial=await fetchJSON('./data/editorial.json')
           const keys=[...Object.keys(index),...countries.map(c=>c.id)]
           const issues=[]
           let links=0,monetized=0
           for(const key of keys){
             history.replaceState({},'','?lang='+lang+'&view=reader&story='+key)
             dispatchEvent(new PopStateEvent('popstate'))
             const ready=await new Promise(resolve=>{
               const timeout=setTimeout(()=>{listener.disconnect();resolve(false)},4000)
               const listener=new MutationObserver(()=>{
                 if(document.querySelector('#chapter,#stage a[href=""]')){
                   clearTimeout(timeout);listener.disconnect();resolve(true)
                 }
               })
               listener.observe(document.querySelector('#stage'),{childList:true,subtree:true})
             })
             const article=document.querySelector('#chapter')
             if(!ready||!article||!article.innerText.trim())issues.push([key,'empty'])
             if(document.body.scrollWidth>innerWidth)issues.push([key,document.body.scrollWidth])
             const paid=article?.querySelectorAll('a[data-paid]')||[]
             links+=paid.length
             if(paid.length)monetized++
             if(!!paid.length!==!!document.querySelector('.partner-disclosure'))issues.push([key,'disclosure'])
             for(const a of paid){
               if(!a.relList.contains('sponsored')||!a.getClientRects().length||
                   !a.ariaLabel?.includes(a.dataset.paid)||!getComputedStyle(a,'::after').content.includes(a.dataset.paid))
                 issues.push([key,'affiliate label'])
             }
             if(document.querySelectorAll('.press-note').length!==(editorial.articles[key]?.length||0))issues.push([key,'note'])
             if(editorial.articles[key]&&!document.querySelector('.erratum'))issues.push([key,'inline'])
             for(const b of document.querySelectorAll('#stage button')){
               if(b.dataset.open&&!db[b.dataset.open])issues.push([key,b.dataset.open])
               if(b.dataset.read&&!index[b.dataset.read])issues.push([key,b.dataset.read])
             }
           }
           return [keys.length,issues,links,monetized]
        }""")
        print(lang,w,result[0],len(result[1]),result[1][:10],flush=True)
        print('sponsored links, documents',*result[2:],flush=True)
        if result[1] or result[0]!=265 or result[2:]!=[17,6]:errors.append((lang,result[1][:12],result[2:]))
        page.close()
    browser.close()
if errors:raise AssertionError(errors[:16])
print('OK')
