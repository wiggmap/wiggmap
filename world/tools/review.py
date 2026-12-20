"""Link every old earnings discrepancy to strictly separate national series.
Record the primary documents consulted by the newsroom and fail closed on drift.
Usage: python world/tools/review.py CACHE [--fetch]
"""
from pathlib import Path
import argparse,csv,hashlib,json,re,subprocess
import lxml.html as lh

parser=argparse.ArgumentParser()
parser.add_argument('cache',type=Path)
parser.add_argument('--fetch',action='store_true')
args=parser.parse_args()
data=Path('world/data')
brain=Path('project-brain')
series=json.loads((data/'evidence.json').read_text())
questions=list(csv.DictReader((brain/'revue-salaires.csv').open()))
with (brain/'suivi-salaires.csv').open('w',newline='') as f:
    writer=csv.writer(f,lineterminator='\n')
    writer.writerow(['slug','table_usd_origine','seo_usd_origine','eurostat_nama_10_fte_2024_eur_an','ocde_av_an_wage_2024_ppa_usd_2025_an','statut_origine'])
    for item in questions:
        country=series['countries'].get(item['slug'],{})  # Santo Domingo stays a city
        def benchmark(k):
            source=series['sources'][k]
            assert source['basis']==2024
            if k in country:return country[k]['values'][source['period'].index(2024)]
        writer.writerow([item['slug'],item['table_usd'],item['resume_seo_usd'],benchmark('annual'),benchmark('wage'),'en attente de justificatif comparable'])
sources={
 'metro-jardim':('https://www.metrorio.com.br/Estacoes?p_ponto=79',['Linha 4 Jardim Oceânico / Barra da Tijuca','ACESSO C - ESTAÇÃO BRT','Integração com BRT']),
 'metro-pavuna':('https://www.metrorio.com.br/Estacoes?p_ponto=28',['Estação final da Linha 2, Pavuna']),
 'jp-dn':('https://www.mofa.go.jp/ca/fna/pagewe_000001_00046.html',['6 months (No extension will be granted)','JPY 10 million or more','March 31, 2024']),
 'pt-min2':('https://www.pordata.pt/pt/estatisticas/salarios-e-pensoes/salarios/salario-minimo-nacional',['2026920,0','12.880,0','1.073,3','2026-01-05']),
 'es-remote2':('https://www.exteriores.gob.es/Consulados/washington/en/ServiciosConsulares/Paginas/Consular/Telework-Visa.aspx',['2.442€','200%','2026','20%']),
 'es-remote':('https://www.exteriores.gob.es/Consulados/londres/en/ServiciosConsulares/Paginas/Consular/Digital-Nomad-Visa.aspx',['200%','20%']),
 'fr-work':('https://europa.eu/youreurope/citizens/work/work-abroad/index_fr.htm',['sans permis de travail','03/11/2026'])
}
docs={}
for name,(url,quotes) in sources.items():
    path=args.cache/name
    if args.fetch:
        subprocess.run(['curl','-fsSL','--max-time','60',url,'-o',str(path)],check=True)
    doc=lh.parse(path,lh.HTMLParser(encoding='UTF-8'))
    for el in doc.xpath('//script|//style'):el.drop_tree()
    text=' '.join(doc.getroot().text_content().replace('\u200b','').split())
    for phrase in quotes:assert phrase in text,(name,phrase)
    docs[name]={'href':url,'title':doc.xpath('//title/text()')[0].strip(),'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
reviews={
 'rio-transit':(['rio-de-janeiro'],['metro-jardim','metro-pavuna']),
 'japan-remote':(['tokyo','asia-expat-guide-part2-2026'],['jp-dn']),
 'portugal-base':(['retirement-visas-2026'],['pt-min2']),
 'portugal-remote':(['digital-nomad-visas-2026','expats-nomads-crypto-2026'],['pt-min2']),
 'spain-remote':(['digital-nomad-visas-2026'],['es-remote2','es-remote'])
}
index={}
for key,(articles,refs) in reviews.items():
    for article in articles:
        for lang in ['fr','en','es']:
            assert Path('world/library',article+'-'+lang+'.json').is_file()
        review={'key':key,'sources':refs}
        if key=='rio-transit':review['checked']='2026-12-20'
        index.setdefault(article,[]).append(review)
output=data/'editorial.json'
# Running this script never advances the date of the human reading.
output.write_text(json.dumps({'checked':'2026-12-19','docs':docs,'articles':index},ensure_ascii=False,indent=2)+'\n')
print(len(index),'topics,',len(questions),'discrepancies left open')
