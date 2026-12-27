"""Reproducible, fail-closed static release of the three WiggMap journeys."""
from pathlib import Path
import base64, hashlib, json, os, re, subprocess as sp, sys, tempfile

SOURCE = "414cc314e7f9146740dd1b05d708775a74aa67df"
ORIGIN = "https://github.com/wiggmap/wiggmap.git"
HERE = Path(__file__).resolve().parent
EXT = set('webp json html jpg js png css txt xml woff2 svg webmanifest rle ico geojson'.split())
EXCLUDE = ('pilot/', 'scripts/', 'test/', 'project-brain/', 'world/tools/', 'world/media/workshop/',
           'world/media/voyages/', 'world/destinations/', 'world/media/reality/', 'world/media/kyoto/free/',
           'world/references/streets/', 'world/references/tracks/')
SKIP = {'world/studio.html','world/reality.html','world/lib/studio.js','world/lib/reality.js',
        'world/references/reality-tracks.json','world/references/reality.json','world/references/marais.json',
        'home-tunnel.html','home-redesign-v2.html','template_chronicles.html'}
def allowed(name):
    if any(p.startswith('.') for p in name.split('/')) or name.startswith(EXCLUDE) or name in SKIP:
        return False
    return name in {'_headers','_redirects'} or name.rsplit('.',1)[-1].lower() in EXT

def check(ok,why):
    if not ok: raise RuntimeError(why)
def git(repo,*args):
    return sp.check_output(['git','--git-dir',str(repo),*args])
def fetch(repo):
    sp.check_call(['git','init','--bare','-q',str(repo)])
    sp.check_call(['git','--git-dir',str(repo),'fetch','--no-tags','--depth=1',ORIGIN,SOURCE])
    check(git(repo,'rev-parse','FETCH_HEAD').decode().strip()==SOURCE,'Wrong commit')
def extract(repo,output):
    rows=git(repo,'ls-tree','-rz',SOURCE).rstrip(b'\0').split(b'\0')
    with sp.Popen(['git','--git-dir',str(repo),'cat-file','--batch'],stdout=sp.PIPE,stdin=sp.PIPE) as stream:
        for record in rows:
            spec,name=record.decode().split('\t',1)
            mode,kind,oid=spec.split()
            if not allowed(name): continue
            check(mode=='100644' and kind=='blob' and not name.startswith('/'),name)
            file=output/name
            file.parent.mkdir(parents=True,exist_ok=True)
            stream.stdin.write((oid+'\n').encode());stream.stdin.flush()
            sha,kind,n=stream.stdout.readline().decode().split()
            check(sha==oid and kind=='blob' and 0<int(n)<8000000,name)
            data=stream.stdout.read(int(n))
            check(len(data)==int(n) and stream.stdout.read(1)==b'\n',name)
            file.write_bytes(data)
        stream.stdin.close()
        check(stream.wait()==0,'git cat-file')
# Reviewed release-local UX overrides. Keep the original data source pinned and
# apply only these tracked text files, before all existing safety/SEO transforms.
REVIEWED_OVERLAYS = (
    'world/app.js','world/dossier.css','world/lib/atlas.js','world/lib/guide-city.js',
    'world/lib/move-in.js','world/lib/trial.js','world/lib/life-search.js',
    'world/compare.css', 'world/home.css', 'world/expedition.css',
    'world/lib/departure.js', 'world/lib/dossier.js', 'world/lib/essentials.js',
    'world/lib/expedition.js', 'world/lib/first-step.js', 'world/lib/flyin.js',
    'world/lib/life.js', 'world/lib/street-entry.js', 'world/lib/vista.js',
)
def reviewed_overlays(output):
    for name in ('world/lib/spotlights.js','world/lib/short-film.js'):
        check(allowed(name) and not (output/name).exists() and (HERE/name).is_file(), name)
        (output/name).write_bytes((HERE/name).read_bytes())
    for name in REVIEWED_OVERLAYS:
        check(allowed(name) and (output/name).is_file() and (HERE/name).is_file(), name)
        (output/name).write_bytes((HERE/name).read_bytes())

def replace(file,pattern,value,expect=1):
    edited,n=re.subn(pattern,lambda m:value,file.read_text())
    check(n==expect,str(file)+': '+pattern+' matched '+str(n))
    file.write_text(edited)
def migrate_home(output):
    worker=(HERE/'refresh-worker.js').read_text()
    script=re.search(r'<script>(.*?)</script>',worker,re.S).group(1).encode()
    sha=base64.b64encode(hashlib.sha256(script).digest()).decode()
    check(worker.count('RETRY_HASH')==1,'Offline script hash')
    (output/'sw.js').write_text(worker.replace('RETRY_HASH',sha))
    (output/'refresh-home.js').write_bytes((HERE/'refresh-home.js').read_bytes())
    replace(output/'world/index.html','<script type="module" src="./app.js"></script>',
            '<script defer src="/refresh-home.js"></script>\n  <script type="module" src="./app.js"></script>')
    headers=output/'_headers'
    replace(headers,r'/sw\.js\n  Cache-Control: [^\n]+','/sw.js\n  Cache-Control: no-store')
    entries=['/', '/index.html', '/refresh-home.js']
    for lang in ['fr','es','en','world']:
        entries.extend('/'+lang+suffix for suffix in ['','/','/index.html','.html'])
    with headers.open('a') as f:
        f.write('\n# Revalidate the application shell on every visit. Leave media caching intact.\n')
        for path in entries:
            f.write(path+'\n  Cache-Control: no-cache, max-age=0, must-revalidate\n')

def variant(output,repo,review):
    w=output/'world'
    lib=w/'lib'
    # Build only an empty public Reality catalogue. Never alter a source inventory.
    if review:
        with tempfile.TemporaryDirectory(dir=output.parent) as temp:
            scratch=Path(temp)/'world'
            (scratch/'tools').mkdir(parents=True)
            (scratch/'lib').mkdir()
            (scratch/'references').mkdir()
            (scratch/'media/reality').mkdir(parents=True)
            for name in ['tools/reality-catalogue.py','tools/reality-build.py','lib/locations.json',
                         'references/reality.json','data/places-fr.json','data/places-en.json','data/places-es.json']:
                (scratch/name).parent.mkdir(exist_ok=True)
                (scratch/name).write_bytes(git(repo,'show',SOURCE+':world/'+name))
            (scratch/'references/reality-tracks.json').write_text('{}')
            for arg in ['--build','--public']:
                sp.check_call([sys.executable,'-B',str(scratch/'tools/reality-catalogue.py'),arg])
            (HERE/'public-index.js').write_bytes((scratch/'lib/reality-index.js').read_bytes())
    public_index=(HERE/'public-index.js').read_bytes()
    check(b'export const catalogue={}\n' in public_index,'Unexpected Reality catalogue')
    (lib/'reality-index.js').write_bytes(public_index)
    replace(lib/'cinema-catalog.js',r'(?s)let request.*?\n\}',"export async function studies(){return []}")
    replace(lib/'street-entry.js',r'(?s)export function photoFlights\(\).*?\n\}',"export function photoFlights(){return ''}")
    replace(w/'app.js',r'<button data-layer="photos"[^\n]*?</button>','')
    replace(w/'app.js',r"pose==='photos'\?'photos':'natural'","'natural'")
    replace(lib/'kyoto-walk.js',r'(?m)^.*\./studio\.html\?city=lisbon.*\n','')
    replace(lib/'kyoto-walk.js',r"\['free','light',","['light',",2)
    game=lib/'game.js'
    replace(game,r'const hunt=realityURL\(destination.city,lang,walk\)\+\x27&hunt=\x27\+dayKey\(\)',"const hunt=destination?realityURL(destination.city,lang,walk)+'&hunt='+dayKey():''")
    replace(game,'const find=\x60<a class="pill" id="street-hunt"', 'const find=destination?\x60<a class="pill" id="street-hunt"')
    replace(game,'</a>\x60\n    route.popup',"</a>\x60:''\n    route.popup")
    replace(lib/'catalog.js',r"get\('lang'\),defaultLang","get('lang'),location.pathname.split('/')[1],defaultLang")
    replace(w/'app.js',r"url.searchParams.set\('lang',locale\)", """if(/^\\/(en|fr|es)\\/(index\\.html)?$/.test(url.pathname))url.pathname='/'+locale+'/'
    url.searchParams.set('lang',locale)""")
    # Keep the existing language negotiation and each localized URL, including deep links.
    migrate_home(output)
    shell=(w/'index.html').read_text()
    for lang in ['fr','en','es']:
        file=output/lang/'index.html'
        old=file.read_text()
        meta=[l for l in old.splitlines() if l.startswith(('<meta name="description"', '<link rel="canonical"',
            '<link rel="alternate"','<meta property="og:', '<link rel="manifest"', '<link rel="apple-touch-icon"', '<script type="application/ld+json">'))]
        meta=[s.replace('property="og:url" content="https://wiggmap.com/"',f'property="og:url" content="https://wiggmap.com/{lang}/"') for s in meta]
        check(len(meta)>=10 and 'hreflang="x-default"' in '\n'.join(meta),'Missing SEO data')
        page=shell.replace('<html lang="en">',f'<html lang="{lang}">').replace('<meta name="robots" content="noindex,nofollow">','')
        page=page.replace("base-uri 'none'","base-uri 'self'").replace('<link rel="icon"', '<base href="/world/">\n  '+'\n  '.join(meta)+'\n  <link rel="icon"')
        page=re.sub('<title>.*?</title>',lambda m:re.search('<title>.*?</title>',old).group(),page)
        check('noindex' not in page and '<base href="/world/">' in page and "base-uri 'self'" in page,lang)
        file.write_text(page)
    (output/'index.html').write_bytes((output/'en/index.html').read_bytes())
    for name in ['fr','en','es']:
        check(len(json.loads((w/f'library/{name}.json').read_text()))==105,'Missing articles')
    for city in ('bangkok','kyoto','rio'):
        check((lib/('living-'+city+'.js')).is_file() and (w/'media/cinema'/(city+'-night.webp')).is_file(),city)
    check('screenings=[]' in (lib/'voyage-status.js').read_text(),'Film releases need review')
    check((output/'_headers').exists() and (output/'_redirects').exists(),'Missing headers/redirects')
    check(len(list((output/'countries').rglob('*.html')))>=480,'Missing countries')
    check(len(list((output/'chronicles').rglob('*.html')))==315,'Missing stories')
    check((output/'data/countries.fr.json').exists(),'Missing country data')
    check(not (w/'media/reality').exists() and not (w/'media/workshop').exists(),'Restricted media')
def fingerprint(output):
    digest=hashlib.sha256()
    total=count=0
    for p in sorted(output.rglob('*')):
        if not p.is_file():continue
        rel=p.relative_to(output).as_posix()
        check(allowed(rel),rel)
        data=p.read_bytes()
        digest.update(rel.encode()+b'\0'+hashlib.sha256(data).digest())
        count+=1
        total+=len(data)
    print('Release',SOURCE,count,'files',total,'bytes',digest.hexdigest(),flush=True)
    return digest.hexdigest()
def build():
    local=len(sys.argv)==4 and sys.argv[1]=='--review'
    out=Path(sys.argv[3]).resolve() if local else HERE/'public'
    check(not out.exists() or not any(out.iterdir()),'Output must be empty')
    out.mkdir(exist_ok=True,parents=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as temp:
        repo=Path(sys.argv[2]).resolve() if local else Path(temp)/'source.git'
        if not local:fetch(repo)
        extract(repo,out)
        reviewed_overlays(out)
        variant(out,repo,local)
    h=fingerprint(out)
    lock=HERE/'release.sha256'
    if local: lock.write_text(h+'\n')
    else:check(h==lock.read_text().strip(),'Release differs from the tested build')
if __name__=='__main__':build()
