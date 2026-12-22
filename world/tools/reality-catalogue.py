"""Compile the offline selector and labelled crops from explicit, local studies only.
No downloads. --covers uses our browser lens on localhost (Pillow not needed).
"""
import argparse
import base64
import collections
import importlib.util
import json
import math
import os
from pathlib import Path
import shutil
import time

here = Path(__file__).parent
world = here.parent
module = importlib.util.spec_from_file_location('builder', here/'reality-build.py')
builder = importlib.util.module_from_spec(module)
module.loader.exec_module(builder)
require = builder.require
read = lambda file: json.loads(file.read_text())
langs = ('fr','en','es')
index_file = world/'lib/reality-index.js'
refs = world/'references'


def district(key,config,nodes,directions,forks):
    slug=config['district']
    require(slug.isascii() and all(s.isalnum() for s in slug.split('-')), 'Invalid district')
    guide=read(refs/'streets'/f'{key}.json')
    places=read(refs/f'{slug}.json')
    for item in (guide['geocoder'],guide['osm']):
        builder.credit_link(item['url'])
        require(builder.text(item['source']), 'Missing attribution')
    require(all(builder.text(guide['call'][l]) for l in langs), 'Missing departure translation')
    streets=[]
    for name,ranges in guide['streets']:
        require(builder.text(name), 'Street without a name')
        for a,b in ranges:
            require(0<=a<=b<len(nodes), 'Street range outside the walk')
            streets.extend(range(a,b+1))
    require(sorted(streets)==list(range(len(nodes))), 'Missing or overlapping street')
    require(all(j in directions and builder.text(label) for j,label in guide['signs'].items()),'Invalid sign')
    require(all(j in guide['signs'] for j in directions if int(j.split('-')[0]) in forks),
            'Missing junction sign')
    stops=guide['highlights']
    require(guide['departure'] in forks and all(0<=i<len(nodes) for i in stops), 'Invalid landmark')
    require(all(str(i) in guide['labels'] for i in stops+forks), 'Missing name')
    require(len(places)==len(guide['anchors'])==len({n['id'] for n in places}), 'Unmatched stories')
    assigned=set()
    # Compact public gazetteer. No photo derivatives or user positions here.
    landmarks=dict(guide['labels'])
    for item in places:
        i,name=guide['anchors'][item['id']]
        require(0<=i<len(nodes) and i not in assigned and builder.text(name), 'Invalid anchor')
        assigned.add(i)
        landmarks[str(i)]=name
        builder.timestamp(item['checked'])
        builder.credit_link(item['url'])
        require(builder.text(item['source']) and item['kind'] in ('culture','daily','transit'), 'Check source')
        require(all(builder.text(item[k][lang]) for k in ('title','text','caption') for lang in langs),
                'Check translations')
        if 'reference' in item:
            require(len(item['reference'])==2 and all(builder.text(name) and type(price) is int and price>0
                    for name,price in item['reference']), 'Expected two reference rents in cents per square metre')
            require(all(builder.text(item['scenario'][l]) for l in langs), 'Missing scenario')
        lat,lon=item['lat'],item['lon']
        require(abs(lat)<85 and abs(lon)<=180, 'Invalid address')
        dist=111195*math.hypot(nodes[i]['lat']-lat,(nodes[i]['lon']-lon)*math.cos(math.radians(lat)))
        require(1<dist<100,'Check proximity and photographic anchor')
    for theme in guide.get('themes', []):
        pins=theme['stops']
        require(1<=len(pins)<=3 and len(set(pins))==len(pins) and set(pins)<=set(guide['anchors'])
                and all(builder.text(theme[l]) for l in langs), 'Invalid guided walk')
    return dict(landmarks=landmarks,roads=guide['streets'])


def register():
    records = read(refs/'reality-tracks.json')
    names = {l:read(world/f'data/places-{l}.json') for l in langs}
    geo = read(world/'lib/locations.json')
    notes = read(refs/'reality.json')
    all_stops = {}
    for key, config in records.items():
        require(key.isascii() and all(x.isalnum() for x in key.split('-')), 'Invalid track name')
        city = config.get('city',key)
        require(city in records and geo[city].get('parent'), 'Missing principal city')
        require(config['vehicle'] in ('foot','taxi','car','bike','unknown'), 'Check capture mode')
        require(not config.get('cinema') or config['cinema'].startswith('./'), 'Only local scenes')
        folder=builder.ROOT/key
        data=read(folder/'data.json')
        nodes=builder.validate(data,key)
        first=nodes[data['start']]
        edges=data['edges']
        directions={f'{a}-{b}' for i,j in edges for a,b in [(i,j),(j,i)]}
        require(all(k in directions and 0<=v<360 for k,v in config.get('bearings',{}).items()), 'Invalid reviewed bearing')
        degree=collections.Counter(i for pair in edges for i in pair)
        forks=sorted(i for i,d in degree.items() if d>2)
        require(len(nodes)>1, 'Isolated image')
        if config.get('district'):config.update(district(key,config,nodes,directions,forks))
        inv=read(folder/'inventory.json')
        require(inv['spec']==builder.digest(folder/'data.json'), 'Rebuild inventory')
        book=notes.get(key) or read(refs/'tracks'/f'{key}.json')
        require(len({n['kind'] for n in book})==len(book)==3 and len({n['stop'] for n in book})==3 and any(n.get('clue') for n in book), 'Check editorial stops')
        for n in book:
            require(n['kind'] in ('culture','daily','transit') and 0<=n['stop']<len(nodes),'Invalid note')
            builder.credit_link(n['url'])
            builder.timestamp(n['checked'])
            require(builder.text(n['source']), 'Anonymous source')
            fields=['title','text','caption']
            if 'clue' in n:
                require(n['stop']==n['index'] and 0<=n['heading']<360 and abs(n['pitch'])<=78, 'Check clue')
                fields.append('clue')
            require(all(builder.text(n[k][l]) for k in fields for l in langs), 'Missing translation')
        record = dict(config, city=city, country=geo[city]['parent'], area=data['area'],
            count=len(nodes), start=data['start'], forks=forks, loop=len(edges)>=len(nodes), credit=first['credit'],
            source=first['source'],date=first['date'][:10],local=key not in notes,
            yaw=config.get('yaw',data['facing']), **{l:names[l][city]['name'] for l in langs})
        if builder.installed(folder):
            require(set(inv['images'])=={n['file'] for n in nodes}, 'Inventory has missing photos')
            for name,entry in inv['images'].items():
                require(builder.digest(folder/name)==entry['sha'] and builder.digest(folder/'lite'/name)==entry['low'],
                        'Missing or corrupt photograph in '+key)
        else:
            record['withheld']=True
        if 'panoramax.openstreetmap.fr/' in first['image']:
            record['metadata']='https://panoramax.openstreetmap.fr/api/pages/end-user-license-agreement/fr'
        all_stops[key]=record
    return all_stops


def covers(records):
    # The same projection and camera as the viewer, in a small fixed frame.
    from playwright.sync_api import sync_playwright
    base=f"http://127.0.0.1:{os.getenv('WIGG_PORT','3000')}/world/"
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--disable-webgl'])
        p=browser.new_page(viewport=dict(width=440,height=248))
        p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
        p.route(base+'cover-frame.html',lambda r:r.fulfill(content_type='text/html',body='<body></body>'))
        p.goto(base+'cover-frame.html')
        for key,record in records.items():
            raw=p.evaluate("""async ([base,key,pose])=>{
                const {lens}=await import(base+'lib/reality-lens.js')
                const path=base+'media/reality/'+key+'/'
                const spec=await (await fetch(path+'data.json')).json()
                const xml='http://www.w3.org/1999/xhtml'
                const host=document.createElementNS(xml,'div')
                document.documentElement.append(host)
                Object.defineProperties(host,{clientWidth:{value:440},clientHeight:{value:248}})
                const img=new Image()
                const node=spec.nodes[spec.start]
                img.src=path+node.file
                await img.decode()
                const view=lens(host,true)
                view.load(img,node)
                view.draw({...pose,fov:60})
                const result=host.firstElementChild.toDataURL('image/webp',.84)
                host.remove()
                return result
            }""",[base,key,record])
            require(raw.startswith('data:image/webp;base64,'),'Bad cover')
            (builder.ROOT/key/'cover.webp').write_bytes(base64.b64decode(raw.split(',')[1]))
        browser.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--build',action='store_true')
    parser.add_argument('--covers',action='store_true')
    parser.add_argument('--require-all',action='store_true',help='Reject metadata-only studies')
    parser.add_argument('--public',action='store_true',help='Fail closed on any unreviewed photographic asset. Never deploys.')
    args=parser.parse_args()
    start=time.monotonic()
    records=register()
    available={k:r for k,r in records.items() if not r.get('withheld')}
    require(not args.require_all or len(available)==len(records),'Some photographs are withheld')
    require(all(r['city'] in available for r in available.values()),'Missing main walk')
    if args.public:
        pending=[]
        for folder in builder.ROOT.iterdir():
            if not folder.is_dir() or not builder.installed(folder):continue
            inv=read(folder/'inventory.json')
            assets={p.relative_to(folder).as_posix():builder.digest(p) for p in folder.rglob('*.webp')}
            if (folder.name not in available or inv.get('publication')!='approved' or
                not inv.get('reviewedBy') or not inv.get('reviewedOn') or inv.get('approvedFiles')!=assets):
                pending.append(folder.name)
        if pending:parser.error('Publication blocked · '+', '.join(sorted(pending)))
        require(not args.build and not args.covers,'Keep public checks read-only')
    if args.covers:covers(available)
    for k,r in available.items():
        cover=builder.ROOT/k/'cover.webp'
        r['cover']=builder.digest(cover)[:12]
    body='// Generated by world/tools/reality-catalogue.py. No external image requests.\nexport const catalogue='+json.dumps(records,ensure_ascii=False,indent=2)+'\n'
    body+='export const tracks=Object.fromEntries(Object.entries(catalogue).filter(([,r])=>!r.withheld))\n'
    if args.build:index_file.write_text(body)
    else:require(index_file.read_text()==body,'Stale Reality index')
    print(len(available),'installed of',len(records),'walks,',sum(r['count'] for r in available.values()),'views,',
          sum(len(r['forks']) for r in available.values()),'junctions,',round(time.monotonic()-start,3),'s')
