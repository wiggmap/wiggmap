"""Keep offline renders tied to the exact checkout being validated."""
from pathlib import Path
import re

WORLD = Path(__file__).resolve().parents[1]
TYPES = {'.js':'text/javascript', '.webp':'image/webp', '.json':'application/json'}


def open_scene(page, root):
    # All fetches get fulfilled from the same directory as the manifest.
    # An unrelated dev server on the same port must not affect the bake.
    def local(route):
        url = route.request.url
        if url == root + 'stage':
            route.fulfill(status=200, content_type='text/html', body='<!doctype html>')
            return
        relative = url.removeprefix(root)
        if relative == url or not re.fullmatch(r'(?:media|lib)/[a-zA-Z0-9_./-]+', relative):
            route.abort()
            return
        path = (WORLD / relative).resolve()
        if path.suffix not in TYPES or not path.is_relative_to(WORLD) or not path.is_file():
            route.abort()
            return
        route.fulfill(status=200, content_type=TYPES[path.suffix], path=str(path))

    page.route('**/*',local)
    page.goto(root+'stage')
