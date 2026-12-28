"""Download terrain inputs outside the web root and index the geographic release.
Call with CACHE --fetch before terrain.py. Re-run without --fetch after elevations.py."""
import argparse,hashlib,json,shutil,subprocess,zipfile
from pathlib import Path
parser=argparse.ArgumentParser()
parser.add_argument('cache',type=Path)
parser.add_argument('--fetch',action='store_true')
args=parser.parse_args()
root=args.cache.resolve()
if root.is_relative_to(Path.cwd().resolve()):parser.error('Use a cache outside the web root')
links={
 'terr':'https://naturalearth.s3.amazonaws.com/10m_raster/HYP_HR_SR_OB_DR.zip',
 **{k:'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_'+k+'.geojson'
    for k in ['rivers_lake_centerlines','roads','admin_1_states_provinces_lines','admin_0_countries','lakes','coastline','airports']}
}
def fingerprint(path):
    digest=hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda:f.read(1024*1024),b''):digest.update(chunk)
    return digest.hexdigest()
if args.fetch:
    root.mkdir(exist_ok=True,parents=True)
    for name,url in links.items():
        subprocess.run(['curl','-fsSL','--max-time','360','--retry','2',url,'-o',str(root/name)],check=True)
    raster='HYP_HR_SR_OB_DR.tif'
    with zipfile.ZipFile(root/'terr') as z,z.open(raster) as src,(root/raster).open('wb') as dest:
        shutil.copyfileobj(src,dest)
else:
    sources={k:{'url':v,'sha256':fingerprint(root/k)} for k,v in links.items()}
    files=sorted((root/'dem').glob('*.png'))
    assert files
    sources['dem']={'url':'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/9/{x}/{y}.png',
                    'files':{f.stem:fingerprint(f) for f in files}}
    sources['cities']={'url':'https://www.geonames.org/','package':'geonamescache 3.0.2','min_population':15000}
    Path('world/data/geography.json').write_text(json.dumps(sources,indent=2,sort_keys=True)+'\n')
    print(len(files),'elevation tiles')
