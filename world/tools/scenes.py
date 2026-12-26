"""The first lines a visitor reads on a city, taken from Flo's own chronicles,
and the pictures that carry them.
    python3 world/tools/scenes.py            writes data/scenes-*.json
    python3 world/tools/scenes.py --images   also writes media/cities/*.webp"""
import html,json,re,sys
from pathlib import Path
world=Path(__file__).resolve().parents[1];root=world.parent
clean=lambda s:re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>','',s))).strip()
split=lambda p:re.split(r'(?<=[.!?…])\s+(?=[A-ZÀ-ÖØ-Þ¿¡0-9«“"‘’$+])',p)
def opening(slug,lang):
    text=(world/f'library/{slug}-{lang}.json').read_text(encoding='utf-8')
    return split(clean(re.search(r'<p[^>]*>(.*?)</p>',json.loads(text),re.S).group(1)))
# Sentences to show, when the first ones do not picture the city. Counted from 0.
pick=json.loads((world/'tools/scenes-pick.json').read_text()) if (world/'tools/scenes-pick.json').exists() else {}
def choose(s,limit=290):
    out=[]
    for i,x in enumerate(s):
        if out and len(' '.join(s[j] for j in out+[i]))>limit:break
        out.append(i)
        if len(' '.join(s[j] for j in out))>150:break
    return out
library={l:json.loads((world/f'library/{l}.json').read_text(encoding='utf-8')) for l in('fr','en','es')}
slugs={v['place']:k for k,v in library['fr'].items() if v['place']}
for lang in('fr','en','es'):
    result={}
    for place,slug in slugs.items():
        fr=opening(slug,'fr');keep=pick.get(place) or choose(fr);s=opening(slug,lang)
        if lang!='fr' and len(s)!=len(fr):keep=choose(s)
        result[place]=[slug,' '.join(s[i] for i in keep)]
    (world/f'data/scenes-{lang}.json').write_text(json.dumps(result,ensure_ascii=False,indent=0),encoding='utf-8')
    if lang=='fr':
        for k,(_,x) in result.items():print(k,len(x),x)
if '--images' in sys.argv:
    from PIL import Image
    out=world/'media/cities';out.mkdir(exist_ok=True)
    photos=json.loads(sys.stdin.read())
    for place,url in photos.items():
        f=(root/url.lstrip('/')).with_suffix('.png')
        if not f.is_file():print('missing',place,f);continue
        Image.open(f).convert('RGB').save(out/(place+'.webp'),quality=74,method=6)
    print(len(list(out.iterdir())),'pictures')
