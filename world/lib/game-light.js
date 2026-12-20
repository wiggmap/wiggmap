// One sun. The same civil dates, 5-minute slots and daylight rules as WiggLife.
// A game is only offered when the pair has a verified half-hour window.
import {$,$$,cities,esc,fetchJSON,fmt,icon,lang,names as n,seed,t} from './catalog.js'
import {distance} from './planet.js'
import {painter} from './panorama.js'
import {windows} from './evening.js'
import {atDate,dayFrame,elevation,localMinute,minuteLabel,serial,stride} from './rhythm.js'

const minutes=30
const clock=(time,p)=>minuteLabel(localMinute(time,p.zone))
const dateName=new Intl.DateTimeFormat(lang,{timeZone:'UTC',day:'numeric',month:'short'})
const label=n=>dateName.format(n*86400000)
const timeIn=t('Heure à ','Local time in ','Hora en ')
const more=t('Autre duo','Another pair','Otro dúo')
const clue=t('Un indice','Get a hint','Una pista')
const trial=t('Glisse le soleil pour changer l’heure.','Slide the sun to change the time.','Desliza el sol para cambiar la hora.')
const earlier=t('Plus tôt, vers la gauche.','Earlier, to the left.','Más temprano, hacia la izquierda.')
const later=t('Plus tard, vers la droite.','Later, to the right.','Más tarde, hacia la derecha.')
const starts=t('Départs possibles','Possible start times','Posibles salidas')
const success=t('Il fait jour dans les deux villes !','Both cities are in daylight!','¡Hay luz de día en ambas ciudades!')
const details=t('Trouve 30 min de jour en commun, entre 8 h et 22 h dans les deux villes.',
 'Find 30 minutes of shared daylight between 8 am and 10 pm in both cities.',
 'Encuentra 30 min de luz diurna entre las 8 y las 22 h en ambas ciudades.')
const why=t('Le jour est estimé entre le lever et le coucher du soleil, sur un horizon plat. La balade doit tenir entièrement dans cet intervalle et entre 8 h et 22 h des deux côtés. Le curseur avance de cinq minutes réelles, même au changement d’heure. La date de départ est celle de la première ville.',
 'Daylight is estimated from sunrise to sunset on a level horizon. The entire walk must fit within daylight and between 8 am and 10 pm on both sides. Each step lasts five elapsed minutes, even across a clock change. The starting date belongs to the first city.',
 'Se estima la luz diurna entre la salida y la puesta del sol sobre un horizonte plano. Todo el paseo debe transcurrir de día y entre las 8 y las 22 h en ambos lugares. Cada paso equivale a cinco minutos reales, incluso durante un cambio de hora. La fecha es la de la primera ciudad.')
const editionNote=t('Le défi se joue deux jours après la date de l’édition UTC, pour laisser le temps de préparer la balade.',
 'The walk is set two days after the UTC edition date, leaving time to make plans.',
 'El paseo se sitúa dos días después de la fecha de edición UTC para poder organizarlo.')
const disclaimer=t('Ciel et bâtiments illustrés. Relief stylisé d’après Mapzen Terrarium. Distance à vol d’oiseau entre repères. Les calculs ignorent les nuages, les obstacles et les disponibilités de chacun.',
 'Illustrated skies and buildings. Stylised terrain from Mapzen Terrarium. Great-circle distance between atlas points. Clouds, obstructions and personal availability are excluded.',
 'Cielo y edificios ilustrados. Relieve estilizado según Mapzen Terrarium. Distancia en línea recta entre puntos del atlas. Se omiten las nubes, los obstáculos y la disponibilidad personal.')

// Human feedback for one half of the diptych. Use every step of the outing
// instead of checking only its endpoints across a timezone transition.
function status(c,frame,time){
  if(time<frame.sun.rise||time>=frame.sun.set)return ['moon',t('Nuit','Night','Noche')]
  for(let offset=0;offset<minutes;offset+=stride){
    const wall=localMinute(time+offset,c.zone)%1440
    if(wall<480)return ['sunrise',t('Avant 8 h','Before 8 am','Antes de las 8')]
    if(wall+stride>1320)return ['moon',t('Trop tard','Too late','Muy tarde')]
  }
  if(time+minutes>frame.sun.set)return ['sunset',t('Moins de 30 min','Under 30 min','Menos de 30 min')]
  return ['check',t('Jour · 30 min','Day · 30 min','Día · 30 min')]
}
const rank=(key,pool)=>{
  const ranks=new Map(pool.map(p=>[p,seed(p.id+'/'+key)]))
  return pool.slice().sort((a,b)=>ranks.get(a)-ranks.get(b)||(a.id<b.id?-1:a.id>b.id?1:0))
}

export function skyMission(key){
  // Let today's invitation land in the future even near the date line.
  const day=Math.min(serial('2039-12-31'),serial(key.slice(0,10))+2)
  const pool=cities.filter(p=>p.zone&&p.lead)
  const order=rank(key+'/destination',pool)
  let fallback
  for(const a of rank(key+'/home',pool)){
    for(const b of order){
      if(a.parent===b.parent||distance(a,b)<3800)continue
      const first=dayFrame(day,a,b)
      const slots=windows(first,d=>dayFrame(d,b,a))
      const part=slots.parts.find(p=>p.size*stride>=60)
      if(!part||(fallback&&part.size*stride>210))continue
      const instant=idx=>first.first+idx*stride
      // Reuse WiggLife's already calculated offset intervals. Reformatting
      // hundreds of candidate instants through Intl here would delay first play.
      const frames=idx=>{
        const time=instant(idx)
        const span=first.spans.find(s=>time>=s.start&&time<s.end)
        return [first,slots.days.get(Math.floor((time+span.there)/1440))]
      }
      const win=idx=>slots.parts.some(({k,size})=>idx>=k&&idx+minutes/stride<=k+size)
      // Begin with one bright sky and one dark sky. Prefer a position
      // close to dusk or dawn so a small gesture changes the landscape.
      let start,penalty=Infinity
      for(let idx=0;idx<slots.count;idx+=3){
        const time=instant(idx)
        const [low,high]=frames(idx).map(f=>elevation(f.sun,time)).sort((x,y)=>x-y)
        if(low>-5||high<3||win(idx))continue
        const score=Math.abs(low+10)+Math.max(0,12-high)+Math.abs(idx-part.k)/90
        if(score<penalty){start=idx;penalty=score}
      }
      if(start===undefined)continue
      const mission={pair:[a,b],slots,day,instant,frames,win,start}
      if(part.size*stride<=210)return mission
      fallback??=mission
    }
    if(fallback)return fallback
  }
  throw Error('No matching daylight windows')
}

function walkURL(m,idx){
  const [a,b]=m.pair
  const url=new URL(location.pathname,location.origin)
  url.search=new URLSearchParams({lang})
  if(new URLSearchParams(location.search).has('lite'))url.searchParams.set('lite','')
  url.hash='evening?'+new URLSearchParams({a:a.id,b:b.id,date:atDate(m.day),at:idx})
  return url.href
}

export function sunGame({el,game,api,award,book,restore,save,next,playAction}){
  const m=skyMission(game.key)
  const {pair,day,slots,instant,frames,win}=m
  const [a,b]=pair
  const max=slots.count-1
  const ticks=[0,.25,.5,.75,1].map(s=>clock(instant(Math.min(max,Math.round(slots.count*s))),a))
  const nav=t('Préparer la balade','Plan this walk','Preparar el paseo')
  const back=t('Reculer de 15 minutes','Back 15 minutes','Retroceder 15 minutos')
  const forward=t('Avancer de 15 minutes','Forward 15 minutes','Avanzar 15 minutos')
  el.innerHTML=`<section class="sun-game">
    <div class="quiz-sequence"><span>${game.official?n.day:n.game} · ${fmt(distance(a,b))} km</span>${playAction}</div>
    <h1>${t('Deux villes.','Two cities.','Dos ciudades.')} <em>${t('Un seul soleil.','One sun.','Un solo sol.')}</em></h1>
    <p id="sky-goal">${details}</p>
    <div class="sky-pair">${pair.map(p=>`<div class="sky-view" data-guide="${p.id}">
      <canvas aria-hidden="true"></canvas>
      <span class="sky-condition"></span><div class="sky-place">
        <b>${esc(p.name)}</b><time></time></div>
      </div>`).join('')}
      <span class="sky-join" aria-hidden="true">${icon('sun',28)}</span>
    </div>
    <div class="sky-console">
      <button class="round" id="sky-prev" aria-label="${back}">${icon('minus',18)}</button>
      <div class="sky-dial">
        <div class="sky-rail" aria-hidden="true"><div class="sky-beam"></div><i class="sky-knob">${icon('sun',23)}</i></div>
        <input id="sky-time" type="range" min="0" max="${max}" step="1" aria-label="${esc(timeIn+a.name)}" aria-describedby="sky-goal">
        <div class="sky-ticks" aria-hidden="true">${ticks.map((v,i)=>`<span>${i===0?esc(a.name)+' · ':''}${v}</span>`).join('')}</div>
      </div>
      <button class="round" id="sky-next" aria-label="${forward}">${icon('plus',18)}</button>
    </div>
    <div class="sky-actions">
      <button id="sky-hint" class="pill" aria-pressed="false">${icon('eye',17)} ${clue}</button>
      <div class="sky-feedback">
        <div><div id="sky-message" role="status"></div><small id="sky-starts" hidden></small><small id="sky-earned" aria-live="polite" hidden></small></div>
        <a id="sky-walk" class="cta" hidden>${nav} ${icon('arrow-up-right',19)}</a>
      </div>
      <button class="text" id="sky-source">${icon('info',16)}${n.source}</button>
    </div>
  </section>`
  const range=$('#sky-time'),walk=$('#sky-walk'),hint=$('#sky-hint'),msg=$('#sky-message')
  const panels=$$('.sky-view',el),root=$('.sun-game',el)
  const painters=[]
  let raf,idx,lastMessage
  function paint(){
    if(!el.isConnected)return
    const f=frames(idx)
    painters.forEach((render,i)=>render(f[i],instant(idx)))
  }
  function frame(){cancelAnimationFrame(raf);raf=requestAnimationFrame(paint)}
  const observer=new ResizeObserver(()=>{
    if(!el.isConnected){observer.disconnect();cancelAnimationFrame(raf);return}
    frame()
  })
  observer.observe(panels[0])
  panels.forEach(async(panel,i)=>{
    const data=await fetchJSON('./ridges/'+pair[i].id+'.json').catch(()=>null)
    if(!panel.isConnected)return
    painters[i]=painter($('canvas',panel),pair[i],data)
    panel.dataset.ready='true'
    frame()
  })
  // Reveal the playable interval, precisely aligned to the native thumb.
  const available=slots.parts.filter(p=>p.size*stride>=minutes)
  const intervals=available.map(({k,size})=>[k,k+size-minutes/stride])
  const hints=starts+' · '+a.name+' · '+intervals.map(r=>r.map(i=>clock(instant(i),a)).join(' – ')).join(' / ')
  $('.sky-beam').innerHTML=available.map(({k,size})=>
    `<i style="left:${100*k/max}%;width:${100*(size-minutes/stride)/max}%"></i>`).join('')
  function show(k){
    idx=Math.max(0,Math.min(max,k))
    range.value=idx
    const solved=win(idx)
    const time=instant(idx),f=frames(idx)
    root.style.setProperty('--arc',100*idx/max+'%')
    root.classList.toggle('sky-clear',solved)
    $('#sky-prev').disabled=idx===0
    $('#sky-next').disabled=idx===max
    const spoken=panels.map((panel,i)=>{
      const p=pair[i],face=$('time',panel),state=$('.sky-condition',panel)
      const [symbol,text]=status(p,f[i],time)
      const local=clock(time,p)
      const date=label(f[i].n)
      face.dateTime=new Date(time*60000).toISOString()
      face.innerHTML=`<small>${esc(date)}</small>${local}`
      if(state.dataset.condition!==symbol||state.textContent!==text){
        state.dataset.condition=symbol
        state.innerHTML=icon(symbol,16)+esc(text)
      }
      return p.name+' '+date+' '+local+' · '+text
    })
    range.setAttribute('aria-valuetext',spoken.join(' / '))
    const useHint=hint.getAttribute('aria-pressed')==='true'
    const direction=intervals.some(([from])=>idx<from)?later:earlier
    const text=solved?success:useHint?direction:trial
    if(text!==lastMessage){lastMessage=text;msg.textContent=text}
    const times=$('#sky-starts')
    times.hidden=!useHint||solved
    times.textContent=hints
    if(!solved)$('#sky-earned').hidden=true
    walk.hidden=!solved
    if(solved)walk.href=walkURL(m,idx)
    else walk.removeAttribute('href')
    frame()
  }
  function commit(){
    if(win(idx)){
      const fresh=pair.filter(p=>award(p))
      $('#game-book').innerHTML=book()
      if(fresh.length){
        const note=$('#sky-earned')
        note.textContent=n.passport+' · +'+fresh.length
        note.hidden=false
      }
    }
    save({idx,a:a.id,b:b.id})
  }
  function move(delta){show(idx+delta);commit()}
  range.oninput=()=>show(+range.value)
  range.onchange=commit
  $('#sky-prev').onclick=()=>move(-15/stride)
  $('#sky-next').onclick=()=>move(15/stride)
  hint.onclick=()=>{
    const active=hint.getAttribute('aria-pressed')!=='true'
    hint.setAttribute('aria-pressed',String(active))
    root.classList.toggle('sky-help',active)
    show(idx)
  }
  $('#sky-source').onclick=()=>api.popup(n.source,`<div class="stack"><p>${why}</p>
    <p>${atDate(day)===atDate(serial(game.key.slice(0,10))+2)?editionNote+' ':''}${disclaimer}</p><p>${pair.map(p=>esc(p.name)+' · '+esc(p.zone)).join('<br>')}</p>
    <a target="_blank" rel="noopener" class="accent" href="https://gml.noaa.gov/grad/solcalc/solareqns.PDF">NOAA · General Solar Position Calculations ↗</a>
    <a target="_blank" rel="noopener" class="accent" href="https://www.iana.org/time-zones">IANA · Time Zones ↗</a>
    <a target="_blank" rel="noopener" class="accent" href="./data/terrain-credits.txt">Mapzen Terrarium ↗</a></div>`)
  $('#practice').innerHTML=icon('shuffle',16)+more
  $('#practice').onclick=next
  show(restore?.a===a.id&&restore.b===b.id&&Number.isInteger(restore.idx)?restore.idx:m.start)
}
