// International editions use canonical place IDs, never translated sort order.
// The question, possible answers, reveal and supporting notes share a model.
import {t,lang,esc,parent,fmt,cities,seed} from './catalog.js'
import {climate,context,language,numeric,latest,ref,citation,release} from './facts.js'
import {distance} from './planet.js'
import {sunlight,serial} from './rhythm.js'

const canonical=(a,b)=>a.id===b.id?0:a.id<b.id?-1:1
const collection=()=>cities.filter(p=>p.lead&&p.zone&&p.photo).sort(canonical)
const month=m=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',month:'long'}).format(Date.UTC(2020,m,1))
const degrees=v=>numeric(v)+' °C'
const country=p=>parent(p).name
const languages=p=>context(p)?.languages||[]
const station=p=>{
  const c=climate(p)
  return `<p>${esc(p.name)} · ${esc(c.name)} · ${esc(c.station)} · ${numeric(c.distance)} km</p>`
}
const geoNote=t('Distances à vol d’oiseau entre repères de l’atlas sur une sphère de rayon 6 371 km. Les itinéraires réels peuvent être plus longs.',
 'Great-circle distances between atlas points on a sphere with a radius of 6,371 km. Actual routes can be longer.',
 'Distancias en línea recta entre puntos del atlas sobre una esfera de 6.371 km de radio. Los trayectos reales pueden ser más largos.')
const daylightNote=t('Du lever au coucher du soleil, sur un horizon plat. La durée estimée dépend de la latitude. Elle ignore les nuages et le relief.',
 'Time between sunrise and sunset on a level horizon. This estimate depends on latitude and ignores clouds and terrain.',
 'Tiempo entre la salida y la puesta del sol sobre un horizonte plano. La estimación depende de la latitud e ignora las nubes y el relieve.')
const duration=v=>Math.floor(v/60)+' h '+String(v%60).padStart(2,'0')
const national=t('Pays','Country','País')
const local=t('Ville','City','Ciudad')
const climateSource=t('Température moyenne','Average temperature','Temperatura media')
function angle(p){return numeric(Math.abs(p.lat))+'° '+(p.lat<0?'S':'N')}
export function itinerary(day,home){
  const pool=collection(),used=new Set(),stops=[]
  // FNV's low bit alternates with consecutive round numbers. Draw all
  // five positions together from the high bits of an edition-specific seed.
  const sides=seed(day+'/side')>>>27
  // Sample without replacement. Only cities in different countries are paired.
  function add(ok,build){
    const choices=pool.filter(p=>!used.has(p.id))
    const pairs=choices.flatMap(a=>choices.filter(b=>parent(a)!==parent(b)&&ok(a,b)).map(b=>[a,b]))
    if(!pairs.length)throw Error('Missing comparable pairs')
    const salt=day+'/'+stops.length
    const [a,b]=pairs[seed(salt)%pairs.length]
    used.add(a.id);used.add(b.id)
    const pair=(sides>>stops.length)&1?[a,b]:[b,a]
    stops.push({target:a,pair,...build(a,b)})
  }
  const m=seed('month'+day)%12
  const degreesAt=p=>climate(p)?.months[m]
  const temp=p=>degrees(degreesAt(p))
  add((a,b)=>Number.isFinite(degreesAt(a))&&Number.isFinite(degreesAt(b))&&degreesAt(a)-degreesAt(b)>=9,(a,b)=>({
    ask:t('Où fait-il le plus chaud en '+month(m)+' ?','Where is it warmer in '+month(m)+'?','¿Dónde hace más calor en '+month(m)+'?'),
    context:climateSource+' · '+release.sources.climate.basis,
    source:ref('climate'),details:()=>station(a)+station(b)+citation('climate'),level:local,
    value:temp,
    discovery:t('Écart entre les deux moyennes','Difference between averages','Diferencia entre las medias')+' · '+degrees(degreesAt(a)-degreesAt(b))
  }))
  const origin=home||stops[0].target
  const from=new Map(pool.map(p=>[p,distance(p,origin)]))
  add((a,b)=>a!==origin&&from.get(a)+800<from.get(b),(a,b)=>({
    ask:t('Quelle ville est la plus proche de '+origin.name+' ?','Which city is closer to '+origin.name+'?','¿Qué ciudad está más cerca de '+origin.name+'?'),
    context:t('À vol d’oiseau','As the crow flies','En línea recta'),
    source:t('Distance géodésique','Great-circle distance','Distancia geodésica'),details:()=>`<p>${geoNote}</p>`,level:local,
    value:p=>fmt(from.get(p))+' km',
    discovery:t('Depuis ','From ','Desde ')+origin.name+' · '+fmt(from.get(b)-from.get(a))+t(' km de moins',' km closer',' km menos')
  }))
  add((a,b)=>languages(b).length&&languages(a).some(l=>!languages(b).includes(l)),(a,b)=>{
    const l=language(languages(a).find(l=>!languages(b).includes(l)))
    return {ask:t('Où cette langue est-elle officielle ou de fait ?','Where is this an official or de facto language?','¿Dónde es oficial o de facto este idioma?'),
      context:l,source:release.sources.languages.source+' '+release.sources.languages.series,details:()=>citation('languages'),level:national,
      value:p=>languages(p).map(language).join(', '),
      discovery:t('Statut national, officiel ou de fait','Official or de facto national status','Estatus nacional oficial o de hecho')
    }
  })
  // Concentrate the national price comparison in round four. Allocate it
  // before the final round, which can use the entire remaining world.
  const key=['food','travel','fun'][seed('index'+day)%3]
  const ask={
    food:t('Où les courses coûtent-elles moins cher ?','Where are groceries cheaper?','¿Dónde cuesta menos la compra?'),
    travel:t('Où les transports coûtent-ils moins cher ?','Where is transport cheaper?','¿Dónde cuesta menos el transporte?'),
    fun:t('Où les loisirs coûtent-ils moins cher ?','Where is leisure cheaper?','¿Dónde cuesta menos el ocio?')
  }
  const kind={
    food:t('Alimentation et boissons sans alcool','Food and non-alcoholic drinks','Alimentos y bebidas sin alcohol'),
    travel:t('Transports','Transport','Transporte'),
    fun:t('Loisirs, sport et culture','Recreation, sport and culture','Ocio, deporte y cultura')
  }
  const price=p=>latest(p,key)
  add((a,b)=>price(a)>0&&price(b)>price(a)+8,()=>({
    ask:ask[key],context:t('Indice national','National index','Índice nacional')+' · '+release.sources[key].basis+' · '+t('UE','EU','UE')+' = 100',
    source:ref(key),details:()=>citation(key),level:national,value:p=>numeric(price(p)),discovery:kind[key]
  }))
  const june=seed('calendar'+day)%2===0
  const year=/^20\d\d-\d\d-\d\d$/.test(day)?day.slice(0,4):'2027'
  const date=year+(june?'-06-21':'-12-21')
  const label=new Intl.DateTimeFormat(lang,{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'}).format(new Date(date))
  const spans=new Map(pool.map(p=>{const {rise,set}=sunlight(serial(date),p);return [p.id,set-rise]}))
  const light=p=>spans.get(p.id)
  add((a,b)=>light(a)>light(b)+120,(a,b)=>({
    ask:t('Où le jour dure-t-il le plus longtemps ?','Where does daylight last longer?','¿Dónde dura más el día?'),
    context:label,level:local,date,source:t('Estimation · NOAA','Estimate · NOAA','Estimación · NOAA'),
    details:()=>`<div class="stack"><p>${daylightNote}</p><p>${esc(a.name)} · ${angle(a)}<br>${esc(b.name)} · ${angle(b)}</p>
      <a target="_blank" rel="noopener" class="accent" href="https://gml.noaa.gov/grad/solcalc/solareqns.PDF">NOAA · General Solar Position Calculations ↗</a></div>`,
    value:p=>duration(light(p)),discovery:duration(light(a)-light(b))+t(' de jour en plus',' more daylight',' más de luz')
  }))
  if(home)stops.splice(0,2,stops[1],stops[0])
  return stops
}
export function investigation(day){
  const pool=collection().filter(p=>[0,6].every(m=>Number.isFinite(climate(p)?.months[m]))&&languages(p).length)
  const target=pool[seed('post/'+day)%pool.length]
  const draw=[target]
  const ranks=new Map(pool.map(p=>[p,seed(day+'/'+p.id)]))
  const order=(a,b)=>ranks.get(a)-ranks.get(b)||canonical(a,b)
  for(const p of pool.slice().sort(order)){
    if(draw.some(a=>parent(a)===parent(p)||Math.abs(a.lat-p.lat)<4||languages(a).some(l=>languages(p).includes(l))))continue
    draw.push(p)
    if(draw.length===4)break
  }
  if(draw.length!==4)throw Error('Insufficient cities')
  const pair=draw.sort(canonical)
  const clues=[
    [t('Latitude','Latitude','Latitud'),angle(target)],
    [t('Janvier → juillet','January → July','Enero → julio'),[0,6].map(m=>degrees(climate(target).months[m])).join(' → ')],
    [t('Langue nationale','National language','Idioma nacional'),language(languages(target)[0])],
    [t('Pays d’envoi','Country of origin','País de origen'),country(target)]
  ]
  return {target,pair,clues,details:()=>`<div class="stack"><p>${t('Illustration WiggMap et latitude du repère de la ville.','WiggMap illustration and latitude at the city marker.','Ilustración de WiggMap y latitud del punto de la ciudad.')}</p>
    ${station(target)}${citation('climate')}${citation('languages')}</div>`}
}
export const isNational=stop=>stop.level===national
