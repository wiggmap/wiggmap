"""Sample Terrarium elevation cells into local projected hillshade and
a central west-to-east transect. Input PNGs are numeric data, not imagery."""
import math,json,sys,subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
cache=Path(sys.argv[1])/'dem'
cache.mkdir(exist_ok=True)
geo=json.loads(Path('world/lib/locations.json').read_text())
dest=Path('world/terrain')
def tile(pair):
    x,y=pair
    path=cache/f'{x}-{y}.png'
    if not path.exists():
        url=f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/9/{x}/{y}.png'
        subprocess.run(['curl','-fsSL','--max-time','25','--retry','1',url,'-o',str(path)],check=True)
    pixels=np.array(Image.open(path),dtype=np.float32)
    return pixels[:,:,0]*256+pixels[:,:,1]+pixels[:,:,2]/256-32768
def render(id,p):
    x,y=p['lon'],p['lat']
    size=420
    lat=y-np.linspace(-40,40,size)/111.195
    lon=x+np.linspace(-40,40,size)/(111.195*math.cos(math.radians(y)))
    u=(lon+180)/360*512*256-.5
    v=(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*512*256-.5
    j,k=int(u.min()/256),int(v.min()/256)
    src=np.block([[tile((a,b)) for a in range(j,int((u.max()+1)/256)+1)] for b in range(k,int((v.max()+1)/256)+1)])
    u-=256*j;v-=256*k
    i=u.astype(int);l=v.astype(int)
    a=u-i;b=(v-l)[:,None]
    h=((1-a)*src[l,:][:,i]+a*src[l,:][:,i+1])*(1-b)+((1-a)*src[l+1,:][:,i]+a*src[l+1,:][:,i+1])*b
    h=np.maximum(h,0)
    dy,dx=np.gradient(h)
    shade=128+69*np.tanh((dx+dy)/18)+np.clip(h**.5*1.35,0,50)
    # Thin hypsometric lines at 100 m spacing.
    shade-=np.maximum(0,1-np.abs((h+50)%100-50)/6)*13*(h>50)
    Image.fromarray(np.uint8(np.clip(shade,0,255))).save(dest/(id+'.webp'),quality=85)
    path=dest/(id+'.json')
    d=json.loads(path.read_text())
    d['height']=np.rint(h[size//2,::3]).astype(int).tolist()
    path.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n')
def run(entry):
    k,p=entry
    if not p.get('parent'):return
    try:render(k,p)
    except Exception as e:print(k,str(e),flush=True)
with ThreadPoolExecutor(5) as pool:list(pool.map(run,geo.items()))
print('Elevation profiles',sum('height' in json.loads(p.read_text()) for p in dest.glob('*.json')))
