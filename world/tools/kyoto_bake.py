"""Bake the artistic Kyoto scene into spherical stills, offline.

Start the local pilot server on port 3000 and use:
    python world/tools/kyoto_bake.py --self-test
    python world/tools/kyoto_bake.py --ids start tea
    python world/tools/kyoto_bake.py --all
    python world/tools/kyoto_bake.py --hd              # the 27 high-detail stops
    python world/tools/kyoto_bake.py --hd --ids tea    # regenerate only the salon

Requires Chromium, Playwright, Pillow (WebP), and FFmpeg (v360).
The optional orientation test also uses NumPy. No captures are uploaded.
"""
import argparse
import base64
import math
import re
import shutil
import subprocess
import tempfile
import time
from io import BytesIO
from pathlib import Path

from PIL import Image, features

WORLD = Path(__file__).resolve().parents[1]
MEDIA = WORLD / 'media' / 'kyoto'
HD_EXTRA = ('garden', 'garden1', 'garden2', 'garden3', 'water', 'water1', 'water2', 'water3', 'bank', 'bridge', 'gate', 'cedar')
FACE = 512
EQUIRECT = (2048, 1024)
HALF = math.pi / 2
# Keep cube edges away from exact 45° street corners. SwiftShader clips
# coplanar thin walls there on some stops. Cancel this yaw in the projection.
TURN = 22.5
# FFmpeg's rludfb convention viewed from *inside* the cube. For heading 0,
# the top edge of the zenith looks toward +Z and that of the nadir toward -Z.
ROTATIONS = [(HALF, 0), (-HALF, 0), (0, HALF), (0, -HALF), (0, 0), (math.pi, 0)]


def project(faces):
    """Stitch the six rectilinear images in RGB. No YUV subsampling at edges."""
    strip = Image.new('RGB', (6 * FACE, FACE))
    if len(faces) != 6:
        raise ValueError('Expected six faces')
    for col, image in enumerate(faces):
        if image.size != (FACE, FACE):
            raise ValueError(f'Unexpected face dimensions {image.size}')
        strip.paste(image, (col * FACE, 0))
    width, height = EQUIRECT
    vf = f'format=gbrp,v360=c6x1:equirect:in_forder=rludfb:interp=cubic:yaw={-TURN}:w={width}:h={height}'
    cmd = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-filter_threads', '1',
           '-f', 'rawvideo', '-s', f'{6 * FACE}x{FACE}', '-pix_fmt', 'rgb24', '-i', '-',
           '-vf', vf, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    frame = subprocess.run(cmd, input=strip.tobytes(), stdout=subprocess.PIPE,
                           check=True, timeout=90).stdout
    return Image.frombytes('RGB', EQUIRECT, frame)


def encode(image, hd=False):
    """Target 180–250 kB, allowing small, low-detail scenes to stay smaller."""
    if hd:
        buf = BytesIO()
        image.save(buf, 'WEBP', quality=78, method=4)
        return 78, buf.getvalue()
    lo, hi = 46, 94
    quality = 81
    best_fit = None
    while lo <= hi:
        buf = BytesIO()
        image.save(buf, 'WEBP', quality=quality, method=4)
        blob = buf.getvalue()
        if len(blob) <= 250_000:
            if len(blob) >= 180_000:
                return quality, blob
            best_fit = (quality, blob)
            lo = quality + 1
        else:
            hi = quality - 1
        quality = (lo + hi) // 2
    # Keep readable detail if an unusually complex scene exceeds the budget.
    return best_fit or (lo, blob)


def check_projection():
    """Analytic sky maps XYZ directions to RGB, including poles and edge rays."""
    import numpy as np
    y, x = np.indices((FACE, FACE), dtype=np.float32) + .5
    faces = []
    for h, p in ROTATIONS:
        h += math.radians(TURN)
        forward = np.array([math.cos(p)*math.sin(h), math.sin(p), -math.cos(p)*math.cos(h)])
        right = np.array([math.cos(h), 0, math.sin(h)])
        up = np.cross(right, forward)
        ray = forward + (2*x/FACE - 1)[:, :, None]*right + (1 - 2*y/FACE)[:, :, None]*up
        ray /= np.linalg.norm(ray, axis=2, keepdims=True)
        faces.append(Image.fromarray(np.uint8(np.rint(127.5 + 127.5*ray))))
    width, height = EQUIRECT
    result = np.asarray(project(faces))
    yaw = math.tau * ((np.arange(width) + .5) / width - .5)
    pitch = math.pi * (.5 - (np.arange(height)[:, None] + .5) / height)
    expected = (np.sin(yaw)*np.cos(pitch), np.sin(pitch), -np.cos(yaw)*np.cos(pitch))
    error = max(np.abs(result[:, :, i] - np.rint(127.5 + 127.5*v)).max()
                for i, v in enumerate(expected))
    if error > 3:
        raise ValueError(f'Projection or orientation mismatch. Maximum channel error {error}')
    print(f'{width}×{height}, maximum channel error {error:.0f}/255, centre −Z, right +X, top +Y')


INIT = """async size => {
    const {createView}=await import('./lib/kyoto-render.js')
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=size
    const view=await createView(canvas,{bake:true})
    const gl=canvas.getContext('webgl2')
    if(!gl?.getContextAttributes()?.preserveDrawingBuffer)
        throw Error('Baking requires a preserved WebGL2 drawing buffer')
    return {view,canvas,gl}
}"""

CAPTURE = """async ({view,canvas,gl},{point,angles,size}) => {
    const faces=[]
    for(const [heading,pitch] of angles){
        await view.render({x:point.x,z:point.z,heading,pitch,fov:90})
        if(gl.isContextLost())throw Error('WebGL2 context lost')
        if(canvas.width!==size || canvas.height!==size)
            throw Error('Render size must match the square bake canvas')
        faces.push(canvas.toDataURL('image/png').split(',')[1])
    }
    return faces
}"""


def bake(page, args):
    points = page.evaluate("""async () => {
        const {points}=await import('./lib/kyoto-plan.js')
        return points.map(({id,x,z})=>({id,x,z}))
    }""")
    plan = {p['id']: p for p in points}
    if not plan or len(plan) != len(points):
        raise ValueError('Plan is empty or contains duplicate point IDs')
    default_ids = list(plan)[:15] + list(HD_EXTRA) if args.hd else ['start']
    ids = list(plan) if args.all else list(dict.fromkeys(args.ids or default_ids))
    for key in ids:
        if key not in plan or not re.fullmatch(r'[a-zA-Z0-9_-]+', key):
            raise ValueError(f'Unknown or unsafe point ID {key!r}')
        if not all(math.isfinite(plan[key][field]) for field in ('x', 'z')):
            raise ValueError(f'Invalid position for {key}')
    view = page.evaluate_handle(INIT, FACE)
    angles = [(h + math.radians(TURN), p) for h, p in ROTATIONS]
    try:
        args.output.mkdir(parents=True, exist_ok=True)
        for pos, key in enumerate(ids, 1):
            start = time.monotonic()
            result = view.evaluate(CAPTURE, {'point': plan[key], 'angles': angles, 'size': FACE})
            faces = []
            for payload in result:
                with Image.open(BytesIO(base64.b64decode(payload, validate=True))) as face:
                    faces.append(face.convert('RGB'))
            if all(low == high for low, high in faces[4].getextrema()):
                raise ValueError(f'Blank front face at {key}')
            quality, blob = encode(project(faces), hd=args.hd)
            with Image.open(BytesIO(blob)) as decoded:
                decoded.load()
                if decoded.size != EQUIRECT or decoded.format != 'WEBP':
                    raise ValueError(f'Invalid WebP at {key}')
            path = args.output / f'{key}.webp'
            with tempfile.NamedTemporaryFile(dir=args.output, delete=False) as tmp:
                tmp.write(blob)
            Path(tmp.name).chmod(0o644)
            Path(tmp.name).replace(path)
            elapsed = time.monotonic() - start
            print(f'[{pos}/{len(ids)}] {path.name} · Q{quality} · {len(blob):,} bytes · {elapsed:.1f}s',
                  flush=True)
    finally:
        view.evaluate('({view})=>view.dispose()')
        view.dispose()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    targets = parser.add_mutually_exclusive_group()
    targets.add_argument('--ids', nargs='+', help='Specific stops (default: start or the HD selection)')
    targets.add_argument('--all', action='store_true', help='Render every stop in the current plan')
    targets.add_argument('--self-test', action='store_true', help='Check projection without a browser or files')
    parser.add_argument('--output', type=Path)
    parser.add_argument('--hd', action='store_true', help='4096×2048 Q78 instead of 2048×1024')
    parser.add_argument('--port', type=int, default=3000)
    args = parser.parse_args()
    global FACE, EQUIRECT
    if args.hd:
        FACE, EQUIRECT = 1024, (4096, 2048)
    if not args.output:
        args.output = MEDIA / ('hd' if args.hd else 'stills')
    if args.self_test:
        return check_projection()
    if not features.check('webp'):
        raise RuntimeError('Pillow needs WebP support')
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
            args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        try:
            page = browser.new_page(reduced_motion='reduce')
            page.goto(f'http://localhost:{args.port}/world/?lang=fr&view=saved',
                      wait_until='domcontentloaded', timeout=60000)
            bake(page, args)
        finally:
            browser.close()


if __name__ == '__main__':
    main()
