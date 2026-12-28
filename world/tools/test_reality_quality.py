"""Offline screening tests. Synthetic patterns stay in memory."""
from copy import deepcopy
import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch

import numpy as np
from PIL import Image, ImageFilter

module = importlib.util.spec_from_file_location('quality', Path(__file__).with_name('reality-quality.py'))
qa = importlib.util.module_from_spec(module)
module.loader.exec_module(qa)


def node(**extra):
    return dict(dict(lat=0, lon=0, rank=1, sequence='a', date='2026-03-01T10:00:00Z'), **extra)


class Screening(unittest.TestCase):
    def test_blur_and_sectors(self):
        pattern = Image.fromarray(np.tile(np.repeat(np.array([45,205], dtype=np.uint8), 4), (1024, 256)))
        clear, _, checks = qa.measure(pattern)
        self.assertEqual(len(clear['sectors']), 8)
        self.assertNotIn('low_detail', checks)
        soft, _, checks = qa.measure(pattern.filter(ImageFilter.GaussianBlur(radius=5)))
        self.assertLess(soft['sharp'], clear['sharp']*.1)
        self.assertIn('low_detail', checks)

    def test_clipping_and_flat_views(self):
        for v, field in [(0,'dark'), (255,'white')]:
            data, fp, checks = qa.measure(Image.new('L', (2048,1024), v))
            self.assertEqual(data[field], 1)
            self.assertTrue({'low_detail','low_contrast','clipping','exposure'} <= set(checks))
            index = qa.Repeats()
            index.check('a', node(), 'a', fp, 0)
            self.assertEqual(index.check('b', node(), 'b', fp, 0), {})
            self.assertEqual(index.check('c', node(), 'a', fp, 0), {'same_file':'a'})

    def test_wrap_and_repeat_with_yaw_and_date_line(self):
        linear = np.linspace(20,210,2048).astype(np.uint8)
        _, _, checks = qa.measure(Image.fromarray(np.tile(linear, (1024,1))))
        self.assertIn('wrap_seam', checks)
        texture = np.random.default_rng(42).integers(0,255,(8,32),dtype=np.uint8)
        fps = [qa.measure(Image.fromarray(a).resize((2048,1024), Image.Resampling.NEAREST))[1]
               for a in (texture, np.roll(texture,9,axis=1))]
        tracker = qa.Repeats()
        tracker.check('first', node(lon=179.99999), 'x', fps[0], 10)
        pair = tracker.check('next', node(lon=-179.99999), 'y', fps[1], 10)
        self.assertEqual(pair['similar_view'], {'view':'first','bits':0})
        self.assertFalse(tracker.check('far',node(), 'z', fps[1], 10))

    def test_metadata_does_not_infer_source_size(self):
        self.assertIsNone(qa.source_pixels(dict(processing='WebP 4096 × 2048'), dict(width=4096)))
        self.assertEqual(qa.source_pixels(dict(processing='Resized from 6080 × 3040'), {}), [6080,3040])
        self.assertEqual(qa.source_pixels({}, dict(sourceWidth=5760,sourceHeight=2880)), [5760,2880])

    def test_require_matched_source_digest_before_open(self):
        sample = dict(file='a.webp', originalSha256='abc')
        with patch.object(Path, 'is_file', lambda p: p.suffix == '.jpg'), \
                patch.object(Path, 'is_symlink', return_value=False), \
                patch.object(qa.builder,'digest', return_value='wrong') as digest, \
                patch.object(qa.Image, 'open') as opener:
            with self.assertRaisesRegex(ValueError, 'digest mismatch'):
                qa.original_pixels(Path('private'),sample)
            opener.assert_not_called()
            digest.return_value = 'abc'
            source = opener.return_value.__enter__.return_value
            source.configure_mock(format='JPEG', is_animated=False, width=6144, height=3072, size=(6144,3072))
            self.assertEqual(qa.original_pixels(Path('private'),sample), [6144,3072])

    def test_reverse_edge_and_time_change(self):
        p = node(lon=179.99999)
        q = node(lon=-179.99999, rank=2, date='2026-03-01T12:00:04+02:00')
        self.assertEqual(qa.connection(q,p,{}, {})['checks'], [])
        e = qa.connection(p,q,{}, {})
        self.assertEqual(e['seconds'], 4)
        self.assertAlmostEqual(e['m'], 2.22, places=2)
        q.update(rank=0)
        self.assertIn('rank_time_conflict', qa.connection(p,q,{}, {})['checks'])
        q.update(sequence='b', date='2026-03-02T10:00:00Z')
        checks = qa.connection(p,q,{'luma':[0,110,200]},{'luma':[0,50,175]})['checks']
        self.assertEqual(set(checks), {'sequence_change','date_change','time_gap','exposure_change'})
        q['date'] = '2026-03-01'
        self.assertIsNone(qa.connection(p,q,{}, {})['seconds'])

    def test_short_link_vs_gps_and_long_link(self):
        p = node(accuracyM=4)
        q = node(lon=.00005,horizontalAccuracyMetres=4)
        self.assertIn('gps_overlap', qa.connection(p,q,{}, {})['checks'])
        q['lon'] = .0002
        self.assertIn('long_link', qa.connection(p,q,{}, {})['checks'])

    def test_withheld_views_receive_no_measurements(self):
        with patch.object(qa.builder,'installed', return_value=False), patch.object(qa,'decoded') as decoder:
            report = qa.audit(['kyoto'])
            self.assertEqual(report['errors'], {})
            self.assertGreater(report['summary']['views'], 0)
            self.assertEqual(report['summary']['measured'], 0)
            decoder.assert_not_called()
            self.assertFalse(report['releaseApproval'])

    def test_graph_integrity_and_restrictions(self):
        spec = deepcopy(qa.read(qa.ROOT/'kyoto'/'data.json'))
        spec['edges'] = []
        with self.assertRaisesRegex(ValueError, 'Unreachable'):
            qa.builder.validate(spec,'kyoto')
        report = qa.audit(['../kyoto'])
        self.assertIn('../kyoto',report['errors'])
        self.assertFalse(report['releaseApproval'])


if __name__ == '__main__':
    unittest.main()
