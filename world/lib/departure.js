import {$,$$,icon,esc,button,t,lang,names as n,clock,db,cities,countries,parent} from './catalog.js'
import {startHere,discover,invite} from './first-step.js'
import {reduce} from './planet.js'
import {family} from './vista.js'
import {score} from './wind.js'
import {palettes} from './palettes.js'

const scenes=[
  ['kyoto','kyoto',20,113,'Asia/Tokyo'],
  ['rio','rio-de-janeiro',-26,-59,'America/Sao_Paulo'],
  ['fjord','norway',47,-11,'Europe/Oslo']
]
const pause=t('Couper le son','Mute','Silenciar')
const other=t('Autre paysage','Change scene','Otro paisaje')
const heading=t('Une planète.<br>Mille vies.','One planet.<br>A thousand lives.','Un planeta.<br>Mil vidas.')
const second=t('Laquelle est la tienne ?','Which one is yours?','¿Cuál es la tuya?')
// The second door leads into the city shown behind it.
const doorway={
  kyoto:['data-open="kyoto"',t('Découvrir Kyoto','Explore Kyoto','Descubrir Kioto')],
  rio:['data-open="rio-de-janeiro"',t('Découvrir Rio','Explore Rio','Descubrir Río')],
  fjord:['data-open="norway"',t('Découvrir la Norvège','Discover Norway','Descubrir Noruega')]
}
const local=t('heure locale','local time','hora local')
const cover=t('Illustration générée par IA, inspirée de','AI-generated illustration inspired by','Ilustración generada por IA inspirada en')
const info=t('Dans les coulisses','Behind the scene','Entre bastidores')
const placeName=p=>p.zone?p.name:'Lofoten'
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

export function departure({stage,earth,go,notify,popup,search,share,match}){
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
  stage.innerHTML=`<section class="hero departure welcome" data-scale="street" aria-label="WiggMap">
    <div class="big-sky"></div>
    <div class="streetlight" aria-hidden="true"></div>
    <div class="opening">
      <div class="edition-label">${icon('compass',19)}${t('Explorer le monde','Explore the world','Explora el mundo')} <i></i> ${countries.length} ${t('pays','countries','países')}</div>
      <h1 id="life-title" aria-live="polite" aria-atomic="true"></h1>
      <p id="promise">${t('Explore '+countries.length+' pays et '+cities.length+' villes. Compare les salaires, les prix et les conditions de vie.','Explore '+countries.length+' countries and '+cities.length+' cities. Compare salaries, prices and living conditions.','Explora '+countries.length+' países y '+cities.length+' ciudades. Compara los salarios, los precios y las condiciones de vida.')}</p>
      ${startHere()}
    </div>
    <div class="local-time"><button id="entry-local"></button><div class="ticker"><span></span><time></time>
      <button id="behind" aria-label="${info}" title="${info}">${t('IA','AI','IA')} ${icon('info',14)}</button></div>
    </div>
    <div class="scene-deck">
      <div class="revolutions">
        <div class="locations" role="group" aria-label="${other}">${scenes.map(([asset,id],k)=>`<button data-scene="${k}" aria-label="${placeName(db[id])}" title="${placeName(db[id])}"><img width="74" height="51" src="media/life-${asset}-sm.webp" alt=""></button>`).join('')}</div>
      </div>
      <div class="caption"><button data-action="sound" class="listen" aria-label="${pause}"></button>
       <button id="altitude" aria-pressed="false"></button></div>
    </div></section>
    ${discover()}
    <div id="next-life" tabindex="-1" hidden></div>`
  const here=$('.departure')
  const leaveWelcome=invite({go,search,match})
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
  const goUp=t('Voir le globe','View globe','Ver el globo')
  const goDown=t('Retour sur Terre','Back to Earth','Volver a la Tierra')
  const lift=$('#altitude')
  const compact=matchMedia('(max-width:740px), (max-width:980px) and (max-aspect-ratio:4/5), (max-width:980px) and (max-height:520px)')
  const inertMini=()=>{planet.inert=compact.matches&&!orbit}
  compact.addEventListener('change',inertMini)
  $('#life-title').innerHTML=`${heading} <em>${second}</em>`
  function altitude(change,animate=false){
    const start=animate&&!reduce.matches&&!lite&&planet.getBoundingClientRect()
    travel?.cancel()
    orbit=change
    inertMini()
    here.dataset.scale=orbit?'orbit':'street'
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
      if(end.width>0&&start.width>0)travel=planet.animate([
        {transform:`${base} translate(${dx}px,${dy}px) scale(${start.width/end.width})`},
        {transform:base}
      ],{duration:930,easing:'cubic-bezier(.22,.72,.24,1)'})
    }
    if(animate)reset(650)
    if(earth.renderer)paint(earth)
  }
  lift.onclick=()=>{
    here.scrollIntoView({block:'start',behavior:'instant'})
    altitude(!orbit,true)
    const link=new URL(location.href)
    if(orbit)link.searchParams.set('band','orbit')
    else link.searchParams.set('band','street')
    history.replaceState(history.state,'',link)
  }
  const street=$('.streetlight')
  const effects=()=>{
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
    const own=palettes[id]
    if(own)here.style.setProperty('--h',own[0])
    const [route,label]=doorway[scenes[active][0]]
    $('#doorway').innerHTML=`<button ${route}>${icon('map-pin',21)}<span>${label}</span></button>`
    const entry=$('#entry-local')
    entry.innerHTML=`<i aria-hidden="true"></i>${esc(placeName(p))}<span>, ${esc(parent(p).name)}</span> ${icon('arrow-up-right',18)}`
    entry.onclick=()=>go('place',id)
    const tick=()=>{
      if(dead)return
      const now=new Date()
      $('.ticker time').textContent=clock(zone,now)+' · '+local
      timer=setTimeout(tick,(60-now.getSeconds())*1000)
    }
    tick()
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
  altitude(url.searchParams.get('band')==='orbit')
  $$('[data-scene]',here).forEach((el,i)=>el.onclick=()=>{
    if(i===active)return reset()
    show(i)
  })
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
  const stepDown=()=>{
    if(!bottom.isConnected)return
    if(bottom.hidden){
      bottom.hidden=false
      import('./evening.js').then(({evening})=>{
        if(dead)return
        tear=evening({bottom,go,popup,search,share,scene:db[scenes[active][1]]})
        tear.start()
        bottom.scrollIntoView({behavior:'instant'})
      })
    }
    bottom.focus({preventScroll:true})
    bottom.scrollIntoView({behavior:reduce.matches?'instant':'smooth'})
  }
  if(location.hash.startsWith('#evening'))requestAnimationFrame(stepDown)
  const scrolled=new IntersectionObserver(([entry])=>{
    if(!dead)document.body.classList.toggle('below-hero',entry.intersectionRatio<.23)
  },{threshold:.23})
  scrolled.observe(here)
  return {paint,reset,stepDown,scene:()=>scenes[active][1],inSpace:()=>orbit,close(){
    leaveWelcome()
    compact.removeEventListener('change',inertMini)
    planet.inert=false
    scrolled.disconnect()
    document.body.classList.remove('below-hero')
    dead=true;tear?.();stop?.()
    clearTimeout(timer);cancelAnimationFrame(raf);travel?.cancel()
    clearTimeout(removeStill);ready.disconnect();still.remove()
    ring.remove();skyline.remove();upper.remove()
    pins.replaceChildren()
  }}
}
