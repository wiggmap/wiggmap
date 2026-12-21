import {$, $$, names as n, t, icon, esc, parent, db, cities, clock, photo, dayKey, seed, store, fmt, byValue, lang} from './catalog.js'
import {distance,project,equidistant} from './planet.js'
import {itinerary,investigation,isNational} from './game-rules.js'
import {tracks,realityURL} from './reality-cities.js'
import {safeDate} from './rhythm.js'
export {itinerary}

const games={
  frames:t('Hors champ','Out of frame','Fuera de campo'),
  mystery:t('Vie mystère','Mystery life','Vida misteriosa'),
  five:t('Face à face','Head to head','Cara a cara'),
  light:t('Soleil','Sunlight','Sol'),
  post:t('Carte mystère','Mystery postcard','Postal misteriosa'),
  signal:t('Signal','Signal','Señal')
}
const replay=t('Partie libre','Free play','Partida libre')
const another=t('Nouvelle partie','New round','Nueva partida')
const friend=t('Partager ce défi','Share this challenge','Compartir este reto')
const newStamp=t('Nouveau tampon','New stamp','Nuevo sello')
const yes=t('Bien vu !','Spot on!','¡Bien visto!')
const missed=t('À retenir','Worth remembering','Para recordar')
const missing=t('Sauvegarde locale indisponible.','Local storage unavailable.','No se puede guardar en este dispositivo.')
const stopsTitle=t('Cinq escales','Five stops','Cinco escalas')
const cache=Object.create(null)
let journey,world,route
export function stamps(){
  const data=store.read('stamps',[])
  return Array.isArray(data)?[...new Set(data.filter(k=>typeof k==='string'&&db[k]?.zone))]:[]
}
function award(p){
  const before=stamps()
  if(before.includes(p.id))return ''
  if(!store.write('stamps',[p.id,...before])){route.notify(missing);return ''}
  return p.id
}
function edition(){
  const q=new URLSearchParams(location.search)
  const raw=q.get('challenge')||'frames'
  const [mode,id]=raw.split('.')
  const [flight,extra]=(id||'').split('_')
  const today=dayKey(),type=Object.hasOwn(games,mode)?mode:'signal'
  // Preserve previous Signal links with a plain date or free-play seed.
  const key=type!==mode&&/^[0-9a-z-]{1,14}$/.test(raw)?raw:
    ['light','mystery','frames'].includes(type)?(safeDate(flight)?flight+(/^r[0-9a-z]{1,7}$/.test(extra)?'_'+extra:''):today):
    safeDate(id)||/^r[0-9a-z]{1,7}$/.test(id)?id:today
  const origin=type==='five'?db[q.get('id')]:null
  return {type,key,today,origin,official:key===today&&!origin}
}
export const usesGlobe=()=>edition().type==='signal'
function play(type,key,origin){
  route.go('game',origin?.id,false,{challenge:key?type+'.'+key:type})
}
function randomKey(){
  return 'r'+crypto.getRandomValues(new Uint32Array(1))[0].toString(36)
}
function sharePage(game){
  const {type,key,origin}=game
  const url=new URL(location.pathname,location.origin)
  const challenge=type==='signal'?key:type+'.'+key
  url.search=new URLSearchParams({lang,view:'game',challenge,...(origin?{id:origin.id}:{})})
  route.share(url.href)
}
function flightLinks(p,date){
  return `<button class="text" data-open="${p.id}">${icon('compass',16)}${esc(p.name)} ↗</button>
    <button class="text" data-read="${p.id}">${icon('book-open',16)}${n.read}</button>
    <button class="text" ${date?'data-solar-day="'+date+'"':'data-live="'+p.id+'"'}>${icon('sunrise',17)}${n.live}</button>
    <button class="text" data-play-local="${p.id}">${icon('users-round',16)}Connect</button>`
}
function tripLinks(p){
  $$('[data-play-local]').forEach(el=>el.onclick=()=>route.go('community',el.dataset.playLocal))
  $$('[data-solar-day]').forEach(el=>el.onclick=()=>route.go('day',p.id,false,{date:el.dataset.solarDay}))
}
const dayText=d=>safeDate(d)?new Intl.DateTimeFormat(lang,{timeZone:'UTC',month:'short',day:'numeric'}).format(new Date(d)):replay
const book=()=>icon('ticket-check',19)+`<span>${n.passport}</span><b>${stamps().length}</b>`
function nav(game){
  return `<div class="game-nav"><div class="play-name">${icon('gamepad-2',24)}WiggGame</div>
    <div class="game-links">${(game.type==='frames'?['frames','mystery','more']:Object.keys(games).filter(k=>k!=='frames')).map(k=>[k,games[k]||t('Autres jeux','Other games','Otros juegos')]).map(([k,name])=>`<button data-mode="${k}" ${k===game.type?'aria-current="page"':''}>
      ${icon(({frames:'scan',more:'layout-grid',mystery:'telescope',five:'arrow-left-right',light:'sun',post:'mail',signal:'radar'})[k],17)}${k==='post'?`<span class="game-full">${name}</span><span class="game-short">${t('Carte','Postcard','Postal')}</span>`:name}</button>`).join('')}</div>
    <div class="game-tools"><button data-nav="saved" aria-label="${n.passport}" id="game-book">${book()}</button>
      <button id="challenge" aria-label="${friend}" title="${friend}">${icon('share-2',19)}</button></div></div>`
}
function controls(game){
  $$('[data-mode]').forEach(b=>b.onclick=()=>{
    if(b.dataset.mode!=='more')return play(b.dataset.mode)
    const id=new URLSearchParams(location.search).get('id')
    const keys=Object.keys(tracks)
    const walk=Object.hasOwn(tracks,id)?id:keys[seed(dayKey())%keys.length]
    const destination=tracks[walk]
    const hunt=realityURL(destination.city,lang,walk)+'&hunt='+dayKey()
    const find=`<a class="pill" id="street-hunt" href="${esc(hunt)}">${icon('images',17)}${t('Retrouve cette vue','Find this view','Encuentra esta vista')} · ${esc(destination[lang])}</a>`
    route.popup('WiggGame','<div class="stack">'+find+'<button class="pill" id="kyoto-lens">'+icon('focus',17)+t('Cinq détails de Kyoto','Five details of Kyoto','Cinco detalles de Kioto')+'</button>'+Object.entries(games).map(([key,title])=>`<button class="pill" data-alt-game="${key}">${title} ${icon('arrow-right',16)}</button>`).join('')+'</div>')
    $('#kyoto-lens').onclick=()=>route.go('place','kyoto',false,{scene:'street',challenge:'kyoto'})
    $$('[data-alt-game]').forEach(el=>el.onclick=()=>play(el.dataset.altGame))
  })
  $('#challenge').onclick=()=>sharePage(game)
}
export function game(api){
  const {stage,earth}=api
  world=earth;route=api;journey=null
  const game=edition()
  document.title=games[game.type]+' · WiggGame'
  if(game.type==='signal')return signal(game)
  stage.innerHTML=`<section id="play">${nav(game)}<div id="play-body"></div></section>`
  controls(game)
  if(['frames','mystery','light'].includes(game.type)){
    const el=$('#play-body')
    el.setAttribute('aria-busy','true')
    const module=game.type==='frames'?import('./game-frames.js'):game.type==='mystery'?import('./game-mystery.js'):import('./game-light.js')
    module.then(({sunGame,mysteryGame,framesGame})=>{
      if(!el.isConnected)return
      el.removeAttribute('aria-busy')
      const next=()=>play(game.type,game.key.slice(0,10)+'_'+randomKey())
      const run=framesGame||mysteryGame||sunGame
      run({el,game,api,award,book,restore:memory(game),save:save=>memory(game,save),next,playAction:playAction(game)})
    }).catch(()=>{
      if(!el.isConnected)return
      el.removeAttribute('aria-busy')
      el.innerHTML=`<button id="sky-refresh" class="pill">${t('Réessayer','Retry','Reintentar')}</button>`
      $('#sky-refresh').onclick=()=>location.reload()
    })
    return
  }
  if(game.type==='post')return postcard(game)
  duel(game)
}

// Save only the current UTC challenge in the browser. Shared editions and
// practice sessions can be revisited from history for the lifetime of the tab.
function memory(game,read){
  const k=game.type+'-'+game.key+'-'+(game.origin?.id||'')
  const local='game-'+game.type
  if(read===undefined){
    const value=game.official?store.read(local,null):cache[k]
    return value?.key===k?value:null
  }
  cache[k]={key:k,...read}
  if(game.official&&!store.write(local,cache[k]))route.notify(missing)
}
function badge(game){
  if(game.origin)return esc(game.origin.name)
  return game.official?n.day+' · '+dayText(game.key):dayText(game.key)
}
function mark(count){
  return `<span class="game-award">${icon('ticket-check',17)} ${newStamp} · ${esc(db[count].name)}</span>`
}
function playAction(game){
  const other=game.official?replay:n.day
  return `<button id="practice" class="text">${icon(game.official?'shuffle':'sunrise',16)}${other}</button>`
}
function wirePractice(game){
  $('#practice').onclick=()=>play(game.type,game.official?randomKey():null)
}
function duel(game){
  const {popup,go}=route,el=$('#play-body')
  const stops=itinerary(game.key,game.origin)
  const prev=memory(game)
  const match=Array.isArray(prev?.answers)&&prev.answers.length<=stops.length&&prev.answers.every((id,i)=>stops[i].pair.some(p=>p.id===id))
  const answers=match?prev.answers:[]
  let index=answers.length-(answers.length>0&&prev.show?1:0)
  const won=i=>answers[i]===stops[i].target.id
  const sum=()=>answers.filter((_,i)=>won(i)).length
  function trail(){
    return `<div class="quiz-line" role="group" aria-label="${stopsTitle}">${stops.map((s,i)=>`<span class="${i<answers.length?won(i)?'passed':'missed':i===index?'current':''}">${i<answers.length?icon(won(i)?'check':'x',14):i+1}</span>`).join('')}</div>`
  }
  function next(focus=false){
    if(index>=stops.length)return summary(focus)
    const stop=stops[index],{pair,ask,context,source}=stop
    const national=isNational(stop)
    const prompt=national?t('Choisis le pays','Pick the country','Elige el país'):t('Choisis la ville','Pick the city','Elige la ciudad')
    el.innerHTML=`<div class="quiz-top">
      <div class="quiz-sequence"><span>${badge(game)}</span>${trail()}<span>${index+1} / ${stops.length}</span></div>
      <h1 tabindex="-1">${esc(ask)}</h1>
      <div class="quiz-sub"><strong>${esc(context)}</strong><span>${prompt}</span></div>
      </div>
      <div class="faceoff">${pair.map((p,i)=>`<button class="play-pick" data-choice="${i}">
        ${photo(p,'',true)}
        <span class="pick-key">${i===0?'A':'B'}</span>
        <span class="pick-legend"><small>${esc(national?p.name:parent(p).name)}</small>
        <b>${esc(national?parent(p).name:p.name)}</b><span class="pick-number"></span></span>
        <span class="pick-go">${icon('arrow-up-right',26)}</span></button>`).join('')}
        <span class="either" aria-hidden="true">${t('ou','or','o')}</span></div>
      <div id="outcome" aria-live="polite"></div>
      <div class="quiz-footer"><span id="play-score">${icon('star',15)} ${sum()} / ${stops.length}</span>
        <button id="play-source">${icon('info',15)}${esc(source)}</button>${playAction(game)}</div>`
    wirePractice(game)
    const choices=$$('[data-choice]',el)
    $('#play-source').onclick=()=>popup(n.source,stop.details())
    const reveal=(selected,click)=>{
      if(click&&index<answers.length)return
      let fresh
      if(click){
        answers.push(selected.id)
        if(won(index))fresh=award(selected)
        memory(game,{answers:[...answers],show:true})
        if(game.official&&answers.length===5){
          const pages=logbook()
          if(!pages.some(r=>r.day===game.key))store.write('trails',[{day:game.key,score:sum(),ids:stops.map(s=>s.target.id)},...pages].slice(0,365))
        }
      }
      const correct=won(index)
      $('#game-book').innerHTML=book()
      $('.quiz-line').outerHTML=trail()
      $('#play-score').innerHTML=icon('star',15)+' '+sum()+' / '+stops.length
      $('.quiz-sub span').textContent=correct?yes:missed
      $('.faceoff').classList.add('revealed')
      choices.forEach((b,j)=>{
        b.disabled=true
        const ok=pair[j]===stop.target
        b.classList.toggle('winner',ok)
        $('.pick-key',b).innerHTML=icon(ok?'check':'x',21)
        $('.pick-number',b).textContent=stop.value(pair[j])
        $('.pick-go',b).innerHTML=ok?icon('circle-check',28):''
      })
      const last=index===stops.length-1
      const nextLabel=last?t('Voir le bilan','See results','Ver resultado'):t('Question suivante','Next question','Siguiente pregunta')
      $('#outcome').innerHTML=`<div class="quiz-verdict"><div><strong>${correct?yes:missed} · ${esc(national?parent(stop.target).name:stop.target.name)}</strong>
        <span>${esc(stop.discovery)}</span></div>${fresh?mark(fresh):''}
        <button id="more" class="cta">${nextLabel} ${icon('arrow-right',18)}</button></div>
        <div class="game-exits">${flightLinks(stop.target,stop.date)}
        <button id="comparePair" class="text">${icon('scale',16)}${n.compare}</button></div>`
      tripLinks(stop.target)
      $('#comparePair').onclick=()=>go('compare',pair[0].id,false,{to:pair[1].id})
      $('#more').onclick=()=>{
        memory(game,{answers:[...answers],show:false})
        index++
        next(true)
      }
      if(click){
        $('#more').focus({preventScroll:true})
        $('#more').scrollIntoView({block:'nearest'})
      }
    }
    choices.forEach((b,j)=>b.onclick=()=>reveal(pair[j],true))
    if(index<answers.length)reveal(db[answers[index]],false)
    if(focus){
      $('h1',el).focus({preventScroll:true})
      window.scrollTo(0,0)
    }
  }
  function summary(focus){
    el.innerHTML=`<section class="play-finish">
      <div class="quiz-sequence"><span>${badge(game)}</span>${trail()}</div>
      <h1 tabindex="-1">${stopsTitle} <em>${sum()} / 5</em></h1>
      <p>${t('Choisis une escale pour y passer une journée.','Choose a stop and spend a day there.','Elige una escala para pasar el día allí.')}</p>
      <div class="arrival-book">${stops.map(({target:p},i)=>`<button data-live="${p.id}">${photo(p)}<i>${icon(won(i)?'check':'x',17)}</i>
        <span>${esc(p.name)} ${icon('arrow-up-right',17)}</span></button>`).join('')}</div>
      <div class="wrap"><button id="again" class="cta">${icon('shuffle',18)}${another}</button>
        <button id="play-sun" class="pill">${icon('sun',18)}${t('Un seul soleil','One sun','Un solo sol')}</button>
        <button class="pill" id="rival">${icon('share-2',18)}${friend}</button>
        <button class="text" data-nav="saved">${n.passport} ${icon('arrow-right',16)}</button></div></section>`
    $('#again').onclick=()=>play('five',randomKey())
    $('#play-sun').onclick=()=>play('light')
    $('#rival').onclick=()=>sharePage(game)
    if(focus){$('h1',el).focus({preventScroll:true});window.scrollTo(0,0)}
  }
  next()
}

// Turn over a four-by-four print, one layer per hint or eliminated choice.
function postcard(game){
  const {popup}=route,el=$('#play-body')
  const {target,pair,clues,details}=investigation(game.key)
  const prev=memory(game)
  const attempts=Array.isArray(prev?.attempts)?[...new Set(prev.attempts.filter(id=>pair.some(p=>p.id===id)))]:[]
  let level=Number.isInteger(prev?.level)?Math.min(3,Math.max(0,prev.level)):0
  const prompt=t('D’où vient cette carte ?','Where was this sent from?','¿De dónde viene esta postal?')
  const nextClue=t('Révéler un indice','Reveal a clue','Revelar una pista')
  const remaining=t('Essaie une autre ville.','Try another city.','Prueba otra ciudad.')
  const art=t('Illustration WiggMap','WiggMap illustration','Ilustración de WiggMap')
  const order=Array.from({length:16},(_,i)=>i).sort((a,b)=>seed('tile'+a+game.key)-seed('tile'+b+game.key)||a-b)
  el.innerHTML=`<section class="post-game">
    <div class="quiz-sequence"><span>${badge(game)}</span>${playAction(game)}</div>
    <h1>${prompt}</h1>
    <div class="post-grid"><div class="post-frame">
      <div class="post-print">${photo(target,'',true)}<div class="paper-mask" aria-hidden="true">
        ${order.map(i=>`<i data-tile="${i}">${icon('compass',25)}</i>`).join('')}</div>
        <span class="post-edition">${art}</span>
      </div>
      <div class="paper-credit"><b>WiggMap</b><span>${games.post}</span></div></div>
      <div class="post-evidence">
        <div class="hints-block"></div>
        <div class="post-notice" aria-live="polite"></div>
        <div class="post-cities">${pair.map((p,i)=>`<button data-city-pick="${p.id}"><i>${'ABCD'[i]}</i>${esc(p.name)}</button>`).join('')}</div>
        <div class="post-actions">
          <button class="pill" id="peek">${icon('eye',17)}${nextClue}</button>
          <button id="post-source" class="text">${icon('info',16)}${n.source}</button>
        </div></div></div>
    <div class="game-exits"></div>
  </section>`
  wirePractice(game)
  const src=$('#post-source')
  const save=()=>memory(game,{level,attempts:[...attempts]})
  function paint(action=false,fresh){
    const solved=attempts.includes(target.id)
    const shown=solved?4:level+1
    $$('[data-tile]').forEach(mask=>mask.classList.toggle('turned',+mask.dataset.tile<(solved?16:[3,7,11,14][level])))
    $('.hints-block').innerHTML=clues.slice(0,shown).map(([label,value])=>`<div><span>${esc(label)}</span><b>${esc(value)}</b></div>`).join('')
    const msg=$('.post-notice')
    msg.innerHTML=solved?`<b>${yes} ${esc(target.name)}</b> ${fresh?mark(fresh):''}`:
      action==='attempt'?remaining:`${t('Choisis la ville','Pick the city','Elige la ciudad')} · ${shown} / 4 ${t('indices','clues','pistas')}`
    const choices=$$('[data-city-pick]')
    choices.forEach(b=>{
      const selected=attempts.includes(b.dataset.cityPick)
      b.disabled=selected||solved
      if(selected)$('i',b).innerHTML=icon(b.dataset.cityPick===target.id?'check':'x',14)
      if(solved&&b.dataset.cityPick===target.id)b.classList.add('exact')
    })
    $('#peek').hidden=solved||level===3
    if(solved){
      $('#game-book').innerHTML=book()
      $('.game-exits').innerHTML=flightLinks(target)
      tripLinks(target)
      $('.post-actions').insertAdjacentHTML('afterbegin',`<button id="another-card" class="cta">${icon('mail',17)}${t('Autre carte','Another card','Otra postal')}</button>`)
      $('#another-card').onclick=()=>play('post',randomKey())
      if(action)$('#another-card').focus()
    }else if(action==='attempt'||(action==='peek'&&level===3)){
      choices.find(b=>!b.disabled)?.focus()
    }
  }
  $$('[data-city-pick]').forEach(b=>b.onclick=()=>{
    if(attempts.includes(b.dataset.cityPick)||attempts.includes(target.id))return
    const solved=b.dataset.cityPick===target.id
    attempts.push(b.dataset.cityPick)
    if(!solved)level=Math.min(3,level+1)
    save()
    paint('attempt',solved?award(target):'')
  })
  $('#peek').onclick=()=>{level=Math.min(3,level+1);save();paint('peek')}
  src.onclick=()=>popup(n.source,attempts.includes(target.id)?details():`<div class="stack"><p>${t('Image illustrée et latitude du repère de la ville. Températures moyennes des stations NOAA sur 1991–2020. Langues officielles ou de fait selon Unicode CLDR 49. Les références précises se dévoilent avec la solution.',
    'Illustration and latitude of the city marker. NOAA station means for 1991–2020. Official or de facto languages from Unicode CLDR 49. Detailed references are revealed with the answer.',
    'Ilustración y latitud del punto de la ciudad. Medias de las estaciones NOAA de 1991 a 2020. Idiomas oficiales o de hecho según Unicode CLDR 49. Las referencias detalladas aparecen con la solución.')}</p></div>`)
  paint()
}

const logbook=()=>{
  const results=store.read('trails',[])
  return Array.isArray(results)?results.filter(x=>x&&/^\d{4}-\d{2}-\d{2}$/.test(x.day)&&Number.isInteger(x.score)&&x.score>=0&&x.score<=5&&Array.isArray(x.ids)&&x.ids.length===5&&x.ids.every(id=>typeof id==='string'&&db[id]?.zone)):[]
}
export function passport(){
  const pages=logbook()
  if(!pages.length)return ''
  return `<section class="surface stack" id="trails"><div class="spread wrap"><h3>${stopsTitle}</h3>
   <span class="accent">${t('Parcours','Journeys','Recorridos')} · ${pages.length}</span></div>
   ${pages.slice(0,7).map(r=>`<div class="stack"><div class="spread"><b>${esc(r.day)}</b> <span>${r.score} / 5</span></div>
    <div class="wrap">${r.ids.map(k=>`<button class="chip" data-open="${k}">${esc(db[k].name)}</button>`).join(' → ')}</div></div>`).join('')}</section>`
}

const limit=5,target=350
const daily=t('Signal du jour','Daily signal','Señal del día')
const practice=t('Vol libre','Free flight','Vuelo libre')
const guessTitle=t('Proposer une ville','Guess a city','Proponer una ciudad')
const north=t('N NE E SE S SO O NO','N NE E SE S SW W NW','N NE E SE S SO O NO').split(' ')

function bearing(a,b){
  const [x,y]=project(b,a.lat,a.lon)
  return (Math.atan2(x,y)*180/Math.PI+360)%360
}
function signal(game){
  const {stage,earth}=route
  const {key,today}=game
  const list=cities.filter(c=>c.lead).sort((a,b)=>a.id<b.id?-1:1)
  const dest=list[seed(key)%list.length]
  const stored=key===today?store.read('daily',{}):cache[key]
  const points=stored?.key===key&&Array.isArray(stored.points)?stored.points.filter(pt=>pt&&Number.isFinite(pt.lat)&&Number.isFinite(pt.lon)).slice(0,limit):[]
  journey={key,points,dest,today,finished:false}
  stage.innerHTML=`<article id="mission" class="surface">
    <div class="spread"><div class="eyebrow">WiggGame</div>
    <button class="chip" id="duel">${icon('arrow-left',16)}${games.five}</button></div>
    <h1>${key===today?daily:practice}<em>.</em></h1>
    <div class="clue">${photo(dest)}<small class="illustration">${t('Illustration','Illustration','Ilustración')}</small><div id="status"></div></div>
    <div id="instruments"></div>
    <div class="spread wrap"><button class="text" id="challenge">${icon('share-2',17)}${friend}</button>
    <button class="text" data-nav="saved">${icon('ticket-check',18)}${n.passport} · ${stamps().length}</button></div>
  </article>`
  $('#duel').onclick=()=>play('five')
  $('#challenge').onclick=()=>sharePage(game)
  refresh()
  if(!journey.finished)earth.fly(points.at(-1)||{lat:15,lon:20},1,350)
}
function refresh(){
  const {key,points,dest,today}=journey
  const {earth,go,search}=route
  const d=points.map(p=>distance(p,dest))
  const won=d.some(k=>k<=target),done=won||points.length===limit
  const result=$('#instruments')
  journey.finished=done
  journey.rings=points.map((point,i)=>equidistant(point,d[i]))
  const progress=Array.from({length:limit},(_,i)=>`<i class="${i<points.length?'lit':''}"></i>`).join('')
  $('#status').innerHTML=done?`<strong>${esc(dest.name)}</strong><span>${esc(parent(dest).name)}</span>`:
    `<span>${t('Essais','Attempts','Intentos')} ${points.length} / ${limit}</span><div class="flex">${progress}</div>`
  const log=points.map((p,i)=>{
    const angle=bearing(p,dest)
    return `<li><span>${i+1} · ${esc(db[p.id]?.name||byValue[p.value]?.name||[p.lat.toFixed(1),p.lon.toFixed(1)].join('°, ')+'°')}</span><b>${fmt(d[i])} km</b>
      <span class="dir" style="--bearing:${angle}deg">${d[i]<=target?icon('check'):icon('arrow-up',17)+north[Math.round(angle/45)%8]}</span></li>`
  }).reverse().join('')
  const tips=[t('Où a été imaginée cette scène ? Touche le globe ou propose une ville. Tu as cinq essais pour arriver à 350 km ou moins.','Where is this scene set? Tap the globe or pick a city. Get within 350 km in five tries.','¿Qué ciudad representa la escena? Toca el globo o elige una ciudad. Llega a 350 km o menos en cinco intentos.'),
    t('La cible est sur le cercle, parfois derrière la Terre. La flèche donne le cap initial.','The target lies on the ring, sometimes behind Earth. The arrow shows the initial bearing.','El objetivo está en el círculo, a veces detrás de la Tierra. La flecha indica el rumbo inicial.'),
    t('Heure locale','Local time','Hora local')+' · '+clock(dest.zone)+' / '+clock('UTC')+' UTC',
    n.country+' · '+parent(dest).name,
    n.city+' · '+dest.name[0]+'… ('+dest.name.length+')']
  const headline=won?t('Signal capté !','Signal found!','¡Señal captada!'):t('Signal révélé','Signal revealed','Señal revelada')
  result.innerHTML=`<div aria-live="polite">${done?`<h3>${headline}</h3><p class="small">${t('Meilleure approche','Closest approach','Mejor aproximación')} · ${fmt(Math.min(...d))} km</p>`:`<p>${esc(tips[points.length])}</p>`}</div>
    ${log?`<ol>${log}</ol>`:''}
    <div class="flex pair">${done?`<button class="cta" data-open="${dest.id}">${n.open}${icon('arrow-right',17)}</button><button class="pill" id="another">${another}</button>`:`<button class="cta" id="attempt">${icon('crosshair',18)}${guessTitle}</button>`}</div>`
  if(done){
    if(won)award(dest)
    result.insertAdjacentHTML('beforeend',`<div class="wrap"><button class="text" data-read="${dest.id}">${n.read} ↗</button><button class="text" data-live="${dest.id}">${n.live} ↗</button><button class="text" id="play-local">Connect ↗</button></div>`)
    $('#play-local').onclick=()=>go('community',dest.id)
    world.fly(dest,1.24,900)
    $('#another').onclick=()=>play('signal',randomKey())
    $('#mission [data-nav=saved]').innerHTML=icon('ticket-check',18)+n.passport+' · '+stamps().length
  }else{
    $('#attempt').onclick=()=>search(guess,{pool:cities,title:guessTitle})
  }
  drawGuesses()
}
export function guess(p){
  if(!journey||journey.finished)return
  const {points,key,today}=journey
  const {lat,lon,value,id}=p
  if(points.some(q=>distance(q,p)<1))return route.notify(t('Point déjà testé.','Already tried.','Ya lo has intentado.'))
  points.push({lat,lon,value,id})
  cache[key]={points,key}
  if(key===today)store.write('daily',cache[key])
  refresh()
  if(!journey.finished)world.fly(p,Math.max(1,world.zoom),480)
}
export function drawGuesses(){
  if(!journey?.rings)return
  const pts=journey.finished?[...journey.points,journey.dest]:journey.points
  const lines=journey.rings.map((ring,i)=>{
    let d='',visible=false
    for(const point of ring){
      const [x,y,z]=world.xy(point)
      if(z>0)d+=(visible?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)
      visible=z>0
    }
    return '<path d="'+d+'" stroke="'+(i===journey.rings.length-1?'#99ffdd':'#ffd489aa')+'" fill="none" stroke-width="1.8"/>'
  }).join('')
  $('#paths').innerHTML=lines+pts.map((p,i)=>{
    const [x,y,z]=world.xy(p)
    if(z<0)return ''
    const clue=i===journey.points.length
    return `<g transform="translate(${x},${y})"><circle r="${clue?17:11}" stroke="#fff" stroke-width="2" fill="${clue?'#80efc9':'#f8cb81'}"/><text fill="#081727" text-anchor="middle" y="4" font-size="12" font-weight="700">${clue?'✓':i+1}</text></g>`
  }).join('')
}
