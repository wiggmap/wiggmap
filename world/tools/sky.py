"""Precompute the procedural star field from the repository root in Chromium."""
import base64
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page()
    script=Path('world/tools/space.js').read_text().replace('export function sky','function sky')
    encoded=p.evaluate("""()=>{
    """+script+"""
        const scene=document.createElement('canvas')
        sky(scene)
        return scene.toDataURL('image/webp',0.92).split(',')[1]
    }""")
    Path('world/media/sky.webp').write_bytes(base64.b64decode(encoded))
    browser.close()
