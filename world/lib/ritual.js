import {$,$$,t,lang,esc,icon} from './catalog.js'
import {rhythm as s,checkRhythm} from './diary.js'
import {previewWeek,weekTitle} from './week.js'
import {rituals,weekday,atDate,minuteLabel as hm,localMinute} from './rhythm.js'

const labels={
  walk:t('Marcher en fin de journée','An evening walk','Pasear por la tarde'),
  run:t('Courir le matin','A morning run','Correr por la mañana'),
  school:t('La sortie d’école','The school run','La salida del colegio'),
  family:t('L’appel du dimanche','The Sunday call','La llamada del domingo'),
  art:t('Du temps pour créer','Time to create','Tiempo para crear'),
  custom:t('Mon créneau','My time slot','Mi franja')
}
const need={
  light:t('De jour','In daylight','Con luz del día'),
  free:t('À toute heure','Day or night','A cualquier hora'),
  talk:t('Avec mes proches','With my people','Con los míos')
}
const days=(i,weekday='short')=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',weekday}).format((4+i)*86400000)
const month=(i)=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',month:'short'}).format(Date.UTC(2027,i,1))
const span=(d,p)=>hm(localMinute(d.ritualStart,p.zone))+' – '+hm(localMinute(d.ritualStart+s.duration,p.zone))
const place=t('Mon rituel','My ritual','Mi ritual')
const calendar=t('Jours possibles','Days that work','Días posibles')
const change=t('Personnaliser','Customize','Personalizar')
const detail=t('Choisis un mois pour voir chaque créneau.','Select a month to see each time slot.','Elige un mes para ver cada franja.')
const phrase=t('Ce que je veux <em>garder.</em>','What I want to <em>keep.</em>','Lo que quiero <em>conservar.</em>')
const titles=()=>esc(labels[s.ritual])
export const ritualName=titles
export function ritualSpec(){
  const schedule=s.week===31?t('lun. – ven.','Mon – Fri','lun – vie'):s.week===127?t('Tous les jours','Every day','Todos los días'):
    Array.from({length:7},(_,i)=>s.week&1<<i?days(i):'').filter(Boolean).join(' ')
  return schedule+' · '+s.duration+' min · '+hm(s.from)+' – '+(s.end===1440?'24:00':hm(s.end))+' · '+need[s.need]
}
export function editRitual(popup,update){
  const time=(id,name,first,last)=>`<label>${name}<select id="habit-${id}">${Array.from({length:1+(last-first)/15},(_,i)=>{
    const x=first+i*15
    return `<option value="${x}" ${s[id]===x?'selected':''}>${id==='duration'?x+' min':x===1440?'24:00':hm(x)}</option>`
  }).join('')}</select></label>`
  popup(place,`<form class="stack" id="custom-ritual">
    <div class="money-grid">${time('from',t('À partir de','Earliest start','A partir de'),0,1425)}
    ${time('end',t('Fin au plus tard','Latest finish','Fin como máximo'),15,1440)}</div>
    ${time('duration',t('Durée sans interruption','Uninterrupted time','Duración sin interrupción'),15,180)}
    <label>${t('Condition','Condition','Condición')}<select id="habit-need">${Object.entries(need).map(([v,name])=>`<option value="${v}" ${s.need===v?'selected':''}>${name}</option>`).join('')}</select></label>
    <div><small>${t('Jours souhaités sur place','Preferred days in local time','Días deseados en hora local')}</small>
      <div class="week-buttons">${Array.from({length:7},(_,i)=>`<button type="button" class="chip" data-habit-day="${i}" aria-label="${days(i,'long')}" aria-pressed="${!!(s.week&1<<i)}">${days(i).slice(0,2)}</button>`).join('')}</div></div>
    <small>${t('La disponibilité de tes proches se règle dans « Mon rythme ». Chaque créneau doit tenir dans une seule journée locale.',
    'Set your friends’ availability in My schedule. Each slot must fit into one local day.',
    'Ajusta la disponibilidad de los tuyos en Mi horario. Cada franja debe caber en un día local.')}</small>
    <div id="habit-error" class="negative" role="alert"></div>
    <button class="cta">${t('Essayer ce rituel','Try this ritual','Probar este ritual')}</button></form>`)
  const buttons=$$('[data-habit-day]')
  buttons.forEach(el=>el.onclick=()=>el.ariaPressed=String(el.ariaPressed!=='true'))
  $('#custom-ritual').onsubmit=e=>{
    e.preventDefault()
    const v={ritual:'custom',week:buttons.reduce((a,b,i)=>a+(b.ariaPressed==='true'?1<<i:0),0),need:$('#habit-need').value}
    for(const k of ['from','end','duration'])v[k]=+$('#habit-'+k).value
    if(!checkRhythm({...s,...v})){
      $('#habit-error').textContent=t('Choisis au moins un jour et une plage assez longue.','Select at least one day and a long enough window.','Elige al menos un día y una franja suficiente.')
      return
    }
    $('#modal').close()
    update(v)
  }
}
export function ritualView({node,day,p,home,popup,refresh,visit,compare,year}){
  const changeHabit=values=>{
    Object.assign(s,values)
    refresh()
    $('#ritual').scrollIntoView({block:'start'})
    $('#ritual [aria-pressed=true]')?.focus({preventScroll:true})
  }
  node.innerHTML=`<div class="spread wrap"><h2>${phrase}</h2><button class="text accent" id="habit-change" aria-pressed="${s.ritual==='custom'}">${icon('sliders-horizontal',16)}${change}</button></div>
    <div class="wrap">${Object.keys(rituals).map(key=>`<button class="chip" data-habit="${key}" aria-pressed="${s.ritual===key}">${labels[key]}</button>`).join('')}</div>
    <div class="habit-title"><b>${titles()}</b> <small>${ritualSpec()}</small></div>
    <div id="weave"><small role="status">${t('Calcul des jours possibles…','Finding days that work…','Buscando días posibles…')}</small></div>`
  $$('[data-habit]',node).forEach(b=>b.onclick=()=>changeHabit(rituals[b.dataset.habit]))
  $('#habit-change').onclick=()=>editRitual(popup,changeHabit)
  return ({base,away})=>{
    if(!node.isConnected)return
    const a=esc(p.name),b=esc(home.name)
    const none=t('Aucun des deux','Neither','Ninguno')
    const both=t('Les deux villes','Both cities','Ambas ciudades')
    const actual=away.days.find(x=>x.n===day)
    const next=away.days.find(x=>x.n>day&&x.ritualStart!==null)
    const hit=actual.ritualStart!==null
    const possible=hit?actual:next
    const when=d=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',day:'numeric',month:'short',weekday:'short'}).format(d.n*86400000)
    const best=t('Plus long créneau','Longest opening','Mayor franja')
    const window=hit?when(actual):!actual.requested?when(actual)+' · '+t('Jour non choisi','Day not selected','Día no elegido'):
      when(actual)+' · '+best+' '+actual.available+' min'
    const margin=t('En retirant les 15 premières et les 15 dernières minutes de jour','Excluding the first and last 15 minutes of daylight','Sin los primeros y últimos 15 minutos de luz')
    const months=Array.from({length:12},()=>[])
    away.days.forEach((v,i)=>{
      const local=v.ritualStart!==null,there=base.days[i].ritualStart!==null
      months[new Date(v.n*86400000).getUTCMonth()].push({v,other:base.days[i],key:v.requested?(local?1:0)+(there?2:0):4})
    })
    $('#weave').innerHTML=`<div class="spread wrap"><div class="habit-counts wrap">${[[a,away],[b,base]].map(([name,y])=>`<div>
      <small>${name} · ${atDate(day).slice(0,4)}</small><b>${y.total.kept} <small>/ ${y.total.requested}</small></b></div>`).join('')}</div>
      <div class="habit-next"><small>${window}</small>${possible?`<button class="text" id="jump-habit">${hit?'':when(possible)+' · '}${span(possible,p)} ${icon('arrow-up-right',17)}</button>`:''}</div></div>
      <div class="habit-year">${months.map((days,i)=>{
        const tally=k=>days.filter(d=>d.key<4&&(d.key&k)).length
        return `<button data-ritual-month="${i}" aria-label="${month(i)} · ${a} ${tally(1)} · ${b} ${tally(2)}">
          <small>${month(i)}</small><span aria-hidden="true">${days.map(({v,key},j)=>`<i ${j?'':'style="grid-column:'+(weekday(v.n)+1)+'"'} class="dot-${key}${v.n===day?' chosen':''}"></i>`).join('')}</span></button>`
      }).join('')}</div>
      <div class="wrap habit-key">${[none,a,b,both,t('Jour non choisi','Unselected day','Día sin elegir')].map((k,i)=>`<span><i class="dot-${i}"></i>${k}</span>`).join('')}</div>
      ${s.need==='light'?`<small id="sun-margin">${margin} · ${a} <b>${away.total.buffered} / ${away.total.requested}</b> · ${b} <b>${base.total.buffered} / ${base.total.requested}</b></small>`:''}
      <small>${detail} ${t('Chaque point représente une date. On cherche la première plage libre continue, sans hypothèse sur la météo ni les horaires d’un établissement.',
      'Each dot is a date. We find the first uninterrupted opening, without making assumptions about weather or opening hours.',
      'Cada punto es una fecha. Buscamos la primera franja libre continua sin suponer el tiempo ni los horarios de un centro.')}</small>
      <div class="wrap"><button class="pill" id="habit-find">${t('Où garder ce rituel ?','Where could I keep it?','¿Dónde conservarlo?')} ${icon('arrow-right',16)}</button><button class="pill" id="habit-week">${icon('calendar-days',15)}${weekTitle}</button><button class="text accent" id="habit-hours">${t('Et si je changeais mes horaires ?','What if I changed my hours?','¿Y si cambiara mi horario?')}</button></div>`
    if(possible)$('#jump-habit').onclick=()=>visit(possible)
    $('#habit-find').onclick=compare
    $('#habit-week').onclick=()=>previewWeek({day,p,home,popup,s,name:labels[s.ritual]})
    $('#habit-hours').onclick=year
    $$('[data-ritual-month]',node).forEach(el=>el.onclick=()=>{
      const rows=months[+el.dataset.ritualMonth].filter(r=>r.v.requested)
      const format=(d,c)=>d.ritualStart===null?'—':span(d,c)
      popup(titles(),`<div class="stack"><small>${ritualSpec()}</small>
       <div class="ritual-list"><div><small>${calendar}</small><b>${a}</b><b>${b}</b></div>
       ${rows.map(({v,other},i)=>`<button data-visit="${i}"><span>${when(v)}</span><b>${format(v,p)}</b><span>${format(other,home)}</span></button>`).join('')}</div>
       <small>${t('Heures locales dans chaque ville. Choisis une date pour la revivre.','Local times in each city. Pick a date to live it.','Horas locales en cada ciudad. Elige un día para vivirlo.')}</small></div>`)
      $$('[data-visit]').forEach(b=>b.onclick=()=>{$('#modal').close();visit(rows[+b.dataset.visit].v)})
    })
  }
}
