"""Local Chromium regression: python3 -B check_migration.py /path/to/compiled/public

Cold tab with a real June v3 registration, then upgrade at the unchanged /fr/
URL. All requests stay local. The offline case cuts *only* this origin, including
the service worker's own fetches, while navigator.onLine remains true.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import os
import shutil
import socket
import subprocess
import sys
import threading
import time

from playwright.sync_api import sync_playwright

# Run from a checkout with the archived June revision in Git history.
# For separate worktrees set WIGGMAP_GIT_DIR to a bare repo or a .git folder.
GIT_DIR = os.getenv('WIGGMAP_GIT_DIR', '.git')
JUNE = '1cb7f037dc94cd91f458ccb4b8ff4475d51f76a2'


def fixture(path):
    return subprocess.check_output(['git', '--git-dir', GIT_DIR, 'show', JUNE + ':' + path])


OLD = fixture('fr/index.html')
WORKER = fixture('sw.js')
assert b'id="heroTitle"' in OLD and b'wiggmap-v3' in WORKER


class Local(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store' if self.path=='/sw.js' else 'public, max-age=0, must-revalidate')
        # No external scripts, fonts, analytics or images from the historical HTML.
        self.send_header('Content-Security-Policy', "default-src 'self' 'unsafe-inline' data: blob:; connect-src 'self'; worker-src 'self'")
        super().end_headers()

    def do_GET(self):
        path = urlsplit(self.path).path
        if self.server.phase == 'cut':
            self.connection.shutdown(socket.SHUT_RDWR)
            self.close_connection = True
            return
        if self.server.phase == 'new':
            return super().do_GET()
        if path == '/sw.js':
            body, mime = WORKER, 'text/javascript'
        elif path == '/manifest.webmanifest':
            body, mime = b'{}', 'application/manifest+json'
        elif path in ('/', '/en/', '/fr/', '/es/'):
            body, mime = OLD, 'text/html'
        else:
            return self.send_error(404)
        self.send_response(200)
        self.send_header('Content-Type', mime + '; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def until(page, expression, seconds=10):
    # Evaluate directly rather than injecting eval into a page with production CSP.
    deadline = time.monotonic() + seconds
    while not page.evaluate(expression):
        assert time.monotonic() < deadline, 'Timed out: ' + expression
        page.wait_for_timeout(100)


NO_OLD = """async () => {
    const keys = await caches.keys()
    if (!keys.includes('wiggmap-v3')) return true
    const old = await caches.open('wiggmap-v3')
    for (const path of ['/', '/fr/', '/en/', '/es/']) {
        const res = await old.match(path)
        if (res && (await res.text()).includes('id="heroTitle"')) return false
    }
    return true
}"""


def preserved(page):
    assert page.evaluate("""async () => {
        if (localStorage.getItem('saved-project') !== 'kyoto') return false
        if (!document.cookie.split('; ').includes('saved-cookie=yes')) return false
        const res = await caches.match('/unrelated', {cacheName:'independent-test'})
        return res && (await res.text()) === 'keep'
    }"""), 'User state or independent cache changed'
    assert page.evaluate(NO_OLD), 'Old v3 HTML still available'


def check(page, home, navigations):
    page.wait_for_selector('#doorway button')
    assert 'Laquelle est la tienne' in page.inner_text('#life-title')
    assert page.url == home and not page.locator('#heroTitle').count(), page.url
    page.wait_for_timeout(950)
    assert 1 <= len(navigations) <= 2, ('Reload loop?', navigations)
    preserved(page)


def scenario(browser, server, mobile):
    home = 'http://127.0.0.1:%s/fr/' % server.server_port
    kind = 'mobile' if mobile else 'desktop'
    ctx = browser.new_context(locale='fr-FR', reduced_motion='reduce', is_mobile=mobile,
                              has_touch=mobile, viewport={'width': 390, 'height': 844} if mobile
                              else {'width': 1366, 'height': 768})
    ctx.set_default_timeout(30000)
    try:
        server.phase = 'old'
        seed = ctx.new_page()
        seed.add_init_script("localStorage.setItem('wigg_lang','fr')")
        seed.goto(home)
        until(seed, '!!navigator.serviceWorker.controller')
        until(seed, """async () => {
            const c=await caches.match('/fr/', {cacheName:'wiggmap-v3'})
            return c && (await c.text()).includes('id="heroTitle"')
        }""")
        seed.evaluate("""async () => {
            localStorage.setItem('saved-project', 'kyoto')
            document.cookie='saved-cookie=yes; Path=/; SameSite=Lax'
            const other = await caches.open('independent-test')
            await other.put('/unrelated', new Response('keep'))
        }""")
        server.phase = 'cut'
        old = seed.goto(home)
        assert old.from_service_worker and 'différente ailleurs' in seed.inner_text('#heroTitle')
        print(kind, 'v3 fallback reproduced', flush=True)
        seed.close()

        server.phase = 'new'
        p = ctx.new_page()
        nav = []
        p.on('framenavigated', lambda f: nav.append(f.url) if f == p.main_frame else None)
        p.goto(home, wait_until='commit')
        p.wait_for_selector('#doorway button')
        # The new page must update the previous worker without a test-only API call.
        until(p, NO_OLD, seconds=30)
        until(p, '!!navigator.serviceWorker.controller')
        check(p, home, nav)
        print(kind, 'same URL upgraded, navigation count', len(nav), flush=True)

        server.phase = 'cut'
        nav.clear()
        retry = p.goto(home, wait_until='domcontentloaded')
        assert retry.from_service_worker, 'Expected a controlled offline navigation'
        button = p.locator('button').first
        button.wait_for()
        assert not p.locator('#heroTitle, #life-title').count()
        print(kind, 'reconnect screen', retry.status, button.inner_text(), flush=True)
        p.wait_for_timeout(700)
        assert len(nav) == 1, ('Automatic reload while offline', nav)
        nav.clear()
        server.phase = 'new'
        if mobile:
            button.click()
        # On desktop the site recovers but the browser never went offline.
        # Wait for the worker page to probe the site and retry on its own.
        check(p, home, nav)
        print(kind, 'manual' if mobile else 'automatic', 'retry OK, stored data preserved, no reload loop', flush=True)
        for language, prompt in [('es', 'Reintentar'), ('en', 'Try again')]:
            server.phase = 'cut'
            url = home.replace('/fr/', '/'+language+'/')+'?view=place&id=kyoto'
            response = p.goto(url, wait_until='domcontentloaded')
            assert response.from_service_worker and response.status == 503
            assert p.inner_text('button') == prompt
            server.phase = 'new'
            with p.expect_navigation(wait_until='domcontentloaded'):
                p.evaluate("dispatchEvent(new Event('online'))")
            p.wait_for_selector('#stage h1')
            assert p.url == url and p.get_attribute('html', 'lang') == language
            preserved(p)
            print(kind, language, 'reconnected to original city link', flush=True)
    finally:
        ctx.close()


def main(root):
    root = root.resolve()
    assert (root / 'sw.js').read_bytes() != WORKER, 'Pass the new build directory'
    assert b'<base href="/world/">' in (root / 'fr/index.html').read_bytes()
    ThreadingHTTPServer.request_queue_size = 64
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Local, directory=str(root))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=[
                    '--disable-background-networking', '--disable-webgl', '--disable-dev-shm-usage',
                    '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
                for mobile in (False, True):
                    scenario(browser, server, mobile)
                browser.close()
        finally:
            server.shutdown()


if __name__ == '__main__':
    main(Path(sys.argv[1]))
