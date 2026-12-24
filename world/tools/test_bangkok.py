"""Bangkok, from the river to the grill. Run against the local private screening."""
import json
from pathlib import Path
from test_voyage import base,errors,page,playing,shot,sync_playwright,which
from arrival import timing

def chapters(browser,lang,width,height):
    p=page(browser,width,height)
    label=f'stops-{width}'
    click=p.tap if width<800 else p.click
    p.goto(base+'?view=voyage&via=play&id=bangkok&lang='+lang)
    playing(p,.22)
    v=p.locator('#voyage video')
    plan=json.loads(Path(__file__).with_name('arrivals.json').read_text())['bangkok']
    fps,total=timing('bangkok')
    cues=p.evaluate("async()=> (await import('./lib/voyage-reels.js')).reels.bangkok.scenes")
    assert len(cues)==len(plan)==9
    frame=4*fps
    for (time,_,_),entry in zip(cues,plan):
        assert time==frame/fps,(time,frame)
        frame+=entry['frames']
    assert v.evaluate('v=>v.duration')==frame/fps==total
    click('#vy-chapters')
    p.wait_for_selector('dialog[open] [data-chapter]')
    assert v.evaluate('v=>v.paused')
    assert p.locator('[data-chapter]').count()==9
    p.wait_for_timeout(480)
    shot(p,label+'-list')
    for n in (5,0,1,2,3,4,6,7,8):
        if n!=5:click('#vy-chapters')
        click(f'dialog[open] [data-chapter="{n}"]')
        time,title,_=cues[n]
        playing(p,time+.1)
        p.wait_for_function('t=>document.querySelector(".vy-place strong").textContent===t',arg=title)
        assert v.evaluate('v=>v.currentTime')<time+1.6
        if n in [2,3,5,7]:shot(p,label+'-'+str(n))
    p.wait_for_selector('.vy-end')
    p.wait_for_timeout(600)
    shot(p,label+'-end')
    click('#vy-revisit')
    click('[data-chapter="3"]')
    playing(p,cues[3][0]+.1)
    p.keyboard.press('ArrowRight')
    playing(p,cues[4][0]+.1)
    p.keyboard.press('ArrowLeft')
    p.wait_for_function('()=>document.querySelector("video").currentTime<16')
    click('#vy-chapters')
    p.keyboard.press('Escape')
    p.wait_for_selector('#vy-continue')
    click('#vy-continue')
    click('#vy-info')
    assert p.locator('dialog[open] .vy-notes a[href*="pexels.com/video/"]').count()==len(plan)
    p.keyboard.press('Escape')
    click('#vy-skip')
    click('#vy-replay')
    p.wait_for_selector('[data-phase=orbit]')
    assert v.evaluate('v=>v.currentTime<4')
    p.close()
    print('OK',width,lang,'9 chapters + replay, keyboard, credits',flush=True)

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-webgl'])
        for lang,w,h in [('fr',1366,800),('fr',390,844),('es',320,640),('en',740,360)]:
            chapters(b,lang,w,h)
        b.close()
    assert not errors,errors
