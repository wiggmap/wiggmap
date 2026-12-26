"""The arrival film for Kyoto: three filmed shots, three photographs set in
motion with their depth. Every source is under a Creative Commons licence and
credited in lib/films.js.
    python3 world/tools/kyoto-film.py depth-model.onnx"""
import subprocess,sys,tempfile
from pathlib import Path
import cv2,numpy as np,onnxruntime as ort
root=Path(__file__).resolve().parents[2]
photos=root/'world/media/documentary';clips=root/'.archive-originals/documentary';out=root/'world/media/films'
out.mkdir(exist_ok=True)
FPS=25;FADE=9
net=ort.InferenceSession(sys.argv[1],providers=['CPUExecutionProvider'])
def depth(img):
    x=cv2.resize(img,(518,518),interpolation=cv2.INTER_AREA)[:,:,::-1].astype(np.float32)/255
    x=((x-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype(np.float32)
    d=net.run(None,{net.get_inputs()[0].name:x})[0].squeeze();lo,hi=np.percentile(d,[.5,99.5])
    d=cv2.resize(np.clip((d-lo)/(hi-lo),0,1).astype(np.float32),(img.shape[1]//2,img.shape[0]//2))
    return cv2.GaussianBlur(cv2.dilate(d,np.ones((9,9),np.uint8)),(0,0),3)
# name, seconds, start (video) or camera (photo: move x, move y, push), focus x wide, focus x tall
shots=[('yasaka',4.2,(-.018,.006,.17),.5,.36),('gion',3.4,(.016,0,.2),.5,.5),('fushimi',3.8,1.6,.5,.5),
       ('nishiki',3.6,2.2,.5,.42),('kamogawa',4.0,7.15,.5,.32),('togetsu',4.6,(-.045,0,.06),.5,.5)]
grade=np.clip(((np.linspace(0,1,256)**.96)*1.03-.012)*255,0,255)
def tone(f):
    # One light for the whole film: slightly warm highlights, open shadows.
    f=cv2.LUT(f,grade.astype(np.uint8))
    return cv2.LUT(f,np.dstack([np.clip(np.arange(256)*k,0,255).astype(np.uint8) for k in(.965,1.,1.025)]))
def still(name,n,move,w,h,focus):
    img=cv2.imread(str(photos/(name+'.webp')));d=depth(img);H,W=img.shape[:2]
    over=.9;ch=int(H*over);cw=int(ch*w/h)
    if cw>W*over:cw=int(W*over);ch=int(cw*h/w)
    x0=np.clip(W*focus-cw/2,0,W-cw);y0=(H-ch)*(.62 if h>w else .55)
    gx,gy=np.meshgrid(np.linspace(0,1,w,dtype=np.float32),np.linspace(0,1,h,dtype=np.float32))
    ux=(x0+gx*cw)/W;uy=(y0+gy*ch)/H
    for i in range(n):
        s=i/(n-1);s=s*s*(3-2*s)*.35+s*.65
        ex,ey,push=move[0]*(s-.5)*2,move[1]*(s-.5)*2,move[2]*s
        qx,qy=ux,uy
        for _ in range(7):
            z=cv2.remap(d,(qx*d.shape[1]).astype(np.float32),(qy*d.shape[0]).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
            k=1/(1+push*(z*.8+.2));qx=.5+(ux-.5-ex*(z-.3))*k;qy=.52+(uy-.52-ey*(z-.3))*k
        yield tone(cv2.remap(img,(qx*W).astype(np.float32),(qy*H).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT))
def clip(name,n,start,w,h,focus,tmp):
    src=clips/(name+'.mp4');t=tmp/(name+'.trf');st=tmp/(name+'.mp4')
    if not st.exists():
        subprocess.check_call(['ffmpeg','-v','error','-y','-i',str(src),'-vf',f'vidstabdetect=shakiness=6:accuracy=12:result={t}','-f','null','-'])
        subprocess.check_call(['ffmpeg','-v','error','-y','-i',str(src),'-vf',f'vidstabtransform=input={t}:smoothing=22:zoom=4:interpol=bicubic,unsharp=5:5:.5,fps={FPS}','-crf','12',str(st)])
    v=cv2.VideoCapture(str(st));v.set(cv2.CAP_PROP_POS_MSEC,start*1000)
    for i in range(n):
        ok,f=v.read()
        if not ok:break
        H,W=f.shape[:2];ch=H;cw=int(H*w/h)
        if cw>W:cw=W;ch=int(W*h/w)
        x=int(np.clip(W*focus-cw/2,0,W-cw));y=(H-ch)//2
        yield tone(cv2.resize(f[y:y+ch,x:x+cw],(w,h),interpolation=cv2.INTER_CUBIC))
def film(tag,w,h,crf):
    with tempfile.TemporaryDirectory() as t:
        pipe=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{w}x{h}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','slow','-b:v',crf,'-maxrate','3200k','-bufsize','5000k','-pix_fmt','yuv420p','-movflags','+faststart',str(out/f'kyoto-{tag}.mp4')],stdin=subprocess.PIPE)
        tail=[];first=None;count=0
        for name,sec,how,wide,tall in shots:
            n=round(sec*FPS);focus=tall if h>w else wide
            frames=list(still(name,n,how,w,h,focus) if isinstance(how,tuple) else clip(name,n,how,w,h,focus,Path(t)))
            if first is None:first=[f.copy() for f in frames[:FADE]];frames=frames[FADE:];cv2.imwrite(str(out/f'kyoto-{tag}.webp'),frames[0],[cv2.IMWRITE_WEBP_QUALITY,78])
            else:
                for i in range(FADE):frames[i]=cv2.addWeighted(tail[i],1-(i+1)/(FADE+1),frames[i],(i+1)/(FADE+1),0)
            print(name,round(count/FPS,2),flush=True)
            tail=frames[-FADE:]
            for f in frames[:-FADE]:pipe.stdin.write(f.tobytes());count+=1
        # The last dissolve leads back to the first frame: the loop has no seam.
        for i in range(FADE):pipe.stdin.write(cv2.addWeighted(tail[i],1-(i+1)/(FADE+1),first[i],(i+1)/(FADE+1),0).tobytes());count+=1
        pipe.stdin.close();pipe.wait();print(tag,count/FPS,'s')
film('wide',1280,720,'1650k');film('tall',608,1080,'1150k')
