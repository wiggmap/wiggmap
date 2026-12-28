"""Sample three bands of terrain for original city illustrations. Uses the local
Terrarium cache already checked into the geography manifest, no web calls."""
from pathlib import Path
import numpy as np
from PIL import Image
import sys,json,hashlib
from math import cos,radians

dem=Path(sys.argv[1])/'dem'
index=json.loads(Path('world/data/geography.json').read_text())['dem']['files']
def tile(x,y):
    name=f'{x}-{y}'
    f=dem/(name+'.png')
    assert hashlib.sha256(f.read_bytes()).hexdigest()==index[name]
    a=np.asarray(Image.open(f),dtype=float)
    return 256*a[:,:,0]+a[:,:,1]+a[:,:,2]/256-32768

def measure(p):
    # Look towards the equator. X spans west to east in the northern hemisphere.
    sign=1 if p['lat']>=0 else -1
    lat=p['lat']-sign*np.linspace(0,39,235)/111.195
    lon=p['lon']+sign*np.linspace(-39,39,469)/(111.195*cos(radians(p['lat'])))
    u=(lon+180)/360*131072-.5
    v=(1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)*65536-.5
    j,k=int(u.min()/256),int(v.min()/256)
    src=np.block([[tile(x,y) for x in range(j,int((u.max()+1)/256)+1)] for y in range(k,int((v.max()+1)/256)+1)])
    u-=256*j
    v-=256*k
    i=u.astype(int)
    l=v.astype(int)
    a=u-i
    b=(v-l)[:,None]
    h=((1-a)*src[l,:][:,i]+a*src[l,:][:,i+1])*(1-b)+((1-a)*src[l+1,:][:,i]+a*src[l+1,:][:,i+1])*b
    return [np.rint(np.maximum(0,line.max(axis=0))).astype(int).tolist() for line in (h[120:],h[48:120,60:-60],h[6:48,152:-152])]
dest=Path('world/ridges')
dest.mkdir(exist_ok=True)
geo=json.loads(Path('world/lib/locations.json').read_text())
for city,p in geo.items():
    if 'parent' not in p:continue
    bands=measure(p)
    (dest/(city+'.json')).write_text(json.dumps(bands,separators=(',',':'))+'\n')
print(sum('parent' in p for p in geo.values()),'silhouettes')
