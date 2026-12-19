import {$,$$,lang,t,icon,names as n,esc,button,fmt,db,cities,photo,fetchJSON,parent,dayKey} from './catalog.js'
import {dayFrame,measure,defaults,safeDate,serial,atDate,weekday,minuteLabel as hm,localMinute,stride} from './rhythm.js'
import {rhythm as s,memory,checkRhythm,saveDay} from './diary.js'
import {painter} from './panorama.js'
import {dayClimate,homeChoice,postcard} from './day-extras.js'
import {ritualView,ritualSpec,ritualName} from './ritual.js'

const when=t('Date locale','Local date','Fecha local')
const change=t('Changer de ville','Change city','Cambiar ciudad')
const style=t('Mon rythme','My schedule','Mi horario')
const awake=t('Réveil','Wake up','Despertar')
const stop=t('Coucher','Bedtime','Acostarse')
const duty=t('Travail','Work','Trabajo')
const ride=t('Trajet','Commute','Trayecto')
const sleep=t('Sommeil','Sleep','Sueño')
const free=t('Temps libre','Free time','Tiempo libre')
const talk=t('Appel possible','Time to call','Tiempo para llamar')
const light=t('Temps libre de jour','Free time in daylight','Tiempo libre con luz')
const rise=t('Lever du soleil','Sunrise','Amanecer')
const set=t('Coucher du soleil','Sunset','Puesta del sol')
const chooseHome=t('Ville de départ','Home city','Ciudad de origen')
const journal=t('Garder ma journée','Save my day','Guardar mi día')
const yearWord=t('Sur un an','My year','Mi año')
const weather=t('Le climat','Climate','El clima')
const cityChoice=t('Où vivre ?','Where to live?','¿Dónde vivir?')
const compareRent=t('Mon logement','Housing','Vivienda')
const play=t('Voir défiler la journée','Play this day','Reproducir el día')
const end=t('Mettre en pause','Pause','Pausar')
const adjust=t('Modifier mes horaires','Edit schedule','Cambiar mi horario')
const calendar=t('Jours travaillés','Workdays','Días laborables')
const next=t('Jour suivant','Next day','Día siguiente')
const earlier=t('Jour précédent','Previous day','Día anterior')
const placeholder=t('Calcul en cours…','Calculating…','Calculando…')
const startWork=t('Début du travail','Work starts','Inicio de la jornada')
const windows=t('Disponibilité des proches','Friends and family available','Disponibilidad de los míos')
const here=t('Heure locale','Local time','Hora local')
const tripTime=t('Trajet aller','One-way commute','Viaje de ida')
const scenario=t('Ma semaine type · horaires modifiables','My typical week · editable times','Mi semana tipo · horario editable')
const method=t('Soleil estimé sur horizon plat d’après les équations NOAA, à quelques minutes près. La frise suit le temps écoulé par pas de cinq minutes, même au changement d’heure. Jour ne signifie pas ciel dégagé. Les silhouettes s’inspirent du relief local. Les bâtiments, les couleurs du ciel et les astres sont illustrés.',
 'Sun times follow NOAA equations on a level horizon, accurate to a few minutes. The timeline counts elapsed time in five-minute steps, including clock changes. Daylight can include overcast skies. The ridges use local elevation. Architecture, sky colours and celestial objects are illustrations.',
 'El sol se calcula con ecuaciones NOAA sobre un horizonte plano, con unos minutos de margen. La línea sigue el tiempo real en pasos de cinco minutos, incluidos los cambios de hora. Puede estar nublado de día. El relieve inspira el paisaje. Edificios, colores y astros son ilustraciones.')
const ledger=t('Même routine chaque semaine, sans congés ni jours fériés. Le trajet retour dure autant que l’aller. Le travail et les trajets ont priorité sur le sommeil. Les temps libres excluent ces trois postes. Une plage commune suppose que tes proches soient disponibles aux heures choisies, chaque jour dans leur ville.',
 'The same routine repeats weekly, excluding holidays and leave. Both commutes take the same time. Work and travel take priority over sleep. Free time excludes all three. Calling windows assume daily availability in the home time zone you selected.',
 'La rutina se repite semanalmente, sin vacaciones ni festivos. Ida y vuelta duran lo mismo. Trabajo y trayectos tienen prioridad sobre el sueño. El tiempo libre excluye los tres. Las franjas comunes suponen disponibilidad diaria en la zona horaria de origen.')
const labels={work:duty,ride,sleep,free}
const fail=t('Enregistrement impossible sur cet appareil.','Unable to save on this device.','No se puede guardar en este dispositivo.')
const localLabel=n=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',weekday:'long'}).format(n*86400000)
const monthLabel=(m,f='short')=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',month:f}).format(Date.UTC(2026,m,1))
const hr=x=>fmt(Math.round(x/60))+' h'
const span=x=>Math.abs(x)<60?Math.round(Math.abs(x))+' min':Math.floor(Math.abs(x)/60)+' h'+(x%60?' '+String(Math.round(Math.abs(x)%60)).padStart(2,'0'):'')
const delta=x=>(x<0?'−':x>0?'+':'')+hr(Math.abs(x))
const cityData=({id,lat,lon,zone})=>({id,lat,lon,zone})
const utc=(n,p)=>hm(localMinute(n,p.zone))
const today=()=>serial(dayKey())
const firstTuesday=n=>n+(8-weekday(n))%7
const getTime=(f,idx)=>Math.max(0,Math.min(Math.round(idx),(f.last-f.first)/stride-1))
function settings(home,p,popup,refresh){
  const times=(key,title,start,to,inc=15,format=hm)=>`<label><span>${title}</span><select id="r-${key}" data-setting="${key}">${Array.from({length:Math.floor((to-start)/inc)+1},(_,i)=>{
    const value=start+i*inc
    return `<option value="${value}" ${value===s[key]?'selected':''}>${format(value)}${value>=1440?' +1':''}</option>`
  }).join('')}</select></label>`
  popup(style,`<form id="routine" class="stack">
    <label>${chooseHome}<select id="home-city">${cities.filter(c=>c!==p).sort((a,b)=>a.name.localeCompare(b.name,lang)).map(c=>
      `<option value="${c.id}" ${c===home?'selected':''}>${esc(c.name)} · ${esc(parent(c).name)}</option>`).join('')}</select></label>
    <div class="money-grid">${times('wake',awake,240,660)}${times('bed',stop,1200,1560)}</div>
    <label>${t('Je travaille à l’heure de','My working time zone','Trabajo en horario de')}<select id="r-anchor"><option value="local">${esc(p.name)}</option><option value="home" ${s.anchor==='home'?'selected':''}>${esc(home.name)}</option></select></label>
    <div class="money-grid">${times('start',startWork,0,1425)}${times('length',t('Durée, pause incluse','Length with breaks','Duración con pausas'),60,720,30,span)}</div>
    <div><small>${calendar}</small><div class="week-buttons">${Array.from({length:7},(_,i)=>`<button type="button" class="chip" data-week="${i}" aria-label="${localLabel(4+i)}" aria-pressed="${!!(s.days&1<<i)}">${localLabel(4+i).slice(0,2)}</button>`).join('')}</div>
    <button type="button" class="text" id="week-off">${t('Aucun jour de travail','No workdays','Sin días laborables')}</button></div>
    <div class="money-grid">${times('commute',tripTime+' · '+esc(p.name),0,150,5,span)}${times('homeRide',tripTime+' · <span data-origin-name>'+esc(home.name)+'</span>',0,150,5,span)}</div>
    <div><small>${windows} · <span data-origin-name>${esc(home.name)}</span></small><div class="money-grid">${times('contact',t('De','From','Desde'),0,1425)}${times('until',t('À','To','Hasta'),15,1440)}</div></div>
    <small>${ledger}</small><div class="spread wrap"><button type="button" class="text" id="routine-clear">${t('Réinitialiser','Reset','Restablecer')}</button>
    <button class="cta" id="apply-routine">${t('Voir ma journée','See my day','Ver mi día')} ${icon('arrow-right',16)}</button></div></form>`)
  const buttons=$$('[data-week]')
  buttons.forEach(el=>el.onclick=()=>el.ariaPressed=String(el.ariaPressed!=='true'))
  $('#week-off').onclick=()=>buttons.forEach(el=>el.ariaPressed='false')
  $('#home-city').onchange=e=>{
    for(const node of $$('[data-origin-name],#r-anchor option[value=home]'))node.textContent=db[e.target.value].name
  }
  $('#routine-clear').onclick=()=>{
    const {wake,bed,start,length,days,anchor,commute,homeRide,contact,until}=defaults
    Object.assign(s,{wake,bed,start,length,days,anchor,commute,homeRide,contact,until})
    $('#modal').close();refresh(home.id)
  }
  $('#routine').onsubmit=e=>{
    e.preventDefault()
    const candidate={...s,anchor:$('#r-anchor').value,days:buttons.reduce((a,b,i)=>a+(b.ariaPressed==='true'?1<<i:0),0)}
    $$('[data-setting]').forEach(el=>candidate[el.dataset.setting]=+el.value)
    const input=$('#r-until')
    if(!checkRhythm(candidate)){
      input.setCustomValidity(t('Choisis une heure de fin plus tardive.','Choose a later end time.','Elige una hora de fin posterior.'))
      input.reportValidity()
      input.onchange=()=>input.setCustomValidity('')
      $('#r-contact').onchange=()=>input.setCustomValidity('')
      return
    }
    Object.assign(s,candidate);$('#modal').close();refresh($('#home-city').value)
  }
}
function clockStrip(rows){
  const group=(fn,cls)=>{
    const runs=[]
    for(const slot of rows){
      const key=fn(slot)
      if(runs.at(-1)?.key===key)runs.at(-1).n++
      else runs.push({key,n:1})
    }
    return `<div class="hour-track ${cls}" aria-hidden="true">${runs.map(x=>`<i class="h-${x.key}" style="flex:${x.n}"></i>`).join('')}</div>`
  }
  return group(r=>r.lit?'sun':'night','sun-strip')+group(r=>r.clash?'clash':r.state,'job-strip')+group(r=>r.talk?'talk':'none','talk-strip')
}
function story(slot,row){
  const early=slot.clock<720
  if(slot.clash)return t('Le travail ou le trajet empiète sur ton sommeil.','Work or travel is cutting into your sleep.','El trabajo o el trayecto invade tu sueño.')
  if(slot.state==='sleep')return t('Tu dors. La ville suit son propre rythme.','You’re asleep. The city follows its own rhythm.','Duermes. La ciudad sigue su propio ritmo.')
  if(slot.state==='ride')return slot.lit?t('Trajet de jour. Regarde défiler la ville.','A daylight commute. Watch the city go by.','Trayecto de día. Mira pasar la ciudad.'):t('Tu fais le trajet de nuit.','You’re travelling after dark.','Haces el trayecto de noche.')
  if(slot.state==='work')return slot.lit?t('Le soleil est levé. Tu es au travail.','The sun is up. You’re at work.','Ya hay luz. Estás trabajando.'):t('Tu travailles alors qu’il fait nuit.','You’re working after dark.','Trabajas de noche.')
  if(slot.talk)return t('Un moment pour appeler tes proches.','A good moment to call home.','Un momento para llamar a los tuyos.')
  if(slot.lit){
    const duration=row.filter(r=>r.t>=slot.t)
    const change=duration.findIndex(r=>r.state!=='free'||!r.lit)
    const time=span((change<0?duration.length:change)*stride)
    return t('Tu as '+time+' de jour devant toi.','You have '+time+' of free daylight ahead.','Tienes '+time+' libres con luz por delante.')
  }
  return early?t('Un peu de temps à toi avant le lever du soleil.','Time for yourself before sunrise.','Un rato para ti antes del amanecer.'):t('La nuit est tombée. La soirée est à toi.','Night has fallen. The evening is yours.','Ya es de noche. La tarde es tuya.')
}
export function dayView({stage,current,search,go,popup,share}){
  const url=new URL(location.href),query=url.searchParams
  const p=current?.zone?current:current?.children[0]||db[memory.city]||db.kyoto
  let home=db[query.get('to')]?.zone?db[query.get('to')]:db[memory.home]
  if(home===p)home=p===db.paris?db.lisbon:db.paris
  const from=query.get('date')
  let day=safeDate(from)?serial(from):safeDate(memory.date)?serial(memory.date):firstTuesday(today())
  const m=query.get('month')
  if(m&&/^(?:[1-9]|1[0-2])$/.test(m)){
    const start=Date.UTC(new Date(day*86400000).getUTCFullYear(),+m-1,12)/86400000
    day=firstTuesday(start)
  }
  let frame,data,slots,index,draw,bands,currentTab='day',result,worker,task,version=0,scene=0,playback=0
  let rank=[],mode='light',cancelled=false,showRitual
  const holder=document.createElement('article')
  holder.className='ordinary'
  stage.replaceChildren(holder)
  const tabs={day:t('Ma journée','My day','Mi día'),year:yearWord,climate:weather,housing:compareRent,find:cityChoice}
  const shareCard=t('Carte postale','Postcard','Postal')
  const dateName=()=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'}).format(day*86400000)
  const dateShort=()=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}).format(day*86400000)
  const localTitle=()=>t('Un '+localLabel(day)+' à','A '+localLabel(day)+' in','Un '+localLabel(day)+' en')
  const stamp=()=>hm(slots[index].clock)
  const shareUrl=()=>location.origin+location.pathname+'?'+new URLSearchParams({lang,view:'day',id:p.id,date:atDate(day),at:index})
  const actualCity=esc(p.name)
  let homeName=esc(home.name)
  const route=()=>go('compare',p.id,false,{to:home.id})
  holder.innerHTML=`<section class="day-print">
    <canvas id="lookout" aria-hidden="true"></canvas>
    <div class="print-head spread">
      <button class="pill" id="day-choose">${icon('map-pin',16)}${change} ${icon('chevron-down',16)}</button>
      <div class="flex">
        <button class="pill" id="send-card" aria-label="${shareCard}">${icon('mail',17)}<span>${shareCard}</span></button>
        ${button('save-day','bookmark',journal)}${button('day-info','info',n.source)}
      </div>
    </div>
    <div class="day-title">
      <div class="eyebrow">WiggLife · ${esc(parent(p).name)}</div>
      <h1 class="${p.name.length>9?'wide':''}"><span id="weekday"></span> <em>${actualCity}.</em></h1>
      <div class="day-date flex">
        ${button('prev-date','chevron-left',earlier)}
        <label id="select-date" class="flex">${icon('calendar-days',16)}<span></span><input id="day-date" type="date" min="2020-01-01" max="2039-12-31" aria-label="${when}"></label>
        ${button('next-date','chevron-right',next)}
      </div>
    </div>
    <div class="hours-player">
      <div class="hour-caption">
        <button class="round" id="day-play" aria-label="${play}">${icon('play',21)}</button>
        <time id="day-now"></time>
        <div id="day-story"></div>
        <button id="now-home" class="text">${icon('clock-3',16)} ${homeName} <time></time></button>
      </div>
      <div class="hour-track-area">
        <div id="bands"></div>
        <div id="day-hand"></div>
        <input id="day-scrub" type="range" min="0" step="1" aria-label="${here}">
      </div>
      <div id="hour-labels" class="spread"></div>
    </div>
   </section>
   <div id="day-tabs" class="spread">
     <div class="time-pages" role="group" aria-label="WiggLife">${Object.entries(tabs).map(([k,v])=>`<button data-section="${k}">${v}</button>`).join('')}</div>
     <button id="day-setup" class="cta">${icon('sliders-horizontal',17)}${style}</button>
   </div>
   <button id="day-undo" class="chip" hidden></button><div id="day-body"></div>
   <footer class="print-foot spread wrap"><small>${t('Paysage illustré · Relief issu de Mapzen','Illustrated scene · Terrain from Mapzen','Paisaje ilustrado · Relieve de Mapzen')}</small>
   <div class="wrap"><button class="text" data-open="${p.id}">${n.open} ${actualCity} ↗</button>
     <button class="text" id="to-budget">WiggLife ↗</button>
     <button class="text" data-action="day-info">${n.source}</button></div></footer>`
  const host=$('#day-body'),scrub=$('#day-scrub'),canvas=$('#lookout'),player=$('#day-play')
  const jumpPicker=()=>search(c=>go('day',c.id,false,{date:atDate(day)}),{pool:cities.filter(c=>c!==p),title:change})
  const homePicker=()=>search(c=>changeHome(c.id),{pool:cities.filter(c=>c!==p),title:chooseHome})
  const resetModel=()=>{$('#day-undo').hidden=true;refresh(true)}
  const edit=()=>{pause();settings(home,p,popup,changeHome)}
  function changeHome(id){
    if(home.id===id)return resetModel()
    memory.home=id
    home=db[id]
    // Keep the user's position in the calculator after changing the reference city.
    const clock=$('#now-home time')
    $('#now-home').innerHTML=icon('clock-3',16)+' '+esc(home.name)+' '
    $('#now-home').append(clock)
    homeName=esc(home.name)
    resetModel()
  }
  const getJob=()=>({year:+atDate(day).slice(0,4),p:cityData(p),home:cityData(home),s:{...s}})
  function trackDate(){
    const clean=new URL(location.href)
    clean.search=new URLSearchParams({lang,view:'day',id:p.id,date:atDate(day),...(clean.searchParams.has('lite')?{lite:''}:{})})
    history.replaceState(history.state,'',clean)
    document.title=localTitle()+' '+p.name+' · WiggLife'
    Object.assign(memory,{home:home.id,city:p.id,date:atDate(day)})
    $('#weekday').textContent=localTitle()
    $('#select-date span').textContent=dateShort()
    $('#day-date').value=atDate(day)
    $('[data-action=prev-date]').disabled=atDate(day)==='2020-01-01'
    $('[data-action=next-date]').disabled=atDate(day)==='2039-12-31'
  }
  function paint(){
    if(!holder.isConnected)return
    draw?.(frame,slots[index].t)
  }
  function updateTime(){
    const slot=slots[index]
    memory.at=index
    scrub.value=index
    scrub.setAttribute('aria-valuetext',stamp()+' · '+labels[slot.state])
    $('#day-hand').style.left=((index+.5)/slots.length*100)+'%'
    $('#day-now').textContent=stamp()
    $('#day-story').textContent=story(slot,slots)
    $('#now-home time').textContent=hm(slot.home)+(slot.homeDay?' ('+(slot.homeDay>0?'+1':'−1')+')':'')
    paint()
  }
  function pause(){
    cancelAnimationFrame(playback);playback=0
    player.ariaLabel=play
    player.innerHTML=icon('play',21)
  }
  function seek(t){
    pause()
    index=getTime(frame,(t-frame.first)/stride)
    updateTime()
  }
  function showDay(){
    if(canvas.getBoundingClientRect().top<0)canvas.scrollIntoView({block:'center'})
  }
  function startPlayback(){
    if(playback){pause();return}
    player.ariaLabel=end;player.innerHTML=icon('pause',21)
    const start=performance.now(),at=index
    const playFrame=ts=>{
      if(!holder.isConnected||document.hidden||$('#modal').open){pause();return}
      const count=Math.max(0,Math.floor((ts-start)/85))
      const idx=(at+count)%slots.length
      if(index!==idx){index=idx;updateTime()}
      if(count>=slots.length){index=at;updateTime();pause();return}
      playback=requestAnimationFrame(playFrame)
    }
    playback=requestAnimationFrame(playFrame)
  }
  function changeDate(n,returnToDay=false){
    if(!safeDate(atDate(n)))return
    const previous=getJob().year
    day=n
    if(returnToDay)currentTab='day'
    refresh(getJob().year!==previous)
    if(returnToDay)$('#day-tabs').scrollIntoView({block:'start'})
  }
  function refresh(recalc=false){
    pause()
    const previous=slots?.[index]?.clock
    const savedIndex=query.get('at')
    const reopen=memory.city===p.id&&memory.date===atDate(day)&&memory.at!==null
    frame=dayFrame(day,p,home)
    data=measure(frame,s,true);slots=data.slots
    index=getTime(frame,(frame.sun.set-frame.first-60)/stride)
    if(previous!==undefined){
      const match=slots.findIndex(v=>v.clock>=previous)
      index=slots[memory.at]?.clock===previous?memory.at:match<0?slots.length-1:match
    }else if(savedIndex!==null&&/^\d{1,3}$/.test(savedIndex))index=getTime(frame,+savedIndex)
    else if(reopen)index=getTime(frame,memory.at)
    trackDate()
    scrub.max=slots.length-1
    $('#bands').innerHTML=clockStrip(slots)
    $('#hour-labels').innerHTML=[0,.25,.5,.75,1].map((f,i)=>`<span>${i===4?'24:00':hm(slots[Math.floor(slots.length*f)].clock)}</span>`).join('')
    updateTime()
    if(recalc){
      worker?.terminate();task?.terminate();worker=task=null;version++;result=null;rank=[]
    }
    body()
  }
  function calc(){
    if(result||worker)return
    const job=getJob(),id=version
    const accept=r=>{
      if(cancelled||version!==id)return
      result=r
      if(currentTab==='year')yearPanel()
      if(currentTab==='day')showRitual?.(result)
    }
    const fallback=()=>import('./calendar-engine.js').then(m=>{if(!cancelled&&version===id)accept(m.analyse(job))})
    try{
      const runner=new Worker(new URL('./calendar-worker.js',import.meta.url),{type:'module'})
      worker=runner
      runner.onmessage=e=>{runner.terminate();accept(e.data)}
      runner.onerror=e=>{e.preventDefault();runner.terminate();fallback()}
      runner.postMessage({job})
    }catch{fallback()}
  }
  function body(){
    $$('[data-section]').forEach(el=>el.ariaPressed=String(currentTab===el.dataset.section))
    if(currentTab==='day')todayPanel()
    if(currentTab==='year')yearPanel()
    if(currentTab==='housing')homeChoice({host,p,home,s,route,year:getJob().year,edit,preview:minutes=>{
      s.commute=minutes;currentTab='day';resetModel();canvas.scrollIntoView({block:'center'})
    }})
    if(currentTab==='climate')dayClimate({host,day,p,home,s,changeDate,go,popup})
    if(currentTab==='find')discover()
  }
  function todayPanel(){
    const atHome=measure(dayFrame(day,home,home),{...s,commute:s.homeRide})
    const link=data.overlap>=30
    const thread=t('Question pour les habitants','Ask a local','Pregunta a los vecinos')
    const scene=data.conflict?'night':data.ride?'transport':data.longest>120?'walk':'hours'
    const facts=[
      ['sun',light,span(data.light),data.light-atHome.light,frame.sun.rise],
      ['train-front',ride,span(data.ride),data.ride-atHome.ride,slots.find(x=>x.state==='ride')?.t],
      ['clock-3',free,span(data.free),data.free-atHome.free,data.longest?data.runStart:null],
      ['message-circle-heart',talk,span(data.common),null,link?data.linkStart:null]]
    const quiet=t('Aucun créneau continu de 30 min avec','No continuous 30-minute window with','No hay media hora seguida con')
    const interval=(time,duration,city)=>{
      const local=x=>localMinute(x,city.zone)
      const part=x=>{
        const offset=Math.floor(local(x)/1440)-day
        return hm(local(x))+(offset?' ('+(offset>0?'+':'')+offset+')':'')
      }
      return part(time)+' – '+part(time+duration)
    }
    const moment=(time,label,ico)=>`<button class="text" data-minute="${time}">${icon(ico,17)}${label} <b>${utc(time,p)}</b></button>`
    const quote=p.lead?.match(/^.{40,270}?[.?!](?=\s|$)/u)?.[0]
    const note=t('Ton plus long moment libre en plein jour','Your longest daylight break','Tu mayor rato libre con luz')
    const minus=t('de moins','less','menos'),plus=t('de plus','more','más')
    host.innerHTML=`<section class="day-balance">
      <div class="spread wrap"><h2>${t('Les heures à toi','Your own time','Tus horas libres')}<em>.</em></h2>
      <button class="text" id="day-home">${t('Par rapport à','Compared with','En comparación con')} ${homeName} ${icon('chevron-down',16)}</button></div>
      <div class="day-figures">${facts.map(([ico,label,value,diff,minute])=>`<div>
        <span class="flex">${icon(ico,17)} ${label}</span>
        ${minute?`<button data-minute="${minute}" aria-label="${label} · ${value}">${value} ${icon('arrow-up-right',16)}</button>`:`<b>${value}</b>`}
        <small>${diff===null?hm(s.contact)+' – '+hm(s.until)+' · '+homeName:diff===0?t('Même durée','Same duration','Misma duración'):span(diff)+' '+(diff<0?minus:plus)}</small></div>`).join('')}</div>
      <div class="spread wrap day-key">
      <div class="wrap">${[['work',duty],['ride',ride],['free',free],['sleep',sleep],['talk',talk],...(data.conflict?[['clash',t('Conflit','Conflict','Conflicto')]]:[])].map(([key,label])=>`<span><i class="h-${key}"></i>${label}</span>`).join('')}</div>
      <div class="wrap">${moment(frame.sun.rise,rise,'sunrise')}${moment(frame.sun.set,set,'sunset')}</div></div>
      <div class="day-assumptions spread wrap"><div><b>${scenario}</b>
      <small>${awake} ${hm(s.wake)} · ${s.days?duty+' '+hm(s.start)+' – '+hm(s.start+s.length)+' ('+(s.anchor==='local'?actualCity:homeName)+')':t('Journée libre','Free day','Día libre')} · ${tripTime} ${s.commute} min · ${stop} ${hm(s.bed)}</small></div>
      <button id="review-day" class="text accent">${adjust} ↗</button></div>
    </section>
    <section id="ritual" class="stack"></section>
    <div class="day-articles">
     <section class="stack day-window"><div class="eyebrow">${note}</div>
     ${data.longest?`<button class="day-callout" data-minute="${data.runStart}">${interval(data.runStart,data.longest,p)} ${icon('arrow-up-right')}</button>`:`<h3>${t('Aucune pause de jour','No daylight break','Sin descanso de día')}</h3>`}
     <p>${link?talk+' · '+actualCity+' '+interval(data.linkStart,data.overlap,p)+' · '+homeName+' '+interval(data.linkStart,data.overlap,home):quiet+' '+homeName+'.'}</p>
     ${data.conflict?`<b class="negative">${span(data.conflict)} · ${t('de sommeil en conflit avec le travail ou les trajets','of sleep overlaps work or travel','de sueño coinciden con el trabajo o el trayecto')}</b>`:''}
     <div class="wrap"><button class="pill" data-goto="year">${yearWord} ${icon('arrow-right',16)}</button>
     <button class="text" id="to-parallel">${t('Trouver une heure d’appel','Find a call time','Buscar hora para llamar')} ↗</button></div></section>
     <section class="from-wigg"><div>${photo(p)}</div><div class="stack"><div class="eyebrow">${n.city} · ${actualCity}</div>${quote?`<p>${esc(quote)}</p>`:''}
     <div class="wrap"><button class="text accent" data-read="${p.lead?p.id:parent(p).id}">${p.lead?n.read:n.guide} →</button>
     <button class="text" id="from-day">${thread} ↗</button></div></div></section>
    </div>`
    showRitual=ritualView({node:$('#ritual'),day,p,home,popup,refresh:resetModel,
      visit:d=>{
        if(day!==d.n)changeDate(d.n)
        if(d.ritualStart!==null)seek(d.ritualStart)
        canvas.scrollIntoView({block:'center'})
      },
      compare:()=>{mode='keep';selectTab('find')},
      year:()=>{selectTab('year');$('.day-tip')?.scrollIntoView({block:'center'})}
    })
    if(result)showRitual(result)
    else calc()
    $('#day-home').onclick=homePicker
    $('#review-day').onclick=edit
    $('#from-day').onclick=()=>go('community',p.id,false,{topic:scene})
    $('#to-parallel').onclick=()=>go('parallel',p.id,false,{to:home.id})
    $$('[data-minute]',host).forEach(b=>b.onclick=()=>{seek(+b.dataset.minute);showDay()})
    $('[data-goto]',host).onclick=()=>selectTab('year')
  }
  function yearPanel(){
    if(!result){host.innerHTML=`<p class="day-loading" role="status">${placeholder}</p>`;calc();return}
    const {base,away,better}=result
    const year=getJob().year
    let start=0
    const months=Array.from({length:12},(_,i)=>{
      const count=new Date(Date.UTC(year,i+1,0)).getUTCDate()
      const a=away.days.slice(start,start+count),b=base.days.slice(start,start+count)
      const total=rows=>Math.round(rows.reduce((v,r)=>v+r.light,0)/count)
      start+=count
      return {now:total(a),before:total(b),rows:a}
    })
    const gain=away.total.light-base.total.light
    const suggestions=better?[better,better.ritual].filter((v,i)=>v.start!==s.start&&(!i||v.start!==better.start)):[]
    const balance=(value,label)=>`<div class="shift-option stack">
      <small>${label}</small>
      <h3>${hm(s.start)} → ${hm(value.start)} · ${esc(s.anchor==='local'?p.name:home.name)}</h3>
      <div><strong>${delta(value.total.light-away.total.light)}</strong> · ${light}</div>
      <div>${ritualName()} · ${away.total.kept} → <b>${value.total.kept} / ${away.total.requested}</b></div>
      ${s.need==='light'?`<small>${t('Avec 15 min de marge au lever et au coucher','With a 15 min buffer at sunrise and sunset','Con 15 min de margen al amanecer y al atardecer')} · ${away.total.buffered} → ${value.total.buffered}</small>`:''}
      <div><button ${value===suggestions[0]?'id="take-hours"':''} data-shift="${value.start}" class="pill">${t('Essayer cet horaire','Try these hours','Probar este horario')} ${icon('arrow-right',16)}</button></div>
     </div>`
    const lab=t('Moyenne quotidienne de temps libre en plein jour','Daily average of free time in daylight','Media diaria de tiempo libre con luz')
    const total=t('de temps libre de jour sur l’année','of free daylight this year','de tiempo libre con luz este año')
    const label=t('1 h libre de jour en continu','1 free hour of continuous daylight','1 h libre seguida con luz')
    const calls=t('30 min pour un appel','30 min to call home','30 min para llamar')
    const clash=t('Conflit de sommeil','Sleep conflict','Conflicto de sueño')
    const why=t('Nous testons jusqu’à huit décalages de 30 min à 2 h. Le nombre de jours avec un créneau d’appel doit rester au moins égal. Les conflits de sommeil ne doivent augmenter ni en jours ni en minutes.',
      'We test up to eight shifts of 30 minutes to 2 hours. The total number of call days is preserved or improved. Neither days nor minutes of sleep conflict increase.',
      'Probamos hasta ocho cambios de 30 minutos a 2 horas. Se mantiene o mejora el total de días para llamar. No aumentan los días ni los minutos de conflicto con el sueño.')
    const largest=Math.max(60,...months.flatMap(r=>[r.now,r.before]))
    const selected=+atDate(day).slice(5,7)-1
    host.innerHTML=`<section class="year-flow">
     <div class="spread wrap"><div><div class="eyebrow">${actualCity} · ${year}</div><h2>${hr(away.total.light)} <em>${total}.</em></h2></div>
     <div class="time-gain"><strong>${delta(gain)}</strong><small>${t('par rapport à','vs','respecto a')} ${homeName}</small></div></div>
     ${away.total.conflict?`<p class="negative">${hr(away.total.conflict)} · ${t('de sommeil prévu sont prises par le travail ou les trajets. Le temps libre suppose que tu ne récupères pas ces heures.',
     'of planned sleep overlap work or commuting. Free time assumes you do not catch up on this sleep.',
     'de sueño previsto coinciden con el trabajo o el trayecto. El tiempo libre supone que no recuperas ese sueño.')}</p>`:''}
     <div class="year-legend spread wrap"><b>${lab}</b><div class="wrap"><span>${actualCity}</span><span>${homeName}</span></div></div>
     <div class="season-bars">${months.map(({now,before},i)=>`<button data-day-month="${i}" aria-pressed="${selected===i}" aria-label="${monthLabel(i,'long')} · ${actualCity} ${span(now)} · ${homeName} ${span(before)}">
       <div><i style="height:${100*now/largest}%"></i><i style="height:${100*before/largest}%"></i></div><small>${monthLabel(i)}</small></button>`).join('')}</div>
     <div class="spread wrap"><b>${monthLabel(selected,'long')} · ${actualCity} ${span(months[selected].now)} / ${homeName} ${span(months[selected].before)}</b>
     <button id="try-month" class="text accent">${t('Vivre ce jour','Live this day','Vivir este día')} ↗</button></div>
     <div class="month-strip">${months[selected].rows.map((r,i)=>`<button data-pick-day="${r.n}" aria-label="${atDate(r.n)} · ${light} ${span(r.light)}" title="${span(r.light)}" aria-pressed="${day===r.n}" style="--power:${Math.min(.76,r.light/960)+.05}">${i+1}</button>`).join('')}</div>
     <small>${t('La couleur s’intensifie avec le temps libre de jour. Choisis une date.','Brighter days have more free daylight. Pick a date.','Los días más claros tienen más tiempo libre con luz. Elige una fecha.')}</small></section>
     <div class="year-numbers">${[[label,'walkDays'],[calls,'callDays'],[clash,'clashDays']].map(([l,k])=>`<div><b>${away.total[k]} / ${away.days.length}</b><span>${l}</span><small>${homeName} · ${base.total[k]}</small></div>`).join('')}</div>
     <section class="day-tip stack">
       <div class="eyebrow">${t('Et si tu décalais le travail ?','What if you shifted your hours?','¿Y si cambiaras tu horario?')}</div>
       ${suggestions.length?`<div class="day-articles">${suggestions.map(v=>balance(v,v===better?t('Plus de temps libre en plein jour','More free daylight','Más tiempo libre de día'):t('Priorité à mon rituel','My ritual comes first','Prioridad a mi ritual'))).join('')}</div>
       <small>${ritualName()} · ${ritualSpec()}</small>`:`<p>${s.days?t('Aucun gain avec ces contraintes.','No gain under these constraints.','No hay mejora con estas condiciones.'):t('Aucun jour de travail prévu.','No workdays planned.','Sin días laborables.')}</p>`}
       ${s.days?`<small>${why}</small>`:''}
       <small>${ledger}</small></section>`
    $$('[data-day-month]').forEach(b=>b.onclick=()=>{
      const i=+b.dataset.dayMonth
      changeDate(months[i].rows[Math.min(+atDate(day).slice(-2),months[i].rows.length)-1].n)
      $('[data-day-month="'+i+'"]').focus({preventScroll:true})
    })
    $$('[data-pick-day]').forEach(b=>b.onclick=()=>{changeDate(+b.dataset.pickDay,true);canvas.scrollIntoView({block:'center'})})
    $('#try-month').onclick=()=>{selectTab('day');canvas.scrollIntoView({block:'center'})}
    $$('[data-shift]',host).forEach(b=>b.onclick=()=>{
      const old=s.start;s.start=+b.dataset.shift;refresh(true)
      const back=$('#day-undo')
      back.hidden=false
      back.textContent=t('Annuler le décalage','Undo time shift','Deshacer cambio')
      back.onclick=()=>{s.start=old;back.hidden=true;refresh(true)}
      $('#day-tabs').scrollIntoView({block:'start'})
    })
  }
  function discover(){
    host.innerHTML=`<section class="year-flow">
      <div class="eyebrow">${t('Ton rythme dans le monde','Your routine around the world','Tu ritmo en el mundo')} · ${getJob().year}</div>
      <h2>${t('Où retrouver <em>du temps ?</em>','Where could you find <em>more time?</em>','¿Dónde ganar <em>tiempo?</em>')}</h2>
      <p>${t('Même planning et même trajet dans chaque ville. Choisis la priorité qui compte pour toi.','Same schedule and commute in every city. Choose what matters to you.','Mismo horario y trayecto en cada ciudad. Elige qué te importa más.')}</p>
      <div id="rank-progress" role="status"></div><div id="possibilities"></div></section>`
    if(rank.length===cities.length-1)return displayRanks()
    const progress=$('#rank-progress')
    progress.textContent=placeholder
    if(task)return
    const list=cities.filter(c=>c!==home).map(cityData)
    const id=version
    const receive=data=>{
      if(version!==id||cancelled)return
      if(data.done){task?.terminate();task=null}
      else rank.push(data)
      if(currentTab!=='find')return
      $('#rank-progress').textContent=data.done?'':rank.length+' / '+list.length+' · '+placeholder
      if(data.done)displayRanks()
    }
    const job=getJob()
    const fallback=async()=>{
      const {compareDays}=await import('./calendar-engine.js')
      for(const check of list){
        if(cancelled||version!==id)return
        if(!rank.some(el=>el.id===check.id))receive({id:check.id,summary:compareDays({...job,p:check})})
        await new Promise(resolve=>setTimeout(resolve,0))
      }
      receive({done:true})
    }
    try{
      const runner=new Worker(new URL('./calendar-worker.js',import.meta.url),{type:'module'})
      task=runner
      runner.onmessage=e=>receive(e.data)
      runner.onerror=e=>{e.preventDefault();runner.terminate();fallback()}
      runner.postMessage({job,list})
    }catch{task={terminate(){}};fallback()}
  }
  function displayRanks(){
    const choices={keep:ritualName(),light,talk:t('Jours avec appel','Call days','Días para llamar'),sleep:t('Protéger mon sommeil','Protect sleep','Cuidar el sueño'),
      trade:t('Meilleurs compromis','Best trade-offs','Mejores equilibrios')}
    const dominates=(a,b)=>a.light>=b.light&&a.callDays>=b.callDays&&a.conflict<=b.conflict&&(a.light>b.light||a.callDays>b.callDays||a.conflict<b.conflict)
    const rows=rank.filter(a=>mode!=='trade'||!rank.some(b=>dominates(b.summary,a.summary))).sort((a,b)=>{
      const x=a.summary,y=b.summary
      const main=mode==='keep'?y.kept-x.kept:mode==='talk'?y.callDays-x.callDays:mode==='sleep'?x.conflict-y.conflict:y.light-x.light
      return main||x.conflict-y.conflict||y.light-x.light||y.callDays-x.callDays||db[a.id].name.localeCompare(db[b.id].name,lang)
    })
    const call=t('Jours avec 30 min pour appeler','Days with 30 min to call','Días con 30 min para llamar')
    const conflict=t('Conflit de sommeil','Sleep conflict','Conflicto de sueño')
    const why=t('Une ville reste en lice si aucune autre ne fait mieux sur un point sans perdre sur les deux autres.','A city stays if no other improves one measure without losing on either of the others.','Una ciudad sigue si ninguna otra mejora una medida sin perder en las otras dos.')
    const first=mode==='keep'?'kept':'light'
    const widest=Math.max(1,...rank.map(r=>r.summary[first]))
    const panel=$('#possibilities')
    panel.innerHTML=`<div class="wrap">${Object.entries(choices).map(([k,v])=>`<button class="chip" data-sort="${k}" aria-pressed="${mode===k}">${v}</button>`).join('')}</div>
      <p class="small">${rows.length} / ${rank.length} · ${mode==='keep'?ritualSpec():mode==='trade'?why:t('Les différences de temps libre dépendent aussi de la latitude et des heures de travail.','Latitude and work hours both affect available daylight.','La latitud y el horario de trabajo influyen en las horas de luz disponibles.')}</p>
      <div class="time-ranking">${rows.map(({id,summary:r},i)=>`<button data-try-city="${id}" class="rank-time ${id===p.id?'is-selected':''}">
        ${photo(db[id])}<span><b>${esc(db[id].name)}</b><small>${esc(parent(db[id]).name)}</small></span>
        <span><small>${mode==='keep'?ritualName():light}</small><b>${mode==='keep'?r.kept+' / '+r.requested:hr(r.light)}</b><i style="width:${100*r[first]/widest}%"></i></span>
        <span><small>${call}</small><b>${r.callDays}</b></span>
        <span><small>${conflict}</small><b class="${r.conflict?'negative':''}">${hr(r.conflict)}</b></span>
        ${icon('arrow-up-right',19)}</button>`).join('')}</div>`
    $$('[data-sort]').forEach(b=>b.onclick=()=>{mode=b.dataset.sort;displayRanks();$('[data-sort="'+mode+'"]').focus({preventScroll:true})})
    $$('[data-try-city]').forEach(b=>b.onclick=()=>go('day',b.dataset.tryCity,false,{date:atDate(day)}))
  }
  function selectTab(key){
    currentTab=key
    pause()
    body()
    if(Math.abs($('#day-tabs').getBoundingClientRect().top)>innerHeight*.27)$('#day-tabs').scrollIntoView({block:'start',behavior:'instant'})
  }
  function save(){
    pause()
    popup(journal,`<div class="stack"><p>${t('Garder sur cet appareil les villes, la date, ton rituel et tes horaires. Une nouvelle sauvegarde remplace celle de cette ville à cette date. Aucun montant ne sera enregistré.',
    'Keep cities, the date, ritual and your routine on this device. Saving replaces any entry for the same city and date. Amounts are excluded.',
    'Guarda aquí las ciudades, la fecha, tu ritual y tus horarios. Reemplaza el registro de esa ciudad y fecha. No se guardan importes.')}</p>
    <h3>${actualCity} · ${dateShort()} · ${stamp()}</h3>
    <button class="cta" id="keep-day">${n.saved} →</button><small id="full-diary" role="status"></small></div>`)
    $('#keep-day').onclick=()=>{
      const value=saveDay({city:p.id,home:home.id,date:atDate(day),at:index,s:{...s}})
      if(value!=='ok'){
        $('#full-diary').textContent=value==='full'?t('Six journées sont déjà enregistrées. Retire-en une du carnet pour continuer.','Six days already saved. Remove one from your journal first.','Ya guardaste seis días. Quita uno de tu cuaderno para continuar.'):fail
        return
      }
      go('saved')
    }
  }
  function info(){
    pause()
    popup(n.source,`<div class="stack"><p>${method}</p><small>${p.zone} · ${home.zone} · IANA / Intl</small>
      <p>${ledger}</p>
      <a href="https://gml.noaa.gov/grad/solcalc/solareqns.PDF" class="text accent" target="_blank" rel="noopener">NOAA · General Solar Position Calculations ↗</a>
      <a href="./data/terrain-credits.txt" class="text accent" target="_blank" rel="noopener">Mapzen · Terrarium ↗</a></div>`)
  }
  $('#day-choose').onclick=jumpPicker
  $('#day-setup').onclick=edit
  $('#to-budget').onclick=route
  $('#now-home').onclick=homePicker
  $('[data-action=save-day]').onclick=save
  $$('[data-action=day-info]').forEach(el=>el.onclick=info)
  $('[data-action=prev-date]').onclick=()=>changeDate(day-1)
  $('[data-action=next-date]').onclick=()=>changeDate(day+1)
  $('#day-date').onchange=e=>safeDate(e.target.value)?changeDate(serial(e.target.value)):e.target.value=atDate(day)
  $$('[data-section]').forEach(el=>el.onclick=()=>selectTab(el.dataset.section))
  player.onclick=startPlayback
  scrub.oninput=()=>{pause();index=+scrub.value;updateTime()}
  $('#send-card').disabled=true
  $('#send-card').onclick=()=>{
    pause();postcard({p,render:surface=>painter(surface,p,bands)(frame,slots[index].t,true),stamp:stamp(),date:dateName(),url:shareUrl(),share,popup,
      sun:utc(frame.sun.rise,p)+' – '+utc(frame.sun.set,p)})
  }
  refresh()
  const watch=new ResizeObserver(()=>{cancelAnimationFrame(scene);scene=requestAnimationFrame(paint)})
  watch.observe(canvas)
  fetchJSON('./ridges/'+p.id+'.json').catch(()=>null).then(lines=>{
    if(cancelled)return
    bands=lines
    draw=painter(canvas,p,bands)
    paint()
    canvas.dataset.ready='true'
    $('#send-card').disabled=false
  })
  return ()=>{
    cancelled=true
    watch.disconnect()
    cancelAnimationFrame(scene);cancelAnimationFrame(playback)
    worker?.terminate();task?.terminate()
  }
}
