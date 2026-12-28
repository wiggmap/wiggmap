"""Bring five pictures (and optional loops) of a city into the site.
    python3 world/tools/living-import.py lisbon ~/dossier model.onnx
The folder holds home, street, river, market, night as .png/.jpg/.webp, and
if there is one, the loop of the same name as .mp4. Pictures become 1672 px
WebP, loops lose their sound and stay under 4 MB, depth is worked out here."""
import subprocess,sys
from pathlib import Path
import cv2
city,folder,model=sys.argv[1],Path(sys.argv[2]).expanduser(),sys.argv[3]
world=Path(__file__).resolve().parents[1];tool=Path(__file__).with_name('living-depth.py')
missing=[]
for name in('home','street','river','market','night'):
    source=next((f for e in('png','jpg','jpeg','webp') if (f:=folder/f'{name}.{e}').is_file()),None)
    if not source:missing.append(name);continue
    picture=cv2.imread(str(source));h,w=picture.shape[:2]
    if w<1600:print(f'{name}: {w} px de large, il en faut 1600 au moins')
    if abs(w/h-16/9)>.03:print(f'{name}: le format n’est pas 16:9, je recadre au centre')
    if w/h>16/9:x=round((w-h*16/9)/2);picture=picture[:,x:w-x]
    else:y=round((h-w*9/16)/2);picture=picture[y:h-y]
    target=world/f'media/cinema/{city}-{name}.webp'
    cv2.imwrite(str(target),cv2.resize(picture,(1672,941),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,86])
    subprocess.run([sys.executable,str(tool),model,str(target),str(world/f'media/living/{city}-{name}-depth.webp')],check=True)
    loop=folder/f'{name}.mp4'
    if loop.is_file():
        out=world/f'media/living/{city}-{name}.mp4'
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(loop),'-an','-vf','scale=1280:-2','-c:v','libx264','-crf','26','-preset','slow','-pix_fmt','yuv420p','-movflags','+faststart',str(out)],check=True)
        if out.stat().st_size>4e6:print(f'{name}: la boucle pèse {out.stat().st_size/1e6:.1f} Mo, raccourcis-la')
    print(name,'OK','+ boucle' if loop.is_file() else '')
if missing:print('Il manque :',', '.join(missing))
