"""Validate distribution files, optionally verifying the numerical inputs too."""
from pathlib import Path
import base64, json, os, struct, hashlib, zlib
from itertools import accumulate
from statistics import median

root=Path('world')
meta=json.loads((root/'data/mesh-sources.json').read_text())
geo=json.loads((root/'lib/locations.json').read_text())
assert set(geo)==set(meta['windows'])=={p.stem for p in (root/'mesh').glob('*.json')}
assert set(meta['sha256'])=={key for ids in meta['windows'].values() for key in ids}
sizes=[]
for name,place in geo.items():
    path=root/'mesh'/(name+'.json')
    sizes.append(path.stat().st_size)
    data=json.loads(path.read_text())
    assert data['n']==257 and data['km']==80
    if 'parent' in place:
        assert (place['lat'],place['lon'])==(data['lat'],data['lon'])
    heights=zlib.decompress(base64.b64decode(data['samples'],validate=True))
    assert len(heights)==2*257*257
    samples=[v for row in struct.iter_unpack('<257h',heights) for v in accumulate(row)]
    assert -11500<=min(samples)==data['low']<=data['high']==max(samples)<=9000
    assert len(meta['windows'][name])>0
    if name=='japan':
        assert max(samples[128*257:129*257])==3668 and max(samples)==3691
print(len(sizes),'meshes',sum(sizes),'bytes, median',median(sizes),'max',max(sizes))
if cache:=os.environ.get('WIGG_CACHE'):
    path=Path(cache)
    for key,expected in meta['sha256'].items():
        z,x,y=key.split('/')
        p=path/'mesh'/('-'.join([z,x,y])+'.png')
        if not p.exists() and z=='9':
            p=path/'dem'/(x+'-'+y+'.png')
        assert hashlib.sha256(p.read_bytes()).hexdigest()==expected,key
    print(len(meta['sha256']),'input SHA-256 checks OK')
