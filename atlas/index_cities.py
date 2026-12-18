"""Optional catalog refresh from the published chronicles, run from repository root."""
import json,re
from pathlib import Path
catalog={}
for lang in ('fr','en','es'):
    db=json.loads(Path('data/countries'+('' if lang=='en' else '.'+lang)+'.json').read_text())
    out=catalog[lang]={}
    for path in sorted(Path('chronicles/villes').glob('*-'+lang+'.html')):
        match=re.search(r'id="city-data"[^>]*>(.*?)</script>',path.read_text(),re.S)
        if not match:
            if 'sydney-australia' in path.name or 'salvador-bresil' in path.name:
                key,name=('australia','Sydney') if 'sydney' in path.name else ('brazil','Salvador de Bahia')
                assert key in db and name in path.read_text()
                out.setdefault(key,[]).append([name,'/'+str(path)])
                continue
            print('Missing',path)
            continue
        try:
            city=json.loads(match[1])
        except ValueError:
            print('Invalid',path)
            continue
        key=city['country_slug']
        if key=='uae': key='united-arab-emirates'
        if key not in db:
            print('Unknown',key,path)
            continue
        out.setdefault(key,[]).append([city['city_name'],'/'+str(path)])
    print(lang,sum(map(len,out.values())))
Path('atlas/cities.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n')
