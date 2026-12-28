#!/usr/bin/env python3
"""Estimate camera pitch and roll for unlevel 2:1 street photographs.

Optional offline aid for world/lib/reality-route.js. Requires Python 3.11+,
Pillow, NumPy and SciPy. From the repository root, try

    python3 world/tools/reality-level.py world/media/reality/new-york/11.webp
    python3 world/tools/reality-level.py world/media/reality/new-york/??.webp

Read-only. Prints JSON with file and estimated degrees, or a per-file error
(exit code 1 if any failed). Assumes a complete equirectangular sphere with
roll and pitch within about ±25° of level, a street camera at a normal
height and distinct building edges in several directions. No EXIF rotation.
Positive pitch = image centre points up. Positive roll = horizon falls right.

Check rectilinear previews before copying the angles into data.json. Results
vary with compression, and the dominant architectural vertical need not be
gravity, particularly among trees or slanted façades. Does not determine
geographic heading. Never use these estimates as verified capture metadata.
"""

import argparse
import json
import math
import os
from pathlib import Path

os.environ["OPENBLAS_NUM_THREADS"] = "1"  # Small dot products.
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter


def edge_normals(gray):
    """Project high-contrast, locally straight edges onto the unit sphere."""
    height, width = gray.shape
    dy, dx = np.gradient(gaussian_filter(gray, .82))
    xx, xy, yy = [gaussian_filter(c, 1.8) for c in (dx*dx, dx*dy, dy*dy)]
    angle = .5 * np.arctan2(2*xy, xx-yy)
    power = np.hypot(xx-yy, 2*xy)
    clarity = power / (xx+yy+1)
    strength = power * np.clip((clarity-.78)/.22, 0, 1)
    # Favor architecture. Omit zenith and likely bodies/camera support.
    strength[:80] = strength[height-216:] = 0
    count = min(6500, np.count_nonzero(strength > 1))
    if count < 500:
        raise ValueError("Too few straight edges")
    indices = np.argpartition(strength.ravel(), -count)[-count:]
    y, x = np.unravel_index(indices, gray.shape)
    lon = ((x+.5)/width-.5)*2*np.pi
    lat = (.5-(y+.5)/height)*np.pi
    # Unit tangent basis at this pixel, with longitude scale correction.
    east = np.cos(angle[y, x]) / np.cos(lat)
    north = -np.sin(angle[y, x])
    normals = np.column_stack((
        np.cos(lon)*east - np.sin(lon)*np.sin(lat)*north,
        np.cos(lat)*north,
        -np.sin(lon)*east - np.cos(lon)*np.sin(lat)*north,
    ))
    normals /= np.linalg.norm(normals, axis=1)[:, None]
    return normals, np.sqrt(strength[y, x])


def estimate(path):
    with Image.open(path) as image:
        if image.width != 2 * image.height:
            raise ValueError("Expected a complete equirectangular 2:1 image")
        image.draft("RGB", (1160, 580))
        gray = np.asarray(image.resize((1160, 580)).convert("L"), dtype=float)
    normals, weights = edge_normals(gray)
    # A projected vertical line belongs to a plane through camera and up.
    # Refine the direction shared by many of those planes (x, 1, z).
    x = z = 0.
    for span, radius in ((.53, .06), (.09, .029), (.022, .012), (.007, .009)):
        offsets = np.linspace(-span, span, 17)
        a, b = np.meshgrid(x+offsets, z+offsets)
        up = np.stack((a.ravel(), np.ones(a.size), b.ravel()))
        residual = normals @ up
        support = weights @ np.exp(-(residual/radius)**2)
        x, _, z = up[:, np.argmax(support)]
    # Reject weak or one-directional evidence. A lone pole cannot fix
    # both angles. Thresholds are review heuristics, not probabilities.
    vote = weights * np.exp(-((normals @ [x, 1, z])/.025)**2)
    if vote.sum() < .08 * weights.sum():
        raise ValueError("Too little evidence of a shared vertical")
    scatter = (normals * vote[:, None]).T @ normals / vote.sum()
    if np.linalg.eigvalsh(scatter)[1] < .05:
        raise ValueError("Vertical edges in too few directions")
    if abs(x) > .53 or abs(z) > .53:
        raise ValueError("Estimated tilt outside search window")
    return {
        "pitch": round(math.degrees(math.atan2(z, math.hypot(x, 1))), 2),
        "roll": round(math.degrees(math.atan(x)), 2),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("images", nargs="+", type=Path)
    files = parser.parse_args().images
    output = []
    failed = False
    for path in files:
        try:
            result = estimate(path)
        except (OSError, ValueError, Image.DecompressionBombError) as error:
            failed = True
            result = {"error": str(error)}
        output.append({"file": str(path), **result})
    print(json.dumps(output, indent=2))
    raise SystemExit(1 if failed else 0)
