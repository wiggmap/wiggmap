"""Build numerical terrain meshes. Only reads Terrarium elevation samples,
never interprets the colours as imagery. Run from repository root with an
external cache. --fetch populates missing public Mapzen tiles."""
import argparse, base64, datetime, hashlib, json, math, subprocess, zlib
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path
import numpy as np
from PIL import Image

N=257
URL='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
ROOT=Path('world')
# Focus points for the landscape edition. Approximate centres of a region,
# never a claim about a summit or an administrative centre.
focus={
 'japan':(35.36,138.73), 'brazil':(-22.91,-43.25), 'iceland':(64.16,-16.70),
 'norway':(61.55,7.05),'canada':(51.34,-116.24),'nepal':(28.55,83.95),
 'new-zealand':(-44.63,167.93),'morocco':(31.1,-7.9),'portugal':(38.72,-9.20),
 'argentina':(-49.32,-72.98),'indonesia':(-8.34,115.33),'thailand':(8.09,98.61),
 'italy':(46.52,11.86),'south-africa':(-33.99,18.43),'spain':(36.99,-3.39),
 'france':(45.87,6.83),'united-states':(36.13,-112.11),'australia':(-33.82,150.5),
 'chile':(-51,-73),'mexico':(19.03,-98.62),'peru':(-13.25,-72.53),
 'kenya':(-.16,37.31),'tanzania':(-3.08,37.35),'united-kingdom':(56.8,-5.1),
 'philippines':(13.24,123.68),'greece':(37.99,23.73),'china':(30.58,103.3),
 'turkey':(38.65,34.9),'switzerland':(46.53,7.94),'india':(32.19,77.18)
}
def region(key,p):
    lat,lon=focus.get(key,(p['lat'],p['lon']))
    width=80
    # Match the existing z9 city cache. At very high latitudes use a
    # lower level for countries to keep input resolution close to output.
    z=9 if p.get('parent') or abs(lat)<55 else 8
    side=256*(2**z)
    north=lat-np.linspace(-width/2,width/2,N)/111.195
    east=lon+np.linspace(-width/2,width/2,N)/(111.195*math.cos(math.radians(lat)))
    u=(east+180)/360*side-.5
    v=(1-np.arcsinh(np.tan(np.radians(north)))/np.pi)*side/2-.5
    x0,y0=int(u.min()/256),int(v.min()/256)
    x1,y1=int((u.max()+1)/256),int((v.max()+1)/256)
    tiles=[[f'{z}/{x%(2**z)}/{y}' for x in range(x0,x1+1)] for y in range(y0,y1+1)]
    return (lat,lon,width,u-x0*256,v-y0*256,tiles)

def build(cache,fetch):
    geo=json.loads((ROOT/'lib/locations.json').read_text())
    past=json.loads((ROOT/'data/geography.json').read_text())['dem']['files']
    manifest=ROOT/'data/mesh-sources.json'
    recorded=json.loads(manifest.read_text())['sha256'] if manifest.exists() else {}
    regions={k:region(k,v) for k,v in geo.items()}
    keys=sorted({key for *_,tiles in regions.values() for row in tiles for key in row})
    def locate(key):
        z,x,y=key.split('/')
        if z=='9' and (x+'-'+y) in past:return cache/'dem'/(x+'-'+y+'.png')
        return cache/'mesh'/('-'.join((z,x,y))+'.png')
    (cache/'mesh').mkdir(parents=True,exist_ok=True)
    (cache/'dem').mkdir(parents=True,exist_ok=True)
    def grab(key):
        file=locate(key)
        if not file.exists() and fetch:
            tmp=file.with_suffix('.part')
            r=subprocess.run(['curl','-fsSL','--max-time','35','--retry','2','--retry-delay','2',
                              URL.format(**dict(zip(('z','x','y'),key.split('/')))),'-o',str(tmp)])
            if r.returncode:return None
            with Image.open(tmp) as check:
                if check.size!=(256,256):raise ValueError(key)
                check.verify()
            if key in recorded and hashlib.sha256(tmp.read_bytes()).hexdigest()!=recorded[key]:
                raise ValueError(f'Updated tile requires review: {key}')
            tmp.replace(file)
        if not file.exists():return None
        digest=hashlib.sha256(file.read_bytes()).hexdigest()
        if file.parent.name=='dem' and digest!=past[file.stem]:raise ValueError(key)
        if key in recorded and digest!=recorded[key]:raise ValueError(key)
        return digest
    print(len(keys),'tiles,',sum(not locate(k).exists() for k in keys),'missing',flush=True)
    with ThreadPoolExecutor(5) as pool:
        checks=dict(zip(keys,pool.map(grab,keys)))
    missing=[key for key,v in checks.items() if not v]
    if missing:raise SystemExit('Missing tiles '+str(missing))
    @lru_cache(28)
    def read(key):
        with Image.open(locate(key)) as file:a=np.asarray(file,dtype=float)
        return a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
    out=ROOT/'mesh'
    out.mkdir(exist_ok=True)
    index={}
    for slug,(lat,lon,width,u,v,tiles) in regions.items():
        src=np.block([[read(key) for key in row] for row in tiles])
        x=u.astype(int)
        y=v.astype(int)
        a=u-x
        b=(v-y)[:,None]
        h=((1-a)*src[y,:][:,x]+a*src[y,:][:,x+1])*(1-b)+((1-a)*src[y+1,:][:,x]+a*src[y+1,:][:,x+1])*b
        h=np.rint(h).astype('<i2')
        if not (-11500<=h.min()<=h.max()<=9000):raise ValueError(slug)
        # Zigzag-free horizontal delta coding, signed little-endian 16 bit.
        delta=np.diff(h,axis=1,prepend=np.zeros((N,1),dtype='<i2')).astype('<i2')
        blob=zlib.compress(delta.tobytes(),9)
        data={'n':N,'km':width,'lat':lat,'lon':lon,'low':int(h.min()),'high':int(h.max()),
              'samples':base64.b64encode(blob).decode('ascii')}
        target=out/(slug+'.json')
        target.write_text(json.dumps(data,separators=(',',':'))+'\n')
        index[slug]=[k for row in tiles for k in row]
        if h.max()<=15:print(slug,int(h.min()),int(h.max()),flush=True)
    info={'source':'Mapzen Terrarium','url':URL,'compiled':str(datetime.date.today()),'sha256':checks,'windows':index}
    manifest.write_text(json.dumps(info,separators=(',',':'))+'\n')
    print(len(index),'meshes',sum(p.stat().st_size for p in out.glob('*.json')),'bytes')
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('cache',type=Path)
    parser.add_argument('--fetch',action='store_true')
    args=parser.parse_args()
    cache=args.cache.resolve()
    if cache.is_relative_to(Path.cwd()):parser.error('Keep inputs outside repository')
    build(cache,args.fetch)
