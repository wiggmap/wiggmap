"""Visit every atlas destination in the light engine. Local pilot only."""
from shutil import which
from playwright.sync_api import sync_playwright
base='http://localhost:3000/world/'
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(viewport=dict(width=375,height=812),reduced_motion='reduce')
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    p.goto(base+'?lang=fr&lite')
    p.wait_for_selector('#planet[data-engine]')
    info=p.evaluate("""async()=>{
      const {places,db,loadLegacy}=await import('./lib/catalog.js')
      await loadLegacy()
      const issues=[]
      for(const p of places){
        history.replaceState({},'','?lang=fr&view=place&lite&id='+p.id)
        dispatchEvent(new PopStateEvent('popstate'))
        const ready=await new Promise(resolve=>{
          const timer=setTimeout(()=>{listener.disconnect();resolve(false)},4000)
          const listener=new MutationObserver(()=>{
            if(document.querySelector('.geo-scene')){
              clearTimeout(timer);listener.disconnect();resolve(true)
            }
          })
          listener.observe(document.querySelector('#system'),{childList:true,subtree:true})
        })
        if(!ready||document.querySelector('.local-target')?.hidden)issues.push([p.id,'landing'])
        if(p.zone&&!document.querySelector('.profile-cut'))issues.push([p.id,'altitude'])
        if(!document.querySelector('#facts [data-read]'))issues.push([p.id,'story'])
        for(const view of ['overview','data','cost']){
          document.querySelector('[data-tab='+view+']').click()
          if(document.body.scrollWidth>innerWidth)issues.push([p.id,view,document.body.scrollWidth])
          if(document.querySelector('#facts').innerText.includes('undefined'))issues.push([p.id,view,'undefined'])
        }
        for(const btn of document.querySelectorAll('#dossier [data-open],.landing [data-open]')){
          if(!db[btn.dataset.open])issues.push([p.id,'navigation'])
        }
      }
      return [places.length,issues]
    }""")
    print(info[0],'destinations,',len(info[1]),'issues',info[1][:20])
    browser.close()
if errors or info[1] or info[0]!=237:raise AssertionError(errors[:10])
print('OK')
