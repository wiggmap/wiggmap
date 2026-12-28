// An invitation never stores a name or an account. A civil date and elapsed
// five-minute slots anchor both clocks to the same instant, also on DST days.
import {$,$$,t,lang,esc,icon,names as n,fmt,cities,db,fetchJSON} from './catalog.js'
import {distance} from './planet.js'
import {painter} from './panorama.js'
import {makeInvitation} from './invitation.js'
import {dayFrame,minuteLabel,localMinute,stride,serial,safeDate,atDate} from './rhythm.js'

const title=t('Et si on marchait','Shall we walk','¿Y si caminamos')
const together=t('ensemble ?','together?','juntos?')
const why=t('Un appel en plein jour, chacun dans sa ville. Glisse le curseur pour trouver votre moment.','A phone call on a daylight walk, each in your own city. Move the slider to find your moment.','Una llamada mientras camináis de día, cada uno en su ciudad. Mueve el control para encontrar vuestro momento.')
const swap=t('Changer de ville','Choose a different city','Cambiar de ciudad')
const forDay=t('Jour dans la première ville','Date in the first city','Día en la primera ciudad')
const call=t('Heure de la balade','Time of your walk','Hora del paseo')
const togetherNow=t('Marcher à deux','Walk together','Caminar juntos')
const choose=t('Choisir cet instant','Pick this time','Elegir esta hora')
const invite=t('Copier l’invitation','Copy invitation','Copiar invitación')
const diary=t('Ajouter au calendrier','Add to calendar','Añadir al calendario')
const look=t('Prochain week-end avec 30 min de jour','Next weekend with 30 minutes of daylight','Próximo fin de semana con 30 min de luz')
const empty=t('Aucun week-end trouvé sur un an','No weekend found in a year','Ningún fin de semana en un año')
const stamp=date=>date.toISOString().replace(/[:\-]|\.\d{3}/g,'')
// All-daylight walk invitations are UTC, without guests, venue or alarm.
function saveWalk(time,a,b){
  const start=stamp(new Date(time*60000))
  const title=(t('Balade','Walk','Paseo')+' · '+a.name+' ↔ '+b.name).replace(/[\\,;]/g,'\\$&')
  const rows=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//WiggMap//Walk//EN',
    'BEGIN:VEVENT','UID:'+start+'-'+a.id+'-'+b.id+'@wiggmap.com','DTSTAMP:'+stamp(new Date()),
    'DTSTART:'+start,'DTEND:'+stamp(new Date((time+30)*60000)),'CLASS:PRIVATE','SUMMARY:'+title,
    'END:VEVENT','END:VCALENDAR','']
  const blob=new Blob([rows.join('\r\n')],{type:'text/calendar;charset=utf-8'})
  const link=document.createElement('a')
  link.download='WiggMap-'+start.slice(0,8)+'.ics'
  link.href=URL.createObjectURL(blob)
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}
const enter=t('Vivre la journée','Live this day','Vivir el día')
const including=t('En commun, de jour','Shared daylight','Luz del día en común')
const outside=t('Pas de créneau commun','No shared window','Sin horario común')
const label=t('Une balade de 30 min','A 30-minute walk','Un paseo de 30 minutos')
const explanation=t('De 8 h à 22 h dans les deux villes, entre le lever et le coucher estimés du soleil. Calcul par pas de 5 minutes à partir du premier jour affiché. Les reliefs viennent du terrain local. Le ciel et les bâtiments sont illustrés. Ni météo ni disponibilités personnelles ne sont prises en compte.',
 'Between 08:00 and 22:00 in both cities, from estimated sunrise to sunset. Five-minute intervals for the date in the first city. Terrain follows local elevation. The sky and buildings are illustrations. Weather and personal availability are excluded.',
 'Entre las 8 y las 22 h en ambas ciudades, desde la salida hasta la puesta estimada del sol. Intervalos de cinco minutos en la fecha de la primera ciudad. Relieve local, cielo y edificios ilustrados. No tiene en cuenta el tiempo ni la disponibilidad personal.')
const dateName=new Intl.DateTimeFormat(lang,{timeZone:'UTC',weekday:'short',day:'numeric',month:'short'})
const dateAt=(time,p)=>Math.floor(localMinute(time,p.zone)/1440)
const span=m=>Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')
const band=(x,w,size)=>`left:${100*x/size}%;width:${100*w/size}%`
export function windows(first,other){
  const count=(first.last-first.first)/stride,parts=[],days=new Map()
  // UTC interval must fit entirely inside civil business and daylight bounds.
  let run
  const suitable=(f,time,local)=>local>=480&&local+stride<=1320&&time>=f.sun.rise&&time+stride<=f.sun.set
  for(let k=0;k<count;k++){
    const time=first.first+k*stride
    const s=first.spans.find(x=>time>=x.start&&time<x.end)
    const day=Math.floor((time+s.there)/1440)
    if(!days.has(day))days.set(day,other(day))
    if(suitable(first,time,(time+s.bias)%1440)&&suitable(days.get(day),time,(time+s.there)%1440)){
      if(!run){run={k,size:0};parts.push(run)}
      run.size++
    }else run=null
  }
  return {count,parts,days}
}

export function evening({bottom,go,popup,search,share,scene}){
  const query=new URLSearchParams(location.hash.split('?')[1])
  const pick=key=>cities.find(c=>c.id===query.get(key))
  const base=db[t('paris','new-york','madrid')]
  const away=p=>p.zone?p:db.montreal
  let a=pick('a')||base,b=pick('b')||away(scene)
  if(a===b)a=db[a.id==='paris'?'montreal':'paris']
  let linked=!!pick('b'),date=safeDate(query.get('date'))?serial(query.get('date')):dateAt(Math.floor(Date.now()/60000),a)
  let first,slots,idx,raf,dead=false,generation=0,started=false
  const renderers=[],locations=[],profiles=[]
  bottom.innerHTML=`<section class="double-light" aria-labelledby="hour-title">
    <div class="walk-head"><div><div class="eyebrow">WiggLife <span> / </span> <span id="space-apart"></span></div>
      <h2 id="hour-title">${title} <em>${together}</em></h2></div><p>${why}</p></div>
    <div class="walk-windows">${[0,1].map(i=>`<div class="walk-view"><canvas aria-hidden="true"></canvas>
      <div><button data-window="${i}"></button><time></time></div></div>`).join('')}</div>
    <div class="walk-clock">
      <input id="walk-date" aria-label="${forDay}" type="date" min="2020-01-01" max="2039-12-31">
      <div class="walk-track"><div></div><input id="walk-time" type="range" min="0" aria-label="${call}"></div>
      <button class="pill" id="walk-share">${icon('share-2',17)}${invite}</button>
    </div>
    <div class="walk-foot"><div class="walk-tip"><button class="round" id="walk-help" aria-label="${n.source}">${icon('info',19)}</button>
       <div><span id="walk-total"></span><button id="walk-pick"></button></div></div>
      <button class="text" id="walk-day"></button></div>
    <div class="walk-actions"><button class="text" id="walk-print" disabled>${icon('mail',17)}${t('Créer la carte postale','Make a postcard','Crear una postal')}</button>
      <button class="text" id="walk-weekend">${icon('search',16)}${look}</button>
      <button class="text" id="walk-ics" hidden>${icon('calendar-days',17)}${diary} · 30 min</button>
      <span role="status" id="walk-status"></span></div></section>`
  const range=$('#walk-time'),calendar=$('#walk-date'),jump=$('#walk-pick')
  const views=$$('.walk-view',bottom),weekend=$('#walk-weekend'),ics=$('#walk-ics'),status=$('#walk-status')
  const instant=()=>first.first+idx*stride
  const otherFrame=()=>slots.days.get(dateAt(instant(),b))
  const clock=(c,k)=>minuteLabel(localMinute(first.first+k*stride,c.zone))
  function draw(){
    if(dead)return
    renderers[0]?.(first,instant())
    renderers[1]?.(otherFrame(),instant())
  }
  function queue(){cancelAnimationFrame(raf);raf=requestAnimationFrame(draw)}
  function show(k){
    idx=Math.min(slots.count-1,Math.max(k,0))
    range.value=idx
    const spoken=[a,b].map((c,i)=>{
      const time=$('time',views[i])
      const day=dateAt(instant(),c)
      const hour=clock(c,idx)
      const dateText=dateName.format(day*86400000)
      time.dateTime=new Date(instant()*60000).toISOString()
      time.innerHTML=`<small>${dateText}</small>${hour}`
      return c.name+' '+dateText+' '+hour
    })
    range.setAttribute('aria-valuetext',spoken.join(' / '))
    ics.hidden=!slots.parts.some(p=>idx>=p.k&&idx+30/stride<=p.k+p.size)
    queue()
  }
  function calculate(prefer){
    generation++
    status.textContent=''
    weekend.disabled=false
    calendar.value=atDate(date)
    first=dayFrame(date,a,b)
    slots=windows(first,d=>dayFrame(d,b,a))
    range.max=slots.count-1
    const {parts,count}=slots
    const best=parts.reduce((best,p)=>p.size>best.size?p:best,{size:0})
    const amount=parts.reduce((s,p)=>s+p.size*stride,0)
    const start=best.k
    $('#walk-total').textContent=amount?span(amount)+' · '+including:outside
    jump.hidden=!amount
    if(amount){
      const dur=best.size*stride>=30?label:choose
      jump.innerHTML=`${dur} &nbsp; ${clock(a,start)} / ${clock(b,start)} ${icon('arrow-up-right',15)}`
      jump.onclick=()=>{show(start);range.focus({preventScroll:true})}
    }
    $('.walk-track div').innerHTML=parts.map(p=>`<i style="${band(p.k,p.size,count)}"></i>`).join('')
    const endOfDay=first.spans.find(s=>s.start+s.bias<=1440*date+1080&&s.end+s.bias>1440*date+1080)
    show(prefer??start??(endOfDay?(1440*date+1080-endOfDay.bias-first.first)/stride:Math.round(count/2)))
  }
  function load(prefer){
    $('#space-apart').textContent=fmt(distance(a,b))+' km'
    $('#walk-day').innerHTML=`${enter} · ${esc(b.name)} ${icon('arrow-right',18)}`
    views.forEach((v,i)=>{
      const c=i?b:a
      const btn=$('button',v)
      btn.innerHTML=esc(c.name)+icon('chevron-down',17)
      btn.setAttribute('aria-label',swap+' · '+c.name)
      btn.onclick=()=>search(p=>{
        linked=true
        if(i)b=p;else a=p
        load()
      },{title:swap,pool:cities.filter(p=>p!==(i?a:b))})
      if(!started||locations[i]===c)return
      locations[i]=c
      renderers[i]=null
      $('#walk-print').disabled=true
      const canvas=$('canvas',v)
      canvas.style.opacity='0'
      fetchJSON('./ridges/'+c.id+'.json').catch(()=>null).then(lines=>{
        if(dead||locations[i]!==c)return
        profiles[i]=lines
        renderers[i]=painter(canvas,c,lines)
        $('#walk-print').disabled=!(renderers[0]&&renderers[1])
        draw()
        canvas.style.opacity='1'
      })
    })
    calculate(prefer)
  }
  range.oninput=()=>show(+range.value)
  ics.onclick=()=>saveWalk(instant(),a,b)
  weekend.onclick=async()=>{
    const request=++generation
    status.textContent='…'
    weekend.disabled=true
    const now=Date.now()/60000
    // Both calendars must say Saturday or Sunday. Skip elapsed minutes.
    const begin=Math.max(date+1,dateAt(Math.floor(now),a))
    for(let d=begin;d<begin+366&&safeDate(atDate(d));d++){
      if((d+3)%7<5)continue
      await new Promise(resolve=>setTimeout(resolve,0))
      if(request!==generation||dead)return
      const f=dayFrame(d,a,b)
      const {parts}=windows(f,x=>dayFrame(x,b,a))
      for(const {k,size} of parts){
        const start=Math.max(k,Math.ceil((now-f.first)/stride))
        if(start+30/stride>k+size)continue
        if((dateAt(f.first+start*stride,b)+3)%7<5)continue
        date=d;calculate(start)
        status.textContent=range.getAttribute('aria-valuetext')
        return
      }
    }
    status.textContent=safeDate(atDate(begin+365))?empty:t('Aucun créneau avant 2040','No window before 2040','Sin horario antes de 2040')
    weekend.disabled=false
  }
  calendar.onchange=()=>{
    if(safeDate(calendar.value)){date=serial(calendar.value);calculate()}
    else calendar.value=atDate(date)
  }
  function invitationURL(){
    const url=new URL(location.pathname,location.origin)
    url.search=new URLSearchParams({lang})
    url.hash='evening?'+new URLSearchParams({a:a.id,b:b.id,date:atDate(date),at:idx})
    return url.href
  }
  $('#walk-share').onclick=()=>share(invitationURL())
  $('#walk-print').onclick=()=>makeInvitation({pair:[a,b],frames:[first,otherFrame()],when:instant(),profiles:profiles.slice(),url:invitationURL(),popup,share})
  $('#walk-help').onclick=()=>popup(togetherNow,`<div class="stack"><p>${explanation}</p><p>NOAA · IANA · Mapzen Terrarium</p><button class="pill" data-action="about">${n.source}</button></div>`)
  $('#walk-day').onclick=()=>{
    const frame=otherFrame()
    go('day',b.id,false,{to:a.id,date:atDate(frame.n),at:(instant()-frame.first)/stride})
  }
  load(/^\d{1,3}$/.test(query.get('at'))?+query.get('at'):undefined)
  const observer=new ResizeObserver(queue)
  observer.observe(views[0])
  const close=()=>{dead=true;observer.disconnect();cancelAnimationFrame(raf)}
  close.start=()=>{
    if(dead||started)return
    started=true
    load(idx)
    bottom.dataset.status='ready'
  }
  close.updateScene=p=>{
    if(linked||!p.zone||a===p)return
    b=p
    load()
  }
  return close
}
