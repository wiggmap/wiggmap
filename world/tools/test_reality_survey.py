"""Offline sampling tests. No provider traffic or writes under the site."""
import argparse
from contextlib import redirect_stderr, redirect_stdout
from copy import deepcopy
import importlib.util
from io import StringIO
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import call, patch
from uuid import UUID

from PIL import Image

module = importlib.util.spec_from_file_location('survey', Path(__file__).with_name('reality-survey.py'))
survey = importlib.util.module_from_spec(module)
module.loader.exec_module(survey)


def uid(i):
    return str(UUID(int=i))


def item(i, x, y, seq=101):
    base = f'https://api.panoramax.xyz/api/collections/{uid(seq)}/items/'
    url = f'https://panoramax.openstreetmap.fr/api/pictures/{uid(i)}/hd.jpg'
    return {
        'id': uid(i), 'collection': uid(seq),
        'geometry': {'type': 'Point', 'coordinates': [135.75342+x/91000, 35.01295+y/111195]},
        'links': [{'rel': 'self', 'href': base+uid(i)},
                  {'rel': 'license', 'href': survey.RIGHTS},
                  {'rel': 'prev', 'id': uid(i-1)}, {'rel': 'next', 'id': uid(i+1)}],
        'properties': {
            'geovisio:visibility': 'anyone', 'geovisio:status': 'ready',
            'geovisio:producer': 'Test fixture', 'geovisio:rank_in_collection': i,
            'datetime': f'2025-01-01T10:00:{i:02}Z', 'view:azimuth': 360,
            'license': 'CC-BY-SA-4.0',
            'pers:interior_orientation': {'field_of_view': 360, 'sensor_array_dimensions': [2048,1024]},
            'collection': {'semantics': [{'key':'transport','value':'bike'}]},
            'exif': {'Exif.Image.Make': 'test-camera'},
        },
        'assets': {'hd': {'type': 'image/jpeg', 'href': url}}
    }


class Planning(unittest.TestCase):
    def setUp(self):
        self.items = [item(1,0,0), item(2,0,5), item(3,0,10), item(4,5,5,102), item(5,10,5,102)]
        self.report = survey.scan(list(reversed(self.items)))
        self.link = dict(a=uid(2), b=uid(4), approved=True, checked='2026-01-01', evidence='test only')
        self.recipe = dict(id='sample', area='Test', sections=self.report['sections'], junctions=[self.link])

    def test_strict_metadata_and_rejection_reasons(self):
        original = self.items[0]
        for patch_data in [
            {'license': 'CC-BY-NC-4.0'}, {'geovisio:visibility':'private'},
            {'geovisio:status':'uploading'}, {'quality:horizontal_accuracy':50},
            {'view:azimuth':361}, {'view:azimuth':False}, {'view:azimuth':None},
            {'pers:pitch':float('nan')}, {'geovisio:producer':' '},
            {'datetime':'2026-01-01'}, {'exif':{'Xmp.GPano.ProjectionType':'cylindrical'}},
            {'exif':{'Xmp.GPano.CroppedAreaImageWidthPixels':'500'}},
            {'pers:interior_orientation':{'field_of_view':180, 'sensor_array_dimensions':[2048,1024]}},
            {'pers:interior_orientation':{'field_of_view':360, 'sensor_array_dimensions':[1024,512]}},
            {'pers:interior_orientation':{'field_of_view':360, 'sensor_array_dimensions':[2048,1025]}},
        ]:
            with self.subTest(patch=patch_data):
                row = deepcopy(original)
                row['properties'].update(patch_data)
                data = survey.scan([row])
                self.assertEqual(len(data['rejected']), 1)
                self.assertFalse(data['points'])
        for url in ['https://127.0.0.1/', 'https://panoramax.osm.tw:80/image',
                    original['assets']['hd']['href']+'?secret=test', self.items[1]['assets']['hd']['href']]:
            row = deepcopy(original)
            row['assets']['hd']['href'] = url
            self.assertFalse(survey.scan([row])['points'])
        row = deepcopy(original)
        row['links'][1]['href'] = 'https://example.org'
        self.assertFalse(survey.scan([row])['points'])
        self.assertNotIn('test-camera', json.dumps(self.report))

    def test_source_discontinuity_never_makes_an_edge(self):
        for kind in ['rank','time','distance','prev','next','transport','author']:
            with self.subTest(kind=kind):
                a, b = deepcopy(self.items[:2])
                p = b['properties']
                if kind == 'rank':
                    p['geovisio:rank_in_collection'] = 5
                if kind == 'time':
                    p['datetime'] = '2025-01-01T10:02:00Z'
                if kind == 'prev':
                    b['links'][2]['id'] = uid(21)
                if kind == 'next':
                    a['links'][3]['id'] = uid(21)
                if kind == 'distance':
                    b['geometry']['coordinates'][0] += .02
                if kind == 'transport':
                    p['collection']['semantics'][0]['value'] = 'car'
                if kind == 'author':
                    p['geovisio:producer'] = 'Other'
                report = survey.scan([a,b])
                self.assertEqual(len(report['sections']), 2)
                with self.assertRaises(ValueError):
                    survey.compose(report, dict(self.recipe, junctions=[],
                                               sections=[dict(first=uid(1),last=uid(2),count=2)]))

    def test_duplicates_and_bounds(self):
        self.assertEqual(len(survey.scan(self.items+self.items)['points']), 5)
        with self.assertRaisesRegex(ValueError,'Conflicting'):
            survey.scan(self.items+[item(1,0,2)])
        with self.assertRaisesRegex(ValueError,'Duplicate rank'):
            other = item(8,3,7)
            other['properties']['geovisio:rank_in_collection'] = 1
            survey.scan(self.items+[other])
        with patch.object(survey.builder,'download',return_value={'features':self.items}) as get:
            with self.assertRaises(ValueError):
                survey.search([0,0,1,1])
            get.assert_not_called()
            survey.search([0,0,.01,.01])
            self.assertEqual(get.call_args.kwargs['filter'], 'field_of_view=360')

    def test_collection_ranges_fetch_each_page_once(self):
        ranges = [dict(collection=uid(101),first=3,last=3),
                  dict(collection=uid(102),first=4,last=5),
                  dict(collection=uid(101),first=1,last=1)]
        pages = [dict(features=list(reversed(self.items[:3]))),dict(features=self.items[3:])]
        with patch.object(survey.builder,'download',side_effect=pages) as get:
            data = survey.search_ranges(ranges)
            self.assertEqual([x['id'] for x in data], [uid(i) for i in [1,3,4,5]])
            self.assertEqual(get.call_args_list, [
                call(f'https://api.panoramax.xyz/api/collections/{uid(seq)}/items',limit=1000)
                for seq in [101,102]])
        # A hole between explicitly separate ranges must not become an edge.
        self.assertEqual(sorted(s['count'] for s in survey.scan(data)['sections']), [1,1,2])

    def test_bad_ranges_rejected_before_fetch(self):
        r = dict(collection=uid(101),first=1,last=3)
        invalid = [None, [], [None], [{}], [dict(r,collection='../private')], [dict(r,first=0)],
                   [dict(r,first=True)], [dict(r,last=3.0)], [dict(r,first=4)], [dict(r,last=1001)],
                   [dict(r,last=601)], [r,dict(r,first=3,last=5)],
                   [r,dict(r,collection=uid(102),last=598)],
                   [dict(r,collection=uid(i)) for i in range(7)]]
        with patch.object(survey.builder,'download') as get:
            for ranges in invalid:
                with self.subTest(ranges=ranges), self.assertRaises(ValueError):
                    survey.search_ranges(ranges)
            get.assert_not_called()

    def test_incomplete_or_conflicting_collection(self):
        a,b,c = self.items[:3]
        r = dict(collection=uid(101),first=1,last=3)
        invalid = [[a,c], [a,b,b,c], [a,dict(b,id=a['id']),c], [a,self.items[3],c],
                   [a,dict(b,properties={'geovisio:rank_in_collection':2.0}),c], [a]*1001]
        for page in invalid:
            with patch.object(survey.builder,'download',return_value=dict(features=page)), self.assertRaises(ValueError):
                survey.search_ranges([r])

    def test_ranges_plan_and_download_status_gate(self):
        recipe = dict(self.recipe, ranges=[dict(collection=uid(101),first=1,last=3)],
                      sections=[dict(self.report['sections'][0],keep=[uid(1),uid(3)])],junctions=[])
        with tempfile.TemporaryDirectory() as work, redirect_stdout(StringIO()), redirect_stderr(StringIO()):
            book = Path(work)/'recipe.json'
            survey.save(book, recipe)
            out = Path(work)/'sample'
            base = ['--recipe',str(book),'--out',str(out)]
            images = ['--download','--fetch-map','--reviewed-rights-and-privacy']
            page = dict(features=self.items[:3])
            with patch.object(survey.builder,'download',return_value=page) as get, \
                    patch.object(survey,'stage',return_value={}) as stage:
                for options in [['--input',str(book),*images], ['--ranges',*images[:-1]],
                                ['--ranges','--boxes',*images]]:
                    with patch('sys.argv',['survey','stage',*base,*options]), self.assertRaises(SystemExit):
                        survey.main()
                get.assert_not_called()
                for change in [{'geovisio:status':'uploading'}, {'geovisio:visibility':'private'},
                               {'license':'CC-BY-NC-4.0'}, {'geovisio:producer':''}]:
                    modified = deepcopy(page)
                    modified['features'][1]['properties'].update(change)
                    get.return_value = modified
                    with patch('sys.argv',['survey','stage',*base,'--ranges',*images]), \
                            self.assertRaisesRegex(ValueError, 'Ineligible collection items'):
                        survey.main()
                stage.assert_not_called()
                self.assertFalse(out.exists())
                get.return_value = page
                with patch('sys.argv',['survey','stage',*base,'--ranges',*images]):
                    survey.main()
                stage.assert_called_once()
                with patch('sys.argv',['survey','plan',*base,'--ranges']):
                    survey.main()
                planned = survey.read(out)
                self.assertEqual(planned['publication'],'blocked')
                self.assertEqual([n['rank'] for n in planned['nodes']], [1,3])
                self.assertEqual(planned, stage.call_args.args[0])

    def test_real_choice_requires_explicit_review(self):
        self.assertEqual([s['count'] for s in self.report['sections']], [3,2])
        self.assertTrue(self.report['junctionCandidates'])
        for edits in [None, dict(approved=1), dict(evidence=' '), dict(checked='bad'),
                      dict(a=uid(1),b=uid(3))]:
            links = [] if edits is None else [dict(self.link, **edits)]
            with self.assertRaises(ValueError):
                survey.compose(self.report, dict(self.recipe,junctions=links))
        spec = survey.compose(self.report, self.recipe)
        self.assertEqual(spec['edges'], [[0,1],[1,2],[3,4],[1,3]])
        self.assertEqual(spec['publication'], 'blocked')
        self.assertEqual(spec['nodes'][1]['sourceHeading'], 360)
        self.assertEqual(spec['nodes'][1]['heading'], 0)
        recipe = dict(self.recipe, order=[uid(i) for i in [3,1,2,4,5]], start=uid(2),
                      poses={uid(2):dict(heading=10,pitch=2)})
        modified = survey.compose(self.report, recipe)
        self.assertEqual(modified['start'], 2)
        self.assertEqual(modified['nodes'][2]['heading'], 10)
        self.assertEqual(modified['junctionReviews'][0]['edge'], [2,3])
        with self.assertRaises(ValueError):
            survey.compose(self.report, dict(recipe,poses={uid(2):dict(lat=0)}))

    def test_thinning_requires_full_survey(self):
        first = dict(self.report['sections'][0],keep=[uid(1),uid(3)])
        recipe = dict(self.recipe, junctions=[], sections=[first])
        self.assertEqual(len(survey.compose(self.report, recipe)['nodes']), 2)
        for keep in [[uid(3),uid(1)], [uid(1),uid(4)]]:
            with self.assertRaises(ValueError):
                survey.compose(self.report, dict(recipe,sections=[dict(first,keep=keep)]))
        with self.assertRaises(ValueError):
            survey.compose(survey.scan([self.items[0],self.items[2]]), recipe)
        straight = [item(i,i,0) for i in range(1,16)]
        self.assertFalse(survey.scan(straight)['junctionCandidates'])

    def test_poi_distance_is_only_a_suggestion(self):
        poi = dict(lon=135.75342, lat=35.01295, source='Test', checked='2026-01-01',
                   name='Fixture', url='https://example.org')
        report = survey.scan(self.items, [poi, dict(poi,lat=35.1)])
        self.assertEqual(len(report['nearbyCandidates']), 1)
        self.assertEqual(report['nearbyCandidates'][0]['id'], uid(1))
        self.assertNotIn('nearbyCandidates',survey.compose(report,self.recipe))
        with self.assertRaises(ValueError):
            survey.scan(self.items, [dict(poi,url='file:///tmp')])

    def test_replay_drift_and_orientation(self):
        plan = survey.compose(self.report, self.recipe)
        modified = deepcopy(plan)
        modified['edges'] = [[b,a] for a,b in reversed(modified['edges'])]
        survey.verify_route(plan, modified)
        for key,value in [('heading',12),('lat',35.012951),('rank',1000),('transport','taxi'),
                          ('credit','Someone else'),('image','https://example.org/changed')]:
            with self.subTest(key=key):
                changed = deepcopy(plan)
                changed['nodes'][0][key] = value
                with self.assertRaises(ValueError):
                    survey.verify_route(plan, changed)
        modified['edges'].append([0,2])
        with self.assertRaisesRegex(ValueError,'connections'):
            survey.verify_route(plan, modified)

    def test_existing_recipes_are_bound_to_actual_sources(self):
        for name in ['paris','lyon','kyoto-park','lisbon-centre']:
            root = survey.builder.ROOT
            spec = survey.read(root/name/'data.json')
            recipe = survey.read(Path(__file__).with_name('reality-recipes')/f'{name}.json')
            self.assertEqual(recipe['id'], spec['id'])
            self.assertEqual(len(recipe['hashes']),len(spec['nodes']))
            for node in spec['nodes']:
                key = node['source'].split('/')[-1]
                self.assertEqual(recipe['hashes'][key], node.get('originalSha256',node.get('sourceSha256')))
                for field,value in recipe['poses'][key].items():
                    self.assertEqual(value,node[field])
            self.assertTrue(all(j['approved'] and j['evidence'] for j in recipe['junctions']))

    def test_prepare_private_two_tiers_and_integrity(self):
        with tempfile.TemporaryDirectory() as work:
            folder = Path(work)
            out = folder/'sample'
            layer = survey.builder.ROOT/'kyoto/map.json'
            recipe = dict(self.recipe, sections=[self.report['sections'][0]], junctions=[])
            spec = survey.compose(self.report, recipe)
            with patch.object(survey,'fetch') as get:
                with self.assertRaises(ValueError):
                    survey.stage(spec,out,None,layer,False)
                get.assert_not_called()
            with self.assertRaises(ValueError):
                survey.stage(spec,out,folder,layer,True)
            with self.assertRaises(ValueError):
                survey.private(survey.builder.ROOT/'sample')
            hashes = {}
            for i,node in enumerate(spec['nodes'],1):
                file = folder/f'{i:02}.jpg'
                Image.new('RGB',(2048,1024),(i*25,60,30)).save(file)
                hashes[node['id']] = survey.builder.digest(file)
            spec = survey.compose(self.report, dict(recipe,hashes=hashes))
            bad = deepcopy(spec)
            bad['nodes'][0]['originalSha256'] = 'wrong'
            with self.assertRaises(ValueError):
                survey.stage(bad,out,folder,layer,True)
            self.assertFalse(out.exists())
            with redirect_stdout(StringIO()):
                result = survey.stage(spec,out,folder,layer,True)
                survey.builder.build(out, argparse.Namespace(map=False,build=False))
            self.assertEqual(len(result['exposureOrContrastReview']),3)
            self.assertEqual(survey.read(out/'inventory.json')['publication'],'blocked')
            self.assertTrue((out/'lite/01.webp').exists())
            with self.assertRaises(ValueError):
                survey.stage(spec,out,folder,layer,True)


if __name__ == '__main__':
    unittest.main()
