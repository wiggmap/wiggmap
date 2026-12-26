import { $, $$, t, lang, icon, esc, parent, fetchJSON, names as n } from './catalog.js'

export let release
export async function prepare(){release=await fetchJSON('./data/evidence.json')}
export const context=p=>release.countries[parent(p).id]
export const climate=p=>release.climate[p.id]
export const series=(p,k)=>context(p)?.[k]?.values||[]
// Comparison value always refers to a common period, never the latest non-null observation.
export const latest=(p,k)=>{
  const src=release.sources[k]
  return src?series(p,k)[src.period.indexOf(src.basis)]??null:null
}
// Published reference rate, used only to show an old dollar figure in euros.
export const dollar={rate:1.0695,href:'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml',when:'2026-12-24'}
export const inEuros=usd=>money(Math.round(usd/dollar.rate/10)*10,'EUR')
export const money=(x,unit='USD',digits=0)=>x==null?'—':new Intl.NumberFormat(lang,{style:'currency',currency:unit,minimumFractionDigits:0,maximumFractionDigits:digits}).format(x)
export const numeric=(x,d=1)=>x==null?'—':x.toLocaleString(lang,{maximumFractionDigits:d})
export const language=code=>new Intl.DisplayNames(lang,{type:'language'}).of(code)
export const signal={
 air:t('Exposition annuelle moyenne aux PM₂,₅','Annual mean exposure to PM₂.₅','Exposición media anual a PM₂,₅'),
 homicide:t('Homicides intentionnels','Intentional homicides','Homicidios intencionales'),
 renewables:t('Énergies renouvelables dans la consommation finale','Renewables in final energy use','Energías renovables en el consumo final'),
 annual:t('Salaire annuel en équivalent temps plein','Annual full-time equivalent salary','Salario anual equivalente a tiempo completo'),
 wage:t('Salaire annuel à pouvoir d’achat égal','Annual wage at purchasing power parity','Salario anual en paridad de poder adquisitivo'),
 minimum:t('Minimum mensuel brut','Gross monthly minimum','Mínimo mensual bruto'),
 prices:t('Prix de la consommation des ménages','Household price level','Precios del consumo de los hogares'),
 food:t('Alimentation et boissons non alcoolisées','Food and non-alcoholic drinks','Alimentos y bebidas no alcohólicas'),
 travel:t('Transports','Transport','Transporte'),fun:t('Loisirs, sport et culture','Recreation, sport and culture','Ocio, deporte y cultura'),
 pop:t('Population','Population','Población'),life:t('Espérance de vie à la naissance','Life expectancy at birth','Esperanza de vida al nacer'),
 net:t('Utilisateurs d’Internet','Individuals using the internet','Personas que usan internet'),
 jobless:t('Chômage · estimation OIT','Unemployment · ILO estimate','Desempleo · estimación OIT'),
 inflation:t('Inflation annuelle des prix à la consommation','Consumer price inflation','Inflación anual de precios al consumo'),
 urban:t('Population urbaine','Urban population','Población urbana'),
 health:t('Santé · part des dépenses payée par les ménages','Out-of-pocket share of health spending','Salud · proporción pagada por los hogares'),
 school:t('Dépenses publiques d’éducation / PIB','Public education spending / GDP','Gasto público educativo / PIB'),
 sanitation:t('Accès à un assainissement de base','Access to basic sanitation','Acceso a saneamiento básico'),
 electric:t('Accès à l’électricité','Electricity access','Acceso a electricidad'),
 languages:t('Langues officielles ou de fait','Official or de facto languages','Idiomas oficiales o de facto'),
 climate:t('Températures mensuelles','Monthly temperatures','Temperaturas mensuales')
}
export const missing=t('Donnée manquante','Missing data','Dato no disponible')
export const mapped=['wage','annual','prices','pop','life','net','jobless','inflation','urban','air','renewables','homicide']
export function label(k,x){
  if(x==null)return '—'
  const unit=release.sources[k].unit
  if(unit==='EUR')return money(x,unit)
  if(unit==='years')return numeric(x)+t(' ans',' years',' años')
  if(unit==='persons')return numeric(x,0)
  // Avoid turning very small price changes into "−0 %".
  const formatted=unit==='%'&&x!==0&&Math.abs(x)<.1?x.toLocaleString(lang,{maximumSignificantDigits:2}):numeric(x,k==='wage'?0:1)
  return formatted+(unit==='%'?'\u00a0%':unit==='EU27=100'?'':' '+unit)
}
export const ref=k=>release.sources[k].source+' · '+release.sources[k].basis
const sub=t('Niveau national','Country level','Ámbito nacional')
export function citation(k){
  const r=release.sources[k]
  const assumptions={
    annual:t('Moyenne annuelle par salarié, ajustée au temps plein, avant prélèvements.','Annual mean per employee adjusted to full time before deductions.','Media anual por empleado ajustada a tiempo completo antes de deducciones.'),
    wage:t('Moyenne en équivalent temps plein, dollars PPA constants de 2025. Ce montant ne se convertit pas en revenu disponible.','Full-time equivalent mean in constant 2025 PPP dollars. This is not take-home pay.','Media equivalente a tiempo completo en dólares PPA constantes de 2025. No es renta disponible.'),
    minimum:t('Minimum national brut harmonisé sur douze mois, premier semestre.','Gross national minimum adjusted to twelve months, first semester.','Mínimo nacional bruto ajustado a doce meses, primer semestre.'),
    climate:t('Calcul WiggMap sur les températures mensuelles NOAA sans drapeau de contrôle. Station la plus proche à 40 km au plus, au moins 24 années par mois de 1991 à 2020.','WiggMap means using unflagged NOAA monthly observations at the nearest station within 40 km with at least 24 years per month in 1991–2020.','Medias WiggMap de registros mensuales NOAA sin alerta, estación más cercana hasta 40 km con al menos 24 años por mes en 1991–2020.'),
    homicide:t('Nombre pour 100 000 habitants. La couverture des registres varie. Cet indicateur national ne prédit pas la sécurité d’un quartier.','Per 100,000 people. Records vary in coverage. This national rate cannot predict neighborhood safety.','Por cada 100 000 habitantes. La cobertura de registros varía. La tasa nacional no predice la seguridad de un barrio.'),
    air:t('Exposition moyenne de la population du pays aux particules fines. Aucune mesure locale en temps réel.','Population exposure to fine particles across the country. No live local measurements.','Exposición media nacional de la población a partículas finas. Sin mediciones locales en tiempo real.'),
    languages:t('Statut national officiel ou de fait. Les langues régionales et le niveau individuel ne sont pas déduits.','Official or de facto national status. Regional languages and individual fluency are not inferred.','Estatus nacional oficial o de hecho. No se infieren idiomas regionales ni dominio individual.'),
    health:t('Part du financement national de la santé, distincte du prix d’une consultation.','Share of national health spending. A doctor’s fee cannot be inferred.','Proporción del gasto nacional en salud. No indica el precio de una consulta.'),
  }
  const note=assumptions[k]||(r.unit==='EU27=100'?t('Indice national des prix. Union européenne = 100. Les prix locaux peuvent différer.','National price level relative to EU = 100. Local prices may differ.','Índice nacional de precios. Unión Europea = 100. Los precios locales pueden diferir.'):signal[k]||r.method)
  const kind={modelled:t('Estimation publiée','Published estimate','Estimación publicada'),computed:t('Calcul WiggMap','WiggMap calculation','Cálculo WiggMap'),classification:t('Répertoire','Directory','Directorio'),published:t('Série publiée','Published series','Serie publicada')}[r.type]
  return `<div class="footnote"><b>${kind} · ${esc(r.unit)}</b><p>${esc(note)}</p><a class="text accent" target="_blank" rel="noopener noreferrer" href="${esc(r.href)}">${r.source} · ${esc(r.series)} ↗</a>
    <small>${r.release?t('Édition','Release','Edición')+' '+r.release+' · ':''}${t('Consulté le','Accessed','Consulta')} ${release.retrieved}</small></div>`
}
function history(k,r,data){
  if(data.length<2)return ''
  const values=data.filter(Number.isFinite)
  const lo=Math.min(0,...values),hi=Math.max(0,...values)
  const scale=hi-lo||1,zero=100*(-lo)/scale
  const period=r.period.indexOf(r.basis)
  const explanation=t('Pour comparer les pays, WiggMap utilise','For comparisons WiggMap uses','Para comparar países, WiggMap usa')
  return `<div class="history-bars">${data.map((x,j)=>`
    <div class="${j===period?'benchmark':''}"><small>${r.period[j]}</small>
      <span class="history-plot" aria-hidden="true" style="--zero:${zero}%">${x==null?'':`<i class="${x<0?'negative':''}" style="left:${(Math.min(0,x)-lo)*100/scale}%;width:${100*Math.abs(x)/scale}%"></i>`}</span>
      <small>${label(k,x)}</small>
    </div>`).join('')}</div>
    <small class="benchmark-note">${explanation} ${r.basis} · ${data[period]==null?missing:label(k,data[period])}</small>`
}
function fact(p,k){
  const r=release.sources[k],data=series(p,k),i=data.findLastIndex(Number.isFinite)
  if(i<0)return ''
  const v=data[i]
  const flag=context(p)[k].flags?.[i]
  return `<details class="stat"><summary><span>${signal[k]}<small>${r.source} · ${r.period[i]}${flag?' · '+esc(flag):''}</small></span><b>${label(k,v)}</b>${icon('chevron-down',16)}</summary>
    ${history(k,r,data)}
    ${citation(k)}</details>`
}
export function thermal(p){
  const c=climate(p)
  if(!c)return p.parent?`<p class="small">${signal.climate} · ${missing}</p>`:''
  const lo=Math.min(0,...c.months),hi=Math.max(...c.months,0),range=hi-lo||1
  const month=(m,fmt)=>new Intl.DateTimeFormat(lang,{month:fmt,timeZone:'UTC'}).format(Date.UTC(2020,m,1))
  return `<div class="therm"><div class="spread wrap"><b>${signal.climate}</b><output></output></div>
    <div class="therm-bars" style="--freeze:${-100*lo/range}%">${c.months.map((v,m)=>`<button data-month="${m}" title="${month(m,'long')} · ${numeric(v)} °C" aria-label="${month(m,'long')} · ${numeric(v)} °C"><span class="temperature-plot" aria-hidden="true"><i style="height:${100*Math.abs(v)/range}%;bottom:${100*(Math.min(0,v)-lo)/range}%;background:hsl(${Math.max(28,Math.min(212,192-5*v))} 72% 72%)"></i></span>${month(m,'narrow')}</button>`).join('')}</div>
    <details><summary>NOAA · 1991–2020 · ${numeric(c.distance)} km</summary><small>${esc(c.name)} · ${c.station}</small>${citation('climate')}</details></div>`
}
export function bindThermal(node,p){
  const c=climate(p)
  if(!c||!$('.therm',node))return
  const activate=m=>{
    const f=new Intl.DateTimeFormat(lang,{month:'long',timeZone:'UTC'})
    $('.therm output',node).textContent=f.format(Date.UTC(2020,m,1))+' · '+numeric(c.months[m])+' °C · '+c.samples[m]+'/30'
    $$('[data-month]',node).forEach(b=>b.ariaPressed=String(+b.dataset.month===m))
  }
  $$('[data-month]',node).forEach(b=>b.onfocus=b.onmouseenter=b.onclick=()=>activate(+b.dataset.month))
  activate(new Date().getUTCMonth())
}
export function observations(p,full=false){
  const keys=full?Object.keys(signal).filter(k=>!['languages','climate'].includes(k)):['annual','wage','life','net','pop']
  const available=keys.filter(k=>series(p,k).some(Number.isFinite))
  const absent=keys.filter(k=>!available.includes(k)).map(k=>signal[k])
  const rows=available.map(k=>fact(p,k))
  const periodNote=t('Dernière valeur disponible par indicateur. Ouvre une ligne pour voir la source et la période de comparaison.','Latest available value per indicator. Open a row for its source and comparison period.','Último valor disponible por indicador. Abre una fila para ver la fuente y el periodo de comparación.')
  const langs=context(p).languages.map(language).join(', ')
  const issue={
    lebanon:t('Salaire des médecins','Physician pay','Sueldo de médicos'),
    'new-york':t('Coût de la santé privée','Private healthcare costs','Coste de la sanidad privada'),
    'salvador-de-bahia':t('Dépenses et salaires locaux','Local costs and wages','Gastos y salarios locales')
  }[p.id]
  return `<section class="observed"><div class="spread wrap"><div class="eyebrow">${sub} · ${esc(parent(p).name)}</div></div>
    ${full&&rows.length?`<p class="small">${periodNote}</p>`:''}
    ${issue?`<p class="missing-note">${issue} · ${t('Les archives divergent selon la langue. Écarte ces chiffres de ton budget.','The archives differ by language. Omit these figures from your budget.','Hay diferencias entre idiomas en el archivo. Excluye estos datos de tu presupuesto.')}</p>`:''}
    ${rows.length?rows.join(''):`<p>${missing}</p>`}
    <details class="stat"><summary><span>${signal.languages}</span><b>${esc(langs)||'—'}</b>${icon('chevron-down',16)}</summary>${citation('languages')}</details>
    ${full&&absent.length?`<details class="stat"><summary>${t('Indicateurs sans valeur','Missing indicators','Indicadores sin datos')} · ${absent.length}/${keys.length} ${icon('chevron-down',16)}</summary><p>${absent.join(' · ')}</p></details>`:''}</section>`
}
