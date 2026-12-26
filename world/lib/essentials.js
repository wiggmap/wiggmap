// The first thing a city page says: rent, pay, prices, weather, what could
// get in the way, and one next step. Every figure carries a source and a date.
// An old WiggMap estimate is shown as such and never enters a calculation.
import {$,t,lang,icon,esc,number,loadLegacy,parent,db} from './catalog.js'
import {climate,latest,label,numeric,context,language,release,inEuros,dollar} from './facts.js'
import {plan,costRatio,priceLevel} from './plan.js'
import {essentials as bangkok} from './bangkok-facts.js'
import {essentials as kyoto} from './kyoto-facts.js'
import {essentials as rio} from './rio-facts.js'
import {hasLiving} from './living-cities.js'

const verified={bangkok,kyoto,'rio-de-janeiro':rio}
export const rentOf=p=>verified[p.id]?.rent?.euros
const soon=t('Pas encore vérifié','Not verified yet','Aún sin verificar')
const month=(m,style='long')=>new Intl.DateTimeFormat(lang,{month:style,timeZone:'UTC'}).format(Date.UTC(2020,m,1))
const cite=s=>s?`<a href="${esc(s.href)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a> · ${esc(s.when)}`:''
const from=k=>`<a href="${esc(release.sources[k].href)}" target="_blank" rel="noopener noreferrer">${esc(release.sources[k].source)}</a>${release.sources[k].basis?' · '+release.sources[k].basis:''}`
const cell=(glyph,title,big,sub,source,mark='')=>`<div class="es-cell ${mark}"><small>${icon(glyph,17)}${title}</small><b>${big}</b><p>${sub}</p><footer>${source}</footer></div>`

function pay(p,known){
  const name=t('Salaire','Pay','Salario')
  if(known?.wage)return cell('briefcase-business',name,known.wage.big,known.wage.sub,cite(known.wage.source))
  const euro=latest(p,'annual')
  if(euro)return cell('briefcase-business',name,label('annual',Math.round(euro/12)),t('Moyenne nationale par mois, brut, à temps plein.','National gross monthly average, full time.','Media nacional mensual bruta, a tiempo completo.'),from('annual'))
  const ppp=latest(p,'wage')
  // OECD publishes this wage in international dollars. Undo the price
  // correction, then show what lands on a payslip there, in euros.
  const market=ppp&&priceLevel(p)
  if(market)return cell('briefcase-business',name,'≈ '+inEuros(ppp/12*market),t('Moyenne nationale par mois, brut, à temps plein. Convertie en euros par WiggMap.','National gross monthly average, full time. Converted to euros by WiggMap.','Media nacional mensual bruta, a tiempo completo. Convertida a euros por WiggMap.'),from('wage'))
  if(ppp)return cell('briefcase-business',name,numeric(ppp/12,0)+' $',t('Moyenne nationale par mois, brut, corrigée des prix locaux.','National gross monthly average, adjusted for local prices.','Media nacional mensual bruta, ajustada a los precios locales.'),from('wage'))
  return cell('briefcase-business',name,soon,t('Aucune moyenne officielle dans nos sources. Demande un chiffre écrit pour ton métier.','No official average in our sources. Ask for a written figure for your job.','Sin media oficial en nuestras fuentes. Pide una cifra por escrito para tu oficio.'),'','open')
}
function prices(p){
  const home=db[plan.origin]||db.paris,name=t('Prix courants','Everyday prices','Precios cotidianos')
  if(parent(home)===parent(p))return cell('scale',name,t('Ton pays','Your country','Tu país'),t('Compare plutôt les loyers entre villes.','Compare rents between cities instead.','Compara mejor los alquileres entre ciudades.'),'')
  const r=costRatio(home,p)
  if(!r)return cell('scale',name,soon,t('Comparaison impossible avec nos sources.','No comparison available in our sources.','Sin comparación en nuestras fuentes.'),'','open')
  const gap=Math.round((r-1)*100),there=esc(parent(home).name)
  return cell('scale',name,Math.abs(gap)<4?t('Presque pareil','About the same','Casi igual'):(gap>0?'+':'−')+Math.abs(gap)+'\u00a0%',
    t(`Par rapport à : ${there}. C’est l’écart entre les deux pays, pas ton économie à toi.`,`Compared with ${there}. This is the gap between the two countries, not what you would save.`,`En comparación con ${there}. Es la diferencia entre los dos países, no lo que tú ahorrarías.`),from('ppp'))
}
function weather(p){
  const c=climate(p),name=t('Températures','Temperatures','Temperaturas')
  if(!c)return p.parent?cell('cloud-sun',name,soon,t('Aucune station fiable à moins de 40 km.','No reliable station within 40 km.','Sin estación fiable a menos de 40 km.'),'','open'):''
  const low=Math.min(...c.months),high=Math.max(...c.months)
  return cell('cloud-sun',name,numeric(low,0)+' – '+numeric(high,0)+' °C',t(`Moyennes jour et nuit, de ${month(c.months.indexOf(low))} à ${month(c.months.indexOf(high))}.`,`Day and night averages, ${month(c.months.indexOf(low))} to ${month(c.months.indexOf(high))}.`,`Medias de día y noche, de ${month(c.months.indexOf(low))} a ${month(c.months.indexOf(high))}.`),from('climate'))
}
function obstacles(p,known){
  const list=(known?.hard||[]).map(f=>[f.label,f.text,cite(f.source)])
  const c=climate(p),high=c&&Math.max(...c.months),low=c&&Math.min(...c.months)
  if(high>=28)list.push([t('La chaleur','The heat','El calor'),t(`${numeric(high)} °C de moyenne en ${month(c.months.indexOf(high))}, nuits comprises.`,`${numeric(high)} °C on average in ${month(c.months.indexOf(high))}, nights included.`,`${numeric(high)} °C de media en ${month(c.months.indexOf(high))}, noches incluidas.`),from('climate')])
  if(c&&low<=1)list.push([t('Le froid','The cold','El frío'),t(`${numeric(low)} °C de moyenne en ${month(c.months.indexOf(low))}.`,`${numeric(low)} °C on average in ${month(c.months.indexOf(low))}.`,`${numeric(low)} °C de media en ${month(c.months.indexOf(low))}.`),from('climate')])
  const spoken=context(p)?.languages||[]
  if(spoken.length&&!spoken.includes(lang))list.push([t('La langue','The language','El idioma'),t(`Bail, médecin, administration : ça se passe en ${spoken.map(language).join(' / ')}.`,`Lease, doctor, paperwork: official language ${spoken.map(language).join(' / ')}.`,`Contrato, médico, trámites: idioma oficial, ${spoken.map(language).join(' / ')}.`),from('languages')])
  const air=latest(p,'air')
  if(air>=20)list.push([t('L’air','The air','El aire'),t(`${label('air',air)} de particules fines, moyenne du pays. L’OMS recommande 5.`,`${label('air',air)} of fine particles, national mean. The WHO guideline is 5.`,`${label('air',air)} de partículas finas, media del país. La OMS recomienda 5.`),from('air')])
  const jobless=latest(p,'jobless')
  if(jobless>=9)list.push([t('L’emploi','Jobs','El empleo'),t(`${label('jobless',jobless)} de chômage au niveau national.`,`${label('jobless',jobless)} unemployment nationwide.`,`${label('jobless',jobless)} de desempleo a nivel nacional.`),from('jobless')])
  const homicide=latest(p,'homicide')
  if(homicide>=8)list.push([t('La sécurité','Safety','La seguridad'),t(`${numeric(homicide)} homicides pour 100 000 habitants dans le pays. Les écarts entre quartiers sont énormes.`,`${numeric(homicide)} homicides per 100,000 people nationwide. Neighbourhoods differ hugely.`,`${numeric(homicide)} homicidios por cada 100 000 habitantes en el país. Hay enormes diferencias entre barrios.`),from('homicide')])
  return list.slice(0,4)
}
// The figures, full width, in the colours of the place.
export function essentials(p,{next=true}={}){
  const known=verified[p.id]
  const rent=known?.rent?cell('house',t('Loyer','Rent','Alquiler'),known.rent.big,known.rent.sub,cite(known.rent.source)):
    `<div class="es-cell open" data-rent><small>${icon('house',17)}${t('Loyer','Rent','Alquiler')}</small><b>…</b><p></p><footer></footer></div>`
  const [glyph,action,line]=hasLiving(p.id)?['sunrise',`data-nav="living" data-id="${p.id}"`,t('Vivre un mardi ici','Live a Tuesday here','Vivir un martes aquí')]:
    p.id==='kyoto'?['sunrise','data-today',t('Vivre un matin ici','Live a morning here','Vivir una mañana aquí')]:
    p.zone?['map-pinned',`data-nav="reperage" data-id="${p.id}"`,t('Préparer mon repérage','Plan my scouting trip','Preparar mi visita')]:
    ['scale','data-nav="compare"',t('Comparer avec une autre destination','Compare with another place','Comparar con otro destino')]
  return `<section class="essentials" aria-labelledby="es-title" tabindex="-1"><h2 id="es-title">${t('Vivre ici, en chiffres','Living here, in figures','Vivir aquí, en cifras')}</h2>
    <div class="es-grid">${rent}${pay(p,known)}${prices(p)}${weather(p)}</div>
    ${next?`<div class="es-next"><button class="cta" ${action}>${icon(glyph,19)}${line}</button>
      <button class="pill" data-nav="community" data-id="${p.id}">${icon('messages-square',18)}${t('Demander à quelqu’un sur place','Ask someone who lives there','Preguntar a alguien de allí')}</button></div>`:''}</section>`
}
export function difficulties(p){
  const hard=obstacles(p,verified[p.id])
  return hard.length?`<h3>${t('Ce qui peut coincer','What could get in the way','Lo que puede complicarlo')}</h3>
      <ul class="es-hard">${hard.map(([title,text,source])=>`<li><b>${title}</b><span>${text}</span><small>${source}</small></li>`).join('')}</ul>`:''
}
// The legacy tables are heavy. Read them only once this block is on screen.
export function bindEssentials(node,p,archive){
  const box=$('[data-rent]',node)
  if(!box)return ()=>{}
  const show=()=>{
    if(!box.isConnected)return
    const usable=number(p,'rent')
    $('b',box).textContent=usable?'≈ '+inEuros(usable):soon
    $('p',box).textContent=usable?t('Studio, par mois. Ancienne estimation WiggMap en dollars, convertie. À confirmer avec deux annonces du quartier.','Studio, per month. Older WiggMap estimate in dollars, converted. Check it against two local listings.','Estudio, al mes. Estimación antigua de WiggMap en dólares, convertida. Confírmala con dos anuncios del barrio.'):t('Demande deux annonces récentes dans le quartier visé.','Look at two recent listings in the area you want.','Busca dos anuncios recientes en la zona que te interesa.')
    $('footer',box).innerHTML=`<button>${t('Voir l’archive','See the archive','Ver el archivo')} · ${esc(p.updated||'2026-03')}</button>`+(usable?` · <a href="${dollar.href}" target="_blank" rel="noopener noreferrer">1 € = ${numeric(dollar.rate,2)} $</a>`:'')
    $('button',box).onclick=archive
  }
  if(p.fields){show();return ()=>{}}
  const watch=new IntersectionObserver(entries=>{
    if(!entries.some(e=>e.isIntersecting))return
    watch.disconnect()
    loadLegacy().then(show).catch(()=>{if(box.isConnected)$('b',box).textContent=soon})
  },{rootMargin:'200px'})
  watch.observe(box)
  return ()=>watch.disconnect()
}
