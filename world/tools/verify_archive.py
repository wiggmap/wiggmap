"""Reproducible, offline editorial triage. Run from repository root.

--write refreshes only the search indexes. --report DIR writes review queues
to DIR. --cache DIR reruns the numerical compiler without updating the site.
A match is a place to investigate, never a factual verdict.
"""
import argparse
from collections import Counter
import csv
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

import lxml.html as lh

LANGS = ('fr', 'en', 'es')
# Literal, language-specific search roots. Shared by the browser and the
# indexer. Keep the regex subset compatible with JS and Python.
TERMS = {
    'home': ('loyer|logement|appartement|location|immobilier', 'rent|housing|apartment|flat|mortgage', 'alquiler|vivienda|apartamento|inmobiliari'),
    'work': ('emploi|travail|salaire|métier', 'job|work|salary|salaries|wage', 'empleo|trabaj|salario|sueldo'),
    'permit': ('visa|permis|séjour|immigration', 'visa|permit|immigration|residency', 'visa|permiso|estancia|inmigración'),
    'health': ('santé|hôpital|médecin|soins', 'health|hospital|doctor|medical', 'salud|hospital|médic|sanidad'),
    'family': ('école|famille|enfant|crèche', 'school|family|families|child|daycare', 'escuela|familia|niñ|hijos|guardería'),
    'tax': ('impôt|taxe|fiscal', 'tax|taxes|taxation|fiscal', 'impuesto|fiscal|tributari'),
    'travel': ('train|métro|transport|vélo|tramway', 'train|subway|transport|bike|metro|tram', 'tren|metro|transporte|bicicleta|tranvía'),
}
NUMBER = r'\d+(?:[.,\u00a0\u202f ]\d+)*'
UNIT = r'(?:[$€¥£₹₩₽₫฿₺]|(?:USD|CAD|EUR|GBP|JPY|AUD|CHF|BRL|MXN|euros?|dollars?|yen(?:s|es)?)\b)'
MONEY = rf'(?:{UNIT}\s*{NUMBER}|{NUMBER}\s*{UNIT})'
PERCENT = NUMBER + r'\s*%'
YEAR = r'\b(?:19|20)\d{2}\b'
NUMERIC = re.compile(r'\d{1,3}(?:[.,\u00a0\u202f ]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?')
GEO = json.loads(Path('world/lib/locations.json').read_text())


def load(path):
    return json.loads(Path(path).read_text())


def signature(text):
    """Approximate numeric multiset, preserving multiplicity, not prose."""
    numbers = []
    for token in NUMERIC.findall(text):
        value = re.sub(r'[.,\u00a0\u202f ](?=\d{3}(?:\D|$))', '', token)
        decimal = value.replace(',', '.')
        numbers.append(decimal.rstrip('0').rstrip('.') if '.' in decimal else decimal)
    return tuple(sorted(numbers))


def report(path, name, columns, rows):
    if not path:
        return
    path.mkdir(parents=True, exist_ok=True)
    with (path / (name + '.csv')).open('w', newline='', encoding='utf-8-sig') as file:
        csvfile = csv.writer(file)
        csvfile.writerow(columns.split())
        for row in rows:
            # Excerpts are untrusted in spreadsheets.
            csvfile.writerow(["'" + str(v) if str(v).lstrip().startswith(('=', '+', '-', '@')) else v for v in row])


def check_notes(cache):
    # Require explicit source witnesses when replacing cached pages. A fresh
    # hash alone must not silently endorse a changed price or validity period.
    witnesses = {
        'kyoto-passjp': ('令和5年9月30日', '令和6年3月31日', '大人券700円'),
        'kyoto-cards': ('Adult Version 1,100 yen', 'It is only usable on the day that it is activated.'),
        'kyoto-prize': ('Nobel Prize in Chemistry 2002', 'Shimadzu Corp., Kyoto, Japan'),
        'shim-bio': ('I joined Shimadzu Corporation in 1983', 'Even before I joined the company, Shimadzu'),
        'uk-skilled': ('£41,700 per year', 'whichever is higher'),
        'uk-exceptions': ('less than the standard salary requirement of £41,700',),
        'uk-graduate': ('2 years if you apply on or before 31 December 2026',
                        '18 months if you apply on or after 1 January 2027', 'it will last for 3 years'),
        'uk-eta': ('Most visitors need an ETA or a visa', 'There are some people who do not need an ETA'),
        'ec-visa3': ('90 days in any 180-day period', 'Depending on your nationality you may need a visa',
                     'EU visa rules do not apply in Cyprus and Ireland'),
        'ec-calculator': ('You must count back 180 days from each day of your stay',
                          'If it is shorter than 90 days', 'If you hold an EU residence permit or long-stay visa'),
    }
    for filename, passages in witnesses.items():
        doc = lh.parse(cache / filename, lh.HTMLParser(encoding='UTF-8'))
        text = ' '.join(' '.join(doc.xpath('//body//text()[not(ancestor::style or ancestor::script)]')).split())
        for passage in passages:
            assert passage in text, (filename, passage)
    for lang in LANGS:
        body = load(f'world/library/kyoto-{lang}.json')
        assert 'Koichi Tanaka' in body and '¥700' in body, f'Reassess the Kyoto notes in {lang}'
        folder = Path('data/details' + ('' if lang == 'en' else '-' + lang))
        guide = load(folder / 'united-kingdom.json')['article']
        assert '26,200' in guide and 'Graduate' in guide, f'Reassess UK notes in {lang}'
        assert '760' in load(folder / 'portugal.json')['article'], f'Reassess D7 note in {lang}'


def scan_sources(options):
    data = load('world/data/evidence.json')
    sources = data['sources']
    counters = Counter()
    coverage = []
    for k, s in sources.items():
        if k in ('climate', 'languages'):
            continue
        period, basis = s['period'], s['basis']
        for slug, country in data['countries'].items():
            values = country.get(k, {}).get('values', [None] * len(period))
            assert len(values) == len(period)
            years = [date for date, value in zip(period, values) if value is not None]
            counters['observations'] += len(years)
            counters['unavailable'] += len(values) - len(years)
            counters['missing basis'] += basis not in years
            counters['latest differs from basis'] += bool(years and years[-1] != basis)
            counters['negative inflation'] += sum(k == 'inflation' and v is not None and v < 0 for v in values)
            for value in values:
                if value is None or k == 'inflation':
                    continue
                assert value >= 0 and (s['unit'] != '%' or value <= 100), (k, slug, value)
            coverage.append((slug, k, s['unit'], basis, values[period.index(basis)], years[-1] if years else '', s['href']))
    print('Country data', data['retrieved'], dict(counters))
    report(options.report, 'coverage', 'country series unit benchmark value last_available source', coverage)
    if not options.cache:
        return
    cache = options.cache.resolve()
    docs = {**load('world/data/upstream.json'), **load('world/data/editorial.json')['docs'],
            **load('world/data/reading-sources.json')['docs']}
    for filename, meta in docs.items():
        assert hashlib.sha256((cache / filename).read_bytes()).hexdigest() == meta['sha256'], filename
    check_notes(cache)
    with tempfile.TemporaryDirectory() as tmp:
        target = Path(tmp) / 'world/lib'
        target.mkdir(parents=True)
        shutil.copy('world/lib/locations.json', target)
        compiler = Path('world/tools/evidence.py').resolve()
        subprocess.run([sys.executable, compiler, cache], cwd=tmp, check=True, stdout=subprocess.DEVNULL)
        result = load(Path(tmp) / 'world/data/evidence.json')
        result['retrieved'] = data['retrieved']  # recompilation is not a new download
        assert data == result, 'Release differs from cached inputs'
        assert load(Path(tmp) / 'world/data/upstream.json') == load('world/data/upstream.json')
    print(len(docs), 'source hashes OK. Entire evidence bundle reproduces from cache.')


def legacy(options):
    gaps, filters = [], []
    for domain, tables in [('country', [load('data/countries' + ('' if l == 'en' else '.' + l) + '.json') for l in LANGS]),
                           ('city', [load(f'world/lib/cities-{l}.json') for l in LANGS])]:
        counters = Counter()
        for slug in sorted(set().union(*tables)):
            records = [table[slug]['fields'] for table in tables]
            for metric in sorted(set().union(*records)):
                raw = [str(d.get(metric, {}).get('value', '')) for d in records]
                nums = [signature(s) for s in raw]
                counters['all fields'] += 1
                counters['numeric fields'] += any(nums)
                if len(set(nums)) > 1:
                    issue = 'absent' if not all(nums) else 'different'
                    counters[issue] += 1
                    gaps.append((domain, slug, metric, issue, *raw))
            if domain != 'country':
                continue
            description = tables[1][slug]['seo']['description']
            for metric, pattern in [('avg_salary', r'Average salary (\$[0-9,]+)'), ('rent_studio', r'studio rent around (\$[0-9,]+)')]:
                value = records[1][metric]['value']
                match = re.search(pattern, description)
                if match and signature(value) and signature(value) != signature(match[1]):
                    filters.append((slug, metric, value, match[1]))
                if 'pre-war' in records[1][metric]['hint']:
                    filters.append((slug, metric, value, 'historical'))
        print(domain, dict(counters))
    print('Blocked legacy data', dict(Counter(item[1] for item in filters)))
    assert {(k, metric): other for k, metric, _, other in filters} == {
        (k, metric): other for k, row in load('world/lib/review.json').items() for metric, other in row.items()}
    report(options.report, 'inconsistent', 'domain slug field issue fr en es', gaps)
    report(options.report, 'blocked', 'slug field value seo_or_reason', filters)


def archive(options):
    metadata = {}
    queue, inventory = [], []
    for i, lang in enumerate(LANGS):
        terms = {topic: rf'(?<![a-zÀ-ÿ])(?:{variants[i]})[a-zÀ-ÿ]*' for topic, variants in TERMS.items()}
        patterns = {**terms, 'money': MONEY, 'percent': PERCENT, 'year': YEAR}
        compiled = {k: re.compile(v, re.I) for k, v in patterns.items()}
        library = load(f'world/library/{lang}.json')
        stats = Counter()
        index = {}
        for slug in [*library, *(slug for slug in GEO if 'parent' not in GEO[slug])]:
            article = library.get(slug)
            if article:
                path = f'world/library/{slug}-{lang}.json'
                doc = lh.fragment_fromstring(load(path), create_parent='div')
                parts = doc.xpath('.//text()')
                links = len(doc.xpath('.//a[starts-with(@href,"https://")]'))
            else:
                path = 'data/details' + ('' if lang == 'en' else '-' + lang) + '/' + slug + '.json'
                data = load(path)
                dish = data.get('goDeeper', {}).get('national_dish') or {}
                parts = [*data['article'].splitlines(), dish.get('name', ''), dish.get('note', '') or '']
                links = 0
            text = ' '.join(parts)
            date = article['date'] if article else None
            totals = Counter()
            offset = 0
            for part in parts:
                # The reader marks text nodes individually to preserve links.
                for topic, regex in compiled.items():
                    for match in regex.finditer(part):
                        totals[topic] += 1
                        if options.report and topic in ('permit', 'tax', 'money', 'percent', 'year'):
                            start = offset + match.start()
                            quote = text[max(0, start - 65):offset + match.end() + 65].strip()
                            queue.append((lang, slug, date, topic, match[0], quote, path, start))
                offset += len(part) + 1
            stats.update(totals)
            stats['undated'] += not date
            stats['legal mentions'] += bool(totals['permit'] or totals['tax'])
            stats['amounts or rates'] += bool(totals['money'] or totals['percent'])
            stats['articles without external links'] += bool(article and not links)
            inventory.append((lang, slug, date, links, *(totals[k] for k in patterns), path))
            metadata.setdefault(slug, {})[lang] = Counter(signature(text))
            if article:
                index[slug] = [totals[k] for k in patterns]
        print(lang, len(metadata), 'documents', dict(stats))
        out = Path(f'world/data/reading-{lang}.json')
        payload = json.dumps(dict(patterns=patterns, hits=index), ensure_ascii=False, separators=(',', ':')) + '\n'
        if options.write:
            out.write_text(payload)
        elif not out.exists() or out.read_text() != payload:
            raise SystemExit(f'Stale {out}. Review and rerun with --write.')
    discrepancies = []
    for slug, entries in metadata.items():
        common = entries['fr'] & entries['en'] & entries['es']
        if not all(value == common for value in entries.values()):
            discrepancies.append((slug, slug in library, *(' '.join((entries[l] - common).elements()) for l in LANGS)))
    print('Document numeric multiset differences', dict(Counter('chronicle' if d[1] else 'country' for d in discrepancies)))
    report(options.report, 'documents', 'language slug publication external_links ' + ' '.join(patterns) + ' file', inventory)
    report(options.report, 'passages', 'language slug publication topic token excerpt file offset', queue)
    report(options.report, 'translations', 'slug chronicle fr_extra en_extra es_extra', discrepancies)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path)
    parser.add_argument('--report', type=Path)
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    legacy(args)
    archive(args)
    scan_sources(args)
