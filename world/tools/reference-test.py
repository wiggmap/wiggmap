"""Negative controls for reference-check.py. No network or edits to original data."""
import datetime as dt
import runpy
import unittest
from pathlib import Path
from unittest.mock import patch

checks = runpy.run_path(str(Path(__file__).with_name('reference-check.py')))
world = checks['WORLD']
read = checks['read']
today = dt.datetime.now(dt.timezone.utc).date()


class References(unittest.TestCase):
    def setUp(self):
        self.city = 'bangkok'
        self.card = next(card for card in read(world / 'references/local-life.json')[self.city]
                         if card['id'] == 'bangkok-boat')
        self.record = read(world / 'tools/reference-register.json')[self.card['id']]

    def validate(self):
        checks['validate'](self.city, self.card, self.record, today)

    def test_numeric_consistency(self):
        self.validate()
        self.card['text']['es'] = self.card['text']['es'].replace('9 THB', '8 THB')
        with self.assertRaisesRegex(ValueError, 'amounts'):
            self.validate()

    def test_arithmetic(self):
        for lang, line in self.card['text'].items():
            self.card['text'][lang] = line.replace('9 THB', '8 THB')
        with self.assertRaisesRegex(ValueError, 'fare calculation'):
            self.validate()

    def test_wording_requires_review(self):
        self.card['text']['fr'] += ' ?'
        with self.assertRaisesRegex(ValueError, 'citation changed'):
            self.validate()

    def test_publisher(self):
        self.card['source']['url'] = 'https://www.tatnews.org.example.invalid/'
        with self.assertRaisesRegex(ValueError, 'publisher'):
            self.validate()

    def test_copy_not_licensed(self):
        self.record['usage'] = 'embedded-image'
        with self.assertRaisesRegex(ValueError, 'rights'):
            self.validate()

    def test_missing_language(self):
        self.card['source']['scope'].pop('fr')
        with self.assertRaisesRegex(ValueError, 'languages'):
            self.validate()

    def test_future_date(self):
        self.card['source']['consulted'] = (today + dt.timedelta(days=1)).isoformat()
        with self.assertRaisesRegex(ValueError, 'date'):
            self.validate()

    def test_hidden_markers(self):
        raw = '<script>' + self.record['section'] + ' '.join(self.record['markers']) + '</script>'
        with self.assertRaisesRegex(ValueError, 'passage'):
            checks['verify_page'](self.card['id'], raw.encode(), self.record, False)

    def test_publication_switch(self):
        spec = read(world / 'destinations/bangkok.json')
        spec['publication'] = 'public'

        def fake(path):
            return spec if path.name == 'bangkok.json' else read(path)

        workshop = checks['workshop']
        with patch.dict(workshop.__globals__, {'read': fake}):
            with self.assertRaisesRegex(ValueError, 'review status'):
                workshop('bangkok')


class PassageNotes(unittest.TestCase):
    def setUp(self):
        self.cards = read(world / 'references/local-life.json')
        self.records = read(world / 'tools/reference-register.json')

    def check_route(self, city):
        route = checks['authored_route'](city)
        checks['check_stops'](city, self.cards[city], self.records, route)

    def card(self, city, key):
        return next(card for card in self.cards[city] if card['id'] == key)

    def validate_edit(self, city, key, old, new, error):
        card = self.card(city, key)
        for lang, line in card['text'].items():
            self.assertIn(old, line)
            card['text'][lang] = line.replace(old, new)
        with self.assertRaisesRegex(ValueError, error):
            checks['validate'](city, card, self.records[key], today)

    def test_uncovered_destination(self):
        catalog = read(world / 'media/workshop/index.json')
        catalog.append({'id': 'missing-notes'})
        with self.assertRaisesRegex(ValueError, 'Mismatch'):
            checks['check_catalog'](self.cards, catalog)

    def test_idle_taxi_example(self):
        self.validate_edit('new-york', 'new-york-taxi', '50 USD', '75 USD', 'idle meter')

    def test_tram_label(self):
        self.validate_edit('lisbon', 'lisbon-tram', '28E', '28', 'CARRIS')

    def test_crossing_time(self):
        self.validate_edit('lisbon', 'lisbon-tagus', '10 min', '15 min', 'crossing time')

    def test_cafe_clearance(self):
        self.validate_edit('new-york', 'new-york-cafe', '15 ', '12 ', 'clearance')

    def test_missing_stop(self):
        self.cards['lisbon'].remove(self.card('lisbon', 'lisbon-tagus'))
        with self.assertRaisesRegex(ValueError, 'has no note'):
            self.check_route('lisbon')

    def test_indoor_flag_is_optional_but_strict(self):
        card = self.card('new-york', 'new-york-deli')
        for value in [False, 'true', 1, None]:
            with self.subTest(value=value), self.assertRaisesRegex(ValueError, 'indoor flag'):
                card['indoor'] = value
                checks['validate']('new-york', card, self.records[card['id']], today)

    def test_missing_indoor(self):
        self.cards['lisbon'].remove(self.card('lisbon', 'lisbon-pastelaria'))
        with self.assertRaisesRegex(ValueError, 'check indoor stops'):
            self.check_route('lisbon')

    def test_indoor_cannot_fill_missing_street_note(self):
        self.cards['bangkok'].remove(self.card('bangkok', 'bangkok-canal'))
        with self.assertRaisesRegex(ValueError, 'no street counterpart'):
            self.check_route('bangkok')

    def test_duplicate_indoor(self):
        self.cards['bangkok'].append(self.card('bangkok', 'bangkok-noodles').copy())
        with self.assertRaisesRegex(ValueError, 'duplicate stop'):
            self.check_route('bangkok')

    def test_changed_door(self):
        card = self.card('new-york', 'new-york-deli')
        card['stop'] = 3
        self.records[card['id']]['anchor'] = self.records['new-york-taxi']['anchor']
        with self.assertRaisesRegex(ValueError, 'check indoor stops'):
            self.check_route('new-york')

    def test_out_of_bounds(self):
        for value in [-1, 2000, True, 1.0, '0', None]:
            with self.subTest(stop=value), self.assertRaisesRegex(ValueError, 'invalid stop'):
                self.cards['new-york'][0]['stop'] = value
                self.check_route('new-york')

    def test_duplicate_stop(self):
        self.cards['new-york'][1]['stop'] = 0
        with self.assertRaisesRegex(ValueError, 'duplicate stop'):
            self.check_route('new-york')

    def test_wrong_place(self):
        self.cards['lisbon'][1]['stop'] = 4
        with self.assertRaisesRegex(ValueError, 'scene anchor'):
            self.check_route('lisbon')


if __name__ == '__main__':
    unittest.main()
