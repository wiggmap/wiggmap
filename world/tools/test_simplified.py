"""Retired views redirect, kept views load, and the main path stays short."""
import os,re
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright
base=os.environ.get('WIGG','http://127.0.0.1:3000/world/')

moved={
 'view=relief&id=lisbon':('place','lisbon',None),
 'view=relief':('globe',None,None),
 'view=seasons&temp=20':('match',None,None),
 'view=seasons&id=kyoto&temp=20':('place','kyoto',None),
 'view=crossings':('globe',None,None),
 'view=parallel&id=paris&to=tokyo':('compare','paris',None),
 'view=work&id=portugal':('place','portugal',None),
 'view=work':('match',None,None),
 'view=archive':('stories',None,None),
 'view=place&id=bangkok&scene=trial':('place','bangkok','living'),
 'view=place&id=kyoto&scene=trial':('place','kyoto','living'),
 'view=place&id=barcelona&scene=trial':('day','barcelona',None),
}
kept=['','view=globe','view=match','view=compare','view=stories','view=saved','view=game','view=game&challenge=frames',
 'view=community','view=community&id=bangkok','view=connect','view=reperage&id=lisbon','view=reader&story=kyoto','view=day&id=barcelona',
 'view=place&id=bangkok','view=place&id=kyoto','view=place&id=valencia','view=place&id=portugal','view=place&id=sudan',
 'view=place&id=paris','view=place&id=bangkok&scene=calculator','view=place&id=kyoto&scene=street']

def run():
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        bad=[]
        for w,h,lang in ((1440,810,'fr'),(390,844,'es'),(1024,700,'en')):
            c=b.new_context(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=w<500)
            for q in kept+list(moved):
                g=c.new_page();errs=[]
                g.on('pageerror',lambda e:errs.append(str(e)[:160]))
                g.on('console',lambda m:errs.append(m.text[:160]) if m.type=='error' else None)
                g.goto(base+'?lite&lang='+lang+('&'+q if q else ''))
                for _ in range(80):
                    if g.evaluate("document.querySelector('#stage')?.textContent.trim().length>40||!!document.querySelector('.in-street,.in-living')"):break
                    g.wait_for_timeout(250)
                else:errs.append('empty page')
                g.wait_for_timeout(500)
                got=parse_qs(urlsplit(g.url).query)
                if q in moved:
                    view,place,scene=moved[q]
                    if (got.get('view',[None])[0],got.get('id',[None])[0],got.get('scene',[None])[0])!=(view,place,scene):errs.append('moved to '+g.url)
                if g.evaluate('document.documentElement.scrollWidth>innerWidth+1'):errs.append('overflow')
                if g.locator('#debug').count():errs.append('retry link')
                text=g.locator('#stage').inner_text()
                for junk in ('undefined','NaN','null','[object'):
                    if re.search(r'(?<!\w)'+re.escape(junk)+r'(?!\w)' if junk!='[object' else r'\[object',text):errs.append('text: '+junk)
                if errs:bad.append((w,lang,q,errs[:3]))
                g.close()
            g=c.new_page();g.goto(base+'?lite&lang='+lang);g.wait_for_selector('.fc.here')
            n=g.evaluate("[...document.querySelectorAll('button,a')].filter(e=>{const r=e.getBoundingClientRect();return e.checkVisibility()&&r.width&&r.bottom>0&&r.top<innerHeight}).length")
            assert n<=14,n
            g.close();c.close()
        b.close()
        for row in bad:print(*row)
        assert not bad
        print('simplified: %d views, 3 languages'%(len(kept)+len(moved)))
if __name__=='__main__':run()
