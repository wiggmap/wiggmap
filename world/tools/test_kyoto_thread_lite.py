"""Fresh mobile profile without WebGL. Walk without spending or reloading.
Resource Timing counts bodies including cached entries, not billed traffic.
"""
from time import perf_counter
from test_kyoto import base, sync_playwright, which

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-webgl'])
    p=b.new_page(viewport=dict(width=390,height=844),has_touch=True,reduced_motion='reduce')
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
    def measure(name):
        counts=p.evaluate("""() => {
            const a=performance.getEntriesByType('resource')
            return {resources:a.length,bytes:a.reduce((s,r)=>s+r.encodedBodySize,0),
                external:a.filter(r=>new URL(r.name).origin!==location.origin).length}
        }""")
        print(name,counts,flush=True)
        assert not errors and not counts['external'],errors
    start=perf_counter()
    p.goto(base+'?lang=fr&view=place&id=kyoto&scene=today',wait_until='domcontentloaded')
    p.wait_for_selector('.kd-room')
    print('room ms',round((perf_counter()-start)*1000),flush=True)
    p.wait_for_timeout(500)
    measure('room')
    start=perf_counter()
    p.tap('[data-kd=leave]')
    for i,marker in enumerate(('lantern','curtain','door','tea','door','curtain','lattice','paper','cross')):
        p.wait_for_selector('#street[data-at="'+marker+'"] #kd-next:enabled')
        p.wait_for_selector('.k-shifting',state='detached')
        if i==0:print('lane ms',round((perf_counter()-start)*1000),flush=True)
        p.wait_for_timeout(625)
        if i in (0,3,8):measure(marker)
        p.tap('#kd-next')
        if marker=='tea':
            p.tap('[data-kd=skip]')
            p.wait_for_timeout(450)
            assert 'carrefour' in p.inner_text('#kd-next')
            p.tap('#kd-next')
    p.tap('[data-kd=route-foot]')
    p.wait_for_selector('.kd-report')
    assert '08:50' in p.inner_text('.kd-main')
    assert '1 200' in ' '.join(p.inner_text('.kd-main').split())
    p.wait_for_timeout(800)
    measure('report')
    b.close()
