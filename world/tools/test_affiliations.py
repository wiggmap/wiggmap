"""Count actual anchors without contacting partners or generating affiliate clicks.

The four published URLs must still match the approved inventory. New placements,
programs and parameters require an explicit review. No conversion is inferred.
"""
from collections import Counter
import json
from pathlib import Path
from urllib.parse import urlsplit
import lxml.html as lh

routes = {
    'https://wise.prf.hn/click/camref:1100l5IbJr': 'Wise',
    'https://safetywing.com/?referenceID=26499930&utm_source=26499930&utm_medium=Ambassador': 'SafetyWing',
    'https://airalo.pxf.io/3kkEDk': 'Airalo',
    'https://go.nordvpn.net/aff_c?offer_id=15&aff_id=144301&url_id=902': 'NordVPN',
}
hosts = {urlsplit(link).hostname for link in routes}


def inventory(page, path, reader=False):
    found = Counter()
    for tag in page.xpath('.//a[@href]'):
        target = tag.get('href').strip()
        rel = set(tag.get('rel', '').lower().split())
        classes = set(tag.get('class', '').split())
        assert not target.startswith('['), (path, 'unresolved placeholder', target)
        if ('sponsored' in rel or urlsplit(target).hostname in hosts or
                classes.intersection({'aff-link', 'product-rec-cta'})):
            assert target in routes, (path, 'review unregistered link', target)
            assert {'sponsored', 'noopener'} <= rel, (path, 'incomplete rel', rel)
            if reader:
                assert {'nofollow', 'noreferrer'} <= rel and tag.get('target') == '_blank', path
            found[routes[target]] += 1
    return found


def audit():
    docs = {}
    primary = Path('project-brain/AFFILIATE.md').read_text()
    assert all(url in primary for url in routes)
    for path in Path('chronicles').rglob('*.html'):
        doc = lh.parse(path, lh.HTMLParser(encoding='UTF-8'))
        docs['/' + str(path)] = inventory(doc, path)
    assert len(docs) == 315
    original = sum(docs.values(), Counter())
    assert original == dict(Wise=321, SafetyWing=321, Airalo=312, NordVPN=309), original
    assert sum(map(bool, docs.values())) == 303
    print('Original:', sum(original.values()), 'links, 303 pages', original)
    for lang in ['fr', 'en', 'es']:
        chapters = Path('world/library')
        book = json.loads((chapters / f'{lang}.json').read_text())
        total, pages = Counter(), 0
        for key, entry in book.items():
            path = chapters / f'{key}-{lang}.json'
            page = lh.fragment_fromstring(json.loads(path.read_text()), create_parent='div')
            links = inventory(page, path, reader=True)
            assert links <= docs[entry['source']], (path, 'unexpected additional link')
            total.update(links)
            pages += bool(links)
        assert total == dict(Wise=6, SafetyWing=6, Airalo=3, NordVPN=2) and pages == 6, (lang, total, pages)
        print(lang, 'reader:', sum(total.values()), 'links,', pages, 'pages', total)


if __name__ == '__main__':
    audit()
