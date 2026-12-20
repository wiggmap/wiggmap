// Three views into one city. The city ID never travels in the challenge URL.
import {$,$$,cities,esc,fetchJSON,fmt,icon,lang,names as n,parent,seed,t} from './catalog.js'
import {climate,context,language,numeric,citation} from './facts.js'
import {distance} from './planet.js'
import {painter} from './panorama.js'
import {sets,hasStreet} from './street-places.js'
import {dayFrame,localMinute,minuteLabel,serial} from './rhythm.js'

const nextLife=t('Autre vie','Another life','Otra vida')
const sceneNames=[
  ['sunrise',t('Fenêtre','Window','Ventana')],
  ['scan',t('Quartier','Streets','Barrio')],
  ['compass',t('Horizon 360°','360° view','Vista 360°')]
]
const localTime=t('Heure locale','Local time','Hora local')
const changeTime=t('Changer l’heure','Change the time','Cambiar la hora')
const dusk=t('Crépuscule','Dusk','Anochecer')
const sunrise=t('Aube','Dawn','Amanecer')
const turn=t('Tourne pour observer le relief','Turn to see the terrain','Gira para ver el relieve')
const mean=t('Moyenne · 1991–2020','Average · 1991–2020','Media · 1991–2020')
const words=t('Langues officielles ou de fait du pays','Official or de facto languages of the country','Idiomas oficiales o de facto del país')
const countryName=p=>parent(p).name
const languages=p=>context(p)?.languages||[]
const month=m=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',month:'long'}).format(Date.UTC(2020,m,1))
const dateLabel=date=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}).format(new Date(date))
const illustrated=t('Illustration','Illustration','Ilustración')
const latitude=p=>numeric(Math.abs(p.lat))+'° '+(p.lat<0?'S':'N')
const tryLife=t('Essayer cette vie','Try this life','Probar esta vida')
const walk=t('Descendre dans la rue','Step into the street','Salir a la calle')
const choose=t('Observe les trois vues ou choisis déjà une ville.','Explore the three views or pick a city now.','Explora las tres vistas o elige ya una ciudad.')
// Order follows the first four shots in film-journey. Observations about
// the real district are sourced through the notes reached after the reveal.
const clues={
  kyoto:[
    t('Regarde au bout de la rue. Une pagode dépasse les toits.','Look down the lane. A pagoda rises above the rooftops.','Mira al fondo. Una pagoda asoma entre los tejados.'),
    t('Au comptoir, une pâtisserie rose. Tu es encore dans le quartier de Higashiyama.','A pink confection on the counter. You’re still in Higashiyama.','Un dulce rosa en la barra. Sigues en Higashiyama.'),
    t('Repère les légumes sous la verrière. Ce marché s’inspire de Nishiki.','Look for the vegetables under the glass roof. Nishiki inspired this market.','Busca las verduras bajo la cubierta de cristal. Nishiki inspiró este mercado.'),
    t('Sur les rives de la Kamo, repense à la tour du premier plan. C’est la pagode de Yasaka.','By the Kamo, think back to the tower in the first shot. It’s Yasaka Pagoda.','Junto al Kamo, recuerda la torre de la primera imagen. Es la pagoda de Yasaka.')
  ],
  'rio-de-janeiro':[
    t('Suis la courbe de la plage. Elle te mène à deux sommets.','Follow the curve of the beach. It leads to two peaks.','Sigue la curva de la playa hasta las dos cumbres.'),
    t('Le dimanche, des peintres exposent sur la Praça General Osório.','On Sundays, painters show their work on Praça General Osório.','Los domingos hay pintores en la Praça General Osório.'),
    t('La plage longe une avenue appelée Vieira Souto.','The beach runs along an avenue named Vieira Souto.','La playa bordea una avenida llamada Vieira Souto.'),
    t('Dans le métro, cherche la station Nossa Senhora da Paz.','On the metro, look for Nossa Senhora da Paz station.','En el metro, busca la estación Nossa Senhora da Paz.')
  ]
}
const investigate=t('Enquêter à pied','Explore on foot','Explorar a pie')
const streetEditions=Object.keys(clues)
function print(p){
  const special=sets[p.id]?.back
  if(!special)return `<img alt="" src="${esc(p.photo)}" decoding="async">`
  // The 225 px previews are for thumbnails only. A portrait screen crops
  // a narrow slice of this panorama and needs the full image.
  return `<img alt="" src="./media/life-${special}.webp" decoding="async">`
}
function ordered(pool,key){
  const hash=new Map(pool.map(p=>[p,seed(key+'/'+p.id)]))
  return pool.slice().sort((a,b)=>hash.get(a)-hash.get(b)||(a.id<b.id?-1:a.id>b.id?1:0))
}

export function assignment(key){
  const date=key.slice(0,10)
  const pool=cities.filter(p=>p.zone&&p.photo&&p.lead&&languages(p).length&&[0,6].every(m=>Number.isFinite(climate(p)?.months[m])))
  // A full cycle visits every eligible city. Open with the two illustrated
  // street editions. Subsequent cycles use a stable, locale-independent deck.
  const day=serial(date)-serial('2026-12-20')
  const cycle=Math.floor(day/pool.length)
  const deck=ordered(pool,'mystery/'+cycle)
  if(cycle===0)deck.sort((a,b)=>(a.id==='kyoto'?-2:a.id==='rio-de-janeiro'?-1:0)-(b.id==='kyoto'?-2:b.id==='rio-de-janeiro'?-1:0))
  const mark=key.match(/_rwalk(\d{1,3})$/)
  const special=mark&&pool.find(c=>c.id===streetEditions[Number(mark[1])])
  const target=special||(key===date?deck[day-cycle*pool.length]:ordered(pool,'extra/'+key)[0])
  const set=[target]
  for(const p of ordered(pool,'alternatives/'+key)){
    if(set.some(a=>a.parent===p.parent||Math.abs(a.lat-p.lat)<3||languages(a).some(x=>languages(p).includes(x))))continue
    set.push(p)
    if(set.length===3)break
  }
  if(set.length!==3)throw Error('Missing alternatives')
  return {target,choices:ordered(set,'answers/'+key),date}
}

function method(p,solved){
  const note=t('La fenêtre est une illustration. Le jour suit une estimation solaire NOAA au repère de la ville. L’heure utilise le fuseau IANA du navigateur. Les images du quartier illustrent la ville, sans garantir une adresse ou une saison précise.',
    'The window is an illustration. Daylight follows a NOAA solar estimate at the city marker. The clock uses IANA time zones in the browser. The street images illustrate the city without specifying an address or season.',
    'La ventana es una ilustración. La luz sigue una estimación solar de la NOAA en el punto de la ciudad. El reloj usa los husos IANA del navegador. Las imágenes ilustran la ciudad sin indicar dirección ni estación concretas.')
  const horizon=t('L’horizon est reconstruit sur une grille de 80 km de côté. Le regard se situe à 120 m au-dessus du terrain modélisé. La hauteur affichée correspond à la ligne du relief dans la direction observée. La projection accentue les petites pentes. Bâtiments, végétation et météo sont exclus.',
    'The horizon is reconstructed from an 80 km square elevation grid. The viewpoint is 120 m above the modelled surface. The displayed height refers to the visible ridge in the selected direction. Small slopes are exaggerated. Buildings, vegetation and weather are omitted.',
    'El horizonte se reconstruye sobre una malla de 80 km de lado. El mirador está 120 m sobre la superficie modelada. La altura indica el perfil del relieve en la dirección elegida. Se exageran las pendientes pequeñas. No se incluyen edificios, vegetación ni meteorología.')
  const distances=t('Les écarts après une tentative sont des distances à vol d’oiseau entre repères de l’atlas, sur une sphère de rayon 6 371 km.',
    'Distances after a guess are great-circle distances between atlas points using a sphere with a radius of 6,371 km.',
    'Tras un intento, las distancias se calculan en línea recta entre puntos del atlas sobre una esfera de 6.371 km de radio.')
  const c=climate(p)
  return `<div class="stack"><p>${note}</p><p>${horizon}</p><p>${distances}</p>
    <a class="text accent" href="https://gml.noaa.gov/grad/solcalc/solareqns.PDF" target="_blank" rel="noopener">NOAA · General Solar Position Calculations ↗</a>
    <a class="text accent" href="./data/terrain-credits.txt" target="_blank" rel="noopener">Mapzen Terrarium ↗</a>
    ${solved?`<p>${esc(p.name)} · ${esc(p.zone)}<br>${esc(c.name)} · ${esc(c.station)} · ${numeric(c.distance)} km</p>`:''}
    ${citation('climate')}${citation('languages')}</div>`
}

export function mysteryGame({el,game,api,award,book,restore,save,next}){
  const {target:p,choices,date}=assignment(game.key)
  const frame=dayFrame(serial(date),p,p)
  const start=Math.min(frame.last-1,Math.max(frame.first,frame.sun.rise+32))
  const old=restore?.target===p.id?restore:null
  const attempts=Array.isArray(old?.attempts)?[...new Set(old.attempts.filter(id=>choices.some(c=>c.id===id)))]:[]
  const solved=()=>attempts.includes(p.id)
  const visited=new Set(Array.isArray(old?.visited)?old.visited.filter(i=>[0,1,2].includes(i)):[0])
  const onFoot=/_rwalk\d{1,3}$/.test(game.key)&&!!clues[p.id]
  let lens=[0,1,2].includes(old?.lens)?old.lens:onFoot?1:0
  if(onFoot&&!old)visited.clear()
  let when=Number.isInteger(old?.time)&&old.time>=frame.first&&old.time<frame.last?old.time:start
  let detail=[0,1,2].includes(old?.detail)?old.detail:0
  let closeView,request=0,grid
  const saveState=()=>save({target:p.id,attempts:[...attempts],visited:[...visited],lens,time:when,detail})
  const close=()=>{request++;closeView?.();closeView=null}
  // The host may replace the whole stage when leaving the game.
  const observer=new MutationObserver(()=>{
    if(!el.isConnected){observer.disconnect();close()}
  })
  observer.observe(api.stage,{childList:true})
  const caption=game.official?n.day:game.key===date?dateLabel(date):t('Partie libre','Free play','Partida libre')
  const footer=()=>`<div class="case-foot">
    <button class="text" id="case-source">${icon('info',16)}${n.source}</button>
    <button class="text" id="case-next">${icon('shuffle',16)}${nextLife}</button></div>`
  function wire(){
    $('#case-source').onclick=()=>api.popup(n.source,method(p,solved()))
    $('#case-next').onclick=next
  }
  function reveal(fresh=false){
    close()
    const street=hasStreet(p.id)
    const key=t('Tu es à','You’re in','Estás en')
    const stamp=t('Tampon obtenu','Stamp earned','Sello obtenido')
    el.innerHTML=`<section class="case-book case-solved">
      <div class="case-poster">${print(p)}
        <div class="case-landing">
          <div class="case-label">${icon('map-pin',16)} ${esc(countryName(p))} <span>·</span> ${latitude(p)}</div>
          <h1 tabindex="-1"><small>${key}</small><em>${esc(p.name)}.</em></h1>
          <div class="wrap"><button id="case-enter" class="cta">${street?walk:tryLife} ${icon('arrow-up-right',19)}</button>
          <button class="pill" data-open="${p.id}">${n.open} ${esc(p.name)}</button></div>
        </div></div>
      <div class="case-discover">
        ${fresh?`<span role="status">${icon('ticket-check',19)}${stamp} · ${esc(p.name)}</span>`:''}
        ${street?`<button class="text" id="case-trial">${icon('sunrise',17)}${tryLife}</button>`:''}
        <button class="text" id="case-terrain">${icon('compass',17)}${sceneNames[2][1]}</button>
        <button class="text" data-read="${p.id}">${icon('book-open',17)}${n.read}</button>
        <button class="text" id="case-local">${icon('users-round',17)}Connect</button>
        <button class="text" id="case-more-foot">${icon('navigation',17)}${t('Nouvelle enquête à pied','New walking mystery','Otro misterio a pie')}</button>
      </div>${footer()}</section>`
    const trial=()=>api.go('place',p.id,false,{scene:'trial',date})
    $('#case-enter').onclick=street?()=>api.go('place',p.id,false,{scene:'street'}):trial
    if(street)$('#case-trial').onclick=trial
    $('#case-terrain').onclick=()=>api.go('globe',p.id,false,{pose:'horizon',date})
    $('#case-local').onclick=()=>api.go('community',p.id)
    $('#case-more-foot').onclick=()=>{
      const current=streetEditions.indexOf(p.id)
      const slot=current<0?seed(date)%streetEditions.length:(current+1)%streetEditions.length
      api.go('game','',false,{challenge:'mystery.'+date+'_rwalk'+slot})
    }
    wire()
    $('h1',el).focus({preventScroll:true})
    window.scrollTo(0,0)
  }
  if(solved())return reveal()

  el.innerHTML=`<section class="case-book">
    <div class="case-heading">
      <div><div class="case-label">${caption}</div>
      <h1>${t('Où es-tu <em>ce matin ?</em>','Where did you <em>wake up?</em>','¿Dónde te has <em>despertado?</em>')}</h1></div>
      <div class="case-scenes">${sceneNames.map(([glyph,label],i)=>`<button data-lens="${i}" aria-controls="case-view">${icon(glyph,18)}${label}<i></i></button>`).join('')}</div>
    </div>
    <div id="case-view"></div>
    <div class="case-question"><span id="case-message" role="status"></span><span id="case-count"></span></div>
    <div class="case-choices">${choices.map((c,i)=>`<button data-mystery="${c.id}"><i>${'ABC'[i]}</i><span>${esc(c.name)}</span>${icon('arrow-up-right',19)}</button>`).join('')}</div>
    ${footer()}</section>`
  const stage=$('#case-view')
  const keys=$$('[data-mystery]',el)
  const tabs=$$('[data-lens]',el)
  function feedback(){
    keys.forEach(b=>{
      if(!attempts.includes(b.dataset.mystery))return
      b.disabled=true
      $('i',b).innerHTML=icon('x',15)
    })
    const last=choices.find(c=>c.id===attempts.at(-1))
    $('#case-message').textContent=last?
      t('Essaie encore. À ','Try again. About ','Prueba otra vez. A ')+fmt(distance(last,p))+t(' km à vol d’oiseau de ',' km as the crow flies from ',' km en línea recta de ')+last.name+'.':choose
  }
  function decide(id){
    if(attempts.includes(id)||solved())return
    attempts.push(id)
    saveState()
    if(solved()){
      const earned=award(p)
      $('#game-book').innerHTML=book()
      reveal(earned)
      return
    }
    feedback()
    const remaining=tabs.find((_,i)=>!visited.has(i))
    if(remaining)remaining.focus({preventScroll:true})
    else keys.find(b=>!b.disabled)?.focus({preventScroll:true})
  }
  keys.forEach(b=>b.onclick=()=>decide(b.dataset.mystery))
  tabs.forEach((b,i)=>b.onclick=()=>{if(i!==lens){lens=i;render();saveState()}})
  function render(){
    close()
    visited.add(lens)
    tabs.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===lens))
      b.classList.toggle('seen',visited.has(i))
    })
    $('#case-count').textContent=t('Vues','Views','Vistas')+' · '+visited.size+' / 3'
    stage.dataset.lens=lens
    if(lens===0)windowView()
    if(lens===1)streetView()
    if(lens===2)terrainView(request)
  }
  function windowView(){
    const max=frame.last-frame.first-1
    stage.innerHTML=`<canvas class="case-window" aria-hidden="true"></canvas>
      <div class="case-vignette"></div>
      <div class="case-readout">
        <small>${localTime} · ${esc(dateLabel(date))}</small>
        <time id="case-clock"></time><span id="case-utc"></span>
      </div>
      <div class="case-strip"><label for="case-hour">${icon('sun',17)}${changeTime}</label>
      <input id="case-hour" type="range" min="0" max="${max}" value="${when-frame.first}">
      <button id="case-evening"></button></div>`
    const canvas=$('.case-window',stage),input=$('#case-hour')
    let brush,raf
    const paint=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>brush?.(frame,when))}
    const observer=new ResizeObserver(paint)
    observer.observe(canvas)
    closeView=()=>{cancelAnimationFrame(raf);observer.disconnect()}
    fetchJSON('./ridges/'+p.id+'.json').catch(()=>null).then(lines=>{
      if(!canvas.isConnected)return
      brush=painter(canvas,p,lines)
      canvas.dataset.ready='true'
      paint()
    })
    function show(){
      const time=localMinute(when,p.zone),off=time-when
      const clock=$('#case-clock')
      const evening=when>=frame.sun.midday
      $('#case-evening').innerHTML=icon(evening?'sunrise':'sunset',18)+(evening?sunrise:dusk)
      clock.dateTime=new Date(when*60000).toISOString()
      clock.textContent=minuteLabel(time)
      const zone='UTC'+(off<0?'−':'+')+minuteLabel(Math.abs(off))
      $('#case-utc').textContent=zone+' · '+illustrated
      input.setAttribute('aria-valuetext',clock.textContent+' · '+zone)
      input.style.setProperty('--hour',100*(when-frame.first)/max+'%')
      paint()
    }
    input.oninput=()=>{when=frame.first+Number(input.value);show()}
    input.onchange=saveState
    $('#case-evening').onclick=()=>{
      when=when>=frame.sun.midday?start:Math.max(frame.first,Math.min(frame.last-1,frame.sun.set-16))
      input.value=when-frame.first
      show()
      saveState()
    }
    show()
  }
  function streetView(){
    const temps=climate(p).months
    const facts=[
      [month(0),mean,numeric(temps[0])+' °C'],
      [month(6),mean,numeric(temps[6])+' °C'],
      [t('Langues','Languages','Idiomas'),words,languages(p).map(language).join(', ')]
    ]
    stage.innerHTML=`<div class="case-print">${print(p)}</div><div class="case-vignette"></div>
      ${clues[p.id]?`<button class="pill" id="case-walk">${icon('compass',18)}${investigate}${icon('arrow-up-right',16)}</button>`:''}
      <div class="case-readout" aria-live="polite"><small></small><b></b><span>${illustrated}</span></div>
      <div class="case-strip">${facts.map(([name],i)=>`<button data-inspect="${i}">${esc(name)}</button>`).join('')}
        <button class="round" id="case-zoom" aria-label="${t('Agrandir','Zoom in','Ampliar')}" aria-pressed="false">${icon('search',18)}</button>
      </div>`
    const actions=$$('[data-inspect]',stage),photo=$('.case-print img',stage)
    const visit=$('#case-walk',stage)
    let leaveWalk
    if(visit)visit.onclick=async()=>{
      const ticket=request
      visit.disabled=true
      try{
        const {street}=await import('./street.js')
        if(ticket!==request||!visit.isConnected)return
        const mount=document.createElement('dialog')
        mount.id='street'
        mount.setAttribute('aria-label',investigate)
        document.body.append(mount)
        let dispose
        const exit=()=>{
          if(!mount.isConnected)return
          if(mount.open)mount.close()
          dispose?.()
          mount.remove()
          if(visit.isConnected)visit.focus({preventScroll:true})
        }
        leaveWalk=exit
        mount.onclose=exit
        mount.showModal()
        dispose=street({mount,p,puzzle:clues[p.id],notify:api.notify})
        $('[data-st=back]',mount).focus({preventScroll:true})
      }catch{
        leaveWalk?.()
        api.notify(t('Promenade indisponible','Walk unavailable','Paseo no disponible'))
      }finally{visit.disabled=false}
    }
    function show(i){
      detail=i
      actions.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
      const [name,label,value]=facts[i]
      $('.case-readout small',stage).textContent=(i<2?name+' · ':'')+label
      $('.case-readout b',stage).textContent=value
      $('.case-readout',stage).classList.toggle('case-words',i===2)
    }
    actions.forEach((b,i)=>b.onclick=()=>{show(i);saveState()})
    const zoom=$('#case-zoom')
    zoom.onclick=()=>{
      const active=photo.classList.toggle('magnified')
      zoom.setAttribute('aria-pressed',String(active))
      zoom.innerHTML=icon(active?'minus':'search',18)
    }
    stage.onpointerdown=stage.onpointermove=e=>{
      if(!photo.classList.contains('magnified'))return
      const rect=stage.getBoundingClientRect()
      photo.style.transformOrigin=100*(e.clientX-rect.x)/rect.width+'% '+100*(e.clientY-rect.y)/rect.height+'%'
    }
    closeView=()=>{leaveWalk?.();stage.onpointerdown=stage.onpointermove=null}
    show(detail)
  }
  async function terrainView(key){
    const face=t('Cap depuis le nord','Bearing from north','Rumbo desde el norte')
    const left=t('Tourner à gauche','Turn left','Girar a la izquierda')
    const right=t('Tourner à droite','Turn right','Girar a la derecha')
    stage.innerHTML=`<canvas class="case-camera" role="slider" aria-label="${face}" tabindex="0" aria-valuemin="0" aria-valuemax="359" aria-valuenow="0"></canvas>
      <div class="case-north">${t('Latitude','Latitude','Latitud')} · ${latitude(p)}</div>
      <div class="case-strip">
        <button class="round" id="case-left" disabled aria-label="${left}">${icon('chevron-left',19)}</button>
        <span id="case-bearing" aria-live="off">…</span>
        <button class="round" id="case-right" disabled aria-label="${right}">${icon('chevron-right',19)}</button>
        <span>${turn}</span>
      </div>`
    const canvas=$('canvas',stage)
    try{
      const [{unpack},{panorama,daylight},{camera}]=await Promise.all([import('./landform.js'),import('./lookout.js'),import('./sky-view.js')])
      grid??=await fetchJSON('./mesh/'+p.id+'.json').then(unpack)
      if(!canvas.isConnected||key!==request)return
      const model=panorama(grid,128,128,120,true)
      const day=daylight(model.profile,p.zone,serial(date))
      let angle
      const lens=camera(canvas,model,(cap,z,d,az)=>{
        angle=az
        $('#case-bearing').textContent=cap+' · ≈ '+fmt(z)+' m'
      },()=>{})
      const instant=day.times[Math.max(0,(day.lastRay??Math.floor(day.times.length/2))-18)]
      angle=instant.az
      lens.update(instant,true)
      closeView=()=>lens.close()
      for(const [id,delta] of [['left',-30],['right',30]]){
        const button=$('#case-'+id)
        button.disabled=false
        button.onclick=()=>{angle+=delta;lens.set(angle)}
      }
    }catch{
      if(!canvas.isConnected||key!==request)return
      stage.innerHTML=`<div class="case-readout"><small>${t('Relief indisponible','Terrain unavailable','Relieve no disponible')}</small><b>${latitude(p)}</b></div>`
    }
  }
  wire()
  feedback()
  render()
  if(onFoot&&!old)$('#case-walk',stage)?.click()
}
