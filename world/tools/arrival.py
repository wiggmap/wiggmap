"""Render the existing atlas, then splice in an approved picture edit.
Run against the loopback pilot only. Never fetch stock, publish or overwrite cuts.
Usage: python world/tools/arrival.py OUTDIR --orbit kyoto bangkok lisbon
       python world/tools/arrival.py OUTDIR --assemble kyoto INPUTDIR score.wav
       python world/tools/arrival.py OUTDIR --cut kyoto edit.mp4 score.wav
"""
from pathlib import Path
import argparse, hashlib, json, os, re, shutil, subprocess as sp
from fractions import Fraction
from playwright.sync_api import sync_playwright

base='http://127.0.0.1:'+os.getenv('WIGG_PORT','3000')+'/world/'
# Per-film timing is also checked against the player by test_voyage.py.
def timing(city):
    return (25,30) if city=='bangkok' else (30,18)

def render(out,cities,portrait=False):
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader'])
        page=browser.new_page(viewport=dict(width=608,height=1080) if portrait else dict(width=1280,height=720))
        page.on('pageerror',lambda e: print(e,flush=True))
        page.route(base+'render.html',lambda r:r.fulfill(content_type='text/html',body="""
          <link rel=stylesheet href="orbit.css"><link rel=stylesheet href="voyage.css">
          <body data-view=voyage><img id=sky src="media/sky.webp" alt="">
          <div id=system><div id=planet><canvas></canvas></div></div>
          <div id=stage><div id=voyage data-phase=orbit>
          <canvas></canvas><div class=vy-mark><i></i></div></div></div>
          <style>.vy-mark i:after{animation:none;opacity:.5}</style>"""))
        page.goto(base+'render.html')
        page.evaluate("""async()=>{
          const {Planet}=await import('./lib/planet.js'),{load,db}=await import('./lib/catalog.js')
          const {approach,descent}=await import('./lib/voyage-orbit.js'),{reels}=await import('./lib/voyage-reels.js')
          const mount=document.querySelector('#voyage'),host=document.querySelector('#planet')
          const earth=new Planet(host,{draw(){}})
          // Draw synchronously. An offscreen worker would otherwise lag a frame.
          host.querySelector('canvas').transferControlToOffscreen=undefined
          await Promise.all([load(),earth.load()])
          window.prepare=async id=>{
            window.orbit?.close()
            window.orbit=approach({p:db[id],earth,mount,reel:reels[id]})
            orbit.prepare()
            for(let i=0;i<200&&!orbit.ready();i++)await new Promise(r=>setTimeout(r,40))
            if(!orbit.ready())throw new Error('Missing orbital layer for '+id)
            await new Promise(r=>setTimeout(r,300))
            return descent
          }
        }""")
        for city in cities:
            fps,_=timing(city)
            span=page.evaluate('id=>prepare(id)',city)
            assert span==4
            output=out/(city+('-orbit-tall.mp4' if portrait else '-orbit.mp4'))
            print('render',output,flush=True)
            cmd=['ffmpeg','-v','error','-n','-f','image2pipe','-framerate',str(fps),'-i','pipe:0',
                 '-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-crf','14','-threads','2',str(output)]
            with sp.Popen(cmd,stdin=sp.PIPE) as encoder:
                for i in range(fps*span):
                    page.evaluate('t=>orbit.draw(t)',i/fps)
                    encoder.stdin.write(page.screenshot(type='jpeg',quality=97))
            if encoder.returncode:raise RuntimeError('ffmpeg')
        browser.close()

def duration(path):
    return float(sp.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(path)]))

GRADES={
    "neutral":"null",
    "river":"eq=gamma=1.025:contrast=1.06:saturation=1.135,colorbalance=rh=0.024:bh=-0.018",
    "daylight":"eq=gamma=1.025:saturation=0.98,colorbalance=rm=0.018:bm=-0.014",
    "city":"eq=contrast=1.04:saturation=1.08:gamma=1.015",
    "bluehour":"eq=gamma=1.05:contrast=1.03:saturation=1.035",
    "neon":"eq=gamma=1.155:contrast=1.023:saturation=1.08,colorbalance=bs=0.018:rm=0.01",
    "grill":"eq=gamma=1.018:saturation=1.015",

    "lane":"eq=gamma=1.065:gamma_r=1.035:gamma_b=0.985:saturation=1.13",
    "close":"eq=gamma=1.035:gamma_r=1.02:gamma_b=0.99:saturation=1.04",
    "canal":"eq=contrast=1.065:saturation=0.935:brightness=0.003:gamma=1.012:gamma_g=1.016:gamma_r=1.014:gamma_b=0.965",
    "square":"eq=contrast=1.018:saturation=1.07:gamma=1.035,colorbalance=rh=0.012:bh=-0.018:rm=0.013:bm=-0.012",
    "tram":"eq=contrast=1.05:saturation=1.07:gamma=1.045,colorbalance=rh=0.024:bh=-0.035:rm=0.018:bm=-0.024",
}

def sequence(city,root):
    """Allow only exact, locally curated sources. No raw FFmpeg expressions in the manifest."""
    plan=json.loads(Path(__file__).with_name('arrivals.json').read_text())[city]
    fps,total=timing(city)
    if not 1<=len(plan)<=12 or sum(s['frames'] for s in plan)!=(total-4)*fps:
        raise ValueError('Shot lengths do not match city timeline')
    args,filters,tags=[],[],[]
    for i,shot in enumerate(plan,1):
        asset=shot['asset']
        if not re.fullmatch('[a-zA-Z0-9_-]+',asset):raise ValueError('Invalid source id')
        path=Path(root)/(asset+'.mp4')
        with path.open('rb') as src:
            if hashlib.file_digest(src,'sha256').hexdigest()!=shot['sha256']:
                raise ValueError('Source file differs from reviewed cut: '+asset)
        info=json.loads(sp.check_output(['ffprobe','-v','error','-select_streams','v:0',
            '-show_entries','stream=avg_frame_rate,width,height','-of','json',str(path)]))['streams'][0]
        step,start,count=(shot[k] for k in ('stride','start','frames'))
        # A single fixed cadence per master. Sample only real source frames.
        hz=float(Fraction(info['avg_frame_rate']))
        if (step not in (1,2,3) or min(abs(hz-n) for n in (25,30,50,60))>.065
                or not .83<=fps*step/hz<=1.26):
            raise ValueError('Unexpected source rate')
        w,h,x,y=shot.get('crop',[info['width'],info['height'],0,0])
        if (not all(type(n) is int and n>=0 for n in (start,step,count,w,h,x,y))
            or not count or w<1280 or w*9!=h*16 or w+x>info['width'] or h+y>info['height']):
            raise ValueError('Invalid timing or crop')
        args+=['-threads','2','-i',str(path)]
        tag=f'[shot{i}]'
        filters.append(f'[{i}:v]trim=start_frame={start}:end_frame={start+count*step},'
                       f"select='not(mod(n,{step}))',crop={w}:{h}:{x}:{y},scale=1280:720:flags=lanczos,"
                       f"{GRADES[shot['grade']]},setsar=1,format=yuv420p,settb=1/{fps},setpts=N{tag};")
        tags.append(tag)
    # Set time base explicitly after concat, which uses microseconds.
    filters.append(''.join(tags)+f'concat=n={len(tags)}:v=1:a=0,settb=1/{fps},setpts=N,fps={fps}:eof_action=pass[b];')
    return args,''.join(filters),len(tags)+1

def cut(out,city,edit,score,assemble=False):
    fps,total=timing(city)
    if abs(duration(score)-total)>.02:raise ValueError('Score duration mismatch')
    if assemble:
        inputs,shots,audio=sequence(city,edit)
    else:
        if abs(duration(edit)-(total-4))>.02:raise ValueError('Picture duration mismatch')
        inputs,shots,audio=['-i',edit],f'[1:v]fps={fps},setsar=1[b];',2
    target=out/(city+'.mp4')
    # Force a keyframe on each edit to make chapter selection inexpensive.
    cues=[4.]
    if assemble:
        for shot in json.loads(Path(__file__).with_name('arrivals.json').read_text())[city][:-1]:
            cues.append(cues[-1]+shot['frames']/fps)
    # One common timebase and pre-lap through the cloud layer, no motion interpolation.
    cmd=['ffmpeg','-n','-v','error','-i',str(out/(city+'-orbit.mp4')),*inputs,'-i',score,
       '-filter_complex_threads','1','-filter_complex',
       f'[0:v]fps={fps},setsar=1,tpad=stop_mode=clone:stop_duration=0.5[a];'
       +shots+'[a][b]xfade=transition=fade:duration=0.5:offset=4,format=yuv420p[v]',
       '-map','[v]','-map',f'{audio}:a','-map_metadata','-1','-metadata','title=WiggMap · '+city.title(),
       '-c:v','libx264','-threads','2','-preset','fast','-crf','20','-maxrate','3100k','-bufsize','4700k',
       '-g',str(2*fps),'-force_key_frames',','.join(f'{cue:.3f}' for cue in cues),'-c:a','aac','-b:a','144k','-af',f'volume=7dB,afade=t=out:st={total-.4}:d=0.4',
       '-movflags','+faststart',str(target)]
    sp.run(cmd,check=True)
    if abs(duration(target)-total)>.02:raise ValueError('Unexpected export duration')
    count=sp.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','default=noprint_wrappers=1:nokey=1',str(target)])
    if int(count)!=total*fps:raise ValueError('Incomplete video')
    sp.run(['ffmpeg','-n','-v','error','-ss','7','-i',str(target),'-frames:v','1','-vf','scale=448:252','-quality','85',str(out/(city+'-still.webp'))],check=True)
    if len(cues)>2:
        # Derive a single contact sheet from the final cut. It is only loaded
        # on demand by the chapter menu, never by the atlas.
        samples=[round((a+b)*fps/2) for a,b in zip(cues,cues[1:]+[total])]
        selected='+'.join(f'eq(n,{frame})' for frame in samples)
        sp.run(['ffmpeg','-n','-v','error','-threads','2','-i',str(target),'-frames:v','1',
            '-vf',f"select='{selected}',scale=320:180,tile=1x{len(cues)}",'-quality','85',
            str(out/(city+'-stops.webp'))],check=True)
    print(city,target.stat().st_size,'bytes')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('out',type=Path)
    parser.add_argument('--portrait',action='store_true',help='Render a 608 x 1080 flight with --orbit')
    selection=parser.add_mutually_exclusive_group(required=True)
    selection.add_argument('--orbit',nargs='+')
    selection.add_argument('--cut',nargs=3,metavar=('CITY','EDIT','SCORE'))
    selection.add_argument('--assemble',nargs=3,metavar=('CITY','SOURCE_DIR','SCORE'))
    a=parser.parse_args()
    if any(not re.fullmatch('[a-z0-9-]+',s) for s in (a.orbit or (a.cut or a.assemble)[:1])):parser.error('Invalid city id')
    a.out.mkdir(parents=True,exist_ok=True)
    if a.orbit:render(a.out,a.orbit,a.portrait)
    elif a.assemble:cut(a.out,*a.assemble,assemble=True)
    else:cut(a.out,*a.cut)
