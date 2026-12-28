"""Read-only checks on the trilingual cards and the fictional workshop scenes.

By default no requests are made. Pass --online for fresh publisher pages, or
--snapshots DIR for exact originals named <card-id>.html. Never stores copies.
"""
import argparse
import datetime as dt
import hashlib
import json
import re
import subprocess
import sys
import unicodedata
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

WORLD = Path(__file__).resolve().parents[1]
MEDIA = WORLD / 'media'
LANGS = {'fr', 'en', 'es'}
PUBLISHERS = {
    'kyoto': {'kmtc.jp', 'kyoto-machisen.jp', 'murin-an.jp'},
    'rio-de-janeiro': {'www.riotur.rio', 'www.metrorio.com.br'},
    'bangkok': {'www.tatnews.org', 'www.chaophrayaexpressboat.com'},
    'lisbon': {'www.visitlisboa.com', 'ovalordotempo.pt', 'www.carris.pt',
               'www.museusemonumentos.pt', 'ttsl.pt', 'manteigaria.com'},
    'new-york': {'www.nyc.gov', 'www.diningoutnyc.info', 'www.mta.info', 'www.tax.ny.gov'},
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def reviewed(card):
    # A stop is a fictional cue. Keep it separate from the factual review.
    content = {key: value for key, value in card.items() if key != 'stop'}
    payload = json.dumps(content, ensure_ascii=False, sort_keys=True, separators=(',', ':'))
    return digest(payload.encode())


def read(path):
    def unique(pairs):
        out = dict(pairs)
        require(len(out) == len(pairs), f'Duplicate key in {path.name}')
        return out
    return json.loads(path.read_text(encoding='utf-8'), object_pairs_hook=unique)


def translations(values, label):
    require(set(values) == LANGS, f'{label} needs all three languages')
    for lang, line in values.items():
        require(isinstance(line, str) and line.strip() and not re.search(
            r'[<>\x00-\x1f]|://|\b(?:TODO|TBD|Lorem ipsum)\b', line, re.I),
            f'{label} needs plain, non-empty text in {lang}')


def numbers(line):
    normalized = re.sub(r'(?<=\d)[., \u202f\xa0](?=\d{3}\b)', '', line)
    return sorted(map(int, re.findall(r'\d+', normalized)))


def validate(city, card, record, today):
    key, source = card['id'], card['source']
    if 'indoor' in card:
        require(card['indoor'] is True, f'{key}: indoor flag')
    require(set(card) - {'indoor'} == {'id', 'stop', 'title', 'text', 'source'}
            and re.fullmatch('[a-z0-9-]+', key), key)
    require(set(source) == {'name', 'url', 'consulted', 'scope'} and source['name'].strip(), key)
    translations(card['title'], key)
    translations(card['text'], key)
    translations(source['scope'], key)
    ref = urlsplit(source['url'])
    require(ref.scheme == 'https' and ref.netloc in PUBLISHERS[city], f'{key}: publisher')
    consulted = dt.date.fromisoformat(source['consulted'])
    require(consulted.isoformat() == source['consulted'] and consulted <= today, f'{key}: date')
    if record['published']:
        require(dt.date.fromisoformat(record['published']) <= consulted, f'{key}: publication')
    require(record['city'] == city and record['scope'] and record['section'], f'{key}: scope')
    require(record['usage'] == 'link-and-original-summary', f'{key}: rights')
    for kind in ('page_sha256', 'visible_sha256'):
        require(re.fullmatch('[a-f0-9]{64}', record[kind]), f'{key}: {kind}')
    require(len(record['markers']) >= 2 and all(s.strip() for s in record['markers']), f'{key}: evidence')
    for field in [card['title'], card['text'], source['scope']]:
        require(all(numbers(line) == numbers(field['en']) for line in field.values()),
                f'{key}: inconsistent amounts or dates')
    for line in card['text'].values():
        if key == 'kyoto-tea':
            require(numbers(line) == [1200] and '¥' in line, f'{key}: menu')
        if key == 'bangkok-boat':
            require(numbers(line) == sorted([23, 2026, 23, 32, 32-23])
                    and line.count('THB') == 3, f'{key}: weekday fare calculation')
        if key == 'new-york-taxi':
            dollars, cents = divmod(5 * 70, 100)
            require(numbers(line) == sorted([60, 70, 5, dollars, cents])
                    and '70 ' in line and 'cent' in line and '60 s' in line and '5 min' in line
                    and f'{dollars}.{cents:02} USD' in line.replace(',', '.'),
                    f'{key}: idle meter calculation')
        if key == 'new-york-cafe':
            require(numbers(line) == [10, 15] and re.search(r'15 (feet|pieds|pies).*10 (feet|pieds|pies)', line),
                    f'{key}: sidewalk clearance in feet')
        if key == 'lisbon-tagus':
            require(numbers(line) == [10] and '10 min' in line, f'{key}: crossing time')
        if key == 'lisbon-tram':
            require('28E' in line and 'R. Poiais S. Bento' in line and 'R. Poço Negros' in line,
                    f'{key}: CARRIS route and stops')
    require(reviewed(card) == record['reviewed_sha256'], f'{key}: wording or citation changed, re-read source')


def store_stop(spec):
    if 'store' not in spec:
        return None
    store = spec['store']
    translations(store['name'], spec['id'])
    require(type(store['stop']) is int, f"{spec['id']}: invalid shop stop")
    return store['stop']


def check_stops(city, cards, records, route):
    street, inside = set(), set()
    for card in cards:
        key, stop = card['id'], card['stop']
        require(type(stop) is int and 0 <= stop < len(route), f'{key}: invalid stop')
        seen = inside if card.get('indoor') is True else street
        require(stop not in seen, f'{key}: duplicate stop')
        seen.add(stop)
        label = route[stop]['label']
        translations(label, key)
        require(label['en'] == records[key]['anchor'], f'{key}: scene anchor changed')
    require(0 in street, f'{city}: no opening note')
    if city in {'lisbon', 'new-york'}:
        require(len(street) == len(route), f'{city}: a stop has no note')
    # A shop shares the street stop where its door opens. No extra map stop.
    door = store_stop(read(WORLD / 'destinations' / f'{city}.json'))
    required = {door} if door is not None else set()
    require(inside == required, f'{city}: check indoor stops')
    require(inside <= street, f'{city}: indoor note has no street counterpart')


def check_catalog(facts, catalog):
    cities = [entry['id'] for entry in catalog]
    require(len(cities) == len(set(cities)), 'Duplicate city in workshop')
    require(set(facts) == set(cities) == set(PUBLISHERS),
            'Mismatch between workshop cities, notes and approved publishers')


def authored_route(city):
    stops = read(WORLD / 'destinations' / f'{city}.json')['stops']
    return [{'label': {'fr': fr, 'en': en, 'es': es}} for _, _, _, fr, en, es in stops]


def workshop(city):
    folder = MEDIA / 'workshop' / city
    recipe = WORLD / 'destinations' / f'{city}.json'
    spec, scene = read(recipe), read(folder / 'set.json')
    ledger = read(folder / 'provenance.json')
    for item in (spec, scene):
        require(item['id'] == city and item['publication'] == 'blocked'
                and item['rights'] == 'illustration-review-required', f'{city}: review status')
        translations(item['notice'], city)
        for lang, label in item['notice'].items():
            require(re.search({'fr': 'ficti', 'en': 'fictional|imaginary', 'es': 'ficti'}[lang],
                              label, re.I), f'{city}: fiction disclosure ({lang})')
    require(spec['notice'] == scene['notice'], f'{city}: notice')
    require(store_stop(spec) == store_stop(scene), f'{city}: compiled door differs')
    require(ledger['id'] == city and ledger['recipe'] == digest(recipe.read_bytes())
            and ledger['set'] == digest((folder / 'set.json').read_bytes()), f'{city}: stale scene')
    require(set(ledger['inputs']) == set(spec['assets'].values()), f'{city}: provenance')
    files = scene['textures'] + scene['lowTextures']
    require(files == [t['file'] for t in ledger['textures']], f'{city}: coverage')
    for base, path, expected in ([(MEDIA, k, v) for k, v in ledger['inputs'].items()]
                                 + [(folder, t['file'], t['sha256']) for t in ledger['textures']]):
        file = (base / path).resolve()
        require(file.is_relative_to(MEDIA) and digest(file.read_bytes()) == expected,
                f'{city}: source material changed ({path})')
    return len(files), scene['route']


class VisibleText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts, self.blocked = [], None

    def handle_starttag(self, tag, attrs):
        if not self.blocked and tag in {'script', 'style', 'svg', 'iframe', 'noscript'}:
            self.blocked = tag

    def handle_endtag(self, tag):
        if tag == self.blocked:
            self.blocked = None

    def handle_data(self, data):
        if not self.blocked:
            self.parts.append(data)


def normalized(text):
    return ' '.join(unicodedata.normalize('NFKC', text).replace('\u200b', '').casefold().split())


def page_text(key, raw):
    parser = VisibleText()
    charset = 'shift_jis' if key == 'kyoto-housing' else 'utf-8'
    parser.feed(raw.decode(charset, errors='replace'))
    parser.close()
    return normalized(' '.join(parser.parts))


def verify_page(key, raw, record, strict):
    body = page_text(key, raw)
    for marker in [record['section'], *record['markers']]:
        require(normalized(marker) in body, f'{key}: check passage {marker!r}')
    changed = digest(raw) != record['page_sha256']
    same_text = digest(body.encode()) == record['visible_sha256']
    if strict:
        require(not changed and same_text, f'{key}: snapshot differs from original')
    elif not same_text:
        print(f'{key}: text changed, anchors present. Editorial recheck recommended.')
    elif changed:
        print(f'{key}: HTML changed, normalized text unchanged.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--notes-only', action='store_true',
                        help='Review notes against authored stops before rendering scenes. Skips media checks.')
    source = parser.add_mutually_exclusive_group()
    source.add_argument('--snapshots', type=Path)
    source.add_argument('--online', action='store_true')
    args = parser.parse_args()
    facts = read(WORLD / 'references/local-life.json')
    records = read(WORLD / 'tools/reference-register.json')
    if args.notes_only:
        catalog = [{'id': path.stem} for path in (WORLD / 'destinations').glob('*.json')]
        print('Editorial review only. Compiled scenes, rights flags and media were not checked.')
    else:
        catalog = read(MEDIA / 'workshop/index.json')
    check_catalog(facts, catalog)
    seen = set()
    today = dt.datetime.now(dt.timezone.utc).date()
    for city, items in facts.items():
        require(items, f'{city}: empty')
        if args.notes_only:
            route, status = authored_route(city), 'Authored stops.'
        else:
            count, route = workshop(city)
            status = f'{count} local textures. Publication blocked.'
        for card in items:
            key = card['id']
            require(key not in seen and key in records, f'{key}: repeated or unregistered')
            seen.add(key)
            record = records[key]
            validate(city, card, record, today)
            if args.online:
                # Explicit destinations only. No cookie store or redirects.
                raw = subprocess.check_output(['curl', '-q', '--fail', '--silent', '--show-error',
                    '--proto', '=https', '--max-time', '20', '--max-filesize', '4000000',
                    '--', card['source']['url']])
                verify_page(key, raw, record, False)
            if args.snapshots:
                verify_page(key, (args.snapshots / f'{key}.html').read_bytes(), record, True)
        check_stops(city, items, records, route)
        print(f'{city}: {len(items)} cards × 3 languages. {status}')
    require(seen == set(records), 'Missing card')
    if args.online or args.snapshots:
        print(f'{len(seen)} publisher pages checked against original passage markers.')
    else:
        print('Offline check. Publisher pages were not fetched.')


if __name__ == '__main__':
    try:
        main()
    except (ValueError, KeyError, TypeError, OSError, subprocess.SubprocessError) as error:
        sys.exit(f'Review required: {error}')
