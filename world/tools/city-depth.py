"""Depth maps for the pictures in media/cities, one small file per city.
    python3 tools/city-depth.py model.onnx [id ...]
Model: Depth Anything V2 small, ONNX. Red = distance (0 far, 1 near),
green = leaves, blue = lamps and windows that glow."""
import sys
from pathlib import Path
import cv2,numpy as np,onnxruntime as ort
model,*only=sys.argv[1:]
folder=Path(__file__).resolve().parents[1]/'media/cities'
(folder/'depth').mkdir(exist_ok=True)
net=ort.InferenceSession(model,providers=['CPUExecutionProvider'])
name=net.get_inputs()[0].name
for source in sorted(folder.glob('*.webp')):
    if only and source.stem not in only:continue
    picture=cv2.imread(str(source));h,w=picture.shape[:2]
    W,H=(576,384) if w>h else (448,448)
    x=cv2.resize(picture,(518,518),interpolation=cv2.INTER_AREA)[:,:,::-1].astype(np.float32)/255
    x=((x-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype(np.float32)
    d=net.run(None,{name:x})[0].squeeze()
    lo,hi=np.percentile(d,[.5,99.5])
    d=cv2.resize(np.clip((d-lo)/(hi-lo),0,1).astype(np.float32),(W,H))
    # Widen near shapes a little so silhouettes do not tear when the view shifts.
    d=cv2.GaussianBlur(cv2.dilate(d,np.ones((5,5),np.uint8)),(0,0),1.6)
    hsv=cv2.cvtColor(cv2.resize(picture,(W,H),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2HSV).astype(np.float32)
    hue,s,v=hsv[...,0]*2,hsv[...,1]/255,hsv[...,2]/255
    leaf=cv2.GaussianBlur(cv2.morphologyEx(((hue>62)&(hue<165)&(s>.28)&(v>.12)).astype(np.float32),cv2.MORPH_OPEN,np.ones((3,3))),(0,0),2.5)
    glow=cv2.GaussianBlur(np.clip((v-.86)/.14,0,1)*(((hue<62)&(s>.25))).astype(np.float32),(0,0),2)
    cv2.imwrite(str(folder/'depth'/source.name),(np.clip(np.dstack([glow*.6,leaf*.5,d]),0,1)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,82])
    print(source.stem,flush=True)
