"""Rebuild the editorial sector indexes. Run from repository root."""
import json
from pathlib import Path

root=Path('world/lib')
places=json.loads((root/'locations.json').read_text())
for lang in ['fr','es','en']:
    src=Path('data')/('details' if lang=='en' else 'details-'+lang)
    index={}
    for slug,p in places.items():
        if 'parent' in p:continue
        row=json.loads((src/(slug+'.json')).read_text())['goDeeper']['top_sectors']
        assert isinstance(row,list) and all(type(note) is str and note.strip() for note in row)
        index[slug]=row
    print(lang,len(index),sum(map(len,index.values())))
    (root/f'sectors-{lang}.json').write_text(json.dumps(index,ensure_ascii=False,indent=2)+'\n')
