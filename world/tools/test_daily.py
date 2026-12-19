"""Validate station aggregates. Optional external inputs and Astral reference."""
from pathlib import Path
import json,csv,datetime,hashlib,subprocess,unittest,os,zoneinfo,importlib.util
from daily import accept

base=Path('world/data')
records=json.loads((base/'daily.json').read_text())
manifest=json.loads((base/'daily-sources.json').read_text())
geo=json.loads(Path('world/lib/locations.json').read_text())
cache=os.environ.get('WIGG_DAILY')
class Daily(unittest.TestCase):
    def test_quality(self):
        for v,m,q in [(1,'','X'),(-9999,'',''),(0,'P',''),(0,'I',''),(1,'A','')]:
            self.assertFalse(accept('PRCP',v,m,q))
        self.assertTrue(accept('PRCP',0,'T',''))
        self.assertTrue(accept('TMAX',0,'',''))
        self.assertFalse(accept('TMAX',325,'','I'))
    def test_coverage(self):
        self.assertEqual(set(records),{k for k,p in geo.items() if p.get('zone')})
        for city,r in records.items():
            shape=json.loads(Path('world/ridges',city+'.json').read_text())
            self.assertEqual(list(map(len,shape)),[469,349,165])
            self.assertTrue(all(0<=h<9000 for band in shape for h in band))
            for code,station in r.items():
                self.assertIn(station['id']+'.csv',manifest['inputs'])
                self.assertLessEqual(station['km'],40)
                self.assertEqual(len(station['months']),12)
                for m in station['months']:
                    if not m:continue
                    self.assertTrue(24<=m['years']<=30)
                    self.assertTrue(26*m['years']<=m['n']<=31*m['years'])
                    if code=='TMAX':
                        self.assertEqual(len(m['bins']),26)
                        self.assertEqual(sum(m['bins']),m['n'])
                    else:self.assertTrue(0<=m['wet']<=m['n'])
        self.assertIsNone(records['kyoto']['TMAX']['months'][-1])
    @unittest.skipUnless(cache,'set WIGG_DAILY for archived inputs')
    def test_raw(self):
        for file,meta in manifest['inputs'].items():
            self.assertEqual(hashlib.sha256((Path(cache)/file).read_bytes()).hexdigest(),meta['sha256'])
        # Compare two official formats from the same provider.
        def cells():
            with (Path(cache)/'PO000008535.csv').open() as f:
                for r in csv.DictReader(f):
                    if '1991'<=r['DATE'][:4]<='2020' and r['ELEMENT'] in ['TMAX','PRCP']:
                        yield (r['DATE'],r['ELEMENT']),int(r['DATA_VALUE'])
        data=dict(cells())
        count=0
        with (Path(cache)/'lisbon-access.csv').open() as f:
            for r in csv.DictReader(f):
                date=r['DATE'].replace('-','')
                if '1991'<=date[:4]<='2020':
                    for c in ['PRCP','TMAX']:
                        if r[c].strip():
                            self.assertEqual(data.pop((date,c)),int(r[c]))
                            count+=1
        self.assertEqual(len(data),0)
        print(count,'paired observations at Lisbon')
    @unittest.skipUnless(importlib.util.find_spec('astral'),'install Astral 3.2 for external check')
    def test_sun(self):
        from astral import Observer
        from astral.sun import sunrise,sunset
        samples=json.loads(subprocess.check_output(['node','world/tools/test_rhythm.mjs','--report']))
        errors=[]
        self.assertEqual(len(samples),77*12)
        for item in samples:
            p=geo[item['id']]
            observer=Observer(p['lat'],p['lon'])
            zone=zoneinfo.ZoneInfo(p['zone'])
            date=datetime.date.fromisoformat(item['date'])
            for k,fn in [('rise',sunrise),('set',sunset)]:
                ref=fn(observer,date,tzinfo=zone).timestamp()/60
                errors.append(abs(ref-item[k]))
            for k,days in [('first',0),('last',1)]:
                midnight=datetime.datetime.combine(date+datetime.timedelta(days=days),datetime.time(),zone)
                self.assertEqual(item[k],midnight.timestamp()/60)
        print(len(errors),'events, largest difference in minutes',round(max(errors),2))
        self.assertLess(max(errors),8)

if __name__=='__main__':unittest.main()
