"""Compile monthly distributions from NOAA GHCN-Daily in an external cache.
Use --fetch in a fresh cache, review sources and the generated manifest before release.
Menne et al., GHCN-Daily v3, doi:10.7289/V5D21VHZ. Aggregate products only.
"""
import argparse,calendar,collections,concurrent.futures,csv,datetime,hashlib,json,math,subprocess
from functools import lru_cache
from pathlib import Path
from statistics import median

NCEI='https://www.ncei.noaa.gov/pub/data/ghcn/daily/'
AWS='https://noaa-ghcn-pds.s3.amazonaws.com/csv/by_station/'
def source(file):
    return AWS+file if file.endswith('.csv') else NCEI+file

def km(p,lat,lon):
    a,b,d=map(math.radians,(p['lat'],lat,p['lon']-lon))
    return 12742.0176*math.asin(math.sqrt(math.sin((a-b)*.5)**2+math.cos(a)*math.cos(b)*math.sin(d*.5)**2))

def candidates(base,geo):
    stations={}
    for line in (base/'ghcnd-stations.txt').read_text(encoding='latin1').splitlines():
        key=line[:11]
        stations[key]=dict(name=line[41:71].strip(),alt=float(line[31:37]),lat=float(line[12:20]),lon=float(line[21:30]))
    eligible=collections.defaultdict(set)
    with (base/'ghcnd-inventory.txt').open() as f:
        for line in f:
            code=line[31:35]
            if code in ('TMAX','PRCP') and int(line[36:40])<=1997 and int(line[41:45])>=2014:
                eligible[line[:11]].add(code)
    cities={}
    for k,p in geo.items():
        if 'parent' not in p:continue
        near=[]
        for key in eligible:
            r=stations[key]
            if abs(r['lat']-p['lat'])>.37 or abs(r['lon']-p['lon'])>1.2:continue
            distance=km(p,r['lat'],r['lon'])
            if distance<=40:near.append((distance,key))
        cities[k]={code:[key for _,key in sorted(near) if code in eligible[key]][:5] for code in ('TMAX','PRCP')}
    return cities,stations

def accept(code,v,measurement,q):
    # Reject QA flags, absent measurements, inferred zero and incomplete
    # sub-daily precipitation. A measured trace remains below 1 mm.
    if q.strip() or v==-9999 or measurement in ('I','P','L'):return False
    if code=='PRCP':return v>=0 and measurement not in ('A','C','E','H')
    return code=='TMAX' and -900<=v<=650

def summarize(rows,code):
    result=[]
    for month in range(1,13):
        days=[]
        ys=0
        for year in range(1991,2021):
            values=rows.get((year,month),{})
            if 10*len(values)<9*calendar.monthrange(year,month)[1]:continue
            days.extend(values.values())
            ys+=1
        if ys<24:
            result.append(None)
            continue
        values=[x[0] for x in days]
        base=dict(n=len(days),years=ys,synoptic=sum(x[1]=='S' for x in days))
        if code=='TMAX':
            # Histogram of daily maxima in one-degree bins, overflow at 42 °C.
            h=[0]*26
            for v in values:h[min(25,max(0,v//10-17))]+=1
            base.update(median=round(median(values)/10,2),bins=h)
        else:base['wet']=sum(x>=10 for x in values)
        result.append(base)
    return result

@lru_cache(maxsize=256)
def station(base,key):
    fields={'TMAX':collections.defaultdict(dict),'PRCP':collections.defaultdict(dict)}
    with (base/(key+'.csv')).open(encoding='utf-8-sig') as f:
        rows=csv.reader(f)
        first=next(rows)
        if first[:4]!=['ID','DATE','ELEMENT','DATA_VALUE']:raise ValueError((key,first[:3]))
        for sid,date,code,value,m,q,src,_ in rows:
            if code not in fields or not '19910101'<=date<='20201231':continue
            assert key==sid and len(date)==8
            if not accept(code,int(value),m,q):continue
            month=fields[code][(int(date[:4]),int(date[4:6]))]
            assert date not in month
            month[date]=(int(value),src)
    return {code:summarize(data,code) for code,data in fields.items()}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('cache',type=Path)
    parser.add_argument('--fetch',action='store_true')
    args=parser.parse_args()
    base=args.cache.resolve()
    if base.is_relative_to(Path.cwd()):parser.error('Use an external cache')
    base.mkdir(exist_ok=True,parents=True)
    def grab(file):
        dest=base/file
        if not dest.is_file() and args.fetch:
            tmp=dest.with_suffix(dest.suffix+'.part')
            r=subprocess.run(['curl','-fsSL','--max-time','42','--retry','1','-o',str(tmp),source(file)])
            if r.returncode==0:tmp.replace(dest)
        if not dest.exists():raise FileNotFoundError(file)
    sources=['readme.txt','ghcnd-stations.txt','ghcnd-inventory.txt']
    for file in sources:grab(file)
    geo=json.loads(Path('world/lib/locations.json').read_text())
    cities,stations=candidates(base,geo)
    unresolved={(k,code) for k,row in cities.items() for code in row}
    result={k:{} for k in sorted(cities)}
    for index in range(5):
        lookup={(k,code):cities[k][code][index] for k,code in unresolved if len(cities[k][code])>index}
        if not lookup:break
        names=sorted(set(lookup.values()))
        print('Round',index+1,len(names),'stations',flush=True)
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
            list(pool.map(grab,[name+'.csv' for name in names]))
        for (k,code),sid in sorted(lookup.items()):
            if sid+'.csv' not in sources:sources.append(sid+'.csv')
            values=station(base,sid)[code]
            supplied=sum(x is not None for x in values)
            prev=result[k].get(code,{}).get('months',[])
            if supplied<=sum(x is not None for x in prev):continue
            st=stations[sid]
            result[k][code]=dict(id=sid,name=st['name'],km=round(km(geo[k],st['lat'],st['lon']),1),months=values)
            if supplied==12:unresolved.remove((k,code))
    out=Path('world/data')
    meta={'dataset':'NOAA GHCN-Daily v3','doi':'10.7289/V5D21VHZ','retrieved':str(datetime.date.today()),'period':[1991,2020],
          'inputs':{k:dict(url=source(k),sha256=hashlib.sha256((base/k).read_bytes()).hexdigest()) for k in sorted(sources)}}
    print('Coverage',collections.Counter(code for values in result.values() for code in values),'partial or missing',len(unresolved))
    print('City-months',collections.Counter(k for r in result.values() for k,v in r.items() for x in v['months'] if x))
    (out/'daily-sources.json').write_text(json.dumps(meta,indent=2,ensure_ascii=False)+'\n')
    (out/'daily.json').write_text(json.dumps(result,separators=(',',':'),ensure_ascii=False)+'\n')
if __name__=='__main__':main()
