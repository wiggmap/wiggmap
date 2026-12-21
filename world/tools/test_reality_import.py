"""Verify the offline import on the real surveys and temporary test images."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

from PIL import Image

module=importlib.util.spec_from_file_location('prepare',Path(__file__).with_name('reality-import.py'))
prep=importlib.util.module_from_spec(module)
module.loader.exec_module(prep)
root=prep.builder.ROOT


class ImportTests(unittest.TestCase):
    def spec(self,city='kyoto'):
        return json.loads((root/city/'data.json').read_text())

    def test_graph(self):
        for folder in root.glob('*/data.json'):
            spec=self.spec(folder.parent.name)
            self.assertEqual(prep.propose(spec),spec)
            # Only the original four linear sequences should be auto-linked.
            if spec['id'] not in ('kyoto','lisbon','bangkok','new-york'):
                continue
            edges=spec.pop('edges')
            self.assertEqual(prep.propose(spec)['edges'],edges)
            spec['nodes'][-1]['credit']='Another survey'
            with self.assertRaises(ValueError):prep.propose(spec)

    def test_conversion_and_block(self):
        spec=self.spec()
        spec.update(nodes=spec['nodes'][:2],start=0,edges=[[0,1]])
        with tempfile.TemporaryDirectory() as d:
            raw=Path(d)
            out=raw/'draft'
            for i in (1,2):
                exif=Image.Exif()
                exif[271]='Test maker'
                Image.new('RGB',(2200,1100),(20*i,80,40)).save(raw/f'{i:02}.jpg',exif=exif)
            spec['nodes'][1]['originalSha256']='invalid'
            with self.assertRaises(ValueError):prep.stage(spec,raw,out)
            self.assertFalse(out.exists())
            del spec['nodes'][1]['originalSha256']
            run=prep.stage(spec,raw,out)
            self.assertEqual(run['views'],2)
            result=json.loads((out/'data.json').read_text())
            self.assertEqual(result['publication'],'blocked')
            self.assertEqual(result['nodes'][0]['credit'],spec['nodes'][0]['credit'])
            with Image.open(out/'01.webp') as im:self.assertFalse(im.getexif())
            with self.assertRaises(ValueError):prep.stage(spec,raw,out)


if __name__=='__main__':unittest.main()
