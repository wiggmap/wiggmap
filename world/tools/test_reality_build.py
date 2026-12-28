"""Offline checks for Reality. All writes are confined to an isolated copy.

Run python3 -B world/tools/test_reality_build.py from the repository root.
"""
from argparse import Namespace
from contextlib import redirect_stdout
from copy import deepcopy
from io import StringIO
import importlib.util
import json
from pathlib import Path
import shutil
import tempfile
import unittest
from unittest.mock import patch

from PIL import Image

file = Path(__file__).with_name('reality-build.py')
module = importlib.util.spec_from_file_location('reality_build', file)
builder = importlib.util.module_from_spec(module)
module.loader.exec_module(builder)
base = builder.ROOT / 'bangkok'


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def example():
    spec = read(base / 'data.json')
    spec.update(start=0, nodes=spec['nodes'][:2], edges=[[0, 1]])
    return spec


class Authorship(unittest.TestCase):
    def reject(self, spec):
        with self.assertRaises(ValueError):
            builder.validate(spec, 'bangkok')

    def test_current_studies(self):
        for city in read(builder.ROOT.parents[1]/'references/reality-tracks.json'):
            with self.subTest(city=city):
                path = builder.ROOT / city
                spec = read(path / 'data.json')
                builder.validate(spec, city)
                builder.validate_map(read(path / 'map.json'))

    def test_each_photo_requires_complete_credit(self):
        for field in ('credit', 'provider', 'license', 'licenseUrl', 'source', 'image', 'date'):
            with self.subTest(field=field):
                spec = example()
                del spec['nodes'][1][field]
                self.reject(spec)

    def test_rights_and_source_links(self):
        for field,value in [
            ('provider', '  '), ('credit', '\t'), ('license', 'unknown'),
            ('license', 'CC-BY-NC-4.0'), ('licenseUrl', 'https://creativecommons.org/licenses/by/4.0/'),
            ('image', 'http://example.org/street'), ('source', 'https://user@example.com/'),
            ('original', 'relative.jpg'), ('date', '2025-02-29'), ('date', '2025-36-02'),
            ('source', 'javascript:void(0)'), ('image', 'https://e.invalid/a\nb')
        ]:
            with self.subTest(field=field, value=value):
                spec = example()
                spec['nodes'][0][field] = value
                self.reject(spec)

    def test_no_silent_fallback_to_flat_or_invalid_geometry(self):
        for field,value in [
            ('projection', 'flat'), ('file', '../a.webp'), ('file', '01.webp'),
            ('lat', False), ('lon', 181), ('lat', -90), ('heading', float('nan')),
            ('roll', -184), ('pitch', -91), ('heading', 360), ('backward', float('inf'))
        ]:
            with self.subTest(field=field, value=value):
                spec = example()
                spec['nodes'][1][field] = value
                self.reject(spec)
        spec = example()
        spec['nodes'][1]['image'] = spec['nodes'][0]['image']
        self.reject(spec)

    def test_graph(self):
        for edges in ([], [[0, 0]], [[0, True]], [[0, 2]], [[-1, 0]], [[0, 1], [1, 0]]):
            with self.subTest(edges=edges):
                self.reject(dict(example(), edges=edges))
        for separation in (.19, 40.1):
            with self.subTest(distance=separation):
                spec = example()
                a,b = spec['nodes']
                b.update(lat=a['lat']+separation/111195, lon=a['lon'])
                self.reject(spec)
        spec = example()
        spec['nodes'][0].update(lat=60, lon=179.9999)
        spec['nodes'][1].update(lat=60, lon=-179.9999)
        builder.validate(spec, 'bangkok')

    def test_no_map_without_credit_and_real_streets(self):
        layer = read(base / 'map.json')
        for field,val in [
            ('license', 'unverified'), ('source', ''), ('api', 'file:///map'),
            ('date', None), ('credit', ' '), ('lines', []), ('query', None),
            ('lines', [['park', [[1, 1], [1, 2]], '', 1]]),
            ('lines', [['street', [[1, 1], [91, 91]], '', 1]])
        ]:
            with self.subTest(field=field):
                with self.assertRaises(ValueError):
                    builder.validate_map(dict(layer, **{field: val}))

    def test_search_bounds_and_provider_order(self):
        def row(rank):
            return {'collection':'sequence', 'geometry':{'coordinates':[100, 14]},
                    'links':[], 'properties':{'datetime':'2024-12-18','geovisio:rank_in_collection':rank}}
        with patch.object(builder, 'download', return_value={'features':[row(3), row(2)]}) as get:
            with self.assertRaises(ValueError):
                builder.discover(100, 14, 100000)
            get.assert_not_called()
            output = StringIO()
            with redirect_stdout(output):
                builder.discover(100, 14, 100)
            data = json.loads(output.getvalue())
            self.assertTrue(data['reviewRequired'] and data['firstPageOnly'])
            self.assertEqual([x['rank'] for x in data['groups']['sequence']], [2,3])
            self.assertEqual(get.call_args.kwargs['filter'], 'field_of_view=360')


class OfflineRoundTrip(unittest.TestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        self.path = Path(root.name) / 'bangkok'
        self.path.mkdir()
        self.spec = example()
        builder.write(self.path/'data.json', self.spec)
        shutil.copyfile(base/'map.json', self.path/'map.json')
        self.pictures = [self.path/node['file'] for node in self.spec['nodes']]
        for path in self.pictures:
            shutil.copyfile(base/path.name, path)
        self.index = self.path/'inventory.json'

    def make(self,write=False):
        with redirect_stdout(StringIO()):
            builder.build(self.path, Namespace(build=write, map=False))

    def test_no_implicit_update_and_a_damaged_thumbnail_is_rebuilt(self):
        self.make(write=True)
        inventory = read(self.index)
        self.assertEqual(inventory['publication'], 'blocked')
        self.make()
        self.make(write=True)
        self.assertEqual(inventory, read(self.index))

        spec = deepcopy(self.spec)
        spec['facing'] += .1
        builder.write(self.path/'data.json', spec)
        with self.assertRaisesRegex(ValueError, 'Stale inventory'):
            self.make()
        self.assertEqual(inventory, read(self.index))
        builder.write(self.path/'data.json', self.spec)

        a,b = [self.path/'lite'/p.name for p in self.pictures]
        shutil.copyfile(a, b)
        with self.assertRaisesRegex(ValueError, 'Stale inventory'):
            self.make()
        self.assertEqual(builder.digest(a), builder.digest(b))
        self.make(write=True)
        self.assertEqual(inventory, read(self.index))
        self.make()

        layer = read(self.path/'map.json')
        layer['lines'].reverse()
        builder.write(self.path/'map.json', layer)
        with self.assertRaisesRegex(ValueError, 'Stale inventory'):
            self.make()

    def test_no_duplicate_panorama_or_invalid_aspect(self):
        a,b = self.pictures
        shutil.copyfile(a,b)
        with self.assertRaisesRegex(ValueError, 'Duplicate panorama'):
            self.make(write=True)
        self.assertFalse(self.index.exists())
        Image.new('RGB',(640,480)).save(a)
        with self.assertRaisesRegex(ValueError, 'Not a full sphere'):
            self.make(write=True)
        self.assertFalse(self.index.exists())


if __name__ == '__main__':
    unittest.main()
