"""Generate the private preview's derived indexes from the repository root.
Requires geonamescache 3.0.2, bs4, numpy, Pillow. Supply the Natural Earth
50m Admin-0 countries GeoJSON as first argument. No runtime dependency.
"""
import json, re, sys, unicodedata
from pathlib import Path
from bs4 import BeautifulSoup
from geonamescache import GeonamesCache
import numpy as np
from PIL import Image, ImageDraw

def read(path):
    return json.loads(Path(path).read_text())

def save(stem, data):
    Path(f'world/lib/{stem}.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',',':'))+'\n')

def key(name):
    return re.sub('[^a-z]','',unicodedata.normalize('NFKD',name.lower()))

codes={slug:v['iso2'] for slug,v in read('data/map/geo-by-slug2.json').items()}
# WiggMap's slug "guyana" describes Guyana. Never attach it to French Guiana.
codes.update(guyana='GY', russia='RU', israel='IL', turkey='TR', niger='NE',
             somalia='SO', chad='TD', sudan='SD', palestine='PS')
codes['central-african-republic']='CF'
countries=[s for s in read('data/countries.json') if s!='santo-domingo']
by_iso={codes[s]:s for s in countries}
assert len(by_iso)==len(countries)
atlas={}
# Each texel stores a catalog index. Zero = sea, 255 = other land.
raster=Image.new('L',(4096,2048))
pen=ImageDraw.Draw(raster)
for feature in read(sys.argv[1])['features']:
    props=feature['properties']
    iso=props['ISO_A2_EH']
    slug=by_iso.get(iso)
    if slug and slug not in atlas:
        atlas[slug]=dict(iso=iso,lat=round(props['LABEL_Y'],4),lon=round(props['LABEL_X'],4),
                         value=countries.index(slug)+1)
    g=feature['geometry']
    for poly in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates']):
        pen.polygon([((x+180)*4096/360,(90-y)*2048/180) for x,y in poly[0]],
                    fill=atlas[slug]['value'] if slug else 255)
assert set(atlas)==set(countries),set(countries)-set(atlas)
# Run-length encoding (value + u16 LE). No image profile/gamma conversion.
ids=np.asarray(raster).flatten()
offsets=np.r_[0,np.flatnonzero(np.diff(ids))+1,len(ids)]
stream=bytearray()
for start,end in zip(offsets,offsets[1:]):
    while start<end:
        count=min(65535,int(end-start))
        stream.append(ids[start])
        stream.extend(count.to_bytes(2,'little'))
        start+=count
Path('world/lib/land.rle').write_bytes(stream)

cities={}
for row in GeonamesCache(min_city_population=1000).get_cities().values():
    i=row['countrycode'],key(row['name'])
    if row['population']>cities.get(i,{}).get('population',-1): cities[i]=row
aliases={'Heraklion':'Irákleion','Cologne':'Köln','New York':'New York City',
         'Bariloche':'San Carlos de Bariloche','Bali':'Denpasar','Salvador de Bahia':'Salvador'}
def location(name,slug):
    row=cities[codes[slug],key(aliases.get(name,name))]
    return dict(lat=row['latitude'],lon=row['longitude'],zone=row['timezone'],parent=slug)

atlas['santo-domingo']=location('Santo Domingo','dominican-republic')
catalog=read('atlas/cities.json')
for lang,group in catalog.items():
    derived={}
    for country,rows in group.items():
        for i,(name,url) in enumerate(rows):
            en,en_url=catalog['en'][country][i]
            assert en_url[:-7]==url[:-7], (url,en_url)
            slug=re.sub('[^a-z]+','-',unicodedata.normalize('NFKD',en.lower()).encode('ascii','ignore').decode()).strip('-')
            assert slug not in countries and slug not in derived
            atlas[slug]=location(en,country)
            page=BeautifulSoup(Path(url[1:]).read_text(),'html.parser')
            img=re.search(r'assetscity/([^\./]+)\.',str(page))[1]
            assert Path('assetscity',img+'.webp').exists()
            city=page.find(id='city-data')
            record=json.loads(city.string) if city else {}
            derived[slug]=dict(name=name,guide=url,photo='/assetscity/'+img+'.webp',
                               lead=page.select_one('p.lead').get_text(' ',strip=True),
                               updated=record.get('updated'),fields=record.get('data',{}))
    assert len(derived)==76
    save('cities-'+lang,derived)
save('locations',atlas)
