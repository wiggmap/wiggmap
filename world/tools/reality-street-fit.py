"""Read-only camera alignment candidates for licensed local 2:1 panoramas.

Usage: python3 world/tools/reality-street-fit.py world/media/reality/paris
Append space-separated zero-based stop numbers to inspect a subset.
Pillow, NumPy, SciPy. Never changes a photo, heading, or published graph.
"""
import argparse
import importlib.util
import json
import math
import os
from pathlib import Path

os.environ['OPENBLAS_NUM_THREADS'] = '1'
import numpy as np
from PIL import Image
from scipy.optimize import minimize

spec = importlib.util.spec_from_file_location('level', Path(__file__).with_name('reality-level.py'))
level = importlib.util.module_from_spec(spec)
spec.loader.exec_module(level)


def axis(p, neighbors):
    """Estimate a street axis only when both sides agree and GPS supports it."""
    if len(neighbors) != 2:
        return None
    directions = []
    for q in neighbors:
        x = ((q['lon'] - p['lon'] + 180) % 360 - 180) * math.cos(math.radians(p['lat']))
        y = q['lat'] - p['lat']
        if math.hypot(x, y)*111195 <= max(4, (p.get('accuracyM') or 0) + (q.get('accuracyM') or 0)):
            return None
        directions.append(math.degrees(math.atan2(x, y)))
    a, b = directions
    bend = (b-a) % 360 - 180
    return (a+bend/2) % 180 if abs(bend) <= 28 else None


def solve(normals, weights, street, heading):
    # Avoid letting a single bright pole or awning dominate a whole image.
    bins = np.floor(np.arctan2(normals[:, 0], normals[:, 2]) % np.pi / np.pi * 36).astype(int)
    weights = weights / (1 + np.bincount(bins, weights=weights)[bins]/250)
    def score(a, b, width):
        up = np.vstack((a, np.ones_like(a), b))
        return weights @ np.exp(-((normals @ up)/width)**2) / weights.sum() - .2*(a*a+b*b)

    x = z = 0.
    for width in (.07, .035, .02, .012):
        offsets = np.linspace(-2.2*width, 2.2*width, 15)
        a, b = np.meshgrid(x+offsets, z+offsets)
        k = score(a.ravel(), b.ravel(), width).argmax()
        x, z = a.ravel()[k], b.ravel()[k]
    def objective(v):
        return -float(score(*v, .011)[0])
    x, z = minimize(objective, [x, z]).x
    votes = weights * np.exp(-((normals @ [x, 1, z])/.025)**2)
    if votes.sum() < .08*weights.sum() or max(abs(x), abs(z)) > .53:
        raise ValueError('Uncertain vertical')
    if np.linalg.eigvalsh((normals * votes[:, None]).T @ normals / votes.sum())[1] < .05:
        raise ValueError('Vertical evidence from only one direction')
    pitch, roll = np.arctan2(z, np.hypot(x, 1)), np.arctan(x)
    out = dict(pitch=round(math.degrees(pitch), 2), roll=round(math.degrees(roll), 2))
    if street is None or heading is None:
        return dict(out, review='No reliable straight street axis or source heading')
    # Horizontal architectural lines vote for a vanishing point aligned
    # with the street or its perpendicular. Limit the search around EXIF.
    a, b, c = normals.T
    east = a*np.cos(roll) - b*np.sin(roll)
    up = b*np.cos(roll) + a*np.sin(roll)
    vertical = up*np.cos(pitch) + c*np.sin(pitch)
    north = c*np.cos(pitch) - up*np.sin(pitch)
    mask = (.20 < abs(vertical)) & (abs(vertical) < .98)
    if mask.sum() < 60:
        return dict(out, review='Too few architectural edges')
    angles = np.radians(street - heading - np.arange(-30, 30, .25))
    def vote(theta):
        d = east[mask, None]*np.sin(theta) + north[mask, None]*np.cos(theta)
        return weights[mask] @ np.exp(-(d/.014)**2)
    evidence = vote(angles) + vote(angles + np.pi/2)
    shift = street - math.degrees(angles[evidence.argmax()]) - heading
    ratio = float(evidence.max()/max(1e-8, np.median(evidence)))
    if ratio <= 1.17 or abs(shift) > 20:
        return dict(out, review='Ambiguous heading')
    return dict(out, heading=round((heading+shift) % 360, 2) % 360, supportRatio=round(ratio, 2))


def review(directory, selection):
    walk = json.loads((directory/'data.json').read_text())
    nodes = walk['nodes']
    neighbors = [[] for _ in nodes]
    for a, b in walk['edges']:
        neighbors[a].append(nodes[b])
        neighbors[b].append(nodes[a])
    for i in selection or range(len(nodes)):
        if not 0 <= i < len(nodes):
            raise ValueError('Invalid photo index')
        p = nodes[i]
        path = (directory/p['file']).resolve()
        if path.parent != directory.resolve() or path.suffix != '.webp':
            raise ValueError('Only local WebP files in the study are accepted')
        with Image.open(path) as image:
            if image.width != 2*image.height:
                raise ValueError('A complete 2:1 sphere is required')
            gray = np.asarray(image.resize((1160, 580)).convert('L'), dtype=float)
        try:
            proposal = solve(*level.edge_normals(gray), axis(p, neighbors[i]), p.get('sourceHeading'))
        except ValueError as exc:
            proposal = dict(review=str(exc))
        yield dict(stop=i, file=p['file'], candidate=proposal)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path)
    parser.add_argument('stops', nargs='*', type=int)
    args = parser.parse_args()
    print(json.dumps(dict(requiresVisualReview=True, photos=list(review(args.directory, args.stops))),
                     indent=2, allow_nan=False))
