"""Private Kyoto edit. Supply licensed takes separately (see project-brain/kyoto-arrivee.md).
FFmpeg with libvidstab/libx264, Python 3, scipy and numpy. Re-encode no original audio.
Usage: python3 world/tools/kyoto-arrival.py TAKES OUTPUT [wide|tall]
"""
from pathlib import Path
import os
import subprocess as sp
import sys
import tempfile

import numpy as np
from scipy import signal
from scipy.io.wavfile import write

os.environ["OMP_NUM_THREADS"] = "2"
FPS = 30
CUES = [0, 4, 6.2, 10, 13.4, 16.6, 24.4]
ROOT = Path(sys.argv[1]).resolve()
OUTPUT = Path(sys.argv[2]).resolve()
OUTPUT.mkdir(exist_ok=True, parents=True)

def ff(*args):
    sp.run(["ffmpeg","-v","error","-nostdin","-y","-filter_threads","1","-threads","2",*args],check=True)

def score(path):
    # A short original sound design. Wind opens up into wheels on rails,
    # carriage rhythm and the quieter sound of steps on stone. No samples.
    sr = 44100
    rng = np.random.default_rng(108)
    x = np.arange(round(sr*CUES[-1]))/sr
    stereo = np.zeros((2,len(x)))
    def blend(start,end,amp,wave,pan=0):
        i = int(sr*start)
        t = x[i:round(sr*end)]-start
        mono = amp*wave(t)
        p = pan(t) if callable(pan) else pan
        stereo[:,i:i+len(t)] += mono*np.array([np.sqrt(1-p),np.sqrt(1+p)]).reshape(2,-1)
    def noise(t,lo,hi):
        u = signal.sosfilt(signal.butter(3,[lo,hi],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(len(t)))
        return u/(u.std()+1e-8)
    def env(t):
        return np.sin(np.pi*t/(t[-1]+1/sr))**2
    for side in (-.68,.68):
        blend(0,7,.034,lambda t:env(t)*noise(t,100,450),side)
        blend(2.6,5.1,.022,lambda t:env(t)*noise(t,600,2100),side)
        blend(5.2,11.3,.047,lambda t:env(t)*noise(t,55,175),side)
        blend(7.7,10.6,.032,lambda t:env(t)*noise(t,500,1650),lambda t:.67*np.cos(np.pi*t/2.9))
        blend(9.7,14,.034,lambda t:env(t)**.45*noise(t,76,214),side)
        blend(12.9,17.1,.017,lambda t:env(t)**.4*noise(t,280,1150),side)
        blend(16,24.3,.01,lambda t:env(t)**.35*noise(t,480,1000),side)
    for start in np.arange(9.95,13.1,.61):
        for d in (0,.107):
            blend(start+d,start+d+.2,.06,lambda t:(1-np.exp(-170*t))*np.exp(-30*t)*noise(t,90,480),.17)
    for i in range(13):
        at=16.78+i*.512+rng.uniform(-.027,.027)
        blend(at,at+.23,.034,lambda t:(1-np.exp(-130*t))*np.exp(-25*t)*(noise(t,160,490)+.45*noise(t,1800,4100)),(-1)**i*.26)
    for start,note,length,level in [(0,0,6,.10),(1.2,7,5,.06),(3.8,14,4,.059),(4.5,19,4,.043),
                                   (6,2,6,.052),(8.1,9,5,.058),(10,12,4,.036),(12,16,5,.038),
                                   (13.38,4,5,.058),(15.2,11,4,.039),(16.55,0,7.8,.11),
                                   (17.02,7,6,.067),(18.3,14,5.9,.05),(19.8,19,4.59,.05),(21,16,3.39,.046)]:
        f=146.832*2**(note/12)
        for k,side in [(1,-.38),(1.003,.38),(2.002,.13)]:
            blend(start,start+length,level*(.27 if k>2 else .85),lambda t:env(t)**.6*np.sin(2*np.pi*f*k*t),side)
    stereo *= np.clip((CUES[-1]-x)*1.6,0,1)
    write(path,sr,(np.tanh(stereo.T*1.85)*29500).astype('<i2'))

def edit(shape):
    tall=shape=='tall'
    w,h=(608,1080) if tall else (1280,720)
    size=f'{w}:{h}'
    vf=[]
    args=[]
    def add(name,seek,filters):
        i=len(vf)
        n=round(FPS*(CUES[i+1]-CUES[i]))
        args.extend(['-threads','2']+(['-ss',str(seek)] if seek else [])+['-i',str(ROOT/name)])
        vf.append(f'[{i}:v]{filters},scale={size}:flags=lanczos,setsar=1,format=yuv420p,trim=end_frame={n},settb=1/30,setpts=N[v{i}]')
    # A portrait map rendered by the atlas retains the curvature of the Earth.
    add('kyoto-orbit-tall.mp4' if tall else 'orbit.mp4',0,'null')
    # This oblique geographical transition is labelled as a photograph.
    aw,ah=(844,1500) if tall else (2666,1500)
    add('air.jpg',0, f"crop={aw}:{ah}:iw*0.49-{aw//2}:20,format=yuv444p,"
        f"zoompan=z='1.02+0.33*(1-(1-on/66)^2)':x='iw*0.49-iw/zoom/2':y='ih*0.56-ih/zoom/2':d=66:s={w}x{h}:fps=30,"
        "fade=in:0:16:color=0xdce4ec,eq=contrast=1.05:saturation=1.09")
    def crop(center):
        return f"crop=608:1080:'iw*({center})-304':0" if tall else "null"
    add('platform.mp4',3.76,"fps=30,"+crop("0.445-0.085*(n/114)^2")+",eq=gamma=1.055:saturation=1.06")
    add('eiden.webm',10.77,crop('.59')+",eq=gamma=1.08:contrast=1.04:saturation=1.04")
    # The covered arcade is much sharper than the dark end of the market take.
    add('market.webm',5.86,"format=yuv420p,vidstabtransform=input=nishiki.trf:smoothing=26:crop=black:optzoom=0:interpol=bilinear,"
        +('crop=474:842:614:168' if tall else 'crop=1492:840:178:168')
        +",eq=contrast=1.03:gamma=1.04:saturation=1.04,unsharp=5:5:0.31:3:3:0")
    add('walk.mp4',2.02,crop("0.407+0.104*(0.5-0.5*cos(PI*n/234))")
        +",eq=gamma=1.075:gamma_r=1.035:gamma_b=0.985:saturation=1.12")
    vf.append(''.join(f'[v{i}]' for i in range(6))+'concat=n=6:v=1:a=0,settb=1/30,setpts=N[v]')
    name=OUTPUT/f'kyoto-arrival-{shape}'
    ff(*args,'-i','score.wav','-filter_complex_threads','1','-filter_complex',';'.join(vf),
       '-map','[v]','-map','6:a','-map_metadata','-1','-sn','-dn','-r','30','-fps_mode','cfr',
       '-c:v','libx264','-preset','veryfast','-threads','2','-crf','19','-maxrate','2010k' if tall else '2880k','-bufsize','3600k',
       '-g','45','-force_key_frames',','.join(str(q) for q in CUES[1:-1]),'-pix_fmt','yuv420p',
       '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
       '-c:a','aac','-b:a','112k','-movflags','+faststart',str(name)+'.mp4')
    streams=sp.check_output(['ffprobe','-v','error','-show_entries','stream=duration','-of','default=nk=1:nw=1',str(name)+'.mp4']).splitlines()
    if len(streams)!=2 or any(abs(float(t)-CUES[-1])>.04 for t in streams):
        raise ValueError(f'Unexpected track durations {streams}')
    ff('-ss','19.4','-i',str(name)+'.mp4','-frames:v','1','-quality','90',str(name)+'.webp')

with tempfile.TemporaryDirectory(dir=OUTPUT) as tmp:
    os.chdir(tmp)
    score('score.wav')
    ff('-ss','5.86','-i',str(ROOT/'market.webm'),'-an','-frames:v','109',
       '-vf','format=yuv420p,vidstabdetect=shakiness=8:accuracy=14:stepsize=6:mincontrast=0.16:result=nishiki.trf','-f','null','-')
    for aspect in sys.argv[3:] or ['wide','tall']:
        edit(aspect)
