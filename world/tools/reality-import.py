"""Prepare a private offline review package. Never downloads or publishes.

Pass an ordered manifest of cleared equirectangular images and optional explicit
edges. Omitting edges proposes links only within the same survey, in input order.
Each raw local file uses its output stem and .jpg or .webp. Preserve source URLs
and credits in the manifest even though the derived images contain no EXIF.
"""
import argparse
from copy import deepcopy
from importlib.util import module_from_spec, spec_from_file_location
import json
from pathlib import Path
import tempfile
from time import monotonic

from PIL import Image

module=spec_from_file_location("builder",Path(__file__).with_name("reality-build.py"))
builder=module_from_spec(module)
module.loader.exec_module(builder)
require=builder.require


def propose(manifest):
    spec=deepcopy(manifest)
    nodes=spec['nodes']
    if 'edges' not in spec:
        require(nodes and nodes[0].get('sequence'),'Provide a sequence or manually reviewed links')
        # Consecutive input must have a common date, author and source survey.
        # Do not silently link nearby images on another street or floor.
        survey=lambda p:(p.get('sequence'),p.get('provider'),p.get('credit'),p['date'][:10])
        require(all(survey(p)==survey(nodes[0]) for p in nodes),'Split surveys or review links manually')
        spec['edges']=[[i,i+1] for i in range(len(nodes)-1)]
    builder.validate(spec,spec['id'])
    return spec


def stage(manifest,raw,out):
    start=monotonic()
    spec=propose(manifest)
    require(not out.exists(),'Use a new private destination')
    require(not out.resolve().is_relative_to(builder.ROOT.parents[1]),'Keep drafts outside the public world directory')
    require(out.parent.is_dir(),'Missing parent directory')
    total=0
    with tempfile.TemporaryDirectory(dir=out.parent) as temp:
        dest=Path(temp)/spec['id']
        dest.mkdir()
        sources=set()
        for p in spec['nodes']:
            file=dest/p['file']
            candidates=[raw/(file.stem+ext) for ext in ('.jpg','.webp')]
            valid=[f for f in candidates if f.is_file() and not f.is_symlink()]
            require(len(valid)==1,'Expected one original for '+file.stem)
            src=valid[0]
            sha=builder.digest(src)
            require(sha not in sources,'Duplicate original')
            sources.add(sha)
            for key in ('sourceSha256','originalSha256'):
                require(key not in p or sha==p[key],'Source digest changed for '+file.name)
            p['originalSha256']=sha
            with Image.open(src) as im:
                require(im.format in ('JPEG','WEBP') and not getattr(im,'is_animated',False),'Static photos only')
                require(2048<=im.width<=12000 and im.width==im.height*2,'Check spherical projection')
                require(im.getexif().get(274,1)==1,'Review EXIF rotation')
                width=min(4096,im.width)
                frame=im.convert('RGB')
                if width<im.width:
                    frame=frame.resize((width,width//2),Image.Resampling.LANCZOS)
                frame.info.clear()
                frame.save(file,format='WEBP',quality=89,method=4)
            total+=file.stat().st_size
        spec['processing']='WebP Q89, maximum width 4096 px, embedded metadata stripped. Photographic adaptations CC BY-SA 4.0.'
        spec['publication']='blocked'
        builder.write(dest/'data.json',spec)
        dest.rename(out)
    return dict(city=spec['id'],views=len(spec['nodes']),bytes=total,reviewRequired=True,
                seconds=round(monotonic()-start,3))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('manifest',type=Path)
    parser.add_argument('--raw',type=Path)
    parser.add_argument('--out',type=Path)
    parser.add_argument('--reviewed-rights-and-privacy',action='store_true')
    args=parser.parse_args()
    manifest=json.loads(args.manifest.read_text())
    if not args.raw and not args.out:
        print(json.dumps(propose(manifest),ensure_ascii=False,indent=2))
    elif not (args.raw and args.out and args.reviewed_rights_and_privacy):
        parser.error('Staging needs --raw, --out and --reviewed-rights-and-privacy')
    else:
        print(json.dumps(stage(manifest,args.raw,args.out)))
