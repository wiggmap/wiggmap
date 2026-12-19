"""Lean home index. The unmodified field tables are only read on request."""
import json
from pathlib import Path
for lang in ['en','fr','es']:
    national=json.loads(Path('data','countries'+('' if lang=='en' else '.'+lang)+'.json').read_text())
    cities=json.loads(Path('world/lib/cities-'+lang+'.json').read_text())
    rows={key:{k:v for k,v in row.items() if k in ['name','aliases','subtitle','photo','lead','guide','updated']} for key,row in {**national,**cities}.items()}
    assert set(rows)==set(json.loads(Path('world/lib/locations.json').read_text()))
    Path('world/data/places-'+lang+'.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':'))+'\n')
