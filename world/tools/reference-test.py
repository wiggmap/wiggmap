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
        self.card = read(world / 'references/local-life.json')[self.city][-1]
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


if __name__ == '__main__':
    unittest.main()
