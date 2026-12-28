"""Compile or verify the local WiggMap studio. Never uploads anything.

Verify with python3 -B world/tools/cinema-batch.py
Prepare changed scenes with --build. Browser projections read this checkout.
Use --rebuild to ignore previous receipts. Use --visual to re-test geometry
and camera return in Chromium even on a previously verified build.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import time

tools = Path(__file__).resolve().parent
world = tools.parent
media = world / 'media'
workshop = media / 'workshop'
index = tools / 'cinema-inventory.json'
recipes = world / 'destinations'


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def local(name):
    if not re.fullmatch(r'(?:[a-z0-9-]+/)*[a-z0-9-]+\.(?:json|webp)', name):
        raise ValueError(f'Bad source path {name}')
    path = (media / name).resolve()
    if not path.is_relative_to(media):
        raise ValueError(f'Outside media {name}')
    return path


def sources(city):
    path = recipes / f'{city}.json'
    spec = read(path)
    if spec['id'] != city or spec['publication'] != 'blocked':
        raise ValueError(f'Only local studies are permitted ({city})')
    files = [path, tools/'cinema-factory.cjs']
    files += [local(f) for f in spec['assets'].values()]
    if spec['edition'] != 'existing':
        files.append(tools/'cinema-sets.cjs')
        if spec.get('store'):
            files.append(tools/'cinema-shop.cjs')
        if spec['edition'] == 'avenue':
            files.append(tools/'cinema-avenue.cjs')
    else:
        original = local(spec['assets']['scene'])
        for tex in read(original)['textures']:
            for variant in ('', 'low/'):
                files.append(local(str(original.parent.relative_to(media))+'/'+variant+tex))
    return {str(f.relative_to(world)): digest(f) for f in files}


def report(city):
    folder = workshop / city
    manifest = folder/'set.json'
    data = read(manifest)
    base = [manifest, folder/'provenance.json']
    low, high, mid = [], [], []
    for path, thumb in zip(data['textures'], data['lowTextures'], strict=True):
        high.append((folder/path).resolve())
        low.append((folder/thumb).resolve())
        mid.append(high[-1] if path in ('sky.webp','pavement.webp') else low[-1])
    shared = []
    for kind in sorted(set(m['kind'] for m in data.get('motion', []))):
        high.append(local('transit/'+kind+'.webp'))
        compact = local('transit/low/'+kind+'.webp')
        low.append(compact)
        mid.append(compact)
    if data.get('people'):
        shared.extend(local(f) for f in ['transit/passers.webp','transit/strap.webp','kyoto/crossing/friends.webp'])
        if any(p['kind']=='stroll' for p in data['people']):
            shared.extend(local(f) for f in ['kyoto/crossing/rider.webp','transit/people-stroll.webp'])
    stills = [folder/'panorama/cover.webp']
    if city == 'kyoto':
        stills.extend(media/'kyoto/crossing/sphere'/f'{s}.webp'
                      for s in ['start','curtain','cross','kiln','tower'])
    else:
        stills.extend(folder/'panorama'/f'{i}.webp' for i in range(len(data['route'])))
        if data.get('store'):
            stills.append(folder/'panorama/room.webp')
    all_files = set(base + high + low + shared + stills)
    if any(not f.is_relative_to(media) for f in all_files):
        raise ValueError('Asset outside local media')
    def weight(files):
        return sum(f.stat().st_size for f in files)
    def tier(files):
        return weight(set(files+shared+[manifest,stills[1]]))
    results = dict(steps=len(data['route']), high=tier(high), medium=tier(mid),
                   low=tier(low), firstSphere=weight([manifest,stills[1]]),
                   stored=weight(all_files))
    return {str(f.relative_to(world)): digest(f) for f in sorted(all_files)}, results


def task(name, *args):
    cmd = [sys.executable, '-B'] if name.endswith('.py') else ['node']
    start = time.monotonic()
    subprocess.run([*cmd, str(tools/name), *args], check=True, cwd=world.parent)
    print(f'{name} {time.monotonic()-start:.3f}s', flush=True)


def valid(files):
    return bool(files) and all((world/p).resolve().is_relative_to(world)
                               and (world/p).is_file() and digest(world/p)==sha for p,sha in files.items())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--build', action='store_true')
    mode.add_argument('--rebuild', action='store_true')
    parser.add_argument('--visual', action='store_true')
    config = parser.parse_args()
    start = time.monotonic()
    writing = config.build or config.rebuild
    # Gate content before modifying any generated file.
    task('reference-check.py','--notes-only')
    previous = read(index) if index.exists() else {}
    ids = sorted(f.stem for f in recipes.glob('*.json'))
    task('cinema-wardrobe.cjs', *([] if writing else ['--check']))
    inputs = {city:sources(city) for city in ids}
    dirty = []
    panoramas = []
    renderer = {str(f.relative_to(world)):digest(f) for f in
                [world/'lib/cinema-space.js',world/'lib/cinema-traffic.js',world/'lib/cinema-steam.js',
                 tools/'cinema-panorama.py',tools/'cinema_local.py']}
    for city in ids:
        prior = previous.get('scenes',{}).get(city,{})
        if config.rebuild or inputs[city]!=prior.get('sources') or not valid(prior.get('outputs')):
            dirty.append(city)
        if city in dirty or renderer!=previous.get('projection'):
            panoramas.append(city)
    print('Compile',dirty,'Project',panoramas,flush=True)
    if writing:
        task('cinema-factory.cjs', *(dirty or ['--catalog']))
    elif panoramas:
        raise SystemExit('Missing or stale input, projection or output. Inspect changes and use --build.')
    task('cinema-verify.cjs')
    task('reference-check.py')
    if panoramas:
        task('cinema-panorama.py',*panoramas)
    if config.visual:
        task('cinema-views.py')
    scenes = {}
    for city in ids:
        outputs, sizes = report(city)
        scenes[city] = {'sources':inputs[city], 'outputs':outputs, 'studioBytes':sizes}
        print(city, sizes)
    receipt = {'version':1, 'projection':renderer, 'scenes':scenes,
               'catalog':digest(workshop/'index.json')}
    if writing:
        tmp=index.with_suffix('.tmp')
        tmp.write_text(json.dumps(receipt,sort_keys=True,indent=2)+'\n')
        tmp.replace(index)
    elif previous!=receipt:
        raise SystemExit('Studio inventory mismatch')
    print(f'{len(dirty)} bakes, {len(panoramas)} projection jobs, {time.monotonic()-start:.3f}s. Publication blocked.')


if __name__ == '__main__':
    main()
