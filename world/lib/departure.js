import {$,$$,icon,esc,button,t,names as n,clock,db,cities,parent} from './catalog.js'
import {reduce} from './planet.js'
import {crossingsTitle,two} from './crossings.js'
import {family} from './vista.js'
import {score} from './wind.js'
import {evening} from './evening.js'

const scenes=[
  ['kyoto','kyoto',20,113,'Asia/Tokyo'],
  ['rio','rio-de-janeiro',-26,-59,'America/Sao_Paulo'],
  ['fjord','norway',47,-11,'Europe/Oslo']
]
const pause=t('Couper le son','Mute','Silenciar')
const surprise=t('Surprends-moi','Surprise me','Sorpréndeme')
const other=t('Autre paysage','Change scene','Otro paisaje')
const start=t('Trouver ma destination','Find my destination','Encontrar mi destino')
const follow=t('Et si je partais ?','What if I moved?','¿Y si me voy?')
const last=t('Paysage précédent','Previous landscape','Paisaje anterior')
const next=t('Paysage suivant','Next landscape','Paisaje siguiente')
const heading=t('Une planète.','One planet.','Un planeta.')
const second=t('Mille vies.','A thousand lives.','Mil vidas.')
const local=t('heure locale','local time','hora local')
const cover=t('Illustration originale, inspirée de','Original illustration inspired by','Ilustración original inspirada en')
const info=t('Dans les coulisses','Behind the scene','Entre bastidores')
const placeName=p=>p.zone?p.name:'Lofoten'
const trip=t('Explorer le globe','Explore the globe','Explorar el globo')
const guide=t('Fais pivoter la Terre, puis choisis un lieu.','Spin the Earth, then choose a place.','Gira la Tierra y elige un lugar.')
const src=s=>'media/scene-'+s+'.webp'
const darken=t('Ambiances composées dans le navigateur. Les paysages sont des illustrations générées pour WiggMap. L’horloge indique l’heure du lieu. Le ciel et la lumière du globe sont une mise en scène.',
  'Soundscapes are composed in the browser. The landscapes are illustrations generated for WiggMap. The clock shows local time. The sky and globe lighting are artistic choices.',
  'Ambientes sonoros creados en el navegador. Los paisajes son ilustraciones generadas para WiggMap. El reloj marca la hora local. El cielo y la luz del globo son composiciones artísticas.')

export function departure({stage,earth,go,notify,popup,search,share}){
  let active=0,dead=false,stop,token=0,timer,raf,queued=false
  const url=new URL(location.href)
  const focus=scenes.findIndex(s=>s[0]===url.searchParams.get('scene'))
  if(focus>=0)active=focus
  const system=$('#system'),planet=$('#planet'),pins=$('#pins')
  const film=document.createElement('div')
  film.className='skyline'
  const upper=document.createElement('div')
  upper.className='haze'
  system.prepend(film)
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
  stage.innerHTML=`<section class="hero departure" aria-label="WiggMap">
    <div class="big-sky"></div>
    <div class="opening">
      <div class="edition-label">${icon('compass',19)}Where is the grass greener?</div>
      <h1>${heading}<em>${second}</em></h1>
      <p>${t('Explore le monde, compare les villes et imagine ta vie ailleurs.','Explore the world, compare cities and imagine life somewhere else.','Explora el mundo, compara ciudades e imagina tu vida en otro lugar.')}</p>
      <button class="find" data-action="find">${icon('search',21)}${n.find}<i>${icon('arrow-right',23)}</i></button>
      <div class="quick flex"><button data-nav="match">${icon('sparkles',18)}${start}</button>
        <button data-action="random">${icon('shuffle',18)}${surprise}</button></div>
    </div>
    <div class="scene-deck">
      <div class="caption"><button data-action="sound" class="listen" aria-label="${pause}"></button>
       <div><button id="entry-local"></button><div class="ticker"><span></span><time></time>
         <button id="behind" aria-label="${info}" title="${info}">${icon('info',14)}</button></div></div></div>
      <button class="keep-going" id="keep-going">${follow} ${icon('arrow-down',16)}</button>
      <div class="revolutions"><div class="frame-controls">${button('previous-scene','chevron-left',last)}<span id="frame-count"></span>${button('following-scene','chevron-right',next)}</div>
       <div class="locations" role="group" aria-label="${other}">${scenes.map(([asset,id],k)=>`<button data-scene="${k}" aria-label="${placeName(db[id])}" title="${placeName(db[id])}"><img width="74" height="51" src="media/post-${asset}.webp" alt=""></button>`).join('')}</div>
      </div>
    </div></section>
    <div id="next-life" tabindex="-1"></div>
    <div class="journey-divider quick"><button data-nav="crossings">${icon('route')} ${crossingsTitle} ${icon('arrow-up-right',19)}</button>
     <button data-nav="game">${icon('gamepad-2')} ${n.day} ${icon('arrow-up-right',19)}</button>
     <button data-nav="stories">${icon('book-open')} ${t('Les Chroniques','Chronicles','Crónicas')} ${icon('arrow-up-right',19)}</button>
    </div>`
  const here=$('.departure')
  $('.big-sky').append(system)
  const tools=$('#tools')
  tools.innerHTML=`<button data-action="expand" id="go-earth" title="${guide}" aria-label="${trip}">${icon('maximize',17)}<span>${trip}</span></button>
   ${button('layers','layers',n.layers)}${button('reset','rotate-ccw',t('Recentrer','Recenter','Centrar'))}`
  function reset(ms=620){
    const [,,lat,lon]=scenes[active]
    earth.fly({lat,lon},1,ms)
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
      const off=x<.12*size||x>size*.89||y<.09*size||y>.64*size||z<.42||taken.length>=5||taken.some(([a,b])=>Math.hypot(x-a,y-b)<size*.15)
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
    const entry=$('#entry-local')
    entry.innerHTML=`${esc(placeName(p))}<span>, ${esc(parent(p).name)}</span> ${icon('arrow-up-right',18)}`
    entry.onclick=()=>go('place',id)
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
    const img=new Image()
    img.alt='';img.fetchPriority='high'
    img.src=src(key)
    const install=()=>{
      if(dead||request!==token)return
      const old=film.lastElementChild,oldFore=upper.lastElementChild
      const fore=img.cloneNode()
      film.append(img)
      upper.append(fore)
      active=k
      here.dataset.edition=key
      if(!start){
        const method=reduce.matches?'none':'auto'
        if(method==='auto')for(const el of [img,fore])el.animate([{opacity:0},{opacity:1}],{duration:760,easing:'ease-in-out'})
        setTimeout(()=>{old?.remove();oldFore?.remove()},800)
        const link=new URL(location.href)
        link.searchParams.set('scene',key)
        history.replaceState(history.state,'',link)
      }
      img.className=fore.className='sky-plate '+key
      reset(start?0:900)
      update()
    }
    if(start)install()
    else img.decode().then(install,()=>{if(!dead&&request===token)notify(t('Image indisponible','Image unavailable','Imagen no disponible'))})
  }
  show(active,true)
  $$('[data-scene]',here).forEach((el,i)=>el.onclick=()=>{
    if(i===active)return reset()
    show(i)
  })
  $('[data-action=previous-scene]').onclick=()=>show(active-1)
  $('[data-action=following-scene]').onclick=()=>show(active+1)
  const move=e=>{
    if(reduce.matches||e.pointerType!=='mouse'||e.buttons||queued)return
    queued=true
    raf=requestAnimationFrame(()=>{
      here.style.setProperty('--shift',((e.clientX/innerWidth-.5)*12).toFixed(2)+'px')
      queued=false
    })
  }
  here.addEventListener('pointermove',move,{passive:true})
  const bottom=$('#next-life')
  // Give deep links and keyboard jumps their final layout immediately.
  // Only the two landscape renders and terrain requests are deferred.
  tear=evening({bottom,go,popup,search,share,scene:db[scenes[active][1]]})
  const more=()=>{if(bottom.isConnected)tear.start()}
  const obs=new IntersectionObserver(entries=>{
    if(entries.some(o=>o.isIntersecting&&o.intersectionRatio>.03)){more();obs.disconnect()}
  },{threshold:.04,rootMargin:'0px 0px -96px 0px'})
  obs.observe(bottom)
  const stepDown=$('#keep-going').onclick=()=>{
    more()
    bottom.focus({preventScroll:true})
    bottom.scrollIntoView({behavior:reduce.matches?'instant':'smooth'})
  }
  if(location.hash.startsWith('#evening'))requestAnimationFrame(()=>{
    if(bottom.isConnected){more();bottom.scrollIntoView()}
  })
  const scrolled=new IntersectionObserver(([entry])=>{
    if(!dead)document.body.classList.toggle('below-hero',entry.intersectionRatio<.23)
  },{threshold:.23})
  scrolled.observe(here)
  return {paint,reset,stepDown,close(){
    scrolled.disconnect()
    document.body.classList.remove('below-hero')
    dead=true;obs.disconnect();tear?.();stop?.()
    clearTimeout(timer);cancelAnimationFrame(raf)
    clearTimeout(removeStill);ready.disconnect();still.remove()
    ring.remove();film.remove();upper.remove()
    pins.replaceChildren()
  }}
}
