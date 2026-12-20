"""Compile the 315 historic chronicles to inert, semantic reading fragments.
Preserve the public pages and their canonical URLs. No raw publisher markup,
style, tracking script or inline listener is passed through. Exclude generic
partner blocks, but preserve explicit sponsorship of links in the prose."""
import json,re,html
from pathlib import Path
from urllib.parse import urljoin,urlsplit
from collections import Counter
import lxml.html as lh
dest=Path('world/library')
dest.mkdir(exist_ok=True)
geo=json.loads(Path('world/lib/locations.json').read_text())
cities=json.loads(Path('world/lib/cities-en.json').read_text())
place={v['guide']:k for k,v in cities.items()}
pages={}
routes={}
issues=[]
def read(f):return lh.parse(f,lh.HTMLParser(encoding='UTF-8'))
def text(el):return ' '.join(el.text_content().split())
def absolute(url):return urlsplit(url).path
for file in sorted(Path('chronicles').rglob('*-en.html')):
    doc=read(file)
    key=place.get('/'+str(file),file.name[:-8].removeprefix('chronicle-'))
    assert key not in pages
    pages[key]={}
    for l in ['fr','es','en']:
        url=absolute(doc.xpath('//link[@hreflang="'+l+'"]/@href')[0])
        assert Path(url[1:]).is_file() and url not in routes
        pages[key][l]=url
        routes[url]=key
assert len(routes)==len(list(Path('chronicles').rglob('*.html')))==315
skip=set('script style link form button input nav iframe object video img picture noscript footer svg template canvas audio textarea select'.split())
hidden=set('aff-block aff-link ad-slot toc internal-link internal-links links-block fixed-share nav-links related article-nav series-nav series-strip share-bar ad-wrap orn breadcrumb breadcrumbs back-top share-buttons sticky-nav'.split())
semantic=set('p br em strong i b h2 h3 h4 h5 ul ol li dl dt dd blockquote table tbody thead tr th td caption sup sub details summary small code hr'.split())
def emit(node,path):
    tag=node.tag
    if not isinstance(tag,str) or tag in skip or tag=='h1':return ''
    cls=set((node.get('class') or '').split())
    if cls&hidden:return ''
    if 'aff-note' in cls and text(node) in ('Lien affilié.', 'Affiliate link.', 'Enlace de afiliado.'):
        return '<small>'+{'fr':'Lien affilié.', 'en':'Affiliate link.', 'es':'Enlace de afiliado.'}[lang]+'</small>'
    content=html.escape(node.text or '')+''.join(emit(c,path)+html.escape(c.tail or '') for c in node)
    if not content.strip() and tag not in ['br','hr']:return ''
    if tag=='a':
        url=urlsplit(urljoin('https://wiggmap.com'+path,node.get('href','')))
        if url.hostname in ('www.wiggmap.com','wiggmap.com'):
            slug=re.sub('-(?:en|fr|es).html$','',url.path.split('/')[-1])
            if url.path in routes and url.path!=path:
                return f'<a href="?lang={lang}&amp;view=reader&amp;story={routes[url.path]}">{content}</a>'
            if slug in geo:return f'<a href="?lang={lang}&amp;view=place&amp;id={slug}">{content}</a>'
        elif url.scheme=='https' and url.hostname:
            rel='noopener noreferrer nofollow'
            if 'sponsored' in node.get('rel','').split():rel+=' sponsored'
            return f'<a target="_blank" rel="{rel}" href="{html.escape(url.geturl())}">{content}</a>'
        return content
    kind=tag if tag in semantic else 'div' if tag in ('section','div','aside','header','article','main') else 'span'
    if 'pq' in cls:kind='blockquote'
    style=' class="callout"' if cls&{'note','verdict','warning','prof','box','profile-card','alert','highlight','tip'} else ''
    attrs=''.join(' '+a+'="'+node.get(a)+'"' for a in ('colspan','rowspan') if tag in ('th','td') and (node.get(a) or '').isdigit())
    if tag in ('hr','br'):return f'<{tag}>'
    return f'<{kind}{style}{attrs}>{content}</{kind}>'

def image(key,doc):
    if key in cities:return cities[key]['photo']
    social=doc.xpath('//meta[@property="og:image"]/@content')
    if social:
        asset=Path(absolute(social[0])[1:]).with_suffix('.webp')
        if asset.is_file() and 'hero-' in asset.stem:return '/'+str(asset)
    topics={'1966-france':'france','1966-angleterre':'united-kingdom','1966-japon':'japan','1966-iran':'iran','australia':'australia','africa':'senegal','asia':'japan','ameriques':'mexico','europe':'italy','health':'switzerland','retirement':'portugal','digital':'thailand','nomads':'indonesia','crypto':'singapore','work':'canada','children':'finland','property':'spain','2056':'norway','study':'germany','forgotten':'georgia'}
    country=next((v for k,v in topics.items() if k in key and v in geo),'portugal')
    return f'/assets/hero-{country}.webp'
for lang in ['fr','en','es']:
    index={}
    for key,refs in pages.items():
        path=refs[lang]
        doc=read(Path(path[1:]))
        hero=doc.xpath('//h1') or doc.xpath('//title')
        title=text(hero[0]).split(' · WiggMap')[0].strip()
        if key.startswith('1966-') and not title.startswith('1966'):title='1966 · '+title
        if key in cities:
            nodes=doc.xpath('//article')
        else:
            nodes=doc.xpath('//body/*[contains(@class,"hero")]//p | //body/*[not(contains(@class,"bandeau")) and not(contains(@class,"hero")) and (self::div or self::main or self::section or self::article)]')
        published=re.search(r'"datePublished"\s*:\s*"([0-9-]{10})',Path(path[1:]).read_text())
        body=re.sub(r'\s+',' ',''.join(emit(node,path) for node in nodes))
        parsed=lh.fragment_fromstring(body,create_parent='div')
        count=len(text(parsed).split())
        for original in doc.xpath('//p[string-length(normalize-space(.))>140]'):
            if text(original)[:75] not in text(parsed) and not any(set((el.get('class') or '').split())&hidden for el in [original,*original.iterancestors()]):
                issues.append((path,text(original)[:60]))
        assert count>350 and re.fullmatch('[a-z0-9-]+',key),(key,count)
        img=image(key,doc)
        assert Path(img[1:]).exists()
        index[key]=dict(date=published[1] if published else None,title=title,source=path,photo=img,words=count,place=key if key in cities else None)
        (dest/(key+'-'+lang+'.json')).write_text(json.dumps(body.strip(),ensure_ascii=False)+'\n')
    print(lang,len(index),sum(v['words'] for v in index.values()))
    (dest/(lang+'.json')).write_text(json.dumps(index,ensure_ascii=False,separators=(',',':'))+'\n')
print('Paragraphs to review',len(issues),issues[:4])
