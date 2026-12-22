import {$,$$,icon,esc,button,t,lang,names as n,clock,db,cities,countries,parent} from './catalog.js'
import {isReal,realityURL} from './reality-cities.js'
import {reduce} from './planet.js'
import {crossingsTitle,two} from './crossings.js'
import {family} from './vista.js'
import {score} from './wind.js'
import {evening} from './evening.js'
import {sets} from './street-places.js'

const scenes=[
  ['kyoto','kyoto',20,113,'Asia/Tokyo'],
  ['rio','rio-de-janeiro',-26,-59,'America/Sao_Paulo'],
  ['fjord','norway',47,-11,'Europe/Oslo']
]
const pause=t('Couper le son','Mute','Silenciar')
const surprise=t('Surprends-moi','Surprise me','Sorpréndeme')
const other=t('Autre paysage','Change scene','Otro paisaje')
const last=t('Paysage précédent','Previous landscape','Paisaje anterior')
const next=t('Paysage suivant','Next landscape','Paisaje siguiente')
const heading=t('Une planète.','One planet.','Un planeta.')
const second=t('Mille vies.','A thousand lives.','Mil vidas.')
const local=t('heure locale','local time','hora local')
const cover=t('Illustration générée par IA, inspirée de','AI-generated illustration inspired by','Ilustración generada por IA inspirada en')
const info=t('Dans les coulisses','Behind the scene','Entre bastidores')
const placeName=p=>p.zone?p.name:'Lofoten'
const firstStreet=isReal('paris')?'paris':'kyoto'
const realityName=firstStreet==='paris'?'Reality 360° · '+t('Paris','Paris','París'):'Reality 360°'
const reality=firstStreet==='paris'?t('Explorer le Marais','Explore Le Marais','Explorar Le Marais'):t('Explorer Kyoto','Explore Kyoto','Explorar Kioto')
const trip=t('Explorer le globe','Explore the globe','Explorar el globo')
const guide=t('Fais pivoter la Terre, puis choisis un lieu.','Spin the Earth, then choose a place.','Gira la Tierra y elige un lugar.')
const src=s=>'media/life-'+s+'.webp'
function stillFor(key){
  const image=new Image()
  image.alt=''
  image.fetchPriority='high'
  image.src=src(key)
  return image
}
// Start the selected street before the heavier globe textures on a cold visit.
// Direct links to a game, guide or panorama do not fetch this artwork.
const firstRoute=new URLSearchParams(location.search)
let firstStill
if(!firstRoute.has('view')||firstRoute.get('view')==='home'){
  const scene=scenes.find(([key])=>key===firstRoute.get('scene'))||scenes[0]
  firstStill=stillFor(scene[0])
}
const darken=t('Ambiances composées dans le navigateur. Les paysages sont des illustrations générées pour WiggMap. L’horloge indique l’heure du lieu. Le ciel et la lumière du globe sont une mise en scène.',
  'Soundscapes are composed in the browser. The landscapes are illustrations generated for WiggMap. The clock shows local time. The sky and globe lighting are artistic choices.',
  'Ambientes sonoros creados en el navegador. Los paisajes son ilustraciones generadas para WiggMap. El reloj marca la hora local. El cielo y la luz del globo son composiciones artísticas.')

export function departure({stage,earth,go,notify,popup,search,share}){
  let active=0,dead=false,stop,token=0,timer,raf,queued=false
  const url=new URL(location.href)
  const focus=scenes.findIndex(s=>s[0]===url.searchParams.get('scene'))
  if(focus>=0)active=focus
  const system=$('#system'),planet=$('#planet'),pins=$('#pins')
  const skyline=document.createElement('div')
  skyline.className='skyline'
  const upper=document.createElement('div')
  upper.className='haze'
  system.prepend(skyline)
  system.append(upper)
  const ring=document.createElement('div')
  ring.className='latitudes'
  ring.innerHTML=`<svg aria-hidden="true" viewBox="-250 -250 500 500"><circle r="233" fill="none" stroke="white" opacity=".35" stroke-width=".5" stroke-dasharray=".8 6.46"/>
    <path d="M -228 -80 A 242 242 0 0 1 173 -169 M228 -80 A242 242 0 0 1 238 44" fill="none" stroke="white" opacity=".24" stroke-width=".55"/>
    <path d="M-205 -133 h12m-6 -6v12M128 -205 h10m-5 -5v10" stroke="#fef5d0" stroke-width=".9"/>
    </svg>`
  planet.prepend(ring)
  // Keep the first render in place until the worker's first frame reaches
  // the compositor. The texture and projection match the live scene.
  const still=new Image()
  still.className='orbit-still'
  still.alt=''
  still.fetchPriority='high'
  still.src='media/sphere-'+scenes[active][0]+'.webp'
  planet.prepend(still)
  let removeStill
  const ready=new MutationObserver(reveal)
  function reveal(){
    if(!planet.dataset.engine)return
    ready.disconnect()
    removeStill=setTimeout(()=>still.remove(),2350)
    if(!reduce.matches)still.animate([{opacity:1,offset:0},{opacity:1,offset:.46},{opacity:0}],{duration:2180,fill:'forwards'})
  }
  ready.observe(planet,{attributes:true,attributeFilter:['data-engine']})
  reveal()
  stage.innerHTML=`<section class="hero departure" data-scale="street" aria-label="WiggMap">
    <div class="big-sky"></div>
    <div class="streetlight" aria-hidden="true"></div>
    <div class="opening">
      <div class="edition-label">${icon('compass',19)}${t('Atlas interactif','Interactive atlas','Atlas interactivo')} · ${countries.length} ${t('pays','countries','países')}</div>
      <h1 id="life-title" aria-live="polite" aria-atomic="true"></h1>
      <p id="promise"></p>
      <div class="street-actions">
        <a id="open-reality" aria-label="WiggMap ${realityName} · ${reality}" href="${esc(realityURL(firstStreet,lang))}">
          <svg width="28" height="28" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M5 10V4h6m10 0h6v6M5 22v6h6m10 0h6v-6"/>
            <path d="M10 11C-2 12-2 20 15 20s17-8 7-9M12 17l3 3-3 3"/><circle cx="16" cy="13" r="2" fill="currentColor"/>
          </svg>
          <span><small>${realityName}</small>${reality}</span>${icon('arrow-up-right',19)}
        </a>
        <button class="find" data-action="find">${icon('search',19)}${t('Chercher un lieu','Search places','Buscar un lugar')}</button>
      </div>
      <div class="quick flex"><button id="enter-street"></button><button id="taste"></button></div>
    </div>
    <div class="local-time"><button id="entry-local"></button><div class="ticker"><span></span><time></time>
      <button id="behind" aria-label="${info}" title="${info}">${icon('info',15)}</button></div>
      <button id="skyline-link">${icon('mountain-snow',16)}${t('Horizon 360°','360° horizon','Horizonte 360°')}</button></div>
    <div class="scene-deck">
      <div class="revolutions">
        <div class="frame-controls">${button('previous-scene','chevron-left',last)}<span id="frame-count"></span>${button('following-scene','chevron-right',next)}</div>
        <div class="locations" role="group" aria-label="${other}">${scenes.map(([asset,id],k)=>`<button data-scene="${k}" aria-label="${placeName(db[id])}" title="${placeName(db[id])}"><img width="74" height="51" src="media/life-${asset}-sm.webp" alt=""></button>`).join('')}</div>
      </div>
      <button class="keep-going" id="keep-going">${icon('arrow-down',16)}${t('Au fil des rues','At street level','A pie de calle')}</button>
      <div class="caption"><button data-action="sound" class="listen" aria-label="${pause}"></button>
       <button id="altitude" aria-pressed="false"></button></div>
    </div></section>
    <section class="atlas-streets" tabindex="-1">
      <header><div><div class="eyebrow">${t('Scènes générées par IA · Photographies d’archives','AI-generated scenes · Archive photographs','Escenas generadas por IA · Fotos de archivo')}</div>
        <h2>${t('De quel côté <em>de la rue ?</em>','Which side <em>of the street?</em>','¿A qué lado <em>de la calle?</em>')}</h2></div>
        <button class="text" data-action="random">${icon('shuffle',17)}${surprise}</button></header>
      <div class="atlas-stops">${['kyoto','rio-de-janeiro'].map((id,i)=>`<button data-street="${id}">
        <img decoding="async" alt="" src="media/cinema/${sets[id].cover}-sm.webp">
        <span>${esc(db[id].name)} · ${esc(parent(db[id]).name)}</span>
        <strong>${esc(sets[id].name)}</strong>
        <small>${i?t('Des balcons à la plage','From the balconies to the beach','De los balcones a la playa'):t('Promenade libre · 3D ou 360°','Free walk · 3D or 360°','Paseo libre · 3D o 360°')} ${icon('arrow-up-right',19)}</small>
      </button>`).join('')}</div>
      <div class="archive-line">
        <span>${t('Les archives','The archive','El archivo')}</span>
        <button data-archive="yasaka">${icon('image',17)} Higashiyama <small>2019</small></button>
        <button data-archive="katsura">${icon('orbit',18)} Arashiyama <small>360°</small></button>
        <button data-archive="ipanema">${icon('image',17)} Ipanema <small>2010</small></button>
      </div>
    </section>
    <div id="next-life" tabindex="-1" hidden></div>
    <div class="journey-divider quick"><button data-nav="crossings">${icon('route')} ${crossingsTitle} ${icon('arrow-up-right',19)}</button>
     <button data-nav="game">${icon('gamepad-2')} ${n.day} ${icon('arrow-up-right',19)}</button>
     <button data-nav="stories">${icon('book-open')} ${t('Les Chroniques','Chronicles','Crónicas')} ${icon('arrow-up-right',19)}</button>
    </div>`
  const here=$('.departure')
  $$('[data-archive]',stage).forEach(btn=>btn.onclick=()=>{
    const doc=btn.dataset.archive
    go('place',doc==='ipanema'?'rio-de-janeiro':'kyoto',false,{scene:'street',stand:doc==='katsura'?5:0,doc})
  })
  $('.big-sky').append(system)
  const tools=$('#tools')
  tools.innerHTML=`<button data-action="expand" id="go-earth" title="${guide}" aria-label="${trip}">${icon('maximize',17)}<span>${trip}</span></button>
   ${button('layers','layers',n.layers)}${button('reset','rotate-ccw',t('Recentrer','Recenter','Centrar'))}`
  function reset(ms=620){
    const [,,lat,lon]=scenes[active]
    earth.fly({lat,lon},1,ms)
  }
  let orbit=false,travel
  const lite=navigator.connection?.saveData||url.searchParams.has('lite')
  const streets=[
    t('à Kyoto ?','in Kyoto?','en Kioto?'),t('à Rio ?','in Rio?','en Río?'),t('aux Lofoten ?','in Lofoten?','en Lofoten?')
  ]
  const tryIt=t('Vivre une journée','Try a day there','Vivir un día')
  const goUp=t('Voir depuis l’espace','View from space','Ver desde el espacio')
  const goDown=t('Voir le paysage','View the landscape','Ver el paisaje')
  const lift=$('#altitude')
  function headline(){
    const before=t('Et si tu vivais','What if you lived','¿Y si vivieras')
    $('#life-title').innerHTML=orbit?`${heading} <em>${second}</em>`:`${before} <em>${streets[active]}</em>`
    $('#promise').textContent=orbit?t('Laquelle est la tienne ? Explore les rues à 360° et garde les quartiers où tu te verrais vivre.','Which one is yours? Explore streets in 360° and save the neighbourhoods you could call home.','¿Cuál es la tuya? Recorre las calles en 360° y guarda los barrios donde te gustaría vivir.'):
      t('Entre dans le paysage, découvre le quotidien sur place et compare ton budget.','Step inside, explore daily life and compare your budget.','Entra en la escena, descubre la vida cotidiana y compara tu presupuesto.')
  }
  function altitude(change,animate=false){
    const start=animate&&!reduce.matches&&!lite&&planet.getBoundingClientRect()
    travel?.cancel()
    orbit=change
    here.dataset.scale=orbit?'orbit':'street'
    // Keep visual and keyboard order aligned as the view changes.
    const actions=$('.street-actions',here),lead=$(orbit?'#open-reality':'#enter-street')
    if(actions.firstElementChild!==lead){
      $('.quick',here).prepend(actions.firstElementChild)
      actions.prepend(lead)
    }
    headline()
    lift.ariaPressed=String(orbit)
    lift.innerHTML=`${orbit?goDown:goUp} ${icon(orbit?'arrow-down':'arrow-up',17)}`
    if(orbit){
      const cover='media/scene-'+scenes[active][0]+'.webp'
      here.style.setProperty('--space-view','url("'+cover+'")')
      upper.innerHTML=`<img alt="" class="sky-plate ${scenes[active][0]}" src="${cover}">`
    }
    if(start){
      // Move the same interactive Earth. Resize its backing surface only once.
      const end=planet.getBoundingClientRect()
      const dx=start.x-end.x+(start.width-end.width)/2
      const dy=start.y-end.y+(start.height-end.height)/2
      const base='translate(-50%,-50%)'
      if(end.width>0)travel=planet.animate([
        {transform:`${base} translate(${dx}px,${dy}px) scale(${start.width/end.width})`},
        {transform:base}
      ],{duration:930,easing:'cubic-bezier(.22,.72,.24,1)'})
    }
    if(animate)reset(650)
    if(earth.renderer)paint(earth)
  }
  lift.onclick=()=>{
    altitude(!orbit,true)
    const link=new URL(location.href)
    if(orbit)link.searchParams.set('band','orbit')
    else link.searchParams.set('band','street')
    history.replaceState(history.state,'',link)
  }
  const street=$('.streetlight')
  const effects=()=>{
    const p=db[scenes[active][1]]
    if(!orbit)headline()
    const primary=$('#enter-street')
    const action=p.zone?t('Entrer à ','Enter ','Entrar en ')+(active?t('Rio','Rio','Río'):p.name):t('Voir la Norvège','See Norway','Ver Noruega')
    primary.innerHTML=`${icon('navigation',21)}${esc(action)} ${icon('arrow-up-right',19)}`
    primary.onclick=()=>p.zone?(orbit?go('globe',p.id,false,{pose:'flyin'}):go('place',p.id,false,{scene:'street'})):go('place',p.id)
    $('#taste').innerHTML=`${icon('sunrise',17)}${tryIt}`
    $('#taste').ariaLabel=tryIt+' · '+placeName(p)
    $('#taste').onclick=()=>go('place',p.id,false,{scene:'trial'})
    if(!reduce.matches){
      $('#life-title em').animate([{opacity:0,translate:'0 .14em',filter:'blur(8px)'},{opacity:1,translate:'0',filter:'blur(0px)'}],{duration:560,easing:'cubic-bezier(.16,.73,.32,1)'})
    }
    street.innerHTML=''
    if(!reduce.matches&&!lite){
      for(let i=0;i<16;i++){
        const point=document.createElement('i')
        point.style.left=(43+(i*29%55))+'%'
        point.style.top=(10+(i*37%66))+'%'
        point.style.animationDelay=-(i*1.17%3)+'s'
        point.style.animationDuration=(4+i%3*.45)+'s'
        street.append(point)
      }
    }
    if(orbit)altitude(true)
  }
  let points=[]
  let tear=()=>{}
  function paint(model){
    if(!points.length||!model.size||dead)return
    const size=model.size
    const taken=[]
    for(let i=0;i<points.length;i++){
      const p=points[i],el=pins.children[i]
      if(!el)return
      const [x,y,z]=model.xy(p)
      const off=(!orbit&&i>0)||x<.12*size||x>size*.89||y<.09*size||y>.64*size||z<.42||taken.length>=5||taken.some(([a,b])=>Math.hypot(x-a,y-b)<size*.15)
      el.hidden=off
      if(off)continue
      el.style.left=(x/size*100)+'%'
      el.style.top=(y/size*100)+'%'
      el.classList.toggle('left',x>size*.67)
      taken.push([x,y])
    }
  }
  function update(){
    clearTimeout(timer)
    const [,id,,,zone]=scenes[active],p=db[id]
    effects()
    const entry=$('#entry-local')
    entry.innerHTML=`${esc(placeName(p))}<span>, ${esc(parent(p).name)}</span> ${icon('arrow-up-right',18)}`
    entry.onclick=()=>go('place',id)
    const sunrise=$('#skyline-link')
    sunrise.hidden=!p.zone
    sunrise.onclick=()=>go('globe',id,false,{pose:'horizon',at:'rise'})
    const tick=()=>{
      if(dead)return
      const now=new Date()
      $('.ticker time').textContent=clock(zone,now)+' · '+local
      timer=setTimeout(tick,(60-now.getSeconds())*1000)
    }
    tick()
    $('#frame-count').innerHTML=two(active+1)+'<span> / 03</span>'
    $('#behind').onclick=()=>popup(info,`<div class="stack"><b>${cover} ${esc(placeName(p))}</b><p>${darken}</p>
       <button class="pill" data-action="about">${n.source} ${icon('arrow-right',16)}</button></div>`)
    const listening=$('.listen').ariaPressed==='true'
    stop?.()
    stop=score(here,p,family(p),notify)
    if(listening)$('.listen').click()
    $$('[data-scene]',here).forEach((el,k)=>el.ariaPressed=String(active===k))
    points=[p,...cities.filter(c=>c!==p)]
    pins.innerHTML=points.map((c,i)=>`<button hidden data-open="${c.id}" aria-label="${esc(c.name)}" class="${i?'minor':'major'}"><span>${esc(c.name)} ${icon('arrow-up-right',13)}</span></button>`).join('')
    if(earth.renderer)paint(earth)
    tear.updateScene?.(p)
  }
  function show(k,start=false){
    const request=++token
    k=(k+scenes.length)%scenes.length
    const key=scenes[k][0]
    const img=firstStill?.getAttribute('src')===src(key)?firstStill:stillFor(key)
    firstStill=null
    const install=()=>{
      if(dead||request!==token)return
      const old=skyline.lastElementChild
      skyline.append(img)
      active=k
      here.dataset.edition=key
      if(!start){
        if(!reduce.matches&&!orbit)img.animate([{opacity:0},{opacity:1}],{duration:760,easing:'ease-in-out'})
        setTimeout(()=>{old?.remove()},800)
        const link=new URL(location.href)
        link.searchParams.set('scene',key)
        link.searchParams.set('band',orbit?'orbit':'street')
        history.replaceState(history.state,'',link)
      }
      img.className='life-still '+key
      reset(start?0:900)
      update()
    }
    if(start)install()
    else img.decode().then(install,()=>{if(!dead&&request===token)notify(t('Image indisponible','Image unavailable','Imagen no disponible'))})
  }
  show(active,true)
  altitude(url.searchParams.get('band')==='orbit'||(!url.searchParams.has('band')&&focus<0))
  $$('[data-scene]',here).forEach((el,i)=>el.onclick=()=>{
    if(i===active)return reset()
    show(i)
  })
  $('[data-action=previous-scene]').onclick=()=>show(active-1)
  $('[data-action=following-scene]').onclick=()=>show(active+1)
  const move=e=>{
    if(reduce.matches||lite||orbit||e.pointerType!=='mouse'||e.buttons||queued)return
    queued=true
    raf=requestAnimationFrame(()=>{
      here.style.setProperty('--shift',((e.clientX/innerWidth-.5)*12).toFixed(2)+'px')
      queued=false
    })
  }
  here.addEventListener('pointermove',move,{passive:true})
  const bottom=$('#next-life')
  $('#keep-going').onclick=()=>{
    const streets=$('.atlas-streets')
    streets.focus({preventScroll:true})
    streets.scrollIntoView({behavior:reduce.matches?'instant':'smooth'})
  }
  const stepDown=()=>{
    if(!bottom.isConnected)return
    if(bottom.hidden){
      bottom.hidden=false
      tear=evening({bottom,go,popup,search,share,scene:db[scenes[active][1]]})
      tear.start()
    }
    bottom.focus({preventScroll:true})
    bottom.scrollIntoView({behavior:reduce.matches?'instant':'smooth'})
  }
  if(location.hash.startsWith('#evening'))requestAnimationFrame(stepDown)
  const scrolled=new IntersectionObserver(([entry])=>{
    if(!dead)document.body.classList.toggle('below-hero',entry.intersectionRatio<.23)
  },{threshold:.23})
  scrolled.observe(here)
  // Native lazy loading fetches both large stills while the globe is still
  // loading. Leave the low-resolution prints until the reader approaches.
  const prints=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(dead||!entry.isIntersecting)continue
      const img=entry.target
      prints.unobserve(img)
      const full=new Image()
      full.src=img.src.replace('-sm.webp','.webp')
      full.alt=''
      full.decode().then(()=>{
        if(!dead&&img.isConnected)img.replaceWith(full)
      }).catch(()=>{ /* The thumbnail remains visible when offline. */ })
    }
  },{rootMargin:'0px 0px 32px'})
  document.querySelectorAll('.atlas-stops img').forEach(img=>prints.observe(img))
  return {paint,reset,stepDown,scene:()=>scenes[active][1],inSpace:()=>orbit,close(){
    scrolled.disconnect()
    prints.disconnect()
    document.body.classList.remove('below-hero')
    dead=true;tear?.();stop?.()
    clearTimeout(timer);cancelAnimationFrame(raf);travel?.cancel()
    clearTimeout(removeStill);ready.disconnect();still.remove()
    ring.remove();skyline.remove();upper.remove()
    pins.replaceChildren()
  }}
}
