"""List every module app.js needs at start in index.html, so the browser asks
for them together instead of discovering them one level at a time.
Run after adding or removing an import. `--check` fails when the list is stale."""
import re,sys
from pathlib import Path
root=Path(__file__).resolve().parent.parent
pattern=re.compile(r"""(?:^|;|\n)\s*(?:import|export)\s+(?:[^'"();]*?from\s*)?['"](\.{1,2}/[^'"]+)['"]""")
def walk(path,seen):
    for ref in pattern.findall(path.read_text('utf-8')):
        child=(path.parent/ref.split('?')[0]).resolve()
        if child not in seen and child.exists():
            seen.append(child);walk(child,seen)
    return seen
files=walk(root/'app.js',[])
block='  <!-- modules -->\n'+''.join(f'  <link rel="modulepreload" href="./{f.relative_to(root)}">\n' for f in files)+'  <!-- /modules -->\n'
page=root/'index.html';html=page.read_text('utf-8')
new=re.sub(r'  <!-- modules -->.*?<!-- /modules -->\n','',html,flags=re.S)
at=new.index('  <link rel="stylesheet"')
new=new[:at]+block+new[at:]
if '--check' in sys.argv:
    assert new==html,'run tools/preload.py'
else:page.write_text(new,'utf-8')
print(len(files),'modules')
