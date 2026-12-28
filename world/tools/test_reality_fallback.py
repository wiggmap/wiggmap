"""Chromium loss of a WebGL context, constrained CPU and missing frames."""
from test_kyoto import base, check, errors, page, which, sync_playwright


def verify():
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
        p=page(browser,1366,768)
        p.set_default_timeout(25000)
        dev=p.context.new_cdp_session(p)
        dev.send('Emulation.setCPUThrottlingRate',{'rate':4})
        p.goto(base+'reality.html?city=kyoto&lang=fr&quality=low')
        p.wait_for_selector('#view[data-index="3"] .arrive[data-renderer=webgl] canvas')
        assert p.evaluate("""() => {
            const c=document.querySelector('#view .arrive canvas')
            c.getContext('webgl').getExtension('WEBGL_lose_context').loseContext()
            return true
        }""")
        p.wait_for_selector('#view[data-index="3"] .arrive[data-renderer=canvas] canvas')
        p.keyboard.press('ArrowLeft')
        p.wait_for_timeout(800)
        check(p,'context-loss')
        p.locator('#next').click()
        p.wait_for_selector('#view[data-index="4"][aria-busy=false]')
        dev.send('Emulation.setCPUThrottlingRate',{'rate':1})
        p.close()
        p=page(browser,375,670)
        # A failed HD photo must trigger the lightweight tier. If both are
        # missing the old image, position and credit must remain together.
        p.route('**/new-york/01.webp',lambda r:r.abort())
        p.route('**/02.webp',lambda r:r.abort())
        p.goto(base+'reality.html?city=new-york&lang=fr&quality=high')
        p.wait_for_selector('#view[data-index="0"]')
        assert p.evaluate("performance.getEntriesByType('resource').some(e=>e.name.endsWith('lite/01.webp'))")
        p.locator('#next').click()
        p.wait_for_selector('#notice:has-text("Photo indisponible")')
        assert p.locator('#view').get_attribute('data-index')=='0'
        assert 'CartographDots' in p.locator('#credit').inner_text()
        p.unroute('**/02.webp')
        p.locator('#next').click()
        p.wait_for_selector('#view[data-index="1"]')
        check(p,'retry')
        assert not errors,errors
        browser.close()


if __name__=='__main__':verify()
