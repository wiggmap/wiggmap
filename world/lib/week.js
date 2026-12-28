import {$,t,lang,esc,icon} from './catalog.js'
import {dayFrame,measure,minuteLabel as hm,localMinute} from './rhythm.js'

// RFC 5545 lines are folded by octet count without splitting a UTF-8 character.
const encoder=new TextEncoder()
function fold(text){
  let bytes=0,out=''
  for(const char of text){
    const len=encoder.encode(char).length
    if(bytes+len>75){out+='\r\n ';bytes=1}
    bytes+=len
    out+=char
  }
  return out
}
const escapeText=text=>text.replace(/([\\,;])/g,'\\$1').replace(/\r\n?|\n/g,'\\n')
const utc=minutes=>new Date(minutes*60000).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
const instant=(n,city)=>hm(localMinute(n,city.zone))
export const weekTitle=t('Une semaine d’essai','A trial week','Una semana de prueba')
const format=n=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',weekday:'short',day:'numeric',month:'short'}).format(n*86400000)

function exportWeek(rows,city,name,s){
  const stamp=utc(Date.now()/60000)
  const title='WiggLife · '+city.name+' · '+name
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//WiggMap//WiggLife//EN','CALSCALE:GREGORIAN']
  for(const {ritualStart:start} of rows){
    const end=start+s.duration
    const description=weekTitle+' · '+city.zone+' · '+instant(start,city)+' – '+instant(end,city)
    lines.push('BEGIN:VEVENT','UID:day-'+city.id+'-'+start+'-'+s.duration+'-'+s.ritual+'@wiggmap.com',
      'DTSTAMP:'+stamp,'DTSTART:'+utc(start),'DTEND:'+utc(end),'CLASS:PRIVATE','TRANSP:TRANSPARENT',
      'SUMMARY:'+escapeText(title),'DESCRIPTION:'+escapeText(description),'END:VEVENT')
  }
  lines.push('END:VCALENDAR','')
  const file=URL.createObjectURL(new Blob([lines.map(fold).join('\r\n')],{type:'text/calendar;charset=utf-8'}))
  const link=document.createElement('a')
  link.download='WiggLife-'+city.id+'.ics'
  link.href=file;link.click()
  setTimeout(()=>URL.revokeObjectURL(file),5000)
}

export function previewWeek({day,p,home,popup,s,name}){
  const cities=[p,home]
  const schedules=cities.map(city=>Array.from({length:7},(_,i)=>
    measure(dayFrame(day+i,city,home),city===p?s:{...s,commute:s.homeRide})))
  const preview=t('La même semaine dans les deux villes. Chaque colonne montre le premier créneau qui respecte ton rituel en heure locale.',
    'The same week in both cities. Each column shows the first local time slot that fits your ritual.',
    'La misma semana en las dos ciudades. Cada columna muestra la primera franja que encaja con tu ritual en hora local.')
  const download=t('Télécharger','Download','Descargar')
  const fileNote=t('Le fichier contient les créneaux de la ville choisie, aux instants exacts. Ton agenda peut les afficher dans un autre fuseau. Le fichier inclut le nom du rituel, les horaires et la ville. Garde-le privé. Aucune invitation envoyée.',
    'The file includes the selected city’s time slots as exact instants. Your calendar may show them in another time zone. Keep this file private. It contains the ritual name, times and city. No invitations are sent.',
    'El archivo contiene los instantes exactos en la ciudad elegida. Tu calendario puede mostrarlos en otro huso horario. Incluye el nombre del ritual, las horas y la ciudad. Guárdalo en privado. No se envían invitaciones.')
  const range=(row,c)=>row.ritualStart===null?'—':instant(row.ritualStart,c)+' – '+instant(row.ritualStart+s.duration,c)
  const count=x=>x===1?t('créneau','time slot','franja'):t('créneaux','time slots','franjas')
  const absent=t('Aucun créneau à exporter cette semaine','No available slots to export this week','No hay franjas para exportar esta semana')
  popup(weekTitle,`<div class="stack week-overview">
    <h3>${esc(name)} · ${s.duration} min</h3><small>${preview}</small>
    <table class="week-table"><thead><tr><th scope="col">${new Date(day*86400000).getUTCFullYear()}</th>
    ${cities.map(c=>`<th scope="col">${esc(c.name)}</th>`).join('')}</tr></thead><tbody>
    ${schedules[0].map((row,i)=>`<tr><th scope="row">${format(row.n)}</th>
      ${cities.map((city,j)=>`<td>${range(schedules[j][i],city)}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <small>${fileNote}</small>
    <div id="week-options" class="stack"></div></div>`)
  const options=$('#week-options')
  for(const [j,city] of cities.entries()){
    const valid=schedules[j].filter(r=>r.ritualStart!==null)
    if(!valid.length){
      options.insertAdjacentHTML('beforeend',`<small>${esc(city.name)} · ${absent}</small>`)
      continue
    }
    const b=document.createElement('button')
    b.className=j===0?'cta':'pill'
    b.dataset.weekCity=city.id
    b.innerHTML=`${icon('calendar-days',16)}${download} · ${esc(city.name)} · ${valid.length} ${count(valid.length)} (.ics)`
    b.onclick=()=>exportWeek(valid,city,name,s)
    options.append(b)
  }
}
