"""Which cities have a playable Tuesday, and what the others still need.
    python3 world/tools/living-status.py [--all]"""
import json,re,sys
from pathlib import Path
world=Path(__file__).resolve().parents[1]
places=json.loads((world/'lib/locations.json').read_text());cities=[k for k,v in places.items() if v.get('parent')]
live=set(re.findall(r"^\s+'?([a-z-]+)'?:\(\)=>import",(world/'lib/living-cities.js').read_text(),re.M))
short={'rio-de-janeiro':'rio'};rows=[]
for city in cities:
    key=short.get(city,city);has=lambda n,d:(world/d.format(key,n)).is_file()
    pictures=len(list((world/'media/cinema').glob(f'{key}-*.webp')))-len(list((world/'media/cinema').glob(f'{key}-*-sm.webp')))
    rows.append((city,min(pictures,5),len(list((world/'media/living').glob(f'{key}-*-depth.webp'))),len(list((world/'media/living').glob(f'{key}-*.mp4'))),(world/f'lib/{key}-facts.js').is_file(),city in live))
rows.sort(key=lambda r:(-r[5],-r[1],r[0]))
print(f"{sum(r[5] for r in rows)} villes jouables sur {len(rows)}\n{'ville':22}images relief boucles chiffres jouable")
for r in rows if '--all' in sys.argv else [r for r in rows if r[1] or r[5]]:
    print(f"{r[0]:22}{r[1]}/5    {min(r[2],5)}/5    {r[3]}/5     {'oui' if r[4] else '-':8} {'oui' if r[5] else '-'}")
