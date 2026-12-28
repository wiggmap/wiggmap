"""Read-only inventory of each pilot entrance. No publishing or account writes.

Run pilot/server.py on 3000. Optional WIGG_SHOTS directory is outside the site.
This complements action tests. A named, reachable link does not prove a feature.
"""
from pathlib import Path
import os
from shutil import which
from playwright.sync_api import sync_playwright

base='http://localhost:3000/world/'
views='home game globe match compare community place reperage day reader archive stories saved connect relief parallel work seasons crossings'.split()
selectors={'home':'#planet[data-engine]','reperage':'.rp-plan','place':'#dossier','work':'#work-count:not(:empty)',
           'community':'#auth','connect':'#join','match':'.match','day':'#lookout[data-ready]',
           'archive':'.shelf button','reader':'#chapter','relief':'.sculpt[data-engine]',
           'globe':'#planet[data-engine]','parallel':'#scrub','game':'#play-body #gf-help'}
errors=[]
links=set()
shots=os.environ.get('WIGG_SHOTS')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'))
    for lang,width,height in [('fr',1440,900),('fr',390,844),('es',360,800),('en',768,1024)]:
        p=b.new_page(viewport=dict(width=width,height=height),reduced_motion='reduce')
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('response',lambda r: errors.append((r.status,r.url)) if r.status>=400 else None)
        p.set_default_timeout(12000)
        p.goto(base+'?lang='+lang+'&lite')
        for k in views:
            if k!='home':
                p.evaluate("""k=>{
                  const extra=['compare','community','reader','work','day','place','reperage','relief','parallel','connect','seasons','stories'].includes(k)
                  history.pushState({},'','?lang='+document.documentElement.lang+'&lite&view='+k+(extra?'&id=lisbon&story=lisbon':''))
                  dispatchEvent(new PopStateEvent('popstate'))
                }""",k)
            if k in selectors:
                p.wait_for_selector(selectors[k])
            p.evaluate('document.fonts.ready')
            p.wait_for_timeout(300)
            record=p.evaluate("""()=>{
              const list=s=>Array.from(document.querySelectorAll(s))
              const ids=list('[id]').map(e=>e.id)
              const dup=ids.filter((id,i)=>ids.indexOf(id)!==i)
              const paths=list('a[href]').filter(a=>a.origin===location.origin).map(a=>a.pathname+a.search)
              const controls=list('button,a,input,select').filter(el=>el.offsetWidth&&el.checkVisibility({contentVisibilityAuto:true,visibilityProperty:true}))
              const empty=controls.filter(el=>el.matches('button,a')&&!el.textContent.trim()&&!el.title&&!el.ariaLabel
                &&!el.getAttribute('aria-labelledby')&&!el.querySelector('img[alt]:not([alt=""])')).map(el=>el.outerHTML.slice(0,95))
              const bad=list('[data-open]').filter(b=>b.dataset.open&&!/^[a-z0-9-]+$/.test(b.dataset.open)).map(b=>b.dataset.open)
              return {height:document.body.scrollHeight,count:controls.length,overflow:document.body.scrollWidth-innerWidth,paths,dup,empty,bad}
            }""")
            print(lang,width,k,record.pop('height'),record.pop('count'),flush=True)
            links.update(record.pop('paths'))
            if any(record.values()):
                errors.append([lang,width,k,record])
            if shots:
                p.screenshot(path=str(Path(shots)/f'{lang}-{width}-{k}.jpg'),quality=92)
        p.close()
    client=pw.request.new_context(base_url='http://localhost:3000')
    for path in sorted(links):
        if not path.startswith('/') or path.startswith('//') or path.startswith('/world/api/'):
            errors.append(path)
            continue
        response=client.head(path,max_redirects=0)
        if response.status not in (200,301,302,307,308):
            errors.append([path,response.status])
        response.dispose()
    client.dispose()
    print(len(links),'unique local links')
    b.close()
if errors:
    raise AssertionError(errors[:20])
print('OK')
