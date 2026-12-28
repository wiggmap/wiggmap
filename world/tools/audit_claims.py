"""Triage, never censor, high-risk wording in the immutable source archive.

python world/tools/audit_claims.py --csv /tmp/wigg-claims.csv
This is a lexical watchlist. A match does not imply a false claim or an
omission, and an empty result is not a certificate of accuracy.
"""
import argparse
import csv
import json
import re
from collections import Counter
from pathlib import Path
from lxml import html

root = Path(__file__).resolve().parents[2]
rules = {
    'photo': r'\b(?:most photographed|plus photographié[es]*|más fotografiad[oa]s?)\b',
    'safety': r'\b(?:sans (?:aucun )?(?:risque|danger)|aucun danger|zéro risque|totalement sûr[es]*|perfectly safe|no risk|completely safe|sin (?:ningún )?(?:riesgo|peligro)|totalmente segur[oa]s?)\b',
    'ranking': r'\b(?:top\s*\d+|world.s (?:best|worst|safest|cheapest|largest|highest)|(?:du monde|in the world|del mundo|de todo el mundo))\b',
    'universal': r'\b(?:for (?:all|any) (?:expats?|foreigners?|nationalities)|pour tou(?:s|tes) les (?:expatriés|étrangers|nationalités)|para tod[ao]s l[oa]s (?:expatriados|extranjeros|nacionalidades))\b',
}
rules = {name: re.compile(rule, re.I) for name, rule in rules.items()}


def load(path):
    return json.loads((root / path).read_text())


def documents(lang):
    for key in load(f'world/library/{lang}.json'):
        path = f'world/library/{key}-{lang}.json'
        tree = html.fragment_fromstring(load(path), create_parent='div')
        yield key, path, tree.text_content()
    for key, geo in load('world/lib/locations.json').items():
        if 'parent' in geo:
            continue
        path = 'data/details'+('' if lang == 'en' else '-'+lang)+'/'+key+'.json'
        row = load(path)
        dish = row.get('goDeeper', {}).get('national_dish') or {}
        yield key, path, ' '.join((row['article'], dish.get('name') or '', dish.get('note') or ''))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--csv', type=Path)
    args = parser.parse_args()
    queue = []
    for lang in ('fr', 'en', 'es'):
        totals = Counter()
        for number, (key, path, body) in enumerate(documents(lang), start=1):
            text = ' '.join(body.split())
            for name, rule in rules.items():
                for match in rule.finditer(text):
                    snippet = text[max(0, match.start()-115):match.end()+115]
                    # Do not let an excerpt be treated as a spreadsheet formula.
                    queue.append((lang, key, name, path, match.start(), '…'+snippet+'…'))
                    totals[name] += 1
        print(lang, number, dict(totals))
    if args.csv:
        with args.csv.open('w', encoding='utf-8', newline='') as out:
            writer = csv.writer(out)
            writer.writerow(('language','story','review','archived_source','text_offset','context'))
            writer.writerows(queue)
