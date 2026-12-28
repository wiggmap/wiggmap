"""Prepare Reality studies. Read-only unless --build, --map or --discover.
Requires Python 3.11+, Pillow, curl. No registrations, uploads or API keys.
"""
import argparse
from datetime import datetime
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess
import time
from urllib.parse import urlencode, urlsplit

from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / 'media/reality'
AGENT = 'WiggMap-Reality/0.1 (https://github.com/wiggmap/wiggmap)'
OSM = 'https://overpass.openstreetmap.fr/api/interpreter'
PM = 'https://api.panoramax.xyz/api/search'


def download(url, **args):
    cmd = ['curl','-q','-fsSL','--max-time','60','--max-filesize','16000000',
           '--proto','=https','--proto-redir','=https','--compressed','-A', AGENT,
           url + '?' + urlencode(args)]
    return json.loads(subprocess.check_output(cmd))


def discover(lon,lat,radius):
    # A bounded STAC search for reviewers. A search result is never a rights grant.
    if not (-179<lon<179 and -83<lat<83 and 10<=radius<=5000):
        raise ValueError('Provide a district centre and a radius from 10 to 5000 m')
    y=radius/111195
    x=y/math.cos(math.radians(lat))
    box=','.join(f'{v:.6f}' for v in [lon-x,lat-y,lon+x,lat+y])
    data=download(PM,bbox=box,limit=100,filter='field_of_view=360')
    groups={}
    for f in data['features']:
        p=f['properties']
        url=next((v['href'] for v in f['links'] if v['rel']=='self'),None)
        groups.setdefault(f['collection'],[]).append({
            'position':f['geometry']['coordinates'][:2],'source':url,'date':p['datetime'],
            'author':p.get('geovisio:producer'),'license':p.get('license'),
            'heading':p.get('view:azimuth'),'rank':p.get('geovisio:rank_in_collection')})
    for seq in groups.values():
        seq.sort(key=lambda i:i['rank'] or 0)
    print(json.dumps(dict(bbox=box,reviewRequired=True,firstPageOnly=True,groups=groups),ensure_ascii=False,indent=2))


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write(path,data):
    temp=path.with_suffix('.tmp')
    temp.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
    temp.replace(path)


def map_data(nodes,path):
    # This layer stays separate from photography and user preferences.
    lats=[p['lat'] for p in nodes]
    lons=[p['lon'] for p in nodes]
    mid=sum(lats)/len(lats)
    dy=.0015
    dx=dy/math.cos(math.radians(mid))
    box=min(lats)-dy,min(lons)-dx,max(lats)+dy,max(lons)+dx
    if box[2]-box[0]>.014 or box[3]-box[1]>.018:
        raise ValueError('Split large areas into neighbourhoods first')
    bbox=','.join(f'{v:.6f}' for v in box)
    query=f'[out:json][timeout:25];(way[highway]({bbox});way[building]({bbox});way[natural=water]({bbox});way[leisure=park]({bbox}););out geom;'
    raw=download(OSM,data=query)
    lines=[]
    for feature in raw['elements']:
        tags=feature.get('tags',{})
        road=tags.get('highway')
        kind=('building' if tags.get('building') else 'water' if tags.get('natural')=='water'
            else 'park' if tags.get('leisure')=='park' else 'foot' if road in ('footway','path','pedestrian','steps','cycleway')
            else 'avenue' if road in ('primary','secondary','trunk') else 'street')
        coords=[(round(z['lon'],6),round(z['lat'],6)) for z in feature.get('geometry',[]) if z]
        if len(coords)<2:
            continue
        name=tags.get('name', '') if road else ''
        lines.append([kind,coords,name,feature['id']])
    if not any(row[0] in ('foot','street','avenue') for row in lines):
        raise ValueError('No street geometry. Do not substitute invented roads.')
    write(path,dict(credit='© OpenStreetMap contributors',license='ODbL-1.0',
                    source='https://www.openstreetmap.org/copyright',api=OSM,query=query,
                    date=raw['osm3s']['timestamp_osm_base'],lines=lines))


def require(ok,reason):
    if not ok:
        raise ValueError(reason)


def number(x):
    return type(x) in (float,int) and math.isfinite(x)


def text(x):
    return isinstance(x,str) and bool(x.strip())


def credit_link(value):
    require(text(value) and not re.search(r'[\s\\\x00-\x1f]',value),'Missing or invalid credit link')
    url=urlsplit(value)
    require(url.scheme=='https' and url.hostname and url.username is None,'Invalid credit link')


def timestamp(value):
    require(text(value) and re.match(r'^\d{4}-\d{2}-\d{2}(T|$)',value),'Missing or invalid date')
    datetime.fromisoformat(value)


def validate(spec,city):
    require(spec.get('id')==city and re.fullmatch('[a-z][a-z-]+',city),'Invalid ID')
    nodes=spec.get('nodes')
    require(isinstance(nodes,list) and 1<=len(nodes)<=120 and text(spec.get('area')),'Bad study')
    require(type(spec.get('start')) is int and 0<=spec['start']<len(nodes)
            and number(spec.get('facing')) and 0<=spec['facing']<360,'Bad entry')
    files,images=set(),set()
    for p in nodes:
        file=p.get('file')
        require(text(file) and re.fullmatch(r'[a-z0-9-]+\.webp',file) and file not in files,'Missing or repeated file')
        files.add(file)
        require(p.get('projection','equirectangular') in ('equirectangular','sphere'),'Not a full sphere')
        for k in ('lat','lon','heading','pitch','roll','forward','backward'):
            value=p.get(k) if k in ('lat','lon','heading') else p.get(k,0)
            require(number(value),f'Bad {k}')
            if k in ('heading','forward','backward'):
                require(0<=value<360,f'Bad {k}')
        require(abs(p['lat'])<85 and abs(p['lon'])<=180,'Invalid coordinates')
        require(abs(p.get('pitch',0))<=90 and abs(p.get('roll',0))<=180,'Invalid tilt')
        timestamp(p.get('date'))
        require(text(p.get('provider')) and text(p.get('credit')) and p.get('license')=='CC-BY-SA-4.0','Manual rights review required')
        require(text(p.get('licenseUrl')) and re.fullmatch(r'https://creativecommons.org/licenses/by-sa/4\.0/?',p['licenseUrl']),'Licence mismatch')
        for k in ('source','image','licenseUrl','original'):
            if k=='original' and k not in p:continue
            credit_link(p.get(k))
        require(p['image'] not in images,'Duplicate image URL')
        images.add(p['image'])
    seen=set()
    require(isinstance(spec.get('edges'),list),'Missing links')
    linked=[set() for _ in nodes]
    for a,b in spec['edges']:
        require(type(a)==type(b)==int and 0<=a<len(nodes) and 0<=b<len(nodes) and a!=b,'Bad edge')
        key=tuple(sorted((a,b)))
        require(key not in seen,'Duplicate edge')
        seen.add(key)
        p,q=nodes[a],nodes[b]
        # Match the runtime offset including the date line and mean latitude.
        lon=(p['lon']-q['lon']+180)%360-180
        d=111195*math.hypot(p['lat']-q['lat'],lon*math.cos(math.radians((p['lat']+q['lat'])/2)))
        require(.25<d<=40,f'Check gap {key}: {d:.1f} m. Keep distant views separate.')
        linked[a].add(b)
        linked[b].add(a)
    reached=set()
    queue=[spec['start']]
    while queue:
        i=queue.pop()
        if i not in reached:
            reached.add(i)
            queue.extend(linked[i]-reached)
    require(len(reached)==len(nodes),'Unreachable view. Split disconnected surveys.')
    return nodes


def validate_map(layer):
    require(layer.get('license')=='ODbL-1.0' and layer.get('credit')=='© OpenStreetMap contributors'
            and layer.get('source')=='https://www.openstreetmap.org/copyright','Missing OSM attribution')
    timestamp(layer.get('date'))
    credit_link(layer.get('api'))
    lines=layer.get('lines')
    require(isinstance(lines,list) and lines and text(layer.get('query')),'Missing OSM data')
    roads=False
    for kind,coords,name,ref in lines:
        require(kind in ('building','street','avenue','foot','park','water')
                and isinstance(name,str) and type(ref) is int and len(coords)>=2,'Bad OSM feature')
        for lon,lat in coords:
            require(number(lon) and number(lat) and abs(lon)<=180 and abs(lat)<=90,'Bad OSM point')
        roads|=kind in ('street','avenue','foot')
    require(roads,'No street geometry')


def installed(path):
    # A study may have a reviewed graph before any photos are distributable.
    # A partial directory must never silently disappear from the catalogue.
    if any(path.rglob('*.webp')):return True
    require((path/'inventory.json').exists(), 'No inventory for '+path.name)
    inv=json.loads((path/'inventory.json').read_text())
    require(inv.get('publication')=='blocked' and inv.get('images') and
            inv['spec']==digest(path/'data.json') and inv['map']==digest(path/'map.json'),
            'Missing or stale study '+path.name)
    require(path.name not in json.loads((ROOT.parents[1]/'references/reality.json').read_text()),
            'Missing base study '+path.name)
    return False


def build(path,config):
    start=time.monotonic()
    spec=json.loads((path/'data.json').read_text())
    nodes=validate(spec,path.name)
    mp=path/'map.json'
    if config.map:map_data(nodes,mp)
    layer=json.loads(mp.read_text())
    validate_map(layer)
    index=path/'inventory.json'
    old=json.loads(index.read_text()) if index.exists() else {}
    saved={}
    for p in nodes:
        file=path/p['file']
        small=path/'lite'/p['file']
        sha=digest(file)
        with Image.open(file) as im:
            require(im.format=='WEBP' and im.width==im.height*2 and 2048<=im.width<=6144,'Not a full sphere')
            require(not im.getexif(),'Remove EXIF before staging')
            previous=old.get('images',{}).get(file.name,{})
            if config.build and (not small.exists() or previous.get('sha')!=sha or previous.get('low')!=digest(small)):
                small.parent.mkdir(exist_ok=True)
                temp=small.with_suffix('.tmp')
                im.resize((2048,1024),Image.Resampling.LANCZOS).save(temp,format='WEBP',quality=84,method=4)
                temp.replace(small)
            with Image.open(small) as low:
                require(low.format=='WEBP' and low.size==(2048,1024) and not low.getexif(),'Light tier mismatch')
                low.load()
            saved[file.name]=dict(sha=sha,low=digest(small),width=im.width,
                bytes=file.stat().st_size,lite=small.stat().st_size)
    require(len({x['sha'] for x in saved.values()})==len(nodes),'Duplicate panorama')
    current=dict(images=saved,map=digest(mp),spec=digest(path/'data.json'),publication='blocked')
    if config.build:write(index,current)
    else:require(old==current,'Stale inventory')
    print(path.name,len(nodes),'spheres',len(spec['edges']),'links',len(layer['lines']),'OSM features',
          sum(r['bytes'] for r in saved.values()),sum(r['lite'] for r in saved.values()),'bytes',
          round(time.monotonic()-start,2),'seconds',flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--discover',nargs=3,type=float,metavar=('LON','LAT','METRES'))
    parser.add_argument('--map',action='store_true',help='Fetch one small OSM extract per district')
    parser.add_argument('--build',action='store_true')
    parser.add_argument('cities',nargs='*')
    args=parser.parse_args()
    if args.discover:discover(*args.discover)
    else:
        for city in args.cities or sorted(p.parent.name for p in ROOT.glob('*/data.json')):
            require(re.fullmatch('[a-z][a-z-]+',city),'Invalid ID')
            folder=ROOT/city
            if not args.build and not args.map and not installed(folder):
                validate(json.loads((folder/'data.json').read_text()),city)
                validate_map(json.loads((folder/'map.json').read_text()))
                print(city,'· manifest only, photos withheld')
                continue
            build(folder,args)
