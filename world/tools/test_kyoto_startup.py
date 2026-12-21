"""Launch from a local checkout served on WIGG_PORT (default 3000).

python world/tools/test_kyoto_startup.py
python world/tools/test_kyoto_startup.py --webkit
python world/tools/test_kyoto_startup.py --timeout  # includes two real 20 s stalls

Only the test page and the failed requests are mocked. WebGL, the renderer,
the imported modules, the street assets and the remaining requests are real.
"""
import os
import sys
from shutil import which
from time import monotonic

from playwright.sync_api import sync_playwright


base = 'http://127.0.0.1:' + os.getenv('WIGG_PORT', '3000') + '/world/'
probe = """async mode => {
    const {createView} = await import('./lib/kyoto-render.js')
    const canvas = document.createElement('canvas'), controller = new AbortController()
    const progress = [], attempts = []
    const get = canvas.getContext.bind(canvas)
    let gl
    canvas.getContext = (kind, options) => {
        if (kind !== 'webgl2') return get(kind, options)
        attempts.push(options)
        if (mode === 'denied' || (mode === 'low' && attempts.length === 1)) return null
        return gl = get(kind, options)
    }
    function onLoad(fraction){
        progress.push(fraction)
        if(progress.length !== 1) return
        if(mode === 'abort') controller.abort()
        if(mode === 'loss') gl.getExtension('WEBGL_lose_context').loseContext()
    }
    let error = '', colors = 0, view
    try {
        view = await createView(canvas, {progress:onLoad, signal:controller.signal})
        if(mode === 'low'){
            view.render({x:0, z:20, heading:0, t:2})
            const pixels = new Uint8Array(4 * canvas.width)
            gl.readPixels(0, 80, canvas.width, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
            colors = new Set(new Uint32Array(pixels.buffer)).size
        }
    } catch (e) {
        error = e.name === 'AbortError' ? e.name : e.message
    } finally {
        view?.dispose()
        view?.dispose()
    }
    await new Promise(resolve => setTimeout(resolve, 50))
    return {error, progress, attempts, colors, released: !gl || gl.isContextLost()}
}"""


def startup(browser, mode):
    page = browser.new_page()
    errors, requests, stalled = [], [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route(base+'startup-qa', lambda r: r.fulfill(body='<!doctype html>', content_type='text/html'))
    if mode in ('network', 'broken', 'timeout'):
        def intercept(route):
            requests.append(route.request.url)
            if mode == 'timeout':
                stalled.append(route)
                return
            if mode == 'broken' or len(requests) == 1:
                route.fulfill(status=503)
            else:
                route.continue_()
        page.route('**/media/kyoto/garden-maple.webp*', intercept)
    page.goto(base+'startup-qa')
    started = monotonic()
    result = page.evaluate(probe, mode)
    elapsed = monotonic() - started
    for route in stalled:
        route.abort()
    page.context.close()
    assert not errors, errors
    expected = dict(denied='WebGL2', broken='Texture:garden-maple', timeout='Texture:garden-maple',
                    loss='WebGLContextLost', abort='AbortError').get(mode, '')
    assert result['error'] == expected and result['released'], result
    if mode in ('network', 'broken', 'timeout'):
        assert len(requests) == 2, requests
    if mode == 'timeout':
        assert elapsed >= 39.9, elapsed
    if mode in ('low', 'denied'):
        assert len(result['attempts']) == 2 and not result['attempts'][1]['antialias'], result
    if mode == 'low':
        assert result['colors'] > 16, result
    if mode == 'abort':
        assert len(result['progress']) == 1, result
    if not expected:
        progress = result['progress']
        assert sorted(set(progress)) == progress and progress[-1] == 1, result
    print(mode, 'ok', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = (pw.webkit.launch(executable_path=pw.webkit.executable_path) if '--webkit' in sys.argv else
                   pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader']))
        try:
            for mode in ('low', 'network', 'broken', 'denied', 'loss', 'abort'):
                startup(browser, mode)
            if '--timeout' in sys.argv:
                startup(browser, 'timeout')
        finally:
            browser.close()
