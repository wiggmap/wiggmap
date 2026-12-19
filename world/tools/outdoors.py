"""Lifestyle signals derived from NE 1:10m coastlines and local transects."""
import json,sys,math
from pathlib import Path
import shapely as sh
from shapely.affinity import scale
from shapely.geometry import shape

# https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_coastline.geojson
src=json.loads((Path(sys.argv[1])/'coastline').read_text())
coast=sh.STRtree([shape(f['geometry']) for f in src['features']])
out={}
for key,point in json.loads(Path('world/lib/locations.json').read_text()).items():
    if not point.get('parent'):continue
    pt=sh.Point(point['lon'],point['lat'])
    cos=math.cos(math.radians(pt.y))
    # Only report distances up to 50 km from catalog coordinates.
    region=sh.box(pt.x-.5/cos,pt.y-.5,pt.x+.5/cos,pt.y+.5)
    dist=min((pt.distance(scale(coast.geometries[i],xfact=cos,origin=pt))*111.195 for i in coast.query(region)),default=1000)
    z=json.loads(Path('world/terrain',key+'.json').read_text()).get('height')
    out[key]={'sea':round(dist,1) if dist<=50 else 51,'relief':max(z)-min(z) if z else None}
Path('world/data/outdoors.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
