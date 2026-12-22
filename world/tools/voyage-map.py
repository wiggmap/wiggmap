"""Orthographic detail shared with the existing globe. Usage: python3 world/tools/voyage-map.py /path/to/Blue_Marble_2002.png"""
import json,sys,tempfile,subprocess
from pathlib import Path
from math import floor,ceil
root=Path(__file__).resolve().parents[1]
src=Path(sys.argv[1]).resolve()
if json.loads(subprocess.check_output(['gdalinfo','-json',str(src)]))['size']!=[43200,21600]:
    raise ValueError('Expected the 43200 × 21600 NASA Blue Marble mosaic')
(root/'media/voyages').mkdir(exist_ok=True)
places=json.loads((root/'lib/locations.json').read_text())
def command(*args):
    subprocess.run([str(x) for x in args],check=True)
with tempfile.TemporaryDirectory() as td:
    for city in ('kyoto','bangkok','lisbon'):
        lat,lon=places[city]['lat'],places[city]['lon']
        x,y=(lon+180)*120,(90-lat)*120
        x1,x2=floor(x-4800),ceil(x+4800)
        y1,y2=floor(y-3200),ceil(y+3200)
        # One sequential read of the input PNG for each crop. GDAL samples
        # on a sphere with the same radius as world/lib/planet.js.
        tile=Path(td)/(city+'.tif')
        command('gdal_translate','-q','-srcwin',x1,y1,x2-x1,y2-y1,'-a_ullr',
                x1/120-180,90-y1/120,x2/120-180,90-y2/120,'-a_srs','+proj=longlat +R=6371008.8',src,tile)
        command('gdalwarp','--config','GDAL_PAM_ENABLED','NO','-q','-t_srs',f'+proj=ortho +lat_0={lat} +lon_0={lon} +R=6371008.8',
                '-te',-2600000,-2600000,2600000,2600000,'-ts',1792,1792,'-of','WEBP','-co','QUALITY=84',
                '-r','bilinear',tile,root/'media/voyages'/(city+'-orbit.webp'))
        print(city,flush=True)
