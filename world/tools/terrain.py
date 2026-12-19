"""Prepare offline, bounded map windows for WiggMap. Natural Earth 1:10m +
Natural Earth Hypsometric Tints with Shaded Relief and Water, and GeoNames.
Local equirectangular projection centered on each catalog marker."""
import json,sys,math
from pathlib import Path
from PIL import Image
import shapely as sh
from shapely.geometry import shape,box
from shapely.ops import transform
from shapely.affinity import affine_transform
from geonamescache import GeonamesCache

root=Path(sys.argv[1])
out=Path('world/terrain')
out.mkdir(exist_ok=True)
geo=json.loads(Path('world/lib/locations.json').read_text())
layers={}
bounds={}
areas={}
def add(key,geoms,props):
    layers[key]=(sh.STRtree(geoms),props)
for key,file in [('country','admin_0_countries'),('river','rivers_lake_centerlines'),('lake','lakes'),('road','roads'),('state','admin_1_states_provinces_lines'),('port','airports')]:
    geoms=[];props=[]
    for f in json.loads((root/file).read_text())['features']:
        p=f['properties']
        if not f.get('geometry'):continue
        a=shape(f['geometry'])
        if key=='country':
            iso=p['ISO_A2_EH']
            components=sorted(sh.get_parts(a),key=lambda poly:-poly.area)
            if areas.get(iso,0)<components[0].area:
                bounds[iso]=components[0].bounds
                areas[iso]=components[0].area
        for g in sh.get_parts(a):
            if key in ('country','lake') and not g.is_valid:g=g.buffer(0)
            geoms.append(g)
            props.append(p.get('ISO_A2_EH') if key=='country' else (p.get('iata_code') if key=='port' else p.get('scalerank') or 0))
    add(key,geoms,props)
cities=list(GeonamesCache(min_city_population=15000).get_cities().values())
add('city',[sh.Point(c['longitude'],c['latitude']) for c in cities],cities)
Image.MAX_IMAGE_PIXELS=250000000
img=Image.open(root/'HYP_HR_SR_OB_DR.tif')
img.load()
for slug,p in geo.items():
    lat,lon=p['lat'],p['lon']
    aspect=math.cos(math.radians(lat))
    city='parent' in p
    if city:width=80
    else:
        x0,y0,x1,y1=bounds[p['iso']]
        width=max(100,min(6800,max((x1-x0)*aspect,y1-y0)*135))
    scale=1000*111.195/width
    xscale=scale*aspect
    dx=500/xscale
    dy=500/scale
    area=box(lon-dx,lat-dy,lon+dx,lat+dy)
    # This map window is intentionally finite. The globe handles long-range travel.
    transform_local=[xscale,0,0,-scale,500-lon*xscale,500+lat*scale]
    data={'km':round(width)}
    for key,(tree,props) in layers.items():
        lines={}
        labels=[]
        for i in sorted(tree.query(area)):
            tag=props[i]
            if key=='road' and (width>1100 or (tag>6 and width>650)):continue
            if key=='river' and tag>5 and width>1500:continue
            geom=tree.geometries[i]
            if key in ['city','port']:
                if key=='port' and (not tag or tag=='-99' or width>1100):continue
                g=affine_transform(geom,transform_local)
                labels.append([round(g.x),round(g.y),tag if key=='port' else tag['name'],0 if key=='port' else tag['population']])
                continue
            if key=='country' and tag==p.get('iso'):group='land'
            else:group=key
            clipped=geom.intersection(area)
            if clipped.is_empty:continue
            local=affine_transform(clipped,transform_local).simplify(.46,preserve_topology=False)
            def path(shape):
                if shape.geom_type in ['MultiPolygon','GeometryCollection','MultiLineString']:
                    for part in shape.geoms:path(part)
                elif shape.geom_type=='Polygon':
                    if shape.area<.6:return
                    path(shape.exterior)
                    for hole in shape.interiors:path(hole)
                elif shape.geom_type in ['LinearRing','LineString']:
                    pts=list(dict.fromkeys((round(x,1),round(y,1)) for x,y,*_ in shape.coords))
                    if len(pts)<2:return
                    lines.setdefault(group,[]).append('M'+' '.join('%g,%g'%pt for pt in pts)+('Z' if shape.is_ring else ''))
            path(local)
        if key in ['city','port']:data[key]=[row[:3] for row in sorted(labels,key=lambda q:-q[3])[:80]]
        for k,r in lines.items():data[k]=''.join(r)
    (out/(slug+'.json')).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
    if not city and width>220:
        x=(lon+180)*60;y=(90-lat)*60
        size=min(1024,round(120*dx))
        region=(x-60*dx,y-60*dy,x+60*dx,y+60*dy)
        thumb=img.transform((size,size),Image.Transform.EXTENT,region,Image.Resampling.BICUBIC)
        thumb.save(out/(slug+'.webp'),quality=80)
print('maps',len(geo))
