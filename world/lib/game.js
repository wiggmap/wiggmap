import { $, $$, names as n, t, icon, esc, button, parent, db, cities, clock, photo, dayKey, seed, store, fmt, byValue, lang } from './catalog.js'
import {distance,project,equidistant} from './planet.js'
import {latest,ref,numeric,climate,context,language} from './facts.js'
const limit=5,target=350
const daily=t('Signal du jour','Daily signal','Señal del día')
const practice=t('Vol libre','Free flight','Vuelo libre')
const friend=t('Même défi','Same challenge','Mismo reto')
const another=t('Nouvelle partie','New round','Nueva partida')
const guessTitle=t('Proposer une ville','Guess a city','Proponer una ciudad')
const duelTitle=t('Cinq escales','Five stops','Cinco escalas')
const north=t('N NE E SE S SO O NO','N NE E SE S SW W NW','N NE E SE S SO O NO').split(' ')

const cache={}
let journey,world,route
export function stamps(){
  const data=store.read('stamps',[])
  return Array.isArray(data)?data.filter(k=>typeof k==='string'&&db[k]?.zone):[]
}
function bearing(a,b){
  const [x,y]=project(b,a.lat,a.lon)
  return (Math.atan2(x,y)*180/Math.PI+360)%360
}
export function game(api){
  const {stage,earth,go}=api
  world=earth;route=api
  const p=new URL(location.href).searchParams.get('challenge')
  const today=dayKey()
  const key=/^[0-9a-z-]{1,14}$/.test(p||'')?p:today
  const list=cities.filter(c=>c.lead).sort((a,b)=>a.id<b.id?-1:1)
  const dest=list[seed(key)%list.length]
  const stored=key===today?store.read('daily',{}):cache[key]
  const points=stored?.key===key&&Array.isArray(stored.points)?stored.points.filter(pt=>pt&&Number.isFinite(pt.lat)&&Number.isFinite(pt.lon)).slice(0,limit):[]
  journey={key,points,dest,today,finished:false}
  stage.innerHTML=`<article id="mission" class="surface">
    <div class="spread"><div class="eyebrow">WiggGame</div>
    <button class="chip" id="duel">${icon('scale',16)}${duelTitle}</button></div>
    <h1>${key===today?daily:practice}<em>.</em></h1>
    <div class="clue">${photo(dest)}<small class="illustration">${t('Illustration','Illustration','Ilustración')}</small><div id="status"></div></div>
    <div id="instruments"></div>
    <div class="spread wrap"><button class="text" id="challenge">${icon('share-2',17)}${friend}</button>
    <button class="text" data-nav="saved">${icon('ticket-check',18)}${n.passport} · ${stamps().length}</button></div>
  </article>`
  $('#duel').onclick=()=>duel(api)
  $('#challenge').onclick=()=>{
    const url=new URL(location.href)
    url.searchParams.set('challenge',key)
    api.share(url.href)
  }
  refresh()
  if(p==='five')duel(api)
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
  const tips=[t('Sélectionne un point sur le globe ou propose une ville. Vise à moins de 350 km de cette escale en cinq essais.','Tap the globe or choose a city. Get within 350 km of this stop in five attempts.','Toca el globo o elige una ciudad. Acércate a menos de 350 km de esta escala en cinco intentos.'),
    t('La cible est sur le cercle, parfois derrière la Terre. La flèche donne le cap initial.','The target lies on the ring, sometimes behind Earth. The arrow shows the initial bearing.','El objetivo está en el círculo, a veces detrás de la Tierra. La flecha indica el rumbo inicial.'),
    t('Heure locale','Local time','Hora local')+' · '+clock(dest.zone)+' / '+clock('UTC')+' UTC',
    n.country+' · '+parent(dest).name,
    n.city+' · '+dest.name[0]+'… ('+dest.name.length+')']
  const headline=won?t('Signal capté !','Signal found!','¡Señal captada!'):t('Signal révélé','Signal revealed','Señal revelada')
  result.innerHTML=`<div aria-live="polite">${done?`<h3>${headline}</h3><p class="small">${t('Meilleure approche','Closest approach','Mejor aproximación')} · ${fmt(Math.min(...d))} km</p>`:`<p>${esc(tips[points.length])}</p>`}</div>
    ${log?`<ol>${log}</ol>`:''}
    <div class="flex pair">${done?`<button class="cta" data-open="${dest.id}">${n.open}${icon('arrow-right',17)}</button><button class="pill" id="another">${another}</button>`:`<button class="cta" id="attempt">${icon('crosshair',18)}${guessTitle}</button>`}</div>`
  if(done){
    if(won&&!stamps().includes(dest.id))store.write('stamps',[dest.id,...stamps()])
    result.insertAdjacentHTML('beforeend',`<div class="wrap"><button class="text" data-read="${dest.id}">${n.read} ↗</button><button class="text" data-live="${dest.id}">${n.live} ↗</button><button class="text" id="play-local">Connect ↗</button></div>`)
    $('#play-local').onclick=()=>go('community',dest.id)
    world.fly(dest,1.24,900)
    $('#another').onclick=()=>go('game','',false,{challenge:crypto.getRandomValues(new Uint32Array(1))[0].toString(36)})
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
  if(p==='five')duel(api)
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
// Short evidence-based game. Only use same-source city rows with single USD values.
const logbook=()=>{
  const results=store.read('trails',[])
  return Array.isArray(results)?results.filter(x=>x&&/^\d{4}-\d{2}-\d{2}$/.test(x.day)&&Number.isInteger(x.score)&&x.score>=0&&x.score<=5&&Array.isArray(x.ids)&&x.ids.length===5&&x.ids.every(id=>typeof id==='string'&&db[id]?.zone)):[]
}
export function passport(){
  const pages=logbook()
  if(!pages.length)return ''
  return `<section class="surface stack" id="trails"><div class="spread wrap"><h3>${duelTitle}</h3>
   <span class="accent">${t('Parcours','Journeys','Recorridos')} · ${pages.length}</span></div>
   ${pages.slice(0,7).map(r=>`<div class="stack"><div class="spread"><b>${esc(r.day)}</b> <span>${r.score} / 5</span></div>
    <div class="wrap">${r.ids.map(k=>`<button class="chip" data-open="${k}">${esc(db[k].name)}</button>`).join(' → ')}</div></div>`).join('')}</section>`
}
function winter(p){
  const rad=Math.PI/180
  return Math.round(1440/Math.PI*Math.acos(Math.max(-1,Math.min(1,Math.tan(p.lat*rad)*Math.tan(23.44*rad)))))
}
function chart(p){
  const values=climate(p).months
  return `<div class="game-chart" role="img" aria-label="${values.join(', ')} °C">
    ${values.map((v,m)=>`<span><i style="height:${Math.max(3,28+v)}px;background:hsl(${Math.max(28,192-5*v)} 72% 72%)"></i>${new Intl.DateTimeFormat(lang,{month:'narrow',timeZone:'UTC'}).format(Date.UTC(2025,m,1))}</span>`).join('')}</div>
    <small>1 · ${numeric(values[0])} °C　7 · ${numeric(values[6])} °C</small>`
}
// Canonical IDs, independent of user language. Only comparable pairs enter a round.
export function itinerary(day){
  const sorted=cities.filter(p=>p.lead).sort((a,b)=>a.id<b.id?-1:1)
  const used=new Set()
  const stops=[]
  const prices=p=>latest(p,'food')
  const ls=p=>context(p).languages
  function add(ok,build){
    const pool=sorted.filter(p=>!used.has(p.id))
    const pairs=pool.flatMap(a=>pool.filter(b=>parent(a)!==parent(b)&&ok(a,b)).map(b=>[a,b]))
    if(!pairs.length)throw Error('Missing comparable pairs')
    const salt=day+'-'+stops.length
    const [a,b]=pairs[seed(salt)%pairs.length]
    used.add(a.id);used.add(b.id)
    const pair=(seed('order-'+salt)&1)?[a,b]:[b,a]
    stops.push({target:a,pair,...build(a,b)})
  }
  add((a,b)=>climate(a)&&climate(b)&&Math.abs(climate(a).months[0]-climate(b).months[0])>=9,a=>({
    ask:t('À quelle escale appartient cette année de températures moyennes ?','Which city matches this year of monthly means?','¿A qué ciudad corresponde este año de temperaturas medias?'),
    graphic:chart(a),source:'NOAA · 1991–2020',
    value:p=>[0,6].map(m=>numeric(climate(p).months[m])+' °C').join(' / ')
  }))
  add((a,b)=>prices(a)>0&&prices(b)>prices(a)+8,()=>({
    ask:t('Dans quel pays l’indice des prix alimentaires est-il le plus bas ?','Which country has the lower food price index?','¿En qué país es menor el índice de precios de alimentos?'),
    source:ref('food')+' · EU27 = 100',
    value:p=>parent(p).name+' · '+numeric(prices(p))
  }))
  add((a,b)=>ls(b).length&&ls(a).some(l=>!ls(b).includes(l)),(a,b)=>({
    ask:t('Quelle destination a cette langue officielle ou de fait ?','Which destination has this official or de facto language?','¿Qué destino tiene este idioma oficial o de hecho?'),
    graphic:`<h2 class="accent">${esc(language(ls(a).find(l=>!ls(b).includes(l))))}</h2>`,source:'Unicode CLDR 49',
    value:p=>ls(p).map(language).join(', ')
  }))
  const origin=stops[2].target
  add((a,b)=>distance(a,origin)+800<distance(b,origin),()=>({
    ask:t('Quelle escale est la plus proche de ','Which stop is closest to ','¿Qué escala está más cerca de ')+origin.name+' ?',
    source:t('À vol d’oiseau · sphère','Great circle · sphere','En línea recta · esfera'),
    value:p=>fmt(distance(p,origin))+' km'
  }))
  add((a,b)=>winter(a)>winter(b)+120,()=>({
    ask:t('Où le jour est-il le plus long au solstice de décembre ?','Where is there more daylight at the December solstice?','¿Dónde dura más el día en el solsticio de diciembre?'),
    source:t('Estimation · horizon plat','Estimate · flat horizon','Estimación · horizonte plano'),
    value:p=>Math.floor(winter(p)/60)+' h '+String(winter(p)%60).padStart(2,'0')
  }))
  return stops
}
function duel({popup,go}){
  let round=0,score=0,day=dayKey(),stops=itinerary(day),practice=false
  function next(){
    const {target,pair,ask,graphic,source,value}=stops[round]
    popup(duelTitle,`<div class="stack round-game"><div class="spread"><b>${practice?another:day} · ${round+1} / 5</b><span>${score} pts</span></div>
      <p>${esc(ask)}</p>${graphic||''}<div class="duel">${pair.map((p,i)=>`<button data-choice="${i}">${photo(p)}<b>${esc(p.name)}</b><small>${esc(parent(p).name)}</small></button>`).join('')}</div>
      <small>${esc(source)}</small><div id="reveal" aria-live="polite"></div></div>`)
    $('#modal').scrollTop=0
    $$('[data-choice]').forEach((el,i)=>el.onclick=()=>{
      $$('[data-choice]').forEach((b,j)=>{b.disabled=true;b.classList.toggle('correct',pair[j]===target)})
      const right=pair[i]===target
      if(right)score++
      round++
      if(round===5&&!practice){
        const pages=logbook()
        if(!pages.some(r=>r.day===day))store.write('trails',[{day,score,ids:stops.map(s=>s.target.id)},...pages].slice(0,365))
      }
      $('#reveal').innerHTML=`<div class="stack"><h3 class="${right?'accent':'negative'}">${right?t('Bien vu !','Correct!','¡Correcto!'):t('À découvrir','Worth exploring','Por descubrir')} · ${score}/${round}</h3>
        ${pair.map(p=>`<div class="spread wrap"><button data-open="${p.id}" class="text">${p===target?'✓ ':''}${esc(p.name)} ↗</button><b>${esc(value(p))}</b></div>`).join('')}
        <div class="wrap"><button data-read="${target.id}" class="text accent">${n.read} ↗</button><button class="text" data-live="${target.id}">${n.live} ↗</button>${round===5?`<button data-nav="saved" class="chip">${n.passport}</button>`:''}</div>
        <div class="flex pair"><button class="pill" id="comparePair">${n.compare}</button><button class="cta" id="more">${round<5?t('Suite','Next','Siguiente'):another}</button></div></div>`
      $('#more').onclick=round<5?next:()=>{round=score=0;practice=true;stops=itinerary(crypto.getRandomValues(new Uint32Array(1))[0]);next()}
      $('#comparePair').onclick=()=>go('compare',pair[0].id,false,{to:pair[1].id})
      $('#more').focus()
    })
  }
  next()
}
