"""Conservative fit suggestions for new photographic walks. Uses no photos."""
import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('fit', Path(__file__).with_name('reality-street-fit.py'))
fit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fit)


class Alignment(unittest.TestCase):
    def test_require_two_unambiguous_arms(self):
        p = dict(lat=0, lon=0, accuracyM=4)
        north = dict(p, lat=.0001)
        west = dict(p, lon=-.0001)
        east = dict(p, lon=.0001)
        self.assertAlmostEqual(fit.axis(p, [west, east]), 90)
        self.assertAlmostEqual(fit.axis(p, [east, west]), 90)
        for group in ([], [north], [east, north], [north, west, east],
                      [dict(west, lon=-.00005), east]):
            self.assertIsNone(fit.axis(p, group))

    def test_date_line(self):
        p = dict(lat=3, lon=179.99995)
        self.assertAlmostEqual(fit.axis(p, [dict(p, lon=-179.9999), dict(p, lon=179.9998)]), 90)

    def test_poles_do_not_infer_a_street(self):
        np = fit.np
        normals = np.tile([0., 0., 1.], (100, 1))
        with self.assertRaises(ValueError):
            fit.solve(normals, np.ones(100), 0, 0)
        normals[:50] = [1., 0., 0.]
        result = fit.solve(normals, np.ones(100), 90, 90)
        self.assertNotIn('heading', result)
        self.assertAlmostEqual(result['pitch'], 0)
        self.assertAlmostEqual(result['roll'], 0)


if __name__ == '__main__':
    unittest.main()
