import {$,$$,t,icon,esc,dayKey,lang,db} from './catalog.js'
import {dayFrame,serial,minuteLabel,stride,atDate} from './rhythm.js'
import {withDay} from './crossings.js'
const stop=t('Je termine à','I finish at','Termino a las')
const q=t('Après le travail','After work','Después del trabajo')
const left=t('de jour après le travail','of daylight after work','de luz después del trabajo')
const question=t('Le soleil est déjà couché.','The sun has already set.','El sol ya se ha puesto.')
const title=t('Heures de jour après le travail','Daylight after work','Horas de luz después del trabajo')
const explain=t('Dans cette ville, entre la fin du travail et minuit, heure locale. Temps libre potentiel avant déduction du trajet. Durée estimée du jour sur horizon plat, même par temps couvert. Les barres indiquent les minutes de jour restantes à cette heure pour chaque date de l’année, week-ends compris.',
 'Time between finishing work and local midnight in this city, before deducting the trip home. Daylight is estimated on a flat horizon regardless of clouds. Each bar shows daylight remaining after the selected hour for one date of the year, including weekends.',
 'Tiempo entre la salida del trabajo y la medianoche local, antes de descontar el viaje de vuelta. Se calcula la luz en un horizonte plano sin tener en cuenta las nubes. Cada barra muestra los minutos de luz que quedan a la hora elegida para cada fecha del año, incluidos los fines de semana.')
const tryIt=t('Vivre cette soirée','Try this evening','Vivir esta tarde')
const count=t('jours avec au moins une heure de lumière','days with at least one hour of daylight','días con al menos una hora de luz')
const month=new Intl.DateTimeFormat(lang,{timeZone:'UTC',month:'short'})
const long=new Intl.DateTimeFormat(lang,{timeZone:'UTC',weekday:'short',day:'numeric',month:'long'})
const clock=m=>Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')
function moment(f,hour){
  const local=f.n*1440+hour
  const part=f.spans.find(s=>local>=s.start+s.bias&&local<s.end+s.bias)
  if(!part)return null
  const utc=local-part.bias
  return {utc,amount:Math.max(0,Math.min(f.last,f.sun.set)-Math.max(f.first,f.sun.rise,utc))}
}
const cache=new Map()
function yearFor(p,year){
  const key=p.id+'/'+year
  if(cache.has(key))return cache.get(key)
  const first=Date.UTC(year,0,1)/86400000
  const n=Date.UTC(year+1,0,1)/86400000-first
  const result=Array.from({length:n},(_,i)=>dayFrame(first+i,p,p))
  if(cache.size>=6)cache.delete(cache.keys().next().value)
  cache.set(key,result)
  return result
}
// Retain the same hour when following a city link within the app.
let preferredHour
export function evenings(host,p,popup,go,state){
  const live=$('#atlas-day [data-live]')
  if(!live)return
  const cities=p.zone?[p]:p.children
  const date=withDay().date||dayKey()
  const year=+date.slice(0,4)
  const day=serial(date)-Date.UTC(year,0,1)/86400000
  const days=(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000
  host.innerHTML=`<section class="sun-leave"><div class="spread">
     <h3>${q}</h3>
     <button id="leave-note" class="text" aria-label="${title}" aria-haspopup="dialog">${icon('info',18)}</button>
   </div><div class="leave-controls">
     ${cities.length===1?`<b>${esc(cities[0].name)}</b>`:`<select aria-label="${t('Ville','City','Ciudad')}" id="leave-city">${cities.map(c=>`<option value="${c.id}" ${live.dataset.live===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select>`}
     <label for="leave-time">${stop}</label><select id="leave-time">${Array.from({length:41},(_,i)=>`<option value="${i*15+720}" ${i===24?'selected':''}>${minuteLabel(i*15+720)}</option>`).join('')}</select>
   </div>
   <div id="leave-value" aria-live="polite"></div>
   <div class="dusk-ribbon"><svg aria-hidden="true" viewBox="0 0 ${days-1} 100" preserveAspectRatio="none">
     <defs><linearGradient id="last-rays" x1="0" x2="0" y1="0" y2="1">
       <stop stop-color="#fff3ba"/><stop offset="1" stop-color="#d17558"/>
     </linearGradient></defs>
     <path id="dusk-trace" stroke="url(#last-rays)" stroke-width="1.25" fill="none"/>
     <path id="dusk-hour" stroke="white" opacity=".52" stroke-width="1" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>
     <path id="dusk-date" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/>
   </svg>
   <input type="range" min="0" max="${days-1}" value="${day}" id="leave-day" aria-label="${title} · ${year}"></div>
   <div class="spread ends">${[0,3,6,9,11].map(m=>`<span>${month.format(Date.UTC(year,m,1))}</span>`).join('')}</div>
   <div class="spread wrap leave-footer"><small></small><button class="text" id="live-evening" disabled>${tryIt} ${icon('arrow-right',16)}</button></div></section>`
  const city=$('#leave-city',host),hour=$('#leave-time',host),slider=$('#leave-day',host),btn=$('#live-evening',host)
  $('#leave-note',host).onclick=()=>popup(title,`<div class="stack"><p>${explain}</p>
   <p>${t('La ligne en pointillé indique une heure de jour restante. Les barres sont redimensionnées à chaque changement d’horaire.',
   'The dotted line marks one remaining hour. The bars rescale for each work schedule.',
   'La línea discontinua marca una hora restante. Las barras cambian de escala al cambiar el horario.')}</p>
   <a class="text accent" href="https://gml.noaa.gov/grad/solcalc/solareqns.PDF" target="_blank" rel="noopener">NOAA · General Solar Position Calculations ↗</a></div>`)
  const caption=$('#city-evening')
  const labels=$$('.city-row [data-light]')
  const available=t('Lumière restante','Remaining daylight','Luz restante')
  const at=t('heure locale','local time','hora local')
  const localClock=t('de jour','daylight','de luz')
  if(city&&state.city)city.value=state.city
  if(preferredHour)hour.value=preferredHour
  let raf
  function fill(){
    if(!host.isConnected)return
    const here=city?db[city.value]:cities[0]
    state.city=here.id
    if(city){
      live.dataset.live=here.id
      $('.live-city',live).textContent=here.name
    }
    preferredHour=hour.value
    const rows=yearFor(here,year)
    const series=rows.map(f=>moment(f,+hour.value))
    const minutes=series.map(item=>item?.amount||0)
    const maximum=Math.max(70,...minutes)
    const y=v=>(98-95*v/maximum).toFixed(2)
    $('#dusk-trace',host).setAttribute('d',minutes.map((v,i)=>'M'+i+' 99V'+y(v)).join(''))
    $('#dusk-hour',host).setAttribute('d','M0 '+y(60)+'H'+(days-1))
    $('.leave-footer small',host).textContent=minutes.filter(v=>v>=60).length+' '+count+' · '+year
    const select=()=>{
      const k=+slider.value,f=rows[k],r=series[k]
      const text=r?(r.amount?`<strong>${clock(r.amount)}</strong> ${left}`:question):'—'
      const d=long.format(f.n*86400000)
      $('#dusk-date',host).setAttribute('d','M'+k+' 0V100')
      $('#leave-value',host).innerHTML=`<time datetime="${atDate(f.n)}">${d}</time><div>${text}</div>`
      slider.setAttribute('aria-valuetext',d+' · '+(r?clock(r.amount):'—'))
      if(caption){
        caption.textContent=available+' · '+d+' · '+minuteLabel(+hour.value)+' '+at
        for(const label of labels){
          const q=db[label.dataset.light]
          const light=q===here?r:moment(dayFrame(f.n,q,q),+hour.value)
          label.textContent=light?'≈ '+clock(light.amount):'—'
          label.setAttribute('aria-label',label.textContent+' '+localClock)
          label.parentElement.classList.toggle('active-evening',q===here)
        }
      }
      btn.disabled=!r
      btn.onclick=()=>go('day',here.id,false,{date:atDate(f.n),at:Math.round((r.utc-f.first)/stride)})
    }
    slider.oninput=select
    select()
  }
  hour.onchange=fill
  if(city)city.onchange=()=>{
    fill()
    $('.landing')?.dispatchEvent(new CustomEvent('atlas-city',{detail:city.value}))
  }
  const observer=new IntersectionObserver(entries=>{
    if(!entries.some(e=>e.isIntersecting))return
    observer.disconnect()
    raf=requestAnimationFrame(fill)
  },{rootMargin:'120px'})
  observer.observe(host)
  const dial=$('#year-cursor')
  const sync=()=>{
    slider.value=dial.value
    slider.oninput?.()
  }
  dial.addEventListener('change',sync)
  slider.onchange=()=>{
    dial.value=slider.value
    dial.dispatchEvent(new Event('change'))
  }
  return ()=>{observer.disconnect();cancelAnimationFrame(raf);dial.removeEventListener('change',sync)}
}
