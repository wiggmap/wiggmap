import { $, $$, names as n, t, icon, esc, button, parent, db, cities, clock, photo, dayKey, seed, store, fmt, byValue, field, number, usd } from './catalog.js'
import {distance,project,equidistant} from './planet.js'
const limit=5,target=350
const daily=t('Signal du jour','Daily signal','Señal del día')
const practice=t('Vol libre','Free flight','Vuelo libre')
const friend=t('Même défi','Same challenge','Mismo reto')
const another=t('Nouvelle partie','New round','Nueva partida')
const guessTitle=t('Proposer une ville','Guess a city','Proponer una ciudad')
const duelTitle=t('Le juste loyer','Rent radar','Duelo de alquileres')
const choose=t('Où le loyer indiqué est-il le plus bas ?','Which place has the lower listed rent?','¿Dónde es más bajo el alquiler indicado?')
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
function duel({popup,go}){
  let round=0,score=0
  const pool=cities.filter(p=>p.lead&&number(p,'rent')>0)
  const pick=()=>pool[Math.floor(Math.random()*pool.length)]
  function next(){
    let a=pick(),b=pick()
    while(number(a,'rent')===number(b,'rent'))b=pick()
    const pair=[a,b]
    popup(duelTitle,`<div class="stack"><div class="spread"><b>${round+1} / 5</b><span>${score} pts</span></div>
      <p>${choose}</p><div class="duel">${pair.map((p,i)=>`<button data-choice="${i}">${photo(p)}<b>${esc(p.name)}</b></button>`).join('')}</div>
      <p class="small">${t('Habitations et quartiers variables. Estimations mensuelles WiggMap en USD.','Housing and areas vary. WiggMap monthly estimates in USD.','Viviendas y barrios diferentes. Estimaciones mensuales de WiggMap en USD.')}</p><div id="reveal"></div></div>`)
    $$('[data-choice]').forEach((el,i)=>el.onclick=()=>{
      $$('[data-choice]').forEach(b=>b.disabled=true)
      const right=number(pair[i],'rent')<number(pair[1-i],'rent')
      if(right)score++
      round++
      $('#reveal').innerHTML=`<div class="stack"><h3 class="${right?'accent':'negative'}">${right?t('Bien vu !','Correct!','¡Correcto!'):t('Presque…','Not quite','Casi…')} · ${score}/${round}</h3>
        ${pair.map(p=>`<div><b>${esc(p.name)} · ${usd(number(p,'rent'))}</b><p class="small">${esc(field(p,'rent').hint)}</p></div>`).join('')}
        <div class="flex pair"><button class="pill" id="comparePair">${n.compare}</button><button class="cta" id="more">${round<5?t('Suite','Next','Siguiente'):another}</button></div></div>`
      $('#more').onclick=round<5?next:()=>{round=score=0;next()}
      $('#comparePair').onclick=()=>go('compare',a.id,false,{to:b.id})
      $('#more').focus()
    })
  }
  next()
}
