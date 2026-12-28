"""Depth map for one living scene.
    python3 tools/living-depth.py model.onnx picture.webp out.webp
Model: Depth Anything V2 small, ONNX. Needs onnxruntime, opencv-python, numpy.
Red = distance (0 far, 1 near). Green = what moves: leaves here, paint water or
cloth by hand. Blue = what glows. Check the result by leaning fully both ways."""
import sys
import cv2,numpy as np,onnxruntime as ort
model,source,target=sys.argv[1:4]
W,H=768,432
picture=cv2.imread(source)
net=ort.InferenceSession(model,providers=['CPUExecutionProvider'])
x=cv2.resize(picture,(518,518),interpolation=cv2.INTER_AREA)[:,:,::-1].astype(np.float32)/255
x=((x-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype(np.float32)
d=net.run(None,{net.get_inputs()[0].name:x})[0].squeeze()
lo,hi=np.percentile(d,[.5,99.5])
d=cv2.resize(np.clip((d-lo)/(hi-lo),0,1).astype(np.float32),(W,H))
# Widen near shapes a little so silhouettes do not tear when the view shifts.
d=cv2.GaussianBlur(cv2.dilate(d,np.ones((5,5),np.uint8)),(0,0),1.4)
hsv=cv2.cvtColor(cv2.resize(picture,(W,H),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2HSV).astype(np.float32)
h,s,v=hsv[...,0]*2,hsv[...,1]/255,hsv[...,2]/255
leaf=cv2.GaussianBlur(cv2.morphologyEx(((h>62)&(h<165)&(s>.28)&(v>.12)).astype(np.float32),cv2.MORPH_OPEN,np.ones((3,3))),(0,0),2.5)
glow=cv2.GaussianBlur(np.clip((v-.86)/.14,0,1)*((h<62)|(s<.18)),(0,0),2)
cv2.imwrite(target,(np.clip(np.dstack([glow*.6,leaf*.5,d]),0,1)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,101])
