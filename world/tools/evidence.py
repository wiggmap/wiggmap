"""Compile a versioned evidence release. --fetch downloads into an external
cache. Commit the output only after the coverage and known-row tests pass."""
import argparse, csv, datetime, hashlib, json, math, subprocess, tarfile
from pathlib import Path
from statistics import mean

args=argparse.ArgumentParser()
args.add_argument('cache',type=Path)
args.add_argument('--fetch',action='store_true')
options=args.parse_args()
root=options.cache
root.mkdir(exist_ok=True,parents=True)
out=Path('world/data')
out.mkdir(exist_ok=True)
geo=json.loads(Path('world/lib/locations.json').read_text())
countries={r['iso']:k for k,r in geo.items() if not r.get('parent')}
stats={k:{} for k in countries.values()}
years=list(range(2020,2025))
sources={}
manifest={}
def raw(file,url):
    path=root/file
    if options.fetch:
        subprocess.run(['curl','-fsSL','--retry','2','--max-time','180',url,'-o',str(path)],check=True)
    manifest[file]=dict(url=url,sha256=hashlib.sha256(path.read_bytes()).hexdigest())
    return path
def read(file,url):return json.loads(raw(file,url).read_text())
def register(key,file,label,series,unit,period,update,reference,method):
    sources[key]=dict(file=file,source=label,series=series,unit=unit,period=period,release=update,href=reference,method=method)
def put(slug,key,vals,flag=None):
    if not slug or not any(x!=None for x in vals):return
    assert all(v is None or math.isfinite(v) for v in vals)
    item={'values':vals}
    if flag:item['flags']=flag
    stats[slug][key]=item
wb={'air':'EN.ATM.PM25.MC.M3','homicide':'VC.IHR.PSRC.P5','renewables':'EG.FEC.RNEW.ZS','pop':'SP.POP.TOTL','life':'SP.DYN.LE00.IN','net':'IT.NET.USER.ZS','jobless':'SL.UEM.TOTL.ZS','inflation':'FP.CPI.TOTL.ZG','urban':'SP.URB.TOTL.IN.ZS','health':'SH.XPD.OOPC.CH.ZS','school':'SE.XPD.TOTL.GD.ZS','electric':'EG.ELC.ACCS.ZS','sanitation':'SH.STA.BASS.ZS','ppp':'PA.NUS.PRVT.PP','fx':'PA.NUS.FCRF'}
iso3={r['alpha-3']:r['alpha-2'] for r in read('iso','https://raw.githubusercontent.com/lukes/ISO-3166-Countries-with-Regional-Codes/master/all/all.json')}
iso3['XKX']='XK'
for key,code in wb.items():
    file='wbpop' if key=='pop' else code
    header,rows=read(file,'https://api.worldbank.org/v2/country/all/indicator/'+code+'?format=json&per_page=20000')
    assert header['pages']==1 and rows[0]['indicator']['id']==code
    result={}
    register(key,file,'World Bank · WDI',code,{'pop':'persons','life':'years','ppp':'LCU/Int$','fx':'LCU/USD','air':'µg/m³','homicide':'/100 000'}.get(key,'%'),years,header['lastupdated'],'https://data.worldbank.org/indicator/'+code,rows[0]['indicator']['value'])
    for row in rows:
        year=int(row['date'])
        iso=iso3.get(row['countryiso3code'])
        if year not in years or iso not in countries or row['value']==None:continue
        rowdata=result.setdefault(iso,[None]*len(years))
        assert rowdata[year-years[0]]==None
        rowdata[year-years[0]]=row['value']
    for iso,values in result.items():put(countries[iso],key,values)
def euro(file,series,metrics):
    page='https://ec.europa.eu/eurostat/databrowser/view/'+series+'/default/table?lang=en'
    path='https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'+series+'?lang=en'
    d=read(file,path+('&time=2024' if file=='ppp' else ''))
    assert d['extension']['id'].lower()==series
    dims=[d['dimension'][k]['category']['index'] for k in d['id']]
    for key,(tags,unit,period) in metrics.items():
        register(key,file,'Eurostat',series,unit,period,d['updated'][:10],page,d['label']+' · '+' / '.join(tags))
        for iso,slug in countries.items():
            country={'GB':'UK','GR':'EL'}.get(iso,iso)
            if country not in dims[-2]:continue
            vals=[];flags=[]
            for year in period:
                args=[*tags,country,str(year)]
                assert len(args)==len(dims)
                pos=0
                for dim,val in zip(dims,args):pos=pos*len(dim)+dim[val]
                vals.append(d['value'].get(str(pos)))
                flags.append(d.get('status',{}).get(str(pos)))
            put(slug,key,vals,flags if any(flags) else None)
euro('euro','nama_10_fte',{'annual':(['A','EUR'],'EUR',years)})
euro('minsalary','earn_mw_cur',{'minimum':(['S','EUR'],'EUR',['2026-S1'])})
euro('ppp','prc_ppp_ind_1',{key:(['A','PLI_EU27_2020',cat],'EU27=100',[2024]) for key,cat in dict(food='A0101',travel='A0107',fun='A0109',prices='E011').items()})
file=raw('oecd','https://sdmx.oecd.org/public/rest/data/OECD.ELS.SAE,DSD_EARNINGS@AV_AN_WAGE,1.0/.?format=csvfilewithlabels')
data={}
for r in csv.DictReader(file.open()):
    if not (r['UNIT_MEASURE']=='USD_PPP' and r['PRICE_BASE']=='Q' and r['BASE_PER']=='2025' and r['OBS_STATUS']=='A' and r['UNIT_MULT']=='0'):continue
    yr=int(r['TIME_PERIOD'])
    slug=countries.get(iso3.get(r['REF_AREA']))
    if slug and yr in years and r['OBS_VALUE']:
        data.setdefault(slug,[None]*5)[yr-years[0]]=float(r['OBS_VALUE'])
assert len(data)>30
register('wage','oecd','OECD','DSD_EARNINGS@AV_AN_WAGE 1.0','USD PPP 2025',years,None,'https://www.oecd.org/en/data/indicators/average-annual-wages.html','Full-time equivalent mean annual wages, constant prices, base 2025')
for slug,row in data.items():put(slug,'wage',row)
cldr=read('cldr','https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-core/supplemental/territoryInfo.json')['supplemental']
for iso,slug in countries.items():
    langs=cldr['territoryInfo'].get(iso,{}).get('languagePopulation',{})
    stats[slug]['languages']=sorted({k.split('_')[0] for k,r in langs.items() if r.get('_officialStatus') in ['official','de_facto_official']})
register('languages','cldr','Unicode CLDR',cldr['version']['_cldrVersion'],'BCP47',[],None,'https://github.com/unicode-org/cldr-json/blob/main/cldr-json/cldr-core/supplemental/territoryInfo.json','official and de_facto_official · territory level')
file=raw('ghcn','https://www.ncei.noaa.gov/pub/data/ghcn/v4/ghcnm.tavg.latest.qcu.tar.gz')
with tarfile.open(file) as gh:
    inv,dat=[next(s for s in gh.getmembers() if s.name.endswith('.'+ext)) for ext in ['inv','dat']]
    stations={s[:11]:(float(s[12:20]),float(s[21:30]),s[38:68].strip()) for line in gh.extractfile(inv) if (s:=line.decode('latin1'))}
    measurements={}
    for s in gh.extractfile(dat):
        if not (b'1991'<=s[11:15]<=b'2020' and s[15:19]==b'TAVG'):continue
        sid=s[:11].decode()
        cells=measurements.setdefault(sid,[[] for _ in range(12)])
        for i in range(12):
            x=19+i*8
            if s[x+6]==32 and s[x:x+5]!=b'-9999':cells[i].append(int(s[x:x+5])/100)
    version=dat.name.split('/')[-1]
register('climate','ghcn','NOAA · GHCN-M',version,'°C',['1991–2020'],datetime.datetime.strptime(version.split('.')[5],'%Y%m%d').date().isoformat(),'https://www.ncei.noaa.gov/pub/data/ghcn/v4/readme.txt','WiggMap means, unadjusted quality-controlled TAVG, unflagged only, minimum 24 of 30 years per month, nearest qualifying station ≤ 40 km')
climate={}
for k,p in geo.items():
    if 'parent' not in p:continue
    def km(station):
        a,b=[math.radians(v) for v in (p['lat'],station[0])]
        d=math.radians(p['lon']-station[1])
        return 12742*math.asin(math.sqrt(math.sin((a-b)/2)**2+math.cos(a)*math.cos(b)*math.sin(d/2)**2))
    nearby=sorted((km(v),sid) for sid,v in stations.items() if abs(v[0]-p['lat'])<.4)
    for dist,sid in nearby:
        if dist>40:break
        row=measurements.get(sid,[])
        if not row or min(map(len,row))<24:continue
        climate[k]=dict(station=sid,name=stations[sid][2],distance=round(dist,1),months=[round(mean(m),1) for m in row],samples=[len(m) for m in row])
        break
assert len(climate)>40
assert stats['portugal']['food']['values'][0]>0
# Use a single benchmark year per indicator. Recent provisional country observations
# remain visible in individual profiles, even if too sparse for comparison.
for key,source in sources.items():
    source['basis']={'health':2023,'school':2022,'air':2023,'renewables':2021,'homicide':2022}.get(key,(source['period'] or [None])[-1])
    source['type']='computed' if key=='climate' else 'classification' if key=='languages' else 'modelled' if key in ['air','jobless','life','ppp','sanitation'] else 'published'
    if key=='air':
        for row in stats.values():
            if key in row:row[key]['values']=[row[key]['values'][3]]
        source['period']=[2023]
index={'schema':2,'retrieved':str(datetime.date.today()),'sources':sources,'countries':stats,'climate':climate}
for name,d in [('evidence',index),('upstream',manifest)]:
    (out/(name+'.json')).write_text(json.dumps(d,ensure_ascii=False,sort_keys=True,separators=(',',':'))+'\n')
print({key:sum(key in d for d in stats.values()) for key in sources},len(climate),'cities')
print('Portugal', {k:stats['portugal'][k]['values'][-1] for k in ['annual','food','wage','pop']})
