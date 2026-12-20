import {$,$$,t,lang,esc,parent,db} from './catalog.js'
import {release,latest,climate,numeric,money,citation,missing} from './facts.js'
import {plan,priceLevel,costRatio} from './plan.js'
import {fares,ecb,tickets,checked} from './fares.js'

const topics={
 travel:t('Trajets','Transit','Transporte'),
 basket:t('Pouvoir d’achat','Buying power','Poder adquisitivo'),
 wage:t('Salaires','Wages','Sueldos'),
 climate:t('Climat','Climate','Clima')
}
const fareLabel=f=>new Intl.NumberFormat(lang,{style:'currency',currency:f.unit}).format(f.value)
const month=i=>new Intl.DateTimeFormat(lang,{month:'long',timeZone:'UTC'}).format(Date.UTC(2020,i,1))
const source=(url,name)=>`<a class="text accent" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)} ↗</a>`
const day=date=>new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'UTC'}).format(Date.parse(date))
function ticketNotes(cities){
 const units=new Set([plan.currency,...cities.map(p=>fares[p.id]?.unit)])
 const rates=[...units].filter(u=>u&&u!=='EUR').map(u=>numeric(ecb.units[u],6)+' '+u)
 const method=t('Chaque ticket est acheté séparément, sans réduction, abonnement ou coût du support. Les réseaux ne couvrent pas les mêmes distances. Conversion du total au cours de référence, hors frais.','Separate single tickets without discounts, passes or card fees. The networks cover different distances. Total converted at the reference rate, excluding fees.','Billetes separados sin descuentos, abonos ni coste del soporte. Las redes cubren distancias diferentes. Conversión del total al tipo de referencia sin comisiones.')
 return `<p>${method}</p>`+cities.map(p=>{
  const f=fares[p.id]
  return f?`<p><b>${esc(p.name)} · ${fareLabel(f)}</b> ${f.scope} ${source(f.href,f.source)}</p>`:''
 }).join('')+(rates.length?`<p>${source(ecb.href,t('BCE','ECB','BCE'))} · ${day(ecb.day)} · 1 EUR = ${rates.join(' = ')}</p>`:'')
}

function scale(c,i,lo,hi){
 // Shared vertical domain, monthly means from January to December.
 const y=v=>40-36*(v-lo)/(hi-lo||1)
 return `<svg class="weather-trace" viewBox="0 0 220 44" preserveAspectRatio="none" aria-hidden="true">
 <polyline points="${c.months.map((v,k)=>k*20+','+y(v)).join(' ')}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>
 <path d="M${i*20} 0v44" stroke="#fff9" stroke-dasharray="2 2"/>
 <circle r="3" cx="${i*20}" cy="${y(c.months[i])}" fill="white"/></svg>`
}

export function comparisons(customize,jump){
 let topic,count=20,at=new Date().getUTCMonth(),pivot
 return ids=>{
  $('#glance').hidden=!ids.length
  if(!ids.length){$('#bench-menu').replaceChildren();return}
  const cities=ids.map(id=>db[id])
  const countries=[...new Set(cities.map(parent))].filter(priceLevel)
  const available={
   travel:cities.some(p=>fares[p.id]),
   basket:countries.length>0&&release.sources.ppp.basis===release.sources.fx.basis,
   wage:cities.some(p=>latest(p,'wage')!==null),
   climate:cities.some(climate)
  }
  if(!topic&&cities.length>1&&cities.filter(p=>fares[p.id]).length<2&&available.basket)topic='basket'
  if(!available[topic])topic=Object.keys(topics).find(k=>available[k])
  if(!countries.includes(pivot))pivot=countries[0]
  const menu=$('#bench-menu')
  menu.innerHTML=Object.entries(topics).filter(([k])=>available[k]).map(([k,name])=>`<button data-bench="${k}">${name}</button>`).join('')
  $$('[data-bench]').forEach(b=>b.onclick=()=>{topic=b.dataset.bench;render()})
  function render(){
   $$('[data-bench]').forEach(b=>b.ariaPressed=String(b.dataset.bench===topic))
   const headline=$('#bench-heading'),notes=$('#bench-notes'),how=$('#bench-how')
   notes.open=false
   notes.hidden=!topic
   const travel=topic==='travel',weather=topic==='climate',basket=topic==='basket'
   const metric=travel?t('tickets par mois','tickets per month','billetes al mes'):t('Température moyenne','Average temperature','Temperatura media')
   const slider=`<input id="bench-range" type="range" min="${travel?1:0}" max="${travel?80:11}" value="${travel?count:at}" aria-label="${metric}">`
   if(travel){
    headline.innerHTML=`<label for="bench-range"><output></output> <span></span></label>${slider}
    <small>${t('Tarifs unitaires hors forfaits','Single fares without passes','Billetes sueltos sin abonos')} · ${day(checked)}</small>`
    how.innerHTML=ticketNotes(cities)
   }else if(basket){
    const base=money(100,plan.currency)
    const prompt=t('Pays de référence','Reference country','País de referencia')
    headline.innerHTML=`<label for="basket-pivot">${t('Un panier de','A basket worth','Una cesta de')} ${base} ·</label>
      <select id="basket-pivot" aria-label="${prompt}">${countries.map(p=>`<option value="${p.id}" ${p===pivot?'selected':''}>${esc(p.name)}</option>`).join('')}</select>
      <small>${t('Estimation nationale, sans détail local','Country estimate, no local breakdown','Estimación nacional sin desglose local')} · ${release.sources.ppp.basis}</small>`
    $('#basket-pivot').onchange=e=>{pivot=db[e.target.value];paint()}
    const method=t('Pour comparer le niveau général des prix, on divise la parité de pouvoir d’achat de la consommation des ménages par le taux de change annuel moyen. On multiplie ensuite le panier témoin par le rapport entre les deux pays. Ce repère ne prédit ni le loyer ni le budget de la ville.','Divide household consumption purchasing power parity by the annual average exchange rate, then scale the example basket by the ratio of those price levels. These national figures cannot predict city rents or your personal budget.','Dividimos la paridad de poder adquisitivo del consumo de los hogares entre el tipo de cambio medio anual. Multiplicamos la cesta por el cociente entre esos niveles de precios. Estas referencias nacionales no predicen el alquiler ni el presupuesto local.')
    how.innerHTML=`<p>${method}</p><p>${['ppp','fx'].map(k=>source(release.sources[k].href,'World Bank · '+release.sources[k].series)).join(' · ')} · ${day(release.retrieved)}</p>`
   }else if(weather){
    headline.innerHTML=`<label for="bench-range">${metric} · <output></output></label>${slider}<small>NOAA · 1991–2020</small>`
    how.innerHTML=citation('climate')+cities.map(p=>climate(p)?`<p>${esc(p.name)} · ${esc(climate(p).name)} · ${climate(p).station}</p>`:'').join('')
   }else if(topic==='wage'){
    headline.innerHTML=`<h2>${t('Moyenne annuelle nationale','National annual average','Media anual nacional')}</h2><small>${t('Équivalent temps plein, avant prélèvements','Full-time equivalent, before deductions','Equivalente a jornada completa, antes de deducciones')} · ${release.sources.wage.basis}</small>`
    how.innerHTML=citation('wage')
   }else{
    headline.textContent=missing
    how.replaceChildren()
   }
   const control=$('#bench-range')
   if(control)control.oninput=()=>{
    if(travel)count=+control.value
    else at=+control.value
    paint()
   }
   function paint(){
    if(control){
     const label=travel?String(count):month(at)
     $('output',headline).textContent=label
     if(travel)$('span',headline).textContent=count===1?t('ticket par mois','ticket per month','billete al mes'):metric
     control.setAttribute('aria-valuetext',label)
    }
    const values=cities.map(p=>{
      if(travel)return tickets(p.id,count,plan.currency)
      if(basket)return priceLevel(p)?100*costRatio(pivot,p):null
      if(weather)return climate(p)?.months[at]??null
      return topic==='wage'?latest(p,'wage'):null
    })
    const max=Math.max(1,...values)
    const temps=weather?cities.flatMap(p=>climate(p)?.months||[]):[]
    $$('.bench-figure').forEach((el,i)=>{
     const p=cities[i],v=values[i],f=fares[p.id],station=climate(p)
     if(v===null){el.innerHTML=`<small>${missing}</small>`;return}
     const caption=travel?f.name+' · '+fareLabel(f):
       weather?`${t('Station à','Station at','Estación a')} ${numeric(station.distance)} km`:
       esc(parent(p).name)+(basket?'':' · '+t('USD PPA 2025','USD PPP 2025','USD PPA 2025'))
     const result=weather?numeric(v)+' °C':topic==='wage'?numeric(v,0):money(v,plan.currency,travel?2:0)
     const action=Number(plan.changes[p.id]?.travel)===v?
       t('Au budget · Modifier','In budget · Edit','En presupuesto · Editar'):
       t('Tester ce coût','Try this cost','Probar importe')
     el.innerHTML=`<strong>${result}</strong><small>${caption}</small>
      ${weather?scale(station,at,Math.min(...temps),Math.max(...temps)):`<div class="bench-bar" aria-hidden="true"><i style="width:${100*v/max}%"></i></div>`}
      ${travel?`<button aria-label="${action} · ${esc(p.name)}" class="text accent" data-use-fare="${p.id}">${action} ↗</button>`:''}`
     if(travel)$('button',el).onclick=()=>customize(p.id,undefined,{total:v,count})
    })
   }
   paint()
  }
  $('#budget-jump').onclick=()=>jump($('#calculator'))
  render()
 }
}
