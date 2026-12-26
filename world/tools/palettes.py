"""Read each place's own colours from its cover picture into lib/palettes.js.
Per place: main hue, main chroma, second hue. The CSS builds every tone from them.
Run again when a cover changes. Needs opencv-python and numpy."""
import json,re
from pathlib import Path
import cv2,numpy as np
root=Path(__file__).resolve().parent.parent;site=root.parent
places=json.loads((root/'data/places-fr.json').read_text());ids=json.loads((root/'lib/locations.json').read_text())
guide=(root/'lib/guide-city.js').read_text()
cinema=dict(re.findall(r"'?([\w-]+)'?:'([\w-]+)'",guide[guide.index('const cinema={'):guide.index('export function coverFor')]))
def lch(im):
    c=im[:,:,::-1].astype(np.float32)/255;c=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
    m=np.cbrt(c@np.array([[.4122214708,.2119034982,.0883024619],[.5363325363,.6806995451,.2817188376],[.0514459929,.1073969566,.6299787005]],np.float32))
    o=m@np.array([[.2104542553,1.9779984951,.0259040371],[.793617785,-2.428592205,.7827717662],[-.0040720468,.4505937099,-.808675766]],np.float32)
    return o[...,0],np.hypot(o[...,1],o[...,2]),np.degrees(np.arctan2(o[...,2],o[...,1]))%360
centre=np.arange(36)*10+5
seen={};missing=[]
for k in ids:
    f=root/f'media/cinema/{cinema[k]}.webp' if k in cinema else site/(places.get(k,{}).get('photo') or f'/assets/hero-{k}.webp').lstrip('/')
    im=cv2.imread(str(f)) if f.exists() else None
    if im is None:missing.append(k);continue
    L,C,h=lch(cv2.resize(im,(120,80),interpolation=cv2.INTER_AREA))
    w=np.where((L>.18)&(L<.95)&(C>.035),C**1.2,0)
    hist=np.bincount((h.ravel()//10).astype(int)%36,w.ravel(),36)
    hist=sum(np.roll(hist,s)*v for s,v in((-1,.6),(0,1),(1,.6)))
    seen[k]=(hist/max(hist.sum(),1e-6),C,h,w)
# Most covers share a sunset and a blue sky. What sets a place apart is the
# colour it has more of than the others do.
usual=np.mean([v[0] for v in seen.values()],0)
out={}
for k,(hist,C,h,w) in seen.items():
    own=np.where(hist>.025,hist/(usual+.012)**.85,0)*np.where((centre>235)&(centre<290),.6,1)
    a=int(own.argmax());gap=np.abs((centre-centre[a]+180)%360-180);far=hist*(gap>=50)
    b=int(far.argmax()) if far.max()>0 else (a+12)%36
    near=(np.abs((h-centre[a]+180)%360-180)<20)&(w>0)
    out[k]=[int(centre[a]),round(float(np.clip(np.percentile(C[near],70),.05,.1)),3),int(centre[b])]
body=',\n'.join(f"  {json.dumps(k)}:{json.dumps(v,separators=(',',':'))}" for k,v in out.items())
(root/'lib/palettes.js').write_text('// Written by tools/palettes.py. [main hue, main chroma, second hue], read from each cover.\nexport const palettes={\n'+body+'\n}\n')
print(len(out),'places, missing:',missing)
from collections import Counter;print(sorted(Counter(v[0] for v in out.values()).items()))
for k in('bangkok','kyoto','lisbon','rio-de-janeiro','portugal','norway','morocco','valencia'):print(k,out.get(k))
