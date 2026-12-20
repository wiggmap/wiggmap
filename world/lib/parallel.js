import {climate,numeric} from './facts.js'
import { $, $$, names as n, t, icon, esc, button, parent, db, cities, clock, photo, dayKey } from './catalog.js'
import {project,sunAt,distance} from './planet.js'
const dateLabel=t('Date en UTC','UTC date','Fecha UTC')
const change=t('Choisir une autre ville','Choose another city','Elegir otra ciudad')
const slot=t('Prochain créneau','Next window','Siguiente franja')
const anytime=t('Aucun créneau commun ce jour-là.','No overlap on this date.','Sin horas comunes este día.')
const hour=(h)=>String(h).padStart(2,'0')+':00'
const formatICS=time=>new Date(time).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
const options=(selected,first)=>Array.from({length:24},(_,i)=>i+first).map(h=>`<option value="${h}" ${h===selected?'selected':''}>${hour(h)}</option>`).join('')
const step=15*60*1000
const ranges=[[8,21],[8,21]]
let date,minute

// Start from instants in UTC, not local arithmetic. Handles DST changes,
// quarter-hour offsets and the International Date Line using IANA rules.
export function strip(group,start){
  return group.map((p,i)=>{
    const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:p.zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
    const [a,b]=ranges[i]
    return Array.from({length:96},(_,num)=>{
      const time=start+step*num
      const hm=fmt.format(time)
      const h=Number(hm.slice(0,2))
      const sun=project(sunAt(time),p.lat,p.lon)[2]
      return {time,hm,sun,ok:a<b?h>=a&&h<b:h>=a||h<b}
    })
  })
}
export function parallel({stage,current,search,go,share}){
  let a=current?.zone?current:current?.children[0]||db.lisbon
  let b=db[new URL(location.href).searchParams.get('to')]
  if(!b?.zone||a===b)b=a===db.kyoto?db.lisbon:db.kyoto
  const group=[a,b]
  date=date||dayKey()
  minute=minute??Math.floor(Date.now()%86400000/step)
  const url=new URL(location.href)
  url.searchParams.set('id',a.id)
  url.searchParams.set('to',b.id)
  history.replaceState(history.state,'',url)
  stage.innerHTML=`<section class="page-heading spread">
    <div><div class="eyebrow">WiggMap · ${distance(a,b).toLocaleString(document.documentElement.lang)} km</div>
    <h1>${t('Vies <em>parallèles.</em>','Parallel <em>lives.</em>','Vidas <em>paralelas.</em>')}</h1></div>
    <div class="flex">${button('flight','earth',n.globe)}${button('share','share-2',n.link)}<button class="pill" data-action="parallel-compare">${icon('scale',18)}${n.compare}</button></div>
    </section>
    <section class="diptych">${group.map((p,i)=>`<article>
      ${photo(p)}<div class="wash"></div>
      <div class="spread"><button class="pill" data-pick="${i}" title="${change}">${esc(p.name)}${icon('chevron-down',16)}</button>
      ${button('','arrow-up-right',n.open,'round','data-open="'+p.id+'"')}</div>
      <div class="moment">
        <span class="local"></span>
        <div class="spread"><b class="hh"></b><span class="daylight"></span></div>
        <div class="rhythm"></div>
      </div>
    </article>`).join('')}</section>
    <div class="deck surface stack">
      <div class="spread wrap"><div class="flex">${icon('clock-3',18)}<strong id="moment"></strong><button class="chip" id="now">${t('Maintenant','Now','Ahora')}</button></div>
      <input type="date" id="date" min="2000-01-01" max="2040-12-31" aria-label="${dateLabel}" value="${date}"></div>
      <div id="ruler">
        <div id="lines"></div>
        <input id="scrub" aria-label="UTC" type="range" min="0" max="95" step="1" value="${minute}">
        <div class="spread ticks"><small>00</small><small>06</small><small>12</small><small>18</small><small>24</small></div>
      </div>
      <div class="spread wrap"><div><p id="sync"></p><small>${t('Les deux bandes indiquent vos disponibilités en heure locale.','The two bands show your availability in local time.','Las dos bandas muestran la disponibilidad en hora local.')}</small></div>
      <div class="wrap"><button id="nextSlot" class="pill">${icon('arrow-right',18)}${slot}</button>
      <button id="calendar" class="cta">${icon('calendar-days',17)}${t('Réserver 15 min','Block 15 min','Reservar 15 min')} · .ics</button></div></div>
      <div class="ranges">${group.map((p,i)=>`<div class="flex"><b>${esc(p.name)}</b>${[0,1].map(j=>`<select data-i="${i}" data-j="${j}" aria-label="${esc(p.name)} ${j?t('Fin','End','Fin'):t('Début','Start','Inicio')}">${options(ranges[i][j],j)}</select>`).join('')}</div>`).join('')}</div>
      <div class="wrap">${group.map((p,i)=>`<button class="text accent" data-live="${p.id}" data-origin="${group[1-i].id}">${icon('sunrise',16)}${n.live} · ${esc(p.name)} ↗</button>`).join('')}
        <button class="text" data-nav="walk" data-a="${a.id}" data-b="${b.id}">${icon('sunset',16)}${t('Chercher une balade à deux','Find a walk together','Buscar un paseo juntos')} ↗</button></div>
      <p class="small">${t('Images d’ambiance, éclairage solaire approximatif. Jour UTC en pas de 15 minutes. Des heures identiques couvrent 24 h. Le fichier calendrier crée un rappel personnel, sans invitation envoyée.','Illustrative scenes with approximate sunlight. UTC day in 15-minute steps. Equal start and end covers 24 hours. The calendar file creates a personal reminder and sends no invitations.','Imágenes ilustrativas con luz solar aproximada. Día UTC en pasos de 15 minutos. Horas iguales cubren 24 horas. El calendario crea un recordatorio personal sin enviar invitaciones.')}</p>
    </div>`
  const localMonths=group.map(p=>new Intl.DateTimeFormat('en',{month:'numeric',timeZone:p.zone}))
  let lines,common
  const scrub=$('#scrub')
  function recalc(){
    lines=strip(group,Date.parse(date+'T00:00:00Z'))
    common=lines[0].map((s,i)=>s.ok&&lines[1][i].ok)
    $('#lines').innerHTML=lines.map(line=>`<div>${line.map((s,i)=>`<i class="${common[i]?'common':s.ok?'free':''}"></i>`).join('')}</div>`).join('')
    $('#nextSlot').disabled=!common.some(Boolean)
    renderTime()
  }
  function renderTime(){
    const time=lines[0][minute].time
    $('#moment').textContent=clock('UTC',time)+' UTC'
    scrub.value=minute
    $('#ruler').style.setProperty('--pos',minute/95*100+'%')
    $$('.diptych article').forEach((el,i)=>{
      const p=group[i]
      const {hm,sun}=lines[i][minute]
      const night=sun<-.12
      const normal=climate(p)?.months[Number(localMonths[i].format(time))-1]
      $('.hh',el).textContent=hm
      $('.local',el).textContent=new Intl.DateTimeFormat(document.documentElement.lang,{weekday:'long',day:'numeric',month:'long',timeZone:p.zone}).format(time)+' · '+parent(p).name
      $('.daylight',el).innerHTML=icon(night?'moon':sun<.15?'sunrise':'sun',27)
      $('.rhythm',el).textContent=normal==null?p.zone:t('Moyenne du mois','Monthly mean','Media mensual')+' · '+numeric(normal)+' °C'
      $('.rhythm',el).title='NOAA · 1991–2020'
      el.style.setProperty('--night',Math.max(0,Math.min(.78,.32-sun*1.35)))
      el.style.setProperty('--dusk',Math.max(0,.61-Math.abs(sun)*1.95))
    })
    const count=common.filter(Boolean).length
    $('#sync').textContent=count?(t('Temps en commun','Time in common','Tiempo en común')+' · '+Math.floor(count/4)+' h '+count%4*15+' min'):anytime
    $('#calendar').disabled=!common[minute]||time<Date.now()
  }
  scrub.oninput=()=>{minute=Number(scrub.value);renderTime()}
  $('#now').onclick=()=>{date=dayKey();$('#date').value=date;minute=Math.floor(Date.now()%86400000/step);recalc()}
  $('#date').onchange=e=>{if(e.target.value&&e.target.validity.valid){date=e.target.value;minute=0;recalc()}else e.target.value=date}
  $$('[data-i]').forEach(el=>el.onchange=()=>{ranges[Number(el.dataset.i)][Number(el.dataset.j)]=Number(el.value);recalc()})
  $('#nextSlot').onclick=()=>{
    for(let i=1;i<=96;i++){
      const n=(minute+i)%96
      if(common[n]&&lines[0][n].time>Date.now()&&n>minute&&(!common[n-1]||lines[0][n-1].time<Date.now())){minute=n;renderTime();return}
    }
    if(common[minute]&&lines[0][minute].time>Date.now())return
    const next=new Date(Math.max(Date.parse(date),Date.parse(dayKey()))+86400000).toISOString().slice(0,10)
    if(next<'2041'){date=next;$('#date').value=date;recalc()}
    minute=Math.max(0,common.indexOf(true));renderTime()
  }
  $('#calendar').onclick=()=>{
    const time=lines[0][minute].time
    if(time<Date.now()){renderTime();return}
    const title='WiggMap · '+a.name+' / '+b.name
    const event=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//WiggMap//World//EN','BEGIN:VEVENT','UID:'+a.id+'-'+b.id+'-'+time+'@wiggmap.com','DTSTAMP:'+formatICS(Date.now()),'DTSTART:'+formatICS(time),'DTEND:'+formatICS(time+step),'SUMMARY:'+title,'END:VEVENT','END:VCALENDAR',''].join('\r\n')
    const file=URL.createObjectURL(new Blob([event],{type:'text/calendar;charset=utf-8'}))
    const link=document.createElement('a')
    link.href=file;link.download='wiggmap.ics';link.click()
    setTimeout(()=>URL.revokeObjectURL(file),2000)
  }
  $$('[data-pick]').forEach(el=>el.onclick=()=>{
    const i=Number(el.dataset.pick)
    search(p=>{group[i]=p;go('parallel',group[0].id,false,{to:group[1].id})},
      {title:change,pool:cities.filter(p=>p!==group[1-i])})
  })
  $('[data-action=flight]').onclick=()=>go('globe',a.id,false,{to:b.id})
  $('[data-action=parallel-compare]').onclick=()=>go('compare',a.id,false,{to:b.id})
  recalc()
}
