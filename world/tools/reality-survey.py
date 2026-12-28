"""Plan discrete WiggMap walks from a small Panoramax STAC sample.

scan writes a private metadata report. plan compiles a reviewed
selection. stage prepares both image tiers and the OSM layer outside the
repository. No command publishes or treats GPS proximity as a street.
"""
import argparse
from collections import Counter
from datetime import datetime
import importlib.util
import json
import math
from pathlib import Path
import subprocess
import tempfile
from time import monotonic, sleep
from uuid import UUID

from PIL import Image, ImageStat

module = importlib.util.spec_from_file_location('prepare', Path(__file__).with_name('reality-import.py'))
prepare = importlib.util.module_from_spec(module)
module.loader.exec_module(prepare)
builder = prepare.builder
require = builder.require

RIGHTS = 'https://creativecommons.org/licenses/by-sa/4.0/'
# Each additional host needs its own review of terms, credit and address format.
ORIGINS = ('https://panoramax.openstreetmap.fr', 'https://panoramax.osm.tw')
CATALOGUE = 'https://api.panoramax.xyz'
SAMPLE_LIMIT = 600
COLLECTION_PAGE = 1000
FORK_LIMIT = 25  # metres, for review only


def read(path):
    require(path.stat().st_size <= 32_000_000, 'Split large surveys into neighbourhoods')
    return json.loads(path.read_text(encoding='utf-8'))


def private(path):
    require(not path.resolve().is_relative_to(builder.ROOT.parents[2]), 'Write outside the repository')
    require(path.parent.is_dir() and not path.exists() and not path.is_symlink(),
            'Choose a new private destination with an existing parent')


def save(path, data):
    # Exclusive creation guards existing files as well as symlinks.
    body = json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False)
    with path.open('x', encoding='utf-8') as output:
        output.write(body+'\n')


def search(bbox):
    west, south, east, north = bbox
    require(-180 <= west < east <= 180 and -85 < south < north < 85
            and east-west <= .1 and north-south <= .1, 'Expected one district, west south east north')
    return builder.download(builder.PM, bbox=','.join(map(str, bbox)), limit=100,
                            filter='field_of_view=360')


def coordinate(lon, lat):
    require(builder.number(lon) and builder.number(lat) and -180 <= lon <= 180 and abs(lat) < 85,
            'Invalid coordinates')


def distance(a, b):
    dx = (b['lon']-a['lon']+180) % 360-180
    return 111195 * math.hypot(b['lat']-a['lat'], dx * math.cos(math.radians((a['lat']+b['lat'])/2)))


def uuid(value):
    require(isinstance(value, str) and str(UUID(value)) == value, 'Invalid Panoramax ID')
    return value


def search_ranges(ranges):
    """Fetch one live STAC page per collection, preserving every requested intermediate rank."""
    require(isinstance(ranges, list) and 1 <= len(ranges) <= SAMPLE_LIMIT, 'Expected rank ranges')
    requested = {}
    for section in ranges:
        require(isinstance(section, dict) and set(section) == {'collection','first','last'},
                'Expected collection, first and last')
        collection = uuid(section['collection'])
        first, last = section['first'], section['last']
        require(type(first) is type(last) is int and 1 <= first <= last <= COLLECTION_PAGE,
                'Expected inclusive integer ranks in 1..1000')
        wanted = requested.setdefault(collection, set())
        require(len(requested) <= 6, 'Provide at most six collections')
        ranks = range(first, last+1)
        require(wanted.isdisjoint(ranks), 'Overlapping rank ranges')
        wanted.update(ranks)
        require(sum(map(len, requested.values())) <= SAMPLE_LIMIT, 'Expected up to 600 selected ranks')

    selected, seen = [], set()
    for collection, wanted in requested.items():
        url = f'{CATALOGUE}/api/collections/{collection}/items'
        page = builder.download(url, limit=COLLECTION_PAGE)
        require(isinstance(page, dict) and isinstance(page.get('features'), list)
                and len(page['features']) <= COLLECTION_PAGE, 'Invalid collection page')
        rows = {}
        for feature in page['features']:
            require(isinstance(feature, dict) and feature.get('collection') == collection
                    and isinstance(feature.get('properties'), dict), 'Unexpected collection item')
            rank = feature['properties'].get('geovisio:rank_in_collection')
            require(type(rank) is int and rank >= 0, 'Invalid collection rank')
            if rank not in wanted:
                continue
            uid = uuid(feature['id'])
            require(rank not in rows and uid not in seen, 'Duplicate selected rank or photo ID')
            rows[rank] = feature
            seen.add(uid)
        missing = sorted(wanted - rows.keys())
        require(not missing, f'Incomplete collection {collection}, missing ranks {missing[:10]}')
        selected.extend(rows[rank] for rank in sorted(wanted))
    return selected


def image_urls(uid):
    # Old OSM-FR storage and current API. No arbitrary paths, ports or query strings.
    clean = uid.replace('-', '')[:8]
    old = '/'.join(clean[i:i+2] for i in range(0, 8, 2))
    return {f'{base}/api/pictures/{uid}/hd.jpg' for base in ORIGINS} | {
        f'{ORIGINS[0]}/images/{old}/{uid[9:]}.jpg'}


def observation(f):
    """Whitelist fields from public spherical photos. Never persist full EXIF or annotations."""
    uid, seq = uuid(f['id']), uuid(f['collection'])
    p, geo = f['properties'], f['geometry']
    require(geo['type'] == 'Point', 'Missing GPS point')
    lon, lat = geo['coordinates'][:2]
    coordinate(lon, lat)
    require(p.get('geovisio:visibility') == 'anyone' and p.get('geovisio:status') == 'ready',
            'Public availability unconfirmed')
    require(p.get('license') == 'CC-BY-SA-4.0', 'Unsupported licence')
    relations = {}
    for link in f['links']:
        rel = link['rel']
        if rel in ('license', 'self', 'prev', 'next'):
            require(rel not in relations, 'Ambiguous STAC links')
            relations[rel] = link
    require(relations['license']['href'].rstrip('/') in (
        RIGHTS.rstrip('/'), 'https://spdx.org/licenses/CC-BY-SA-4.0.html'), 'Licence link mismatch')
    source = relations['self']['href']
    require(source in {f'{base}/api/collections/{seq}/items/{uid}' for base in (*ORIGINS, CATALOGUE)},
            'Unsupported STAC source')
    hd = f['assets']['hd']
    require(hd['type'] == 'image/jpeg' and hd['href'] in image_urls(uid), 'Unreviewed image origin')
    rank, author = p['geovisio:rank_in_collection'], p['geovisio:producer']
    require(type(rank) is int and rank >= 0 and builder.text(author), 'Invalid rank or credit')
    date = p['datetime']
    builder.timestamp(date)
    require(datetime.fromisoformat(date).tzinfo, 'Missing time zone')
    orientation = p['pers:interior_orientation']
    width, height = orientation['sensor_array_dimensions']
    require(orientation['field_of_view'] == 360 and type(width) is type(height) is int
            and width == 2*height and 2048 <= width <= 12000, 'Resolution or projection')
    exif = p.get('exif', {})
    require(exif.get('Xmp.GPano.ProjectionType', 'equirectangular') == 'equirectangular',
            'Non-equirectangular')
    for axis, pixels in [('Width', width), ('Height', height)]:
        for field in ('FullPano', 'CroppedAreaImage'):
            require(str(exif.get('Xmp.GPano.'+field+axis+'Pixels', pixels)) == str(pixels),
                    'Cropped sphere')
    heading = p.get('view:azimuth')
    require(builder.number(heading) and 0 <= heading <= 360, 'Missing or invalid heading')
    accuracy = p.get('quality:horizontal_accuracy')
    require(accuracy is None or builder.number(accuracy) and 0 <= accuracy <= 20, 'Poor GPS accuracy')
    modes = {v['value'] for v in p.get('collection', {}).get('semantics', [])
             if v.get('key') == 'transport'}
    require(len(modes) <= 1 and all(builder.text(m) for m in modes), 'Ambiguous transport')
    row = dict(id=uid, sequence=seq, rank=rank, date=date, lat=lat, lon=lon, width=width,
               sourceHeading=heading, accuracyM=accuracy, transport=next(iter(modes), None),
               source=source, image=hd['href'], credit=author, license=p['license'],
               licenseUrl=RIGHTS, provider='Panoramax')
    for rel in ('prev', 'next'):
        if rel in relations:
            row[rel] = uuid(relations[rel]['id'])
    for key in ('pitch', 'roll'):
        tilt = p.get('pers:'+key)
        if tilt is not None:
            require(builder.number(tilt) and abs(tilt) <= 45, 'Check extreme camera tilt')
            row['source'+key.title()] = tilt
    return row


def split_reason(a, b):
    """Both metadata links and ranks are required, even for adjacent photos."""
    if a['sequence'] != b['sequence']:
        return 'collection'
    if a['rank']+1 != b['rank'] or a.get('next') != b['id'] or b.get('prev') != a['id']:
        return 'broken sequence'
    if (a['credit'], a['transport']) != (b['credit'], b['transport']):
        return 'capture changed'
    dt = datetime.fromisoformat(b['date'])-datetime.fromisoformat(a['date'])
    if a['date'][:10] != b['date'][:10] or not 0 <= dt.total_seconds() <= 90:
        return 'time gap'
    if not .25 < distance(a, b) <= 40:
        return 'GPS gap'


def junctions(rows):
    # Sweep by latitude to avoid testing all pairs in long streets.
    ordered = sorted(rows, key=lambda a: a['lat'])
    possible = []
    for i, a in enumerate(ordered):
        for j in range(i+1, len(ordered)):
            b = ordered[j]
            if (b['lat']-a['lat'])*111195 > FORK_LIMIT:
                break
            d = distance(a, b)
            if a['transport'] != b['transport'] or not .25 < d <= FORK_LIMIT:
                continue
            if a['sequence'] == b['sequence']:
                # Only propose revisits, never a shortcut along one linear street.
                if abs(a['rank']-b['rank']) < 6:
                    continue
                if a['run'] == b['run'] and abs(a['progress']-b['progress']) < d*2.5:
                    continue
            elif d > 12 and (a['credit'] != b['credit'] or a['date'][:10] != b['date'][:10]):
                continue
            possible.append(dict(a=a['id'], b=b['id'], metres=round(d, 2)))
    return sorted(possible, key=lambda p: p['metres'])


def nearby(rows, pois):
    """Editorial suggestions only. Distance does not prove access or visibility."""
    matches = []
    for poi in pois:
        coordinate(poi['lon'], poi['lat'])
        builder.credit_link(poi['url'])
        builder.timestamp(poi['checked'])
        require(builder.text(poi['name']) and builder.text(poi['source']), 'Incomplete POI')
        if rows:
            closest = min(rows, key=lambda r: distance(r, poi))
            d = distance(closest, poi)
            if d <= 60:
                matches.append(dict(id=closest['id'], metres=round(d, 1),
                                    **{k: poi[k] for k in ('name','source','checked','url')}))
    return matches


def scan(payload, pois=()):
    features = payload['features'] if isinstance(payload, dict) else payload
    require(isinstance(features, list) and len(features) <= SAMPLE_LIMIT, 'Expected up to 600 features')
    rejected, accepted, seen = [], {}, {}
    for i, feature in enumerate(features):
        uid = feature.get('id') if isinstance(feature, dict) else None
        if isinstance(uid, str):
            if uid in seen:
                require(seen[uid] == feature, 'Conflicting duplicate ID, check updated metadata')
                continue
            seen[uid] = feature
        try:
            row = observation(feature)
        except (ValueError, KeyError, TypeError, IndexError, AttributeError) as err:
            rejected.append(dict(index=i, reason=str(err)))
            continue
        accepted[row['id']] = row
    rows = sorted(accepted.values(), key=lambda p: (p['sequence'], p['rank'], p['id']))
    ranks = Counter((p['sequence'],p['rank']) for p in rows)
    require(all(v == 1 for v in ranks.values()), 'Duplicate rank within collection')
    runs, alerts = [], []
    for row in rows:
        prev = runs[-1][-1] if runs else None
        reason = split_reason(prev, row) if prev else 'collection'
        if reason:
            if reason != 'collection':
                alerts.append(dict(id=row['id'], check=reason))
            runs.append([])
            row.update(run=row['id'], progress=0)
        else:
            step = distance(prev, row)
            if abs((row['sourceHeading']-prev['sourceHeading']+180)%360-180) > 60:
                alerts.append(dict(id=row['id'], check='heading jump'))
            if step < max(prev['accuracyM'] or 0, row['accuracyM'] or 0):
                alerts.append(dict(id=row['id'], check='baseline below GPS accuracy'))
            row.update(run=prev['run'], progress=round(prev['progress'] + step, 3))
        runs[-1].append(row)
    runs.sort(key=len, reverse=True)
    sections = [dict(first=r[0]['id'], last=r[-1]['id'], count=len(r), transport=r[0]['transport'],
                     metres=round(sum(distance(a,b) for a,b in zip(r,r[1:])), 1)) for r in runs]
    return dict(publication='blocked', rejected=rejected, alerts=alerts, sections=sections,
                points=rows, junctionCandidates=junctions(rows), nearbyCandidates=nearby(rows, pois))


def compose(report, recipe):
    """IDs pin the selection across changes in search order and prevent silent re-routing."""
    points = report['points']
    index = {p['id']: i for i,p in enumerate(points)}
    selected, edges = [], []
    for section in recipe['sections']:
        first, last = index[section['first']], index[section['last']]
        require(first <= last, 'Reverse or missing section')
        segment = points[first:last+1]
        require(type(section['count']) is int and len(segment) == section['count'], 'Check section length')
        require(segment[0]['run'] == segment[-1]['run'], 'Section crosses a break')
        if 'keep' in section:
            # Thin a continuous survey only after checking every intermediate link.
            indices = [index[uid] for uid in section['keep']]
            require(indices and indices == sorted(set(indices)) and indices[0] == first
                    and indices[-1] == last, 'Keep a strictly ordered subset including both endpoints')
            # A U-turn or loop cannot become a single long skip.
            for left,right in zip(indices, indices[1:]):
                require(points[right]['progress']-points[left]['progress'] <= 40,
                        'Too much surveyed distance omitted')
            segment = [points[i] for i in indices]
        for i in range(len(selected), len(selected)+len(segment)-1):
            edges.append([i,i+1])
        selected.extend(segment)
        require(len(selected) <= 120, 'Split large districts')
    locations = {p['id']: i for i,p in enumerate(selected)}
    require(len(locations) == len(selected) and 2 <= len(selected) <= 120, 'Review coverage or overlap')
    joins = []
    candidates = {frozenset([item['a'],item['b']]) for item in report['junctionCandidates']}
    for join in recipe.get('junctions', []):
        a,b = locations[join['a']], locations[join['b']]
        require(frozenset([join['a'],join['b']]) in candidates, 'Not a proposed junction')
        builder.timestamp(join['checked'])
        require(join.get('approved') is True and builder.text(join['evidence']),
                'Each junction needs dated visual evidence and approval')
        edges.append([a,b])
        joins.append(dict(edge=edges[-1], checked=join['checked'], evidence=join['evidence']))
    if 'order' in recipe:
        order = recipe['order']
        require(len(order) == len(selected) and set(order) == locations.keys(), 'Expected a permutation')
        new_ids = {locations[uid]: i for i,uid in enumerate(order)}
        selected = [selected[locations[uid]] for uid in order]
        for edge in edges:
            edge[:] = [new_ids[i] for i in edge]
        locations = {uid: i for i,uid in enumerate(order)}
    adjustments = recipe.get('poses', {})
    require(set(adjustments) <= locations.keys(), 'Unknown pose ID')
    nodes = []
    for i,p in enumerate(selected):
        patch = adjustments.get(p['id'], {})
        require(isinstance(patch, dict) and set(patch) <= {'heading','pitch','roll','forward','backward'},
                'Unsupported pose adjustment')
        node = {k:v for k,v in p.items() if k not in ('prev','next','run','progress')}
        filename = recipe.get('files', {}).get(p['id'], f'{i+1:02}.webp')
        node.update(file=filename, heading=p['sourceHeading'] % 360)
        node.update(patch)
        if 'hashes' in recipe:
            node['originalSha256'] = recipe['hashes'][p['id']]
        nodes.append(node)
    start = locations[recipe['start']] if 'start' in recipe else 0
    spec = dict(id=recipe['id'], area=recipe['area'], start=start, publication='blocked',
                facing=recipe.get('facing', nodes[start]['heading']), nodes=nodes, edges=edges,
                headingMethod='Panoramax view:azimuth with explicit reviewed overrides where specified.',
                junctionReviews=joins)
    if all(p['image'].startswith(ORIGINS[0]+'/') for p in nodes):
        spec.update(metadata='Panoramax · OpenStreetMap France · CC BY 4.0 / Licence Ouverte 2.0',
                    metadataUrl=ORIGINS[0]+'/api/pages/end-user-license-agreement/fr')
    return prepare.propose(spec)


def verify_route(plan, previous):
    """Compare the geographic path, camera and credit chain with a prior private draft."""
    builder.validate(previous, plan['id'])
    for key in ('area','start','facing'):
        require(plan[key] == previous[key], f'Entry mismatch: {key}')
    def links(d):
        return {tuple(sorted(pair)) for pair in d['edges']}
    require(links(plan) == links(previous), 'Different connections')
    keys = ('file','lat','lon','heading','pitch','roll','forward','backward','sourceHeading',
            'credit','image','license','licenseUrl','source','provider','sequence','rank')
    for a,b in zip(plan['nodes'], previous['nodes'], strict=True):
        for key in keys:
            old = b.get('providerHeading') if key == 'sourceHeading' and key not in b else b.get(key)
            require(a.get(key) == old, f"Check {a['file']} {key}")
        require(datetime.fromisoformat(a['date']) == datetime.fromisoformat(b['date']), 'Date mismatch')
        if 'transport' in b or 'transport' in previous:
            require(a.get('transport') == b.get('transport', previous.get('transport')), 'Transport mismatch')
        if a.get('originalSha256'):
            require(a['originalSha256'] == b.get('originalSha256', b.get('sourceSha256')), 'Hash mismatch')


def fetch(node, folder):
    uid = uuid(node['id'])
    require(node['image'] in image_urls(uid), 'Unexpected image URL')
    path = folder / (Path(node['file']).stem+'.jpg')
    subprocess.run(['curl', '-q', '-fsS', '--proto', '=https', '--max-time', '60',
                    '--max-filesize', '20000000', '-A', builder.AGENT,
                    '-o', str(path), node['image']], check=True)
    sleep(10)


def quality(folder, spec):
    """Flag very dark, bright or flat images around eye level for visual review."""
    flags = []
    for node in spec['nodes']:
        with Image.open(folder/node['file']) as image:
            small = image.resize((1024,512)).convert('L').crop((0,160,1024,352))
            stats = ImageStat.Stat(small)
            if stats.mean[0] < 25 or stats.mean[0] > 232 or stats.stddev[0] < 15:
                flags.append(node['file'])
    return flags


def stage(spec, out, raw, layer, reviewed):
    private(out)
    require(reviewed, 'Check rights, dates, source availability, privacy and every transition first')
    require(out.name == spec['id'], 'Output folder must use the destination ID')
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        folder = Path(tmp)/spec['id']
        if raw is None:
            require(len(spec['nodes']) <= 24, 'Use local originals for larger studies')
            raw = Path(tmp)/'_originals'
            raw.mkdir()
            for node in spec['nodes']:
                fetch(node, raw)
        else:
            require(all('originalSha256' in p for p in spec['nodes']),
                    'Bind each reviewed local original to its source ID with hashes')
        for node in spec['nodes']:
            file = raw / (Path(node['file']).stem+'.jpg')
            require(file.is_file() and not file.is_symlink(), 'Missing local JPEG')
            with Image.open(file) as im:
                require(im.format == 'JPEG' and im.size == (node['width'], node['width']//2),
                        'Image type or dimensions do not match STAC')
        result = prepare.stage(spec, raw, folder)
        if layer:
            data = read(layer)
            builder.validate_map(data)
            roads = [pt for kind,coords,_,_ in data['lines'] if kind in ('street','avenue','foot')
                     for pt in coords]
            require(any(distance(spec['nodes'][0], dict(lon=x, lat=y)) <= 300 for x,y in roads),
                    'Wrong map location')
            builder.write(folder/'map.json', data)
        builder.build(folder, argparse.Namespace(build=True, map=not layer))
        result['exposureOrContrastReview'] = quality(folder, spec)
        result['packageBytes'] = sum(p.stat().st_size for p in folder.rglob('*') if p.is_file())
        folder.rename(out)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='operation', required=True)
    for name in ('scan','plan','stage'):
        command = commands.add_parser(name)
        command.add_argument('--out', required=True, type=Path)
        if name == 'scan':
            source = command.add_mutually_exclusive_group(required=True)
            source.add_argument('--bbox', type=float, nargs=4, metavar=('WEST','SOUTH','EAST','NORTH'))
            source.add_argument('--input', type=Path, nargs='+')
            command.add_argument('--pois', type=Path)
        else:
            source = command.add_mutually_exclusive_group(required=True)
            source.add_argument('--input', type=Path, nargs='+')
            source.add_argument('--boxes', action='store_true', help='Request the small areas pinned in the recipe')
            source.add_argument('--ranges', action='store_true', help='Fetch inclusive collection ranks from the recipe')
            command.add_argument('--recipe', required=True, type=Path)
        if name == 'plan':
            command.add_argument('--compare', type=Path, help='Verify against a previously prepared data.json')
        if name == 'stage':
            photos = command.add_mutually_exclusive_group(required=True)
            photos.add_argument('--raw', type=Path)
            photos.add_argument('--download', action='store_true')
            layer = command.add_mutually_exclusive_group(required=True)
            layer.add_argument('--map', type=Path)
            layer.add_argument('--fetch-map', action='store_true')
            command.add_argument('--reviewed-rights-and-privacy', action='store_true')
    args = parser.parse_args()
    if args.operation == 'stage':
        if not args.reviewed_rights_and_privacy:
            parser.error('Staging requires --reviewed-rights-and-privacy')
        if args.download and not (args.boxes or args.ranges):
            parser.error('Use --boxes or --ranges to check current Panoramax status before download')
    start = monotonic()
    private(args.out)
    recipe = read(args.recipe) if args.operation != 'scan' else None
    if args.input:
        payload = []
        for path in args.input:
            src = read(path)
            payload.extend(src['features'] if isinstance(src, dict) else src)
            require(len(payload) <= SAMPLE_LIMIT, 'Split large surveys into neighbourhoods')
    elif recipe is not None and args.ranges:
        payload = search_ranges(recipe['ranges'])
    elif recipe is not None:
        boxes = recipe['boxes']
        require(1 <= len(boxes) <= 6, 'Provide one to six district boxes')
        payload = []
        for box in boxes:
            payload.extend(search(box)['features'])
    else:
        payload = search(args.bbox)
    report = scan(payload, read(args.pois) if getattr(args, 'pois', None) else [])
    if recipe is not None and args.ranges:
        # A failed check anywhere in a requested range, even outside "keep", requires review.
        require(not report['rejected'], f'Ineligible collection items: {report["rejected"][:3]}')
    metrics = {}
    if args.operation == 'scan':
        if args.bbox:
            # Cache the first STAC page privately for exact replay. No images.
            args.out.mkdir(mode=0o700)
            # Retain projection tags but never persist the full original EXIF.
            for f in payload['features']:
                p = f['properties']
                p['exif'] = {k:v for k,v in p.get('exif', {}).items() if k.startswith('Xmp.GPano.')}
                p.pop('annotations', None)
                p.pop('original_file:name', None)
            save(args.out/'stac.json', payload)
            report.update(bbox=args.bbox, firstPageOnly=True)
            save(args.out/'report.json', report)
        else:
            save(args.out, report)
        metrics = {k: len(v) for k,v in report.items() if isinstance(v, list) and k != 'bbox'}
    else:
        spec = compose(report, recipe)
        metrics = dict(views=len(spec['nodes']), links=len(spec['edges']))
        if args.operation == 'plan':
            if args.compare:
                verify_route(spec, read(args.compare))
                metrics['verified'] = True
            save(args.out, spec)
        else:
            metrics.update(stage(spec, args.out, args.raw, args.map, args.reviewed_rights_and_privacy))
    print(json.dumps(dict(metrics, publication='blocked', totalSeconds=round(monotonic()-start, 4))))


if __name__ == '__main__':
    try:
        main()
    except (ValueError, KeyError, TypeError, OSError, subprocess.CalledProcessError) as err:
        raise SystemExit(f'Survey failed: {err}')
