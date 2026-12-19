"""Exercise all city day routes in three languages, including the small 320px layout."""
from shutil import which
from playwright.sync_api import sync_playwright
base='http://localhost:3000/world/'
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    for lang,w,h in [('fr',320,700),('en',768,1024),('es',390,844)]:
        page=browser.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce')
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
        page.goto(base+'?lang='+lang+'&view=day&id=kyoto')
        page.wait_for_selector('#lookout[data-ready]')
        info=page.evaluate("""async()=>{
          const {cities}=await import('./lib/catalog.js')
          const check=(id,msg)=>issues.push([id,msg])
          const issues=[]
          for(const city of cities){
            const url='?view=day&id='+city.id+'&lang='+document.documentElement.lang+'&date=2027-11-17'
            history.replaceState({},'',url)
            dispatchEvent(new PopStateEvent('popstate'))
            const ready=await new Promise(resolve=>{
              const timer=setTimeout(()=>{listener.disconnect();resolve(false)},5000)
              const listener=new MutationObserver(()=>{
                if(!document.querySelector('#lookout[data-ready]'))return
                clearTimeout(timer);listener.disconnect();resolve(true)
              })
              listener.observe(document.querySelector('#stage'),{subtree:true,attributes:true,childList:true})
            })
            if(!ready){check(city.id,'time');continue}
            const surface=document.querySelector('#lookout')
            if(!document.querySelector('.day-title').textContent.includes(city.name))check(city.id,'name')
            if(surface.width<200||surface.height<300)check(city.id,'canvas')
            const scrub=document.querySelector('#day-scrub')
            const at=(v)=>{
              scrub.value=v
              scrub.dispatchEvent(new Event('input',{bubbles:true}))
              return surface.getContext('2d').getImageData(0,0,1,1).data[0]
            }
            if(at(0)===at(144))check(city.id,'day/night')
            if(document.body.scrollWidth>innerWidth)check(city.id,'width')
            const edge=document.querySelector('.day-print').getBoundingClientRect()
            for(const sel of ['h1','.day-date','#now-home','#day-choose','#day-play','.print-head div']){
              const x=document.querySelector(sel).getBoundingClientRect()
              if(x.left<edge.left-1||x.right>edge.right+1)check(city.id,sel)
            }
            if(document.querySelector('.ordinary').innerText.includes('undefined'))check(city.id,'label')
          }
          return [cities.length,issues]
        }""")
        print(lang,w,info[0],len(info[1]),info[1][:10],flush=True)
        if info[0]!=77 or info[1]:errors.extend(info[1] or [str(info[0])])
        page.close()
    browser.close()
if errors:raise AssertionError(errors[:10])
print('OK')
