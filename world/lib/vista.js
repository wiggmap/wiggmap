import {filmLink} from './voyage-status.js'
import {$,$$,icon,t,esc,button,names as n,photo,mark,parent,lang,dayKey,seed,db,clock,cities} from './catalog.js'
import {sunlight,serial,atDate} from './rhythm.js'
import {sequence,activeTrip,nextStop,two,finish,scenes,withDay} from './crossings.js'
import {breeze,score} from './wind.js'
import {reduce} from './planet.js'
import {coverFor,placeQuestion} from './guide-city.js'
import {kyotoFit} from './kyoto-thread.js'
import {intention} from './direction.js'
import {hasLiving} from './living-cities.js'

const polar='iceland norway sweden finland greenland canada united-kingdom ireland estonia denmark latvia lithuania'.split(' ')
const jungle='brazil indonesia thailand philippines vietnam colombia cambodia sri-lanka malaysia costa-rica panama jamaica madagascar singapore'.split(' ')
const high='switzerland nepal bhutan austria argentina peru bolivia new-zealand chile italy georgia pakistan slovenia'.split(' ')
const ember='morocco egypt tunisia saudi-arabia united-arab-emirates oman algeria kenya namibia tanzania mexico india jordan turkey spain'.split(' ')
const ink='japan south-korea china taiwan'.split(' ')
export function family(p){
  const q=parent(p)
  if(ink.includes(q.id))return 'ink'
  if(jungle.includes(q.id))return 'grove'
  if(polar.includes(q.id))return 'ice'
  if(high.includes(q.id))return 'peak'
  if(ember.includes(q.id))return 'ochre'
  return ['cove','peak','ochre','cove'][seed(q.id)%4]
}
export const coordinates=(lat,lon)=>Math.abs(lat).toFixed(2)+'° '+(lat<0?'S':'N')+'   '+Math.abs(lon).toFixed(2)+'° '+(lon<0?t('O','W','O'):'E')
const stopFX=t('Suspendre les effets','Pause effects','Pausar efectos')
const sound=t('Paysage sonore composé','Composed soundscape','Paisaje sonoro compuesto')
const light=t('Durée du jour','Day length','Duración del día')
const again=t('Explorer le globe','Explore the globe','Explorar el globo')
const beside=t('À découvrir aussi','Also worth a look','Descubre también')
const seasonal=t('Saisons de lumière','Seasons of light','Estaciones de luz')
const dates=opts=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',...opts})
const month=dates({month:'short'}),date=dates({day:'numeric',month:'short'})
const dur=m=>Math.floor(m/60)+' h '+two(m%60)
const pos=(n,len)=>100*n/(len-1)
const number=t('Jour de l’année','Day of year','Día del año')
const section=t('Carnet local','Local notebook','Cuaderno local')
const dayTip=t('Estimation au point indiqué, sur horizon plat. La durée du jour va du lever au coucher du soleil. Elle ne dit rien de la couverture nuageuse.',
 'Estimated at the marked coordinates on a level horizon. This measures the time between sunrise and sunset, regardless of cloud cover.',
 'Estimación en el punto indicado con horizonte plano. Se mide el tiempo entre la salida y la puesta del sol, con independencia de las nubes.')
const vignette=t('Le paysage et le son sont des créations illustratives. Les coordonnées situent le point de calcul dans l’atlas. Le relief 3D peut explorer une autre région du pays.',
 'The scene and soundtrack are artistic interpretations. The coordinates mark the atlas point used for the calculation. The terrain may show a different region of the country.',
 'La escena y el sonido son interpretaciones artísticas. Las coordenadas indican el punto del atlas usado en el cálculo. El relieve puede mostrar otra región del país.')
const tideText=t('Faire glisser pour parcourir l’année','Drag to explore the year','Desliza para recorrer el año')
function graphic(p){
  const now=serial(withDay().date||dayKey()),year=new Date(now*86400000).getUTCFullYear()
  const first=Date.UTC(year,0,1)/86400000
  const days=Date.UTC(year+1,0,1)/86400000-first
  const values=Array.from({length:days},(_,k)=>{
    const {rise,set}=sunlight(first+k,p)
    return set-rise
  })
  const low=Math.min(...values),high=Math.max(...values)
  // Same hours-to-height ratio for all places. The axis is 0–24 hours.
  const path=values.map((v,i)=>i%3?'':'M'+i+' 42V'+(41-v/36).toFixed(2)).join('')
  const line=values.map((v,i)=>(i?'L':'M')+i+' '+(41-v/36).toFixed(2)).join('')
  const exact=n=>date.format((first+n)*86400000)
  return {first,days,values,low,high,exact,year,
    html:`<div class="sun-year">
    <div class="solar-fact"><button id="light-info" aria-haspopup="dialog">${light} ${icon('info',14)}</button>
     <div><output for="year-cursor"></output><span></span></div></div>
    <div class="annual-wave" title="${tideText}">
     <svg aria-hidden="true" viewBox="0 0 ${days-1} 44" preserveAspectRatio="none">
       <path d="${path}" fill="none" stroke="currentColor" opacity=".56" stroke-width="1.1"/>
       <path d="${line}" fill="none" stroke="currentColor" stroke-width="1.4" vector-effect="non-scaling-stroke"/>
     </svg>
     <div class="sky-needle"><i></i></div>
     <input id="year-cursor" type="range" aria-label="${number} · ${light}" min="0" max="${days-1}" value="${now-first}">
     <div class="spread">${[0,3,6,9,11].map(m=>`<span>${month.format(Date.UTC(year,m,1))}</span>`).join('')}</div>
    </div></div>`}
}
const upper=t('Jour le plus long','Longest day','Día más largo')
const lower=t('Jour le plus court','Shortest day','Día más corto')
function dial(p,info,popup,go,next){
  const {first,values,low,high,exact,year}=info
  const parent=$('.sun-year'),input=$('#year-cursor')
  function paint(){
    const k=+input.value
    const time=dur(values[k])
    $('output',parent).textContent=time
    $('.solar-fact span',parent).textContent=exact(k)
    input.setAttribute('aria-valuetext',exact(k)+' · '+time)
    parent.style.setProperty('--pos',pos(k,values.length)+'%')
    parent.style.setProperty('--level',(3+values[k]/36)/44*100+'%')
    if(next){
      const {rise,set}=sunlight(first+k,db[next])
      const diff=set-rise-values[k]
      const delta=(diff>0?'+':diff<0?'−':'')+dur(Math.abs(diff))
      const note=$('#next-view small')
      note.textContent=withDay().date?delta+' '+t('de jour','daylight','de luz'):beside
      $('#next-view').title=exact(k)+' · '+light+' · '+db[next].name+' '+dur(set-rise)+' ('+delta+')'
    }
  }
  const keep=()=>{
    const url=new URL(location.href)
    url.searchParams.set('date',atDate(first+(+input.value)))
    history.replaceState(history.state,'',url)
    paint()
  }
  input.oninput=paint
  input.onchange=keep
  paint()
  $('#light-info').onclick=()=>{
    popup(seasonal,`<div class="stack"><div class="eyebrow">${esc(p.name)} · ${year}</div>
      <p>${dayTip}</p><small>${coordinates(p.lat,p.lon)}</small><small>${vignette}</small>
      ${[[high,upper],[low,lower]].map(([v,label])=>`<button class="spread wrap chip" data-extreme="${values.indexOf(v)}">
        <span>${label} · ${exact(values.indexOf(v))}</span><b>${dur(v)}</b></button>`).join('')}
      <a class="text accent" target="_blank" rel="noopener" href="https://gml.noaa.gov/grad/solcalc/solareqns.PDF">NOAA · General Solar Position Calculations ↗</a>
      ${p.zone?`<button class="cta" id="light-day">${n.live} · ${exact(+input.value)} ${icon('arrow-right',16)}</button>`:''}</div>`)
    $$('[data-extreme]').forEach(el=>el.onclick=()=>{
      input.value=el.dataset.extreme
      input.dispatchEvent(new Event('change'))
      $('#modal').close()
      input.focus()
    })
    if(p.zone)$('#light-day').onclick=()=>go('day',p.id,false,{date:atDate(first+(+input.value)),at:$('#sky-hour').dataset.slot||''})
  }
}
function seal(p,theme){
  if(p.id==='japan')return `<svg class="hanko" width="48" height="84" viewBox="0 0 48 84" aria-hidden="true"><rect x="2" y="2" width="44" height="80" rx="5" fill="#ca3a25" stroke="#ffac85" stroke-width="1.2"/><g stroke="#fff4dd" stroke-linecap="round" fill="none" stroke-width="2.8"><path d="M14 37V12l21-1-1 26M15 22l17-1M15 33h18M10 51l28-2M24 42l-1 31M22 51Q18 61 8 68M26 50Q31 61 40 65M16 65l15-1"/></g></svg>`
  if(theme==='grove')return `<svg class="surf" width="101" height="42" viewBox="0 0 104 42" aria-hidden="true">${[8,19,30].map(y=>`<path d="M0 ${y}q13-11 26 0t26 0t26 0t26 0" fill="none" stroke="currentColor" stroke-width="3"/>`).join('')}</svg>`
  if(theme==='ice')return `<svg class="ice-rose" width="58" height="58" viewBox="-30 -30 60 60" aria-hidden="true">${Array.from({length:12},(_,i)=>`<path d="M0 -3V-${i%3?16:27}" stroke="currentColor" transform="rotate(${i*30})"/>`).join('')}<circle r="20" fill="none" stroke="currentColor" stroke-dasharray="1 3"/></svg>`
  return ''
}
export const defaultCity=p=>p.zone?p:db[({japan:'kyoto',brazil:'rio-de-janeiro',portugal:'lisbon',france:'paris'})[p.id]]||p.children[0]
export function vista(p,{go,popup,notify}){
  const node=$('#vista')
  const theme=family(p),q=parent(p)
  const route=sequence(p),idx=route.ids.indexOf(p.id),explicit=activeTrip(p)
  // Without a chosen route, offer a neighbour rather than a random country.
  const near=q.children.filter(c=>c!==p),others=cities.filter(c=>c!==p&&c.lead)
  const next=explicit?route.ids[idx+1]||null:(near[seed(p.id)%Math.max(1,near.length)]||others[seed(p.id)%others.length]).id
  const info=graphic(p)
  const child=defaultCity(p)
  const short=Array.from(p.name).length
  const cover=coverFor(p)
  const intent=intention()
  const lead=p.zone?placeQuestion(p,intent,scenes[p.id]):scenes[p.id]
  const kyoto=p.id==='kyoto'
  const fit=kyoto?kyotoFit():''
  const enter=p.zone?t('Voir les chiffres et la vie locale','See figures and local life','Ver cifras y vida local'):t('Voir les chiffres du pays','See country figures','Ver cifras del país')
  const coverImage=cover?`<img alt="" class="view-landscape cover-plate" src="${esc(cover.url)}" fetchpriority="high" decoding="async">`:''
  const art=p.zone?`<canvas class="view-print" aria-hidden="true"></canvas>${coverImage||`<div class="portrait-inset">${photo(p,'',true)}</div>`}`:photo(p,'view-landscape',true)
  const atlasCTA=`<button id="to-atlas" class="cta">${enter} ${icon('arrow-down',17)}</button>`
  const flightCTA=p.zone?`<button class="pill" id="to-city-flight">${icon('earth',17)} ${t('Survoler la ville','Fly over the city','Sobrevolar la ciudad')} ${icon('arrow-right',16)}</button>`:''
  const second=`<button class="pill" data-nav="compare">${n.compare} ${icon('scale',17)}</button>`
  const simulated=t('Illustration','Illustration','Ilustración')
  const painting=t('Voir le dessin','Show drawing','Ver dibujo')
  const cinema=t('Voir la scène','Show scene','Ver escena')
  node.dataset.theme=theme
  node.dataset.country=q.iso
  node.className='vista '+(p.zone?'urban':'country')+(short>=15?' expansive':short>=9?' long':'')+(cover?' with-cover':'')
  node.style.setProperty('--letters',Math.max(4,Math.min(18,Math.max(...p.name.split(/[ -]/).map(s=>s.length)))))
  node.innerHTML=`<div class="picture">${art}</div><div class="view-shade"></div>
    <canvas id="wind" aria-hidden="true"></canvas>
    <div class="view-tools spread">
      <div class="flex">${button('exit','arrow-left',n.back)}${filmLink(p.id,t('Film','Film','Película'))}</div>
      <div class="flex">${button('find','search',n.search)}${button('share','share-2',n.link)}${mark(p)}</div>
    </div>
    <div class="view-story">
      <div class="plot-meta">${p.zone?`<button data-open="${q.id}">${esc(q.name)} ${icon('arrow-up-right',14)}</button><button id="sky-hour" hidden aria-haspopup="dialog"></button>`:`<span>${q.iso}</span><span>${coordinates(p.lat,p.lon)}</span>`}</div>
      <div class="view-headline"><h1>${esc(p.name)}</h1>${p.zone?'':seal(p,theme)}</div>
      ${fit||(lead?`<p class="verse">${esc(lead)}</p>`:'')}
      <div class="view-actions flex">${atlasCTA}${flightCTA||second}</div>
    </div>
    <div class="view-tail">
      <div class="view-mods flex">${button('sound','audio-lines',sound)}${button('fx','pause',stopFX)}</div>
      <div class="view-medium">${cover?`<button id="view-lens"></button>`:`<span>${simulated}</span>`}</div>
      <div class="next-view">
       <button id="next-view"><span><small>${next?explicit?nextStop:beside:finish}</small><b>${next?esc(db[next].name):again}</b></span>
       ${next?photo(db[next]):''}<i>${icon('arrow-right',20)}</i></button>
      </div>
    </div>`
  let hourDialog=popup
  if(cover){
    const lens=$('#view-lens',node)
    const drawing=on=>{
      node.classList.toggle('drawing',on)
      const medium=on?simulated:cover.generated?t('Illustration IA','AI illustration','Ilustración IA'):t('Visuel d’archive','Archive image','Imagen de archivo')
      lens.innerHTML=`<span>${medium}</span>${icon('images',16)}<b>${on?cinema:painting}</b>`
    }
    lens.onclick=()=>drawing(!node.classList.contains('drawing'))
    drawing(new URL(location.href).searchParams.has('at'))
    // Explicit sky-hour choices always take precedence over the fixed film still.
    hourDialog=(...args)=>{
      popup(...args)
      $$('[data-hour]',$('#modal')).forEach(b=>b.addEventListener('click',()=>drawing(true)))
    }
  }
  $('#sun-slot').innerHTML=info.html
  $('#next-view').onclick=()=>next?go('place',next,false,explicit?withDay(route.params):{}):go('globe')
  $('#to-atlas').onclick=()=>{
    const target=$('.essentials')
    target.focus({preventScroll:true})
    target.scrollIntoView({block:'start',behavior:node.classList.contains('still')||reduce.matches?'instant':'smooth'})
  }
  $('#to-city-flight',node)?.addEventListener('click',()=>go('globe',p.id,false,{pose:'flyin'},true))
  dial(p,info,popup,go,next)
  const atlas=$('#atlas-head')
  atlas.innerHTML=`<div class="spread wrap"><div class="eyebrow">${section} · ${q.iso}</div>
    <div class="flex">${button('find','search',n.search)}${button('share','share-2',n.link)}</div></div>
    <h2>${esc(p.name)}</h2><div class="spread wrap"><span>${coordinates(p.lat,p.lon)}${p.zone?' · <time id="local-time">'+clock(p.zone)+'</time>':''}</span>
    <button class="text" id="return-view">${icon('arrow-up',15)} ${t('Paysage','Landscape','Paisaje')}</button></div>`
  $('#return-view').onclick=()=>{node.focus({preventScroll:true});window.scrollTo({top:0,behavior:node.classList.contains('still')||reduce.matches?'instant':'smooth'})}
  if(child)$('#atlas-day').innerHTML=`<button class="live-entry" ${hasLiving(child.id)?'data-nav="living" data-id="'+child.id+'"':'data-live="'+child.id+'"'}>${icon('sunrise',19)} <span>${hasLiving(child.id)?t('Simulation du quotidien à','Daily life simulation in','Simulación de vida cotidiana en'):t('Simuler mes horaires et la lumière à','Simulate my schedule and daylight in','Simular mis horarios y la luz en')} <span class="live-city">${esc(child.name)}</span></span> ${icon('arrow-right',16)}</button>`
  if(kyoto)$('#atlas-day').insertAdjacentHTML('beforeend',`<button data-today class="live-entry">${icon('coffee',17)} ${t('Scénario illustré : un matin à Kyoto','Illustrated scenario: a Kyoto morning','Escenario ilustrado: una mañana en Kioto')}</button>`)
  const cleanup=breeze(node,p,theme,reduce,hourDialog,go)
  const shut=score(node,p,theme,notify)
  const time=$('#local-time',atlas)
  let timer
  function tick(){
    clearTimeout(timer)
    if(document.hidden||!time.isConnected)return
    time.textContent=clock(p.zone)
    timer=setTimeout(tick,60050-Date.now()%60000)
  }
  if(time){tick();document.addEventListener('visibilitychange',tick)}
  return ()=>{
    clearTimeout(timer)
    document.removeEventListener('visibilitychange',tick)
    cleanup()
    shut()
  }
}
