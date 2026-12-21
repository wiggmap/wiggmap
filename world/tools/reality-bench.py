"""Private localhost-only walk benchmark, no browser automation of external pages.
python world/tools/reality-bench.py [repeat_count=3] [include3d]
"""
from playwright.sync_api import sync_playwright
from statistics import median
from pathlib import Path
import datetime,shutil,sys,json,time,os

BASE='http://127.0.0.1:'+os.getenv('WIGG_PORT','3000')+'/world/'
TRACKS=json.loads((Path(__file__).parents[1]/'references/reality-tracks.json').read_text())
TRACKS={k:r for k,r in TRACKS.items() if (Path(__file__).parents[1]/'media/reality'/k/'cover.webp').is_file()}
MODES={
    'canvas':'reality.html?engine=canvas&quality=low',
    'webgl':'reality.html?quality=high',
    'studio360':'studio.html?mode=360',
}
N=int(sys.argv[1]) if len(sys.argv)>1 else 3
if len(sys.argv)>2:MODES['studio3d']='studio.html?quality=high'
INIT="""(()=>{
 const stats=window.stats={}
 const studio=/studio.html$/.test(location.pathname)
 const sphere=location.search.includes('mode=360')
 const $=s=>document.querySelector(s)
 document.addEventListener('click',e=>{
   if(e.target.closest('#next,#arrows button'))stats.clicked=performance.now()
 },true)
 document.addEventListener('animationend',e=>{
   if(e.animationName==='expose'&&e.target.closest('#view')) {
     if(stats.clicked)stats.end=performance.now()-stats.clicked
     else stats.firstEnd=performance.now()
   }
 },true)
 const obs=new MutationObserver(()=>{
   let index
   if(studio){
     const mode=$('#scene')?.dataset.mode
     if(!mode||mode==='loading')return
     stats.renderer=mode
     if(mode==='360')index=$('#preview[data-ready]')?.dataset.station
     else index=[...document.querySelectorAll('#route button')].findIndex(x=>x.hasAttribute('aria-current'))
   }else{
     const host=$('#view[aria-busy="false"]')
     index=host?.dataset.index
     stats.renderer=host?.querySelector('.arrive')?.dataset.renderer
   }
   if(index==null||Number(index)<0)return
   if(stats.first===undefined){
     stats.first=performance.now()
     stats.start=Number(index)
   }else if(stats.clicked!==undefined&&Number(index)!==stats.start){
     stats.step=performance.now()-stats.clicked
     obs.disconnect()
   }
 })
 obs.observe(document,{subtree:true,attributes:true,attributeFilter:['aria-busy','data-ready','data-index','data-station','data-mode','aria-current']})
})()"""

def count(p):
    return p.evaluate("""()=>{
        const entries=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
        return {
            n:entries.length,
            bytes:entries.reduce((s,x)=>s+x.encodedBodySize,0),
            photos:entries.filter(x=>x.name.includes('.webp')).length,
            failed:entries.filter(x=>!x.encodedBodySize||new URL(x.name).origin!==location.origin).map(x=>x.name)
        }
    }""")

def await_stat(p,key):
    deadline=time.monotonic()+8
    while time.monotonic()<deadline:
        if p.evaluate('k=>window.stats[k]!==undefined',key):return
        p.wait_for_timeout(30)
    raise RuntimeError([key,p.evaluate('window.stats')])

def run(browser, city, mode):
    p=browser.new_page(viewport={'width':1280,'height':720},device_scale_factor=1,locale='fr-FR',reduced_motion='no-preference')
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response',lambda r: errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    p.set_default_timeout(12000)
    p.add_init_script(INIT)
    try:
        slug=TRACKS[city].get('city',city)
        p.goto(BASE+MODES[mode]+'&lang=fr&city='+slug+'&walk='+city,wait_until='domcontentloaded')
        await_stat(p,'first')
        p.wait_for_timeout(710)
        metrics=count(p)
        if metrics.pop('failed'):print('check missing transfers',city,mode,flush=True)
        if mode.startswith('studio'):
            p.locator('#next').click()
        else:
            p.locator('#arrows button:not(.side),#arrows button:only-child').first.or_(
                p.locator('#arrows:not(:has(button:not(.side))) button').first
            ).first.click()
        await_stat(p,'step')
        if not mode.startswith('studio'):await_stat(p,'end')
        p.wait_for_timeout(210)
        after=count(p)
        m=p.evaluate('stats')
        expected={'studio360':'360','studio3d':'3d'}.get(mode,mode)
        assert not errors and m['renderer']==expected,(errors,m)
        metrics['extraBytes']=after['bytes']-metrics['bytes']
        metrics['extraN']=after['n']-metrics['n']
        for k in ('first','firstEnd','step','end'):
            if k in m:metrics[k]=round(m[k],1)
        return metrics
    finally:
        p.close()

if __name__=='__main__':
    print('start',datetime.datetime.now(),os.getloadavg(),flush=True)
    records={}
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader'])
        try:
            p=browser.new_page()
            print(browser.version,p.evaluate("""()=>{
             const gl=document.createElement('canvas').getContext('webgl')
             return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
            }"""),flush=True)
            p.close()
            combos=[(city,mode) for city,spec in TRACKS.items() for mode in MODES if not mode.startswith('studio') or 'cinema' in spec]
            begin=time.monotonic()
            for i in range(N):
                offset=(5*i)%len(combos)
                for city,mode in combos[offset:]+combos[:offset]:
                    try:
                        m=run(browser,city,mode)
                        print('run',round(time.monotonic()-begin,1),i,city,mode,m,flush=True)
                        records.setdefault((city,mode),[]).append(m)
                    except Exception as e:
                        print('error',city,mode,e,flush=True)
                if i==0 and not records:break
        finally:
            browser.close()
    print('MEDIANS')
    for key,rows in records.items():print(*key,len(rows),{k:round(median([row[k] for row in rows]),1) for k in rows[0]})
    print('end',datetime.datetime.now(),os.getloadavg())
