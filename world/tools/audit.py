"""Reproduce the Orbit data checks from the Git root. No web requests."""
from pathlib import Path
import json,re,collections
langs=['en','fr','es']
def read(p): return json.loads(Path(p).read_text())
tables=[read('data/countries'+('' if l=='en' else '.'+l)+'.json') for l in langs]
guides=[read(f'world/lib/cities-{l}.json') for l in langs]
def amount(s):
    if not s or s=='N/A':return None
    match=re.fullmatch(r'~?\$(\d{1,4}(?:[., \u00a0]\d{3})?)(?:/(?:mo|mois|mes))?',s)
    if not match:raise ValueError(s)
    return int(re.sub(r'\D','',match[1]))
blocked={}
for key,entry in tables[0].items():
    issue={}
    for metric,pattern in [('avg_salary',r'Average salary (\$[0-9,]+)'),('rent_studio',r'studio rent around (\$[0-9,]+)')]:
        raw=entry['fields'][metric]
        value=amount(raw['value'])
        match=re.search(pattern,entry['seo']['description'])
        if match and value is not None and value!=amount(match[1]):
            issue[metric]=match[1]
        if metric=='rent_studio' and 'pre-war' in raw['hint']:issue[metric]='historical'
    if issue:blocked[key]=issue
checks=collections.Counter()
for data,keys in [(tables,['avg_salary','rent_studio']),(guides,['salary_local','studio'])]:
    assert all(set(db)==set(data[0]) for db in data)
    for k in data[0]:
        for metric in keys:
            values=[amount(d[k]['fields'].get(metric,{}).get('value')) for d in data]
            if len(set(values))>1 and None not in values:raise ValueError((k,metric,values))
            if len(set(values)-{None})>1:raise ValueError((k,metric,values))
            checks['unavailable '+metric]+=values.count(None)
        for l,d in zip(langs,data):
            page=d[k].get('guide','/countries/'+k+'-'+l+'.html')
            text=Path(page[1:]).read_text()
            checks['pages']+=1
            if 'https://wiggmap.com'+page not in text:checks['URL not present']+=1
            if not re.search(r'<link[^>]*rel=["\']canonical["\'][^>]*href=["\']https://wiggmap.com'+re.escape(page),text):
                checks['canonical to review']+=1
            assert Path(d[k].get('photo','/assets/hero-'+k+'.webp')[1:]).exists()
            if data is guides:
                record=re.search(r'id="city-data"[^>]*>(.*?)</script>',text,re.S)
                assert d[k]['fields']==(json.loads(record[1])['data'] if record else {})
            elif k!='santo-domingo':
                detail=read('data/details'+('' if l=='en' else '-'+l)+'/'+k+'.json')
                checks['detail records']+=1
                if not isinstance(detail.get('article'),str):checks['article missing']+=1
print(dict(checks))
print('SEO salaries with amounts:',sum('Average salary $' in v['seo']['description'] for v in tables[0].values()))
print('Blocked:',collections.Counter(k for d in blocked.values() for k in d))
Path('world/lib/review.json').write_text(json.dumps(blocked,ensure_ascii=False,indent=2)+'\n')
