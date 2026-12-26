// One screening lives inside the existing city header. No extra history entry.
import {$,$$,t,icon,esc} from './catalog.js'
import {askLater} from './my-life.js'
import {reduce} from './planet.js'
import {approach} from './voyage-orbit.js'
import {chapter,credits} from './kyoto-cues.js'
import {credits as originalCredits,source as originalFile} from './films.js'

const pause=t('Pause','Pause','Pausa'), resume=t('Reprendre','Continue','Continuar')
const replay=t('Revoir la traversée','Replay the journey','Volver a ver el viaje')
const skip=t('Passer','Skip','Saltar'), details=t('Sources et prises de vues','Footage and credits','Imágenes y créditos')
const speaker=muted=>`<svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4 5 9H2v6h3l6 5z"/><path d="${muted?'m16 9 6 6m0-6-6 6':'M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14'}"/></svg>`
const guide=t('Découvrir Kyoto','Explore Kyoto','Descubrir Kioto')
const budget=t('Et avec mon budget ?','What about my budget?','¿Y con mi presupuesto?')
const error=t('Le film ne se charge pas. La visite reste accessible.','Film unavailable. You can still explore Kyoto.','La película no se carga. Puedes seguir explorando Kioto.')
const retry=t('Réessayer','Try again','Reintentar')
const seen=new Set()
// The question belongs to the image and is only revealed on pause.
const prompts=[
  t('Tu viens pour quelques jours ou tu imagines déjà ton quotidien ?','A few days away, or could this be home?','¿Unos días de viaje o te ves viviendo aquí?'),
  t('À quoi ressemblait cette ville avant ton arrivée ?','What did the city look like before you arrived?','¿Cómo era la ciudad antes de tu llegada?'),
  t('Combien de minutes de trajet en plus accepterais-tu pour un loyer plus bas ?','How many extra minutes would you commute for lower rent?','¿Cuántos minutos más de trayecto aceptarías por un alquiler más bajo?'),
  t('Quand on rate le dernier train, comment rentre-t-on chez soi ?','How do people get home if they miss the last train?','¿Cómo vuelve la gente a casa si pierde el último tren?'),
  t('Une fois le loyer payé, que te resterait-il pour les courses et les sorties ?','After rent, what would you have left for groceries and nights out?','Después de pagar el alquiler, ¿cuánto te quedaría para la compra y para salir?'),
  t('La rue te plaît. Qu’est-ce qui pourrait te faire hésiter à y vivre ?','You like the street. What might put you off living here?','Te gusta la calle. ¿Qué te haría dudar a la hora de vivir aquí?')
]
const choices=[
  [guide,'.cy-scene'],
  [t('Lire les chroniques','Read the stories','Leer las crónicas'),'.ct-read'],
  [t('Comparer les loyers','Compare rents','Comparar alquileres'),'.essentials'],
  [t('Préparer une question','Prepare a question','Preparar una pregunta'),'.cy-ask'],
  [budget,'.cy-mine'],
  [t('Vivre à Kyoto','Living in Kyoto','Vivir en Kioto'),'.cy-know']
]

// Reuse the visitor's actual globe, including its initial position and zoom.
// Keep the pre-rendered flight underneath for low-memory devices or late tiles.
function liveAtlas(earth,p,origin,sky){
  if(!origin||!earth?.renderer||!earth.host.isConnected||reduce.matches)return
  const globe=earth.host,anchor=document.createComment('globe')
  const original={lat:earth.lat,lon:earth.lon,zoom:earth.zoom}
  globe.before(anchor)
  // The compositing canvas must be the first canvas in the sky container.
  sky.hidden=false
  sky.append(globe)
  let orbit
  const close=()=>{
    orbit?.close()
    anchor.replaceWith(globe)
    Object.assign(earth,original)
    sky.hidden=true
  }
  try{
    orbit=approach({earth,p,mount:sky,reel:{width:44},origin})
    orbit.prepare()
    return {draw(time){
      if(time>1.45&&!orbit.ready())return false
      orbit.draw(time)
      sky.style.opacity=Math.min(1,Math.max(0,(4.32-time)/.42))
      return time<4.32
    },close}
  }catch{close()}
}

export function showArrival({top,host,popup,p,earth,origin,auto,go}){
  const one=s=>$(s,top),launch=one('.cy-play'),close=one('.cy-close'),name=one('.cy-shot')
  const card=top.closest('.city')
  const ctrl=new AbortController(),on=(el,event,handler,extra={})=>el.addEventListener(event,handler,{...extra,signal:ctrl.signal})
  let film,live,active=false,frame=0,last=-1,position=0,ended=false,failed=false,timeout,autoResume=false
  const lite=reduce.matches||navigator.connection?.saveData||new URLSearchParams(location.search).has('lite')
  const start=()=>reduce.matches?6.2:0
  const sky=document.createElement('div')
  sky.className='ka-sky';sky.hidden=true
  sky.innerHTML='<canvas aria-hidden="true"></canvas><div class="vy-mark"><i></i></div>'
  host.append(sky)
  top.classList.add('ky-film')
  top.insertAdjacentHTML('beforeend',`
    <div class="ka-ui">
      <div class="ka-brand"><img src="media/brand.svg" alt="">WiggMap</div>
      <div class="ka-tools">
        <button data-k="info" aria-label="${details}" title="${details}">${icon('info')}</button>
        <button data-k="sound"></button>
      </div>
      <div class="ka-deck">
        <div class="ka-caption"><small></small></div>
        <div class="ka-paused"><p></p><button data-k="next"></button></div>
        <div class="ka-controls">
          <button data-k="toggle"></button>
          <div class="ka-route">${chapter.map(([time,label],i)=>`<button data-k-cue="${i}" aria-label="${esc(label)}" title="${esc(label)}"><i></i></button>`).join('')}</div>
          <span class="ka-time"></span>
        </div>
      </div>
    </div>
    <div class="ka-end"><p>${t('Kyoto, Japon','Kyoto, Japan','Kioto, Japón')}</p>
      <h2>${t('Et si tu vivais ici ?','Could you live here?','¿Y si vivieras aquí?')}</h2>
      <div><button data-k="guide">${guide} ${icon('arrow-down',17)}</button><button data-k="budget">${budget}</button></div>
    </div>
    <p class="ka-error" role="status" hidden></p>`)
  const toggle=one('[data-k=toggle]'),sound=one('[data-k=sound]'),jump=one('[data-k=next]')
  const caption=one('.ka-caption'),time=one('.ka-time'),problem=one('.ka-error'),buttons=$$('[data-k-cue]',top)
  caption.append(name);name.removeAttribute('aria-live')
  const label=(el,text,html)=>{el.setAttribute('aria-label',text);el.title=text;el.innerHTML=html}
  function resetButton(){
    const playText=failed?retry:position>0?resume:ended?replay:t('Du globe à la rue','From globe to street','Del globo a la calle')
    launch.innerHTML=icon(ended?'rotate-ccw':'play',17)+playText+'<small>24 s</small>'
  }
  resetButton()
  const sources=()=>{
    if(active){film.pause();autoResume=false}
    popup(details,credits()+`<details class="ka-original"><summary>${t('Premier montage · 21 s','Original cut · 21 s','Montaje original · 21 s')}</summary>${originalCredits(p.id)}
      <video controls playsinline preload="none" src="${originalFile(p.id)}"></video></details>`)
    const modal=$('#modal'),legacy=$('video',modal)
    if(legacy)on(modal,'close',()=>legacy.pause(),{once:true})
  }
  one('[data-credits]').onclick=sources
  one('[data-k=info]').onclick=sources
  function state(){
    if(!film)return
    const paused=film.paused
    top.classList.toggle('ka-still',paused&&!ended)
    label(toggle,paused?(ended?replay:resume):pause,icon(paused?(ended?'rotate-ccw':'play'):'pause',19))
    const audio=film.muted?t('Activer le son','Sound on','Activar sonido'):t('Couper le son','Mute','Silenciar')
    label(sound,audio,speaker(film.muted))
    close.innerHTML=ended?icon('x',19):skip+icon('arrow-right',18)
    close.setAttribute('aria-label',ended?guide:skip)
  }
  function stopOrbit(){live?.close();live=null}
  function update(){
    if(!active)return
    const at=film.currentTime
    if(live&&!live.draw(at))stopOrbit()
    const i=Math.max(0,chapter.findLastIndex(([sec])=>at>=sec))
    if(i!==last){
      last=i
      caption.firstElementChild.textContent=chapter[i][2]
      name.textContent=chapter[i][1]
      one('.ka-paused p').textContent=prompts[i]
      jump.innerHTML=choices[i][0]+icon('arrow-right',16)
      buttons.forEach((b,k)=>{if(k===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')})
    }
    const duration=film.duration||24.4
    buttons[i].style.setProperty('--played',Math.max(0,Math.min(1,(at-chapter[i][0])/((chapter[i+1]?.[0]??duration)-chapter[i][0]))))
    const stamp='0:'+String(Math.floor(at)).padStart(2,'0')
    if(time.textContent!==stamp)time.textContent=stamp
  }
  function animate(){
    cancelAnimationFrame(frame);update()
    if(active&&!film.paused&&!film.ended&&!document.hidden)frame=requestAnimationFrame(animate)
  }
  function inert(value){
    for(const section of card.children)if(section!==top)section.inert=value
    one('.cy-name').inert=value
    $('#head').inert=value
  }
  function exit(dest,teardown=false){
    if(!active)return
    active=false;autoResume=false;clearTimeout(timeout)
    cancelAnimationFrame(frame);stopOrbit()
    position=ended||failed?0:film.currentTime
    film.pause();film.muted=true
    top.classList.remove('watch','ka-done','ka-still','ka-load')
    document.body.classList.remove('watching','arriving')
    top.removeAttribute('role');top.removeAttribute('aria-modal');top.removeAttribute('aria-label')
    inert(false)
    if(teardown)return
    film.classList.remove('on')
    resetButton()
    const goTo=dest&&$(dest,card)
    if(!goTo||!goTo.isConnected||goTo.hidden){launch.focus({preventScroll:true});return}
    goTo.tabIndex=-1;goTo.focus({preventScroll:true})
    goTo.scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'})
  }
  function fail(){
    if(!active)return
    failed=true;exit()
    problem.hidden=false;problem.textContent=error
    film.removeAttribute('src');film.remove();film=null
  }
  function present(){
    const v=document.createElement('video')
    film=v
    v.className='film';v.playsInline=true;v.muted=v.defaultMuted=true
    v.setAttribute('aria-hidden','true');v.disablePictureInPicture=true;v.tabIndex=-1
    const shape=innerHeight>innerWidth?'tall':'wide'
    v.src='./media/films/kyoto-arrival-'+shape+'.mp4'
    host.prepend(v)
    on(v,'error',()=>{if(v===film)fail()})
    on(v,'playing',()=>{
      if(v!==film||!active){v.pause();return}
      clearTimeout(timeout);top.classList.remove('ka-load')
      v.classList.add('on');state();animate()
    })
    on(v,'waiting',()=>{if(v===film&&active)top.classList.add('ka-load')})
    on(v,'pause',()=>{if(active&&v===film)state()})
    on(v,'seeked',()=>{if(active&&v===film)update()})
    on(v,'ended',()=>{
      if(!active||v!==film)return
      ended=true;position=0;update()
      top.classList.add('ka-done');state()
      one('[data-k=guide]').focus({preventScroll:true})
    })
  }
  function run(at){
    const v=film
    if(typeof at==='number'){
      ended=false;top.classList.remove('ka-done')
      v.currentTime=at
      if(at>=4)stopOrbit()
    }
    state();update()
    v.play().catch(e=>{
      if(!active||v!==film||e.name==='AbortError')return
      if(e.name==='NotAllowedError'){exit();return}
      fail()
    })
  }
  function open(automatic=false){
    if(active)return
    seen.add(p.id)
    if(!film)present()
    failed=false;active=true;problem.hidden=true;last=-1
    top.classList.add('watch','ka-load')
    document.body.classList.add('watching','arriving')
    top.setAttribute('role','dialog');top.setAttribute('aria-modal','true')
    top.setAttribute('aria-label',p.name)
    inert(true)
    if(automatic&&origin)live=liveAtlas(earth,p,origin,sky)
    timeout=setTimeout(fail,12000)
    run(position||start())
    close.focus({preventScroll:true})
  }
  launch.onclick=()=>open()
  close.onclick=()=>exit()
  sound.onclick=()=>{film.muted=!film.muted;state()}
  toggle.onclick=()=>{if(ended)run(start());else if(film.paused)run();else film.pause()}
  on(top,'click',e=>{
    if(active&&!ended&&!e.composedPath().some(el=>el.matches?.('button,a')))toggle.click()
  })
  jump.onclick=()=>{
    if(last===3){
      const section=$('.cy-ask',card)
      const ask=$('button[data-nav=community]',section)
      const example=t('Sur la ligne Eizan à Kyoto, à quelle heure rentres-tu le soir ? Comment fais-tu quand tu rates le dernier train ?','If you use the Eizan line in Kyoto, what time do you get home? What do you do if you miss the last train?','Si usas la línea Eizan en Kioto, ¿a qué hora llegas a casa? ¿Qué haces si pierdes el último tren?')
      $('p',section).textContent=example
      ask.textContent=t('Modifier ce brouillon dans Connect','Edit draft in Connect','Editar el borrador en Connect')
      ask.onclick=e=>{
        e.stopPropagation()
        askLater(p.id,example)
        go('community',p.id,false,{via:'kyoto-arrival'})
      }
    }
    exit(choices[last][1])
  }
  one('[data-k=guide]').onclick=()=>exit('.cy-scene')
  one('[data-k=budget]').onclick=()=>exit('.cy-mine')
  buttons.forEach((b,i)=>b.onclick=()=>run(chapter[i][0]))
  on(window,'keydown',e=>{
    if(!active||$('#modal').open||e.altKey||e.ctrlKey||e.metaKey)return
    if(e.key==='Escape')exit()
    else if(e.key==='ArrowRight')run(chapter[Math.min(last+1,chapter.length-1)][0])
    else if(e.key==='ArrowLeft')run(chapter[Math.max(0,last-1)][0])
    else if(e.key===' '&&document.activeElement===close)toggle.click()
    else if(e.key==='Tab'){
      const targets=$$('button',top).filter(b=>b.offsetWidth&&getComputedStyle(b).visibility==='visible'&&!b.closest('[inert]'))
      const ix=targets.indexOf(document.activeElement)
      targets[(ix+(e.shiftKey?-1:1)+targets.length)%targets.length]?.focus()
    }else if(e.key!=='/')return
    e.preventDefault();e.stopPropagation()
  },{capture:true})
  on(document,'visibilitychange',()=>{
    if(!active)return
    if(document.hidden){autoResume=!film.paused;film.pause()}
    else if(autoResume){autoResume=false;run()}
  })
  if(auto&&!lite&&!document.hidden&&!seen.has(p.id))open(true)
  return ()=>{exit(null,true);ctrl.abort();film?.pause();film?.removeAttribute('src')}
}
