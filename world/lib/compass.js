import { $, $$, names as n, t, icon, esc, button, mark, parent, number, field, db, cities, clock, photo, fmt, usd } from './catalog.js'
import {matchesSector,sectorQuery,workTitle} from './work.js'
import {distance} from './planet.js'
const originTitle=t('Mes proches vivent à','My loved ones live in','Mis seres queridos viven en')
const choose=t('Choisir la ville de départ','Choose your starting city','Elige la ciudad de origen')
const cap=t('Loyer maximum · USD / mois','Rent limit · USD / month','Alquiler máximo · USD / mes')
const dinner=t('Heure d’appel chez eux','Call time at home','Hora de llamada en origen')
const light=t('Jour le plus court · minimum','Shortest day · minimum','Día más corto · mínimo')
const check=t('Appel possible chaque mois','Call possible every month','Llamada posible cada mes')
const method=t('Comment lire le résultat ?','How to read the result','Cómo interpretar el resultado')
const text=t('Pourrait-on encore s’appeler le dimanche ?','Could we still talk on Sundays?','¿Podríamos seguir hablando los domingos?')
const after=t('Entre 8 h et 22 h sur place, le premier dimanche de chacun des 12 prochains mois.','Between 08:00 and 22:00 there, on the first Sunday of each of the next 12 months.','Entre las 8 y las 22 en destino, el primer domingo de cada uno de los 12 próximos meses.')
const labels={rent:n.rent,light:t('Lumière en hiver','Winter daylight','Luz en invierno'),near:t('Proximité','Proximity','Proximidad')}
const count=t('destinations compatibles','matching destinations','destinos compatibles')
const state={city:'paris',max:1000,time:18,light:8,all:true,order:'rent'}
const calcs=new Map()
const h=m=>Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')
function times(zone){
  if(!calcs.has(zone))calcs.set(zone,new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}))
  return calcs.get(zone)
}
export function sundays(zone,hour){
  const now=new Date()
  const dates=[]
  for(let i=1;i<=12;i++){
    const date=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+i,1,hour))
    date.setUTCDate(1+(7-date.getUTCDay())%7)
    // Resolve the local afternoon time in its own zone; correct for DST.
    let utc=date.getTime()
    for(let k=0;k<3;k++){
      const [hr,min]=times(zone).format(utc).split(':').map(Number)
      let delta=hour*60-hr*60-min
      if(delta>720)delta-=1440
      if(delta< -720)delta+=1440
      utc+=delta*60000
    }
    dates.push(utc)
  }
  return dates
}
function calc(p,origin,dates){
  const at=dates.map(ts=>times(p.zone).format(ts))
  const ok=at.filter(s=>s>='08:00'&&s<'22:00').length
  const rad=Math.PI/180
  // Day length at local winter solstice, solar center on an ideal horizon.
  const length=Math.round(1440/Math.PI*Math.acos(Math.min(1,Math.tan(rad*Math.abs(p.lat))*Math.tan(rad*23.44))))
  return {p,at,ok,length,km:distance(origin,p),rent:number(p,'rent')}
}
export function compass({stage,search,go,popup}){
  let apply=!!sectorQuery()
  stage.innerHTML=`<section class="page-heading spread">
    <div><div class="eyebrow">WiggMatch</div><h1>${t('Garder <em>le lien.</em>','Stay <em>close.</em>','Seguir <em>cerca.</em>')}</h1></div>
    <p>${text}</p></section>
    <div class="life-layout"><aside class="surface stack" id="calculator">
      <div class="stack"><small>${originTitle}</small><button id="origin" class="pill"></button></div>
      <label>${dinner} · <output id="call"></output><input id="hour" type="range" min="7" max="22" value="${state.time}"></label>
      <label class="flex"><input type="checkbox" id="every" ${state.all?'checked':''}>${check}</label><small>${after}</small>
      <label>${cap}<input id="ceiling" type="number" min="0" max="9999999" step="1" value="${state.max}"></label>
      <label>${light} · <output id="day"></output><input id="winter" type="range" min="6" max="12" value="${state.light}" step=".5"></label>
      ${apply?`<label class="flex"><input type="checkbox" id="industry" checked>${workTitle} · ${esc(sectorQuery())}</label>`:''}
      <button class="text accent" data-nav="work">${icon('briefcase-business',17)}${workTitle} →</button>
      <button class="text accent" id="method">${icon('info',17)}${method}</button>
    </aside>
    <section class="life-right stack">
      <div class="spread wrap"><h3 id="match-count" aria-live="polite"></h3><div class="wrap">${Object.entries(labels).map(([k,v])=>`<button data-sort="${k}" class="chip" aria-pressed="${state.order===k}">${v}</button>`).join('')}</div></div>
      <div id="matches"></div>
    </section></div>`
  let dates,all
  function evaluate(){
    const home=db[state.city]
    $('#origin').innerHTML=esc(home.name)+icon('chevron-down',16)
    $('#call').textContent=String(state.time).padStart(2,'0')+':00'
    dates=sundays(home.zone,state.time)
    all=cities.filter(p=>p!==home&&p.lead&&number(p,'rent')!==null).map(p=>calc(p,home,dates))
    display()
  }
  function display(){
    $('#day').textContent=h(state.light*60)
    const result=all.filter(r=>(!apply||matchesSector(r.p))&&r.rent<=state.max&&r.length>=60*state.light&&(!state.all||r.ok===12))
    result.sort((a,b)=>(state.order==='light'?b.length-a.length:state.order==='near'?a.km-b.km:a.rent-b.rent)||a.km-b.km)
    $('#match-count').textContent=result.length+' / '+all.length+' · '+count
    $('#matches').innerHTML=result.map(({p,at,ok,km,length,rent})=>`
      <article class="surface match"><div class="portrait">${photo(p)}${mark(p)}</div>
       <div class="stack"><div class="spread wrap"><button data-open="${p.id}"><h3>${esc(p.name)}</h3>${icon('arrow-up-right',17)}</button><small>${esc(parent(p).name)} · ${fmt(km)} km</small></div>
       <div class="wrap"><span class="flex" title="${esc(field(p,'rent').hint)}">${icon('house',17)} ~${usd(rent)}</span>
       <span class="flex" title="${light}">${icon('sun',17)} ${h(length)}</span><span class="flex">${icon('clock-3',17)}${[...new Set(at)].sort().join(' / ')}</span></div>
       <div class="flex"><div class="matrix">${at.map((s,i)=>`<i class="${s>='08:00'&&s<'22:00'?'ok':''}" title="${new Date(dates[i]).toISOString().slice(0,10)} UTC · ${s}"></i>`).join('')}</div><small>${ok}/12</small></div>
       <div class="wrap"><button class="text accent" data-duo="${p.id}">${t('Vies parallèles','Parallel lives','Vidas paralelas')} →</button><button class="text" data-pair="${p.id}">${n.compare}</button></div></div>
      </article>`).join('')||`<div class="surface"><p>${t('Essaie un autre horaire, un loyer supérieur ou une journée plus courte.','Try another hour, a higher rent limit, or shorter daylight.','Prueba otra hora, un alquiler mayor o menos horas de luz.')}</p></div>`
    $$('[data-duo]').forEach(b=>b.onclick=()=>go('parallel',state.city,false,{to:b.dataset.duo}))
    $$('[data-pair]').forEach(b=>b.onclick=()=>go('compare',state.city,false,{to:b.dataset.pair}))
  }
  if(apply)$('#industry').onchange=e=>{apply=e.target.checked;display()}
  $('#hour').oninput=e=>{state.time=Number(e.target.value);evaluate()}
  $('#ceiling').oninput=e=>{state.max=e.target.validity.valid?Number(e.target.value):0;display()}
  $('#winter').oninput=e=>{state.light=Number(e.target.value);display()}
  $('#every').onchange=e=>{state.all=e.target.checked;display()}
  $('#origin').onclick=()=>search(p=>{state.city=p.id;evaluate()},{title:choose,pool:cities})
  $$('[data-sort]').forEach(b=>b.onclick=()=>{
    state.order=b.dataset.sort
    $$('[data-sort]').forEach(el=>el.ariaPressed=String(el===b))
    display()
  })
  $('#method').onclick=()=>popup(method,`<div class="stack"><p>${after}</p><p>${t('Chaque case représente un dimanche. Le vert indique que ton appel tombe dans la plage choisie. Les horaires suivent les fuseaux IANA du navigateur. La durée du jour est calculée au solstice d’hiver à horizon plat, hors météo. Les loyers sont des estimations des chroniques, pour des logements et quartiers différents. Les villes sans loyer sont omises.','Each square is a Sunday. Green means a call fits the window. Times use the browser’s IANA zones. Daylight is computed at the winter solstice for a level horizon, independent of weather. Rent estimates come from the city guides for various units and areas. Cities without rent figures are omitted.','Cada casilla es un domingo. El verde indica que la llamada encaja. Se usan las zonas IANA del navegador. La duración del día se calcula para el solsticio de invierno con horizonte plano, sin meteorología. Alquileres estimados de las crónicas para distintas viviendas y barrios. Se excluyen lugares sin datos de alquiler.')}</p></div>`)
  evaluate()
}
