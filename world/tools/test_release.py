"""Validate all offline bundles, source joins and in-app editorial links.
Pass WIGG_CACHE to additionally verify raw inputs and second-format WB data."""
import csv,hashlib,io,json,math,os,re,unittest,zipfile
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from PIL import Image
import lxml.html as lh

def load(file):
    return json.loads((Path('world')/file).read_text())
geo=load('lib/locations.json')
series=load('data/evidence.json')
manifest=load('data/upstream.json')
cache=os.environ.get('WIGG_CACHE')
class Coverage(unittest.TestCase):
    def test_geography(self):
        outside=load('data/outdoors.json')
        self.assertEqual(len(geo),237)
        for k,r in geo.items():
            m=load('terrain/'+k+'.json')
            self.assertTrue(0<m['km']<=6800)
            for layer in ['river','country','land','road','lake','state']:
                self.assertRegex(m.get(layer,''),r'^[MZ0-9. ,\-]*$')
            if 'parent' in r:
                self.assertEqual(len(m['height']),140)
                self.assertEqual(m['km'],80)
                self.assertEqual(max(m['height'])-min(m['height']),outside[k]['relief'])
                self.assertIn(r['parent'],geo)
            if 'parent' in r or m['km']>220:
                with Image.open(Path('world/terrain',k+'.webp')) as pic:pic.verify()
        self.assertEqual(len(outside),77)
    def test_sources(self):
        self.assertEqual(len(series['countries']),160)
        self.assertEqual(len(series['climate']),68)
        for k,c in series['climate'].items():
            self.assertIn('parent',geo[k])
            self.assertLessEqual(c['distance'],40)
            self.assertTrue(all(24<=n<=30 for n in c['samples']))
            self.assertEqual(len(c['months']),12)
        for k,s in series['sources'].items():
            self.assertIn(s['file'],manifest)
            self.assertTrue(s['unit'] and s['method'] and s['type'] and s['href'].startswith('https://'))
            if k!='languages':self.assertIn(s['basis'],s['period'])
        for slug,rows in series['countries'].items():
            self.assertNotIn('parent',geo[slug])
            for k,entry in rows.items():
                if k=='languages':continue
                meta=series['sources'][k]
                self.assertEqual(len(entry['values']),len(meta['period']))
                self.assertTrue(all(x is None or math.isfinite(x) for x in entry['values']))
                if 'flags' in entry:self.assertEqual(len(entry['flags']),len(entry['values']))
        pt=series['countries']['portugal']
        self.assertEqual(pt['annual']['values'][-1],24984)
        self.assertEqual(pt['minimum']['values'][-1],round(920*14/12))
        self.assertAlmostEqual(pt['wage']['values'][-1],44144.449)
        self.assertEqual(pt['food']['values'][0],101.9)
        self.assertNotEqual(series['sources']['annual']['unit'],series['sources']['wage']['unit'])
    def test_review(self):
        with Path('project-brain/revue-salaires.csv').open() as f,Path('project-brain/suivi-salaires.csv').open() as g:
            first=list(csv.reader(f))[1:]
            second=list(csv.reader(g))[1:]
        self.assertEqual([r[:3] for r in first],[r[:3] for r in second])
        self.assertEqual(len(second),145)
        self.assertEqual(sum(bool(r[3] or r[4]) for r in second),41)
    def test_archive(self):
        seen=set()
        for lang in ['en','es','fr']:
            book=load('library/'+lang+'.json')
            self.assertEqual(book.keys(),load('library/en.json').keys())
            self.assertEqual(len(book),105)
            for k,entry in book.items():
                self.assertNotIn(entry['source'],seen)
                seen.add(entry['source'])
                self.assertTrue(Path(entry['photo'][1:]).is_file())
                self.assertTrue(Path(entry['source'][1:]).is_file())
                if entry['place']:self.assertIn(entry['place'],geo)
                body=load('library/'+k+'-'+lang+'.json')
                doc=lh.fragment_fromstring(body,create_parent='div')
                self.assertGreater(len(doc.text_content().split()),350)
                for el in doc.iter():
                    self.assertIn(el.tag,'div p br em strong i b h2 h3 h4 h5 ul ol li dl dt dd blockquote table tbody thead tr th td caption sup sub details summary small code hr a span'.split())
                    self.assertTrue(set(el.attrib)<=set('class colspan rowspan href target rel'.split()))
                for a in doc.xpath('//a'):
                    href=a.get('href')
                    if href.startswith('https://'):
                        self.assertIn('noopener',a.get('rel',''))
                        continue
                    self.assertTrue(href.startswith('?'))
                    opts=parse_qs(urlsplit(href).query)
                    self.assertEqual(opts['lang'],[lang])
                    if opts['view']==['reader']:
                        self.assertIn(opts['story'][0],book)
                    else:
                        self.assertEqual(opts['view'],['place'])
                        self.assertIn(opts['id'][0],geo)
        self.assertEqual(seen,{'/'+str(f) for f in Path('chronicles').rglob('*.html')})
    @unittest.skipUnless(cache,'set WIGG_CACHE for local source files')
    def test_raw(self):
        for k,v in {**manifest,**load('data/editorial.json')['docs']}.items():
            self.assertEqual(hashlib.sha256((Path(cache)/k).read_bytes()).hexdigest(),v['sha256'],k)
        # Reconcile the API against a separate CSV export of the same provider.
        with zipfile.ZipFile(Path(cache)/'wbzip') as z:
            csvfile=next(n for n in z.namelist() if n.startswith('API_') and n.endswith('.csv'))
            table=list(csv.reader(io.StringIO(z.read(csvfile).decode('utf-8-sig'))))
        header=next(row for row in table if 'Country Code' in row)
        iso={r['alpha-2']:r['alpha-3'] for r in json.loads((Path(cache)/'iso').read_text())}
        iso['XK']='XKX'
        lookup={r[1]:r for r in table if len(r)==len(header)}
        count=0
        for key,row in series['countries'].items():
            if 'pop' not in row:continue
            for y,v in zip(series['sources']['pop']['period'],row['pop']['values']):
                value=lookup[iso[geo[key]['iso']]][header.index(str(y))]
                self.assertEqual(v,float(value) if value else None,(key,y))
                count+=1
        self.assertEqual(count,790)

if __name__=='__main__':unittest.main()
