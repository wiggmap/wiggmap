"""Which chronicles speak of which place. Writes data/threads.json, read by the
country, city and chronicle pages. Run after adding a chronicle.
    python3 world/tools/threads.py"""
import html,json,re
from pathlib import Path
world=Path(__file__).resolve().parents[1]
library=json.loads((world/'library/fr.json').read_text());places=json.loads((world/'data/places-fr.json').read_text());geo=json.loads((world/'lib/locations.json').read_text())
name={k:places[k]['name'] for k in geo if k in places and len(places[k]['name'])>3}
order=sorted(name,key=lambda k:-len(name[k]))
finder=re.compile(r'(?<![\w-])('+'|'.join(re.escape(name[k]) for k in order)+r')(?![\w-])')
back={v:k for k,v in name.items()};rows={}
for key in library:
    text=html.unescape(re.sub(r'<[^>]+>',' ',json.loads((world/f'library/{key}-fr.json').read_text())));own=library[key].get('place')
    seen={}
    for m in finder.findall(text):seen[back[m]]=seen.get(back[m],0)+1
    for place,n in seen.items():
        if place!=own and n>=3 and not(own and geo[own].get('parent')==place):rows.setdefault(place,[]).append((n/len(text.split())**.5,key))
out={p:[k for _,k in sorted(r,reverse=True)[:6]] for p,r in sorted(rows.items())}
(world/'data/threads.json').write_text(json.dumps(out,separators=(',',':')))
print(len(out),'places',sum(map(len,out.values())),'links');print(out.get('japan'),out.get('kyoto'),out.get('portugal'))
