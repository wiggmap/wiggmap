"""Offline screening of Reality panoramas. No downloads, image export or release approval.

Python 3.11+, Pillow (WebP), NumPy. See project-brain/reality-quality.md.
"""
import argparse
from collections import Counter, defaultdict
from datetime import datetime
import importlib.util
import itertools
import json
import math
from pathlib import Path
import re
from statistics import median
import sys

import numpy as np
from PIL import Image

module = importlib.util.spec_from_file_location('builder', Path(__file__).with_name('reality-build.py'))
builder = importlib.util.module_from_spec(module)
module.loader.exec_module(builder)
ROOT = builder.ROOT
CHECKLIST = [
    'composition_horizon_stitching',
    'cultural_interest_and_evidence',
    'everyday_life_and_capture_mode',
    'walkability_sightlines_and_reverse_connections',
    'faces_plates_children_and_private_spaces_in_both_tiers',
    'provenance_attribution_licence_and_removal_requests',
]


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def source_pixels(study, node):
    """Distinguish source declarations from directly decoded pixel dimensions."""
    if all(type(node.get(k)) is int and node[k] > 0 for k in ('sourceWidth', 'sourceHeight')):
        return [node['sourceWidth'], node['sourceHeight']]
    # Legacy study notes distinguish input from WebP output explicitly in these two cases.
    match = re.search(r'(?:resized from|JPEG) (\d{4,5})\s*[x×]\s*(\d{4,5})\b',
                      study.get('processing', ''), re.I)
    return list(map(int, match.groups())) if match else None


def original_pixels(directory, node):
    """Optional read-only verification against the private archive used by reality-import."""
    digest = node.get('originalSha256') or node.get('sourceSha256')
    builder.require(digest, 'Missing original hash for '+node['file'])
    stem = Path(node['file']).stem
    files = [directory/(stem+suffix) for suffix in ('.jpg', '.webp')]
    matches = [f for f in files if f.is_file() and not f.is_symlink()]
    builder.require(len(matches) == 1, 'Expected one original for '+stem)
    builder.require(builder.digest(matches[0]) == digest, 'Original digest mismatch for '+stem)
    with Image.open(matches[0]) as src:
        builder.require(src.format in ('JPEG', 'WEBP') and not getattr(src, 'is_animated', False)
                        and src.width == 2*src.height and 2048 <= src.width <= 12000,
                        'Invalid original for '+stem)
        return list(src.size)


def measure(image):
    """Compare the horizon band at equal angular sampling across all HD inputs."""
    band = image.convert('L').resize((2048, 1024), Image.Resampling.LANCZOS).crop((0, 320, 2048, 704))
    y = np.asarray(band, dtype=np.int16)
    lap = (np.roll(y, 1, axis=1) + np.roll(y, -1, axis=1) - 4*y)[1:-1] + y[:-2] + y[2:]
    rms = np.sqrt(np.mean(np.square(lap.reshape(-1, 8, 256), dtype=np.float32), axis=(0, 2)))
    # Rather than emit image fragments, retain a small difference hash in memory only.
    tiny = np.asarray(band.resize((32, 8), Image.Resampling.BOX))
    signature = np.packbits(tiny > np.roll(tiny, 1, axis=1), axis=0)
    pct = np.percentile(y, [5, 50, 95])
    # Compare wrap boundary to typical internal column boundaries.
    border = np.abs(y[:, 0]-y[:, -1]).mean()
    ordinary = np.abs(np.diff(y, axis=1)).mean(axis=0)
    seam = round(float(border/max(1, np.median(ordinary))), 2)
    result = dict(sharp=round(float(np.median(rms)), 2),
                  sectors=[round(float(r), 1) for r in rms],
                  luma=list(map(int, pct)), dark=round(float((y <= 5).mean()), 4),
                  white=round(float((y >= 250).mean()), 4), seam=seam)
    reasons = []
    if result['dark'] > .08 or result['white'] > .08:
        reasons.append('clipping')
    if pct[2] - pct[0] < 55:
        reasons.append('low_contrast')
    if pct[1] < 45 or pct[1] > 210:
        reasons.append('exposure')
    if seam > 4 and border > 15:
        reasons.append('wrap_seam')
    if result['sharp'] < 4:
        reasons.append('low_detail')
    return result, signature, reasons


def fingerprint_distance(left, right):
    """Hamming distance for two 256-bit horizontal gradient hashes, allowing yaw rotation."""
    a = int.from_bytes(left.tobytes())
    b = int.from_bytes(right.tobytes())
    # One bit per row in each column. A circular shift of 8 bits rotates by 11.25°.
    return min((a ^ ((b >> i) | ((b & ((1 << i)-1)) << (256-i)))).bit_count()
               for i in range(0, 256, 8))


def sphere_cell(node):
    """50 m Cartesian cells avoid missed matches across the date line."""
    lat, lon = map(math.radians, (node['lat'], node['lon']))
    return tuple(math.floor(x * 6371000 / 50) for x in
                 (math.cos(lat)*math.cos(lon), math.cos(lat)*math.sin(lon), math.sin(lat)))


class Repeats:
    def __init__(self):
        self.by_hash = {}
        self.near = defaultdict(list)

    def check(self, key, node, sha, fingerprint, detail):
        matches = {}
        for kind, value in (('same_file', sha), ('same_source', node.get('originalSha256') or node.get('sourceSha256'))):
            if value:
                old = self.by_hash.setdefault((kind, value), key)
                if old != key:
                    matches[kind] = old
        # Flat fields produce meaningless hashes. Exact identity still applies.
        if detail >= 4:
            cell = sphere_cell(node)
            closest = 17
            for other in itertools.product(*(range(v-1, v+2) for v in cell)):
                for previous, other_fingerprint in self.near.get(other, ()):
                    d = fingerprint_distance(fingerprint, other_fingerprint)
                    if d < closest:
                        closest = d
                        matches['similar_view'] = dict(view=previous, bits=d)
            self.near[cell].append((key, fingerprint))
        return matches


def decoded(path, entry):
    builder.require(builder.digest(path) == entry['sha'], 'HD digest mismatch')
    lite = path.parent/'lite'/path.name
    builder.require(builder.digest(lite) == entry['low'], 'Lite digest mismatch')
    with Image.open(lite) as small:
        builder.require(small.format == 'WEBP' and small.size == (2048, 1024)
                        and not small.getexif(), 'Invalid lite sphere')
        small.load()
        dims = list(small.size)
    with Image.open(path) as hd:
        builder.require(hd.format == 'WEBP' and 2048 <= hd.width <= 6144 and hd.width == 2*hd.height
                        and not hd.getexif(), 'Invalid HD sphere')
        builder.require(hd.width == entry['width'] and path.stat().st_size == entry['bytes']
                        and lite.stat().st_size == entry['lite'], 'Stale dimensions or size')
        result, signature, reasons = measure(hd)
        result.update(hd=list(hd.size), lite=dims, hdBytes=entry['bytes'], liteBytes=entry['lite'])
    return result, signature, reasons


def connection(p, q, first, second):
    dlon = (q['lon']-p['lon']+180) % 360-180
    d = 111195*math.hypot(p['lat']-q['lat'], dlon*math.cos(math.radians((p['lat']+q['lat'])/2)))
    dt = None
    reasons = []
    if d > 20:
        reasons.append('long_link')
    accuracy = [n.get('accuracyM', n.get('horizontalAccuracyMetres')) for n in (p, q)]
    if all(builder.number(a) and a >= 0 for a in accuracy) and sum(accuracy) >= d:
        reasons.append('gps_overlap')
    different = p.get('sequence') != q.get('sequence')
    if different:
        reasons.append('sequence_change')
    a, b = [datetime.fromisoformat(n['date']) for n in (p, q)]
    if a.date() != b.date():
        reasons.append('date_change')
    if all('T' in n['date'] for n in (p, q)) and a.tzinfo and b.tzinfo:
        dt = round((b-a).total_seconds(), 3)
        if abs(dt) > 60:
            reasons.append('time_gap')
        if dt == 0:
            reasons.append('same_time')
        if not different and p.get('sequence') and all(builder.number(n.get('rank')) for n in (p, q)):
            if (q['rank']-p['rank'])*dt < 0:
                reasons.append('rank_time_conflict')
    else:
        reasons.append('time_unknown')
    light = None
    if 'luma' in first and 'luma' in second:
        light = second['luma'][1] - first['luma'][1]
        if abs(light) > 35:
            reasons.append('exposure_change')
    return dict(m=round(d, 2), seconds=dt, lumaChange=light, checks=reasons)


def inspect_track(folder, vehicle, repeats, raw):
    spec = read(folder/'data.json')
    nodes = builder.validate(spec, folder.name)
    inv = read(folder/'inventory.json')
    builder.require(inv['spec'] == builder.digest(folder/'data.json')
                    and inv['map'] == builder.digest(folder/'map.json')
                    and set(inv['images']) == {n['file'] for n in nodes}, 'Stale inventory')
    active = builder.installed(folder)
    photos = []
    for n in nodes:
        entry = inv['images'][n['file']]
        row = dict(file=n['file'], sourcePxDeclared=source_pixels(spec, n),
                   captured=n['date'], checks=[])
        if raw:
            row['sourcePxVerified'] = original_pixels(raw, n)
            if row['sourcePxDeclared'] and row['sourcePxVerified'] != row['sourcePxDeclared']:
                row['checks'].append('source_size_conflict')
        if active:
            metrics, fp, reasons = decoded(folder/n['file'], entry)
            row.update(metrics)
            matches = repeats.check(f'{folder.name}/{n["file"]}', n, entry['sha'], fp, row['sharp'])
            if matches:
                row['repeat'] = matches
                reasons.extend(matches)
            source = row.get('sourcePxVerified') or row['sourcePxDeclared']
            if source and row['hd'][0] > source[0]:
                reasons.append('possible_upscale')
            row['checks'].extend(reasons)
        else:
            row['checks'].append('withheld')
        photos.append(row)
    baseline = median(r['sharp'] for r in photos) if active else None
    if active:
        for photo in photos:
            if photo['sharp'] < .65*baseline:
                photo['checks'].append('below_track_detail')
    edges = [dict(pair=[a,b], **connection(nodes[a], nodes[b], photos[a], photos[b]))
             for a,b in spec['edges']]
    # First inspect the pictures themselves, then the more uncertain transitions.
    priority = list(dict.fromkeys([i for i,r in enumerate(photos) if r['checks']] +
                                  [i for e in sorted(edges, key=lambda x: -len(x['checks']))
                                   if e['checks'] for i in e['pair']]))
    return dict(track=folder.name, area=spec['area'], vehicle=vehicle, spec=inv['spec'],
                inventory=builder.digest(folder/'inventory.json'), decoded=active,
                medianDetail=baseline, photos=photos, links=edges, inspectFirst=priority)


def audit(keys, raw=None):
    config = read(ROOT.parents[1]/'references/reality-tracks.json')
    repeats = Repeats()
    tracks, errors = [], {}
    for key in keys:
        try:
            builder.require(re.fullmatch('[a-z][a-z-]+', key), 'Invalid study ID')
            tracks.append(inspect_track(ROOT/key, config.get(key, {}).get('vehicle','unknown'), repeats, raw))
        except (ValueError, KeyError, TypeError, AttributeError, OSError, Image.DecompressionBombError) as error:
            errors[key] = str(error)
    photos = [p for t in tracks for p in t['photos']]
    links = [e for t in tracks for e in t['links']]
    summary = dict(tracks=len(tracks), views=len(photos), measured=sum('hd' in p for p in photos),
                   sourcePxDeclared=sum(bool(p['sourcePxDeclared']) for p in photos), links=len(links),
                   sourcePxVerified=sum('sourcePxVerified' in p for p in photos),
                   photoChecks=Counter(k for p in photos for k in p['checks']),
                   linkChecks=Counter(k for e in links for k in e['checks']))
    return dict(schema=1, releaseApproval=False, humanReviewEveryView=CHECKLIST,
                summary=summary, errors=errors, studies=tracks)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--raw', type=Path, help='One private directory of hashed originals for one study')
    parser.add_argument('studies', nargs='*', help='Track IDs. Defaults to all study folders.')
    args = parser.parse_args()
    if args.raw and (not args.raw.is_dir() or len(args.studies) != 1):
        parser.error('--raw requires an existing directory and one explicit study ID')
    ids = sorted(set(args.studies)) or sorted(p.parent.name for p in ROOT.glob('*/data.json'))
    report = audit(ids, args.raw)
    print(json.dumps(report, ensure_ascii=False, separators=(',', ':'), allow_nan=False))
    sys.exit(1 if report['errors'] or not ids else 0)
