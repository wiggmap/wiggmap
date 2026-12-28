"""Check the centre of every visible control on each cinematic stop."""
from shutil import which
from playwright.sync_api import sync_playwright

sizes=[(320,568),(320,640),(360,700),(390,844),(568,320),(720,390),(768,1024),(900,540),(1280,720)]
hits="""async k=>{
  document.querySelectorAll('[data-stand]')[k].click()
  const started=performance.now()
  while(document.querySelector('.cinema').ariaBusy){
    await new Promise(r=>requestAnimationFrame(r))
    if(performance.now()-started>10000)throw Error('Missing still')
  }
  if(!document.querySelector('.cn-scape img'))throw Error('Scene failed')
  const broken=[]
  for(const el of document.querySelectorAll('.cinema button:not(:disabled)')){
    const {x,y,width:w,height:h}=el.getBoundingClientRect()
    if(!w||!h||getComputedStyle(el).visibility!=='visible')continue
    const e=document.elementFromPoint(x+w/2,y+h/2)
    if(!el.contains(e))broken.push([el.dataset,e?.closest('button')?.dataset||e?.tagName])
  }
  return broken
}"""
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-webgl'])
    for lang in ['fr','es','en']:
        for city,count in [('kyoto',6),('rio-de-janeiro',4)]:
            p=browser.new_page(reduced_motion='reduce')
            p.goto(f'http://localhost:3000/world/?lang={lang}&view=place&id={city}&scene=street&stand=0&lite')
            p.wait_for_selector('.cinema[data-at]')
            assert p.locator('[data-stand]').count()==count
            for w,h in sizes:
                p.set_viewport_size(dict(width=w,height=h))
                for k in range(count):
                    failures=p.evaluate(hits,k)
                    assert not failures,(lang,city,w,h,k,failures)
            print(lang,city,len(sizes)*count,'layouts checked',flush=True)
            p.close()
    browser.close()
