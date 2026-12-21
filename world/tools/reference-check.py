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
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def reviewed(card):
    payload = json.dumps(card, ensure_ascii=False, sort_keys=True, separators=(',', ':'))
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
    require(set(card) == {'id', 'title', 'text', 'source'} and re.fullmatch('[a-z0-9-]+', key), key)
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
    for line in card['text'].values():
        require(numbers(line) == numbers(card['text']['en']), f'{key}: inconsistent amounts or dates')
        if key == 'kyoto-tea':
            require(numbers(line) == [1200] and '¥' in line, f'{key}: menu')
        if key == 'bangkok-boat':
            require(numbers(line) == sorted([23, 2026, 23, 32, 32-23])
                    and line.count('THB') == 3, f'{key}: weekday fare calculation')
    require(reviewed(card) == record['reviewed_sha256'], f'{key}: wording or citation changed, re-read source')


def workshop(city):
    folder = MEDIA / 'workshop' / city
    recipe = WORLD / 'destinations' / f'{city}.json'
    spec, scene = read(recipe), read(folder / 'set.json')
    ledger = read(folder / 'provenance.json')
    require(ledger['id'] == city and ledger['recipe'] == digest(recipe.read_bytes())
            and ledger['set'] == digest((folder / 'set.json').read_bytes()), f'{city}: stale scene')
    for item in (spec, scene):
        require(item['id'] == city and item['publication'] == 'blocked'
                and item['rights'] == 'illustration-review-required', f'{city}: review status')
        translations(item['notice'], city)
        for lang, label in item['notice'].items():
            require(re.search({'fr': 'ficti', 'en': 'fictional|imaginary', 'es': 'ficti'}[lang],
                              label, re.I), f'{city}: fiction disclosure ({lang})')
    require(spec['notice'] == scene['notice'], f'{city}: notice')
    require(set(ledger['inputs']) == set(spec['assets'].values()), f'{city}: provenance')
    files = scene['textures'] + scene['lowTextures']
    require(files == [t['file'] for t in ledger['textures']], f'{city}: coverage')
    for base, path, expected in ([(MEDIA, k, v) for k, v in ledger['inputs'].items()]
                                 + [(folder, t['file'], t['sha256']) for t in ledger['textures']]):
        file = (base / path).resolve()
        require(file.is_relative_to(MEDIA) and digest(file.read_bytes()) == expected,
                f'{city}: source material changed ({path})')
    return len(files)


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
    source = parser.add_mutually_exclusive_group()
    source.add_argument('--snapshots', type=Path)
    source.add_argument('--online', action='store_true')
    args = parser.parse_args()
    facts = read(WORLD / 'references/local-life.json')
    records = read(WORLD / 'tools/reference-register.json')
    require(set(facts) == set(PUBLISHERS), 'Unexpected or missing destination')
    seen = set()
    today = dt.datetime.now(dt.timezone.utc).date()
    for city, items in facts.items():
        require(items, f'{city}: empty')
        count = workshop(city)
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
        print(f'{city}: {len(items)} cards × 3 languages, {count} local textures. Publication blocked.')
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
