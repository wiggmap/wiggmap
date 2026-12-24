import {$,$$,t,esc,icon,parent,db} from './catalog.js'
import {reduce} from './planet.js'
import {reels,sources} from './voyage-reels.js'
import {series,screenings,duration} from './voyage-status.js'
import {todayLabel,todaysPlan} from './kyoto-thread.js'
import {approach,descent} from './voyage-orbit.js'

const media='media/voyages/'
const credits=t('Images et son','Picture and sound','Imagen y sonido')
const enter=t('Lancer le voyage','Start the journey','Empezar el viaje')
const replay=t('Revoir','Replay','Repetir')
const close=t('Quitter la séance','Exit screening','Salir de la proyección')
const sound=t('Musique originale','Original score','Música original')
const play=t('Reprendre','Resume','Continuar')
const pause=t('Pause','Pause','Pausa')
const fit=t('Voir le cadre entier','Show entire frame','Ver todo el encuadre')
const skip=t('Passer','Skip','Saltar')
const retry=t('Réessayer','Retry','Reintentar')
const twod=n=>String(n).padStart(2,'0')
// Only keep the opt-in while switching films within the same screening.
let nextSound=null
function strip(id){
  return screenings.map((key,i)=>`<button data-reel="${key}" ${key===id?'aria-current="true"':''}>
    <img alt="" src="${media}${key}-still.webp?v=arrival2" width="104" height="58">
    <span><small>${twod(i+1)} &nbsp; / &nbsp; ${esc(parent(db[key]).name)}</small>${esc(db[key].name)}</span>
    ${icon('arrow-up-right',19)}</button>`).join('')
}
function labelled(label,glyph){
  return `title="${label}" aria-label="${label}">${icon(glyph,19)}`
}
export function voyage({mount,earth,p,popup,go,origin,via,quiet}){
  const id=p.id, reel=reels[id], name=esc(p.name)
  const file=media+id+'.mp4?v=arrival2'
  const pos=[p.lat,p.lon].map((x,i)=>Math.abs(x).toFixed(2)+'° '+(i?(x>=0?'E':t('O','W','O')):(x>=0?'N':'S'))).join('   ')
  const desc=reel.scenes.map(s=>s[1]).join(' → ')
  const noMotion=reduce.matches||quiet
  const manual=noMotion||navigator.connection?.saveData||new URLSearchParams(location.search).has('lite')
  const auto=!manual&&['play','globe'].includes(via)
  const carrySound=nextSound===id
  nextSound=null
  const startTime=noMotion?descent+.5:0
  mount.dataset.phase='ready'
  mount.innerHTML=`
  <video muted playsinline preload="none" disablepictureinpicture aria-label="${name} · ${esc(desc)}"></video>
  <canvas aria-hidden="true"></canvas>
  <div class="vy-mark" aria-hidden="true"><i></i><small>${pos}</small></div>
  <div class="vy-gradient"></div>
  <div class="vy-signature" aria-hidden="true">
    <span><i></i>${esc(parent(p).name)}</span>
    <em>${name}</em>
  </div>
  <header>
    <button class="brand" data-nav="home"><img src="media/brand.svg" alt="">WiggMap</button>
    <span class="vy-brand">${series}</span>
    <div class="vy-controls">
      <button id="vy-audio" aria-pressed="false" title="${sound}">${icon('audio-lines',19)}<span></span></button>
      <button id="vy-info" ${labelled(credits,'info')}</button>
      <button id="vy-fit" aria-pressed="false" hidden ${labelled(fit,'shrink')}</button>
      <button data-action="exit" ${labelled(close,'x')}</button>
    </div>
  </header>
  <section class="vy-open">
    <div class="vy-label"><i></i> ${esc(parent(p).name)} <b>/</b> ${reel.subtitle}</div>
    <h1>${name}</h1>
    <p>${reel.teaser}</p>
    <button class="cta" id="vy-start">${icon('play')} ${enter} <span>${Math.ceil(duration-startTime)} s</span></button>
    <small>${t('Images réelles · montage cinématographique','Real footage · cinematic edit','Imágenes reales · montaje cinematográfico')}</small>
  </section>
  <section class="vy-end" hidden>
    <div class="vy-label">${icon('map-pin',16)}${name}</div>
    <h2 tabindex="-1">${reel.question}</h2>
    <div>
      <button class="cta" ${id==='kyoto'?'data-today':`data-nav="reperage" data-id="${id}"`}>${id==='kyoto'&&todaysPlan()?todayLabel():reel.action} ${icon('arrow-right',18)}</button>
      <button class="vy-guide" data-open="${id}">${t('Découvrir','Explore','Explorar')} ${name} ${icon('arrow-up-right',17)}</button>
      <button id="vy-replay">${icon('rotate-ccw',16)} ${replay}</button>
    </div>
  </section>
  <nav class="vy-strip" aria-label="${series}">${strip(id)}</nav>
  <div class="vy-bar" hidden>
    <button id="vy-switch" ${labelled(pause,'pause')}</button>
    <div class="vy-place"><small></small><strong></strong></div>
    <time></time>
    <button id="vy-skip">${skip} ${icon('move-right',16)}</button>
    <div class="vy-track" aria-hidden="true"><i></i></div>
  </div>
  <button id="vy-continue" hidden>${icon('play')} ${play}</button>
  <span class="vy-note" role="status"></span>`

  const one=selector=>$(selector,mount), video=one('video'), audio=one('#vy-audio')
  const intro=one('.vy-open'), end=one('.vy-end'), choices=one('.vy-strip')
  const bar=one('.vy-bar'), toggle=one('#vy-switch'), full=one('#vy-fit')
  const resume=one('#vy-continue'), status=one('.vy-note'), progress=one('.vy-track i')
  const timer=one('time'), city=one('.vy-place small'), caption=one('.vy-place strong')
  const orbit=approach({earth,p,mount,reel,origin:auto?origin:null})
  const signature=one('.vy-signature')
  let phase,frame,at=0,disposed=false,soundOn=carrySound,playing=false,delay,run=0
  let lastTime='',lastScene='',lastPosition=-1,restTimer
  // The film is the clock. Even when streaming stalls, the descent, captions
  // and score always pause on the same frame. Only the live atlas needs a
  // handoff from the previous camera. A cold link uses the pre-rendered atlas.
  let live=false
  const portrait=matchMedia('(max-aspect-ratio: 9/10)')
  function setPhase(next){
    phase=mount.dataset.phase=next
    intro.hidden=next!=='ready'
    end.hidden=next!=='end'
    bar.hidden=next==='end'||next==='ready'
    choices.hidden=!bar.hidden
    full.hidden=next!=='screen'
    video.style.visibility=(next==='screen'||next==='orbit'&&!live||next==='end'&&video.currentTime>0&&!video.error)?'visible':'hidden'
    if(next!=='screen')signature.style.opacity=0
  }
  function soundDisplay(){
    const label=soundOn?t('Son activé','Sound on','Con sonido'):t('Activer le son','Enable sound','Activar sonido')
    audio.setAttribute('aria-pressed',String(soundOn))
    audio.setAttribute('aria-label',sound+' · '+label)
    one('#vy-audio span').textContent=label
    video.muted=!soundOn
  }
  audio.onclick=()=>{soundOn=!soundOn;soundDisplay()}
  function wake(){
    clearTimeout(restTimer)
    mount.classList.remove('vy-rest')
    if(playing&&!noMotion)restTimer=setTimeout(()=>{if(playing)mount.classList.add('vy-rest')},2400)
  }
  function buffer(slow){
    clearTimeout(delay)
    if(!slow)status.textContent=''
    else delay=setTimeout(()=>{status.textContent=t('Chargement du film…','Loading film…','Cargando la película…')},650)
  }
  function onScreen(){
    toggle.title=playing?pause:play
    toggle.setAttribute('aria-label',toggle.title)
    toggle.innerHTML=icon(playing?'pause':'play',19)
    resume.hidden=playing||phase==='ready'||phase==='end'
    resume.innerHTML=phase==='error'?icon('rotate-ccw')+retry:icon('play')+play
    wake()
  }
  function stop(){
    ++run
    playing=false
    cancelAnimationFrame(frame);buffer(false)
    video.pause()
    onScreen()
  }
  function finish(){
    stop()
    // On an early skip, use the local poster, never a frozen cloud or
    // an extra seek to the end of a large file on mobile data.
    const poster=video.currentTime<descent+.65||video.error
    setPhase('end');orbit.draw(descent+1);onScreen()
    if(poster){
      video.style.visibility='hidden'
      mount.style.backgroundImage=`url(${media}${id}-still.webp?v=arrival2)`
    }
    end.querySelector('h2').focus({preventScroll:true})
  }
  function fail(){
    if(disposed||phase==='end'||phase==='ready')return
    setPhase('error');stop()
    status.textContent=t('Film indisponible. Tu peux aussi passer directement à la ville.','Film unavailable. You can also skip straight to the city.','Película no disponible. También puedes ir directamente a la ciudad.')
    toggle.title=retry;toggle.setAttribute('aria-label',retry)
  }
  function requestFilm(){
    const token=++run
    buffer(true)
    video.play().catch(e=>{
      if(!playing||disposed||run!==token)return
      if(e.name==='NotAllowedError'&&soundOn){
        soundOn=false;soundDisplay();requestFilm()
      }else if(e.name==='NotAllowedError'){stop();resume.focus({preventScroll:true})}
      else fail()
    })
  }
  function draw(){
    at=video.currentTime
    const inFilm=at>=descent
    if(inFilm&&phase==='orbit'){
      setPhase('screen')
      orbit.draw(descent+1)
    }
    if(!inFilm&&live){
      // Missing optional tiles must never leave holes in an arrival.
      if(at>1.45&&!orbit.ready()){
        live=false
        video.style.visibility='visible'
        orbit.draw(descent+1)
      }else orbit.draw(at)
    }
    const time='0:'+twod(Math.ceil(Math.max(0,duration-at)))
    if(time!==lastTime){timer.textContent=lastTime=time}
    const index=reel.scenes.findLastIndex(([start])=>start<=at)
    const [start,scene,focus]=reel.scenes[index]||[0,series,[70,50]]
    if(lastScene!==scene){
      city.textContent=p.name+'  ·  '+(inFilm?parent(p).name:pos)
      caption.textContent=lastScene=scene
    }
    if(portrait.matches&&!mount.classList.contains('vy-fit')){
      const next=reel.scenes[index+1]?.[0]??duration
      const u=Math.max(0,Math.min(1,(at-start)/(next-start)))
      // Ease into a long reveal, keep tracking a steady pan at constant speed.
      const track=focus[1]-focus[0]>25?u*u*(3-2*u):u
      const position=Math.round((focus[0]+(focus[1]-focus[0])*track)*10)/10
      if(position!==lastPosition){
        video.style.objectPosition=position+'% 50%'
        lastPosition=position
      }
    }else if(lastPosition!==-1){
      video.style.objectPosition=''
      lastPosition=-1
    }
    if(inFilm&&!noMotion){
      const offset=at-descent
      const reveal=Math.max(0,Math.min(1,(offset-.48)/.7,(4.28-offset)/.75))
      signature.style.opacity=reveal
      if(reveal)signature.style.transform=`translateY(${Math.max(0,1.42-offset)**2*13}px)`
    }
    progress.style.transform=`scaleX(${Math.min(1,(at-startTime)/(duration-startTime))})`
  }
  function tick(){
    if(!playing||disposed)return
    draw()
    frame=requestAnimationFrame(tick)
  }
  function start(){
    if(disposed)return
    mount.style.backgroundImage=''
    live=!manual&&!!earth.renderer&&(!!origin||portrait.matches)
    if(live){orbit.prepare();orbit.draw(0)}
    else orbit.draw(descent+1)
    const reload=phase==='error'||!video.hasAttribute('src')
    if(reload){video.src=file;video.preload="auto";video.load()}
    video.currentTime=startTime
    setPhase('orbit')
    playing=true;onScreen()
    toggle.focus({preventScroll:true})
    requestFilm()
    tick()
  }
  function switchPlayback(){
    if(playing)return stop()
    if(phase!=='orbit'&&phase!=='screen')return start()
    playing=true
    toggle.focus({preventScroll:true})
    onScreen();requestFilm();tick()
  }
  const life=new AbortController()
  const listen=(target,type,fn)=>target.addEventListener(type,fn,{signal:life.signal})
  listen(video,'error',fail)
  listen(video,'ended',finish)
  listen(video,'waiting',()=>{if(playing)buffer(true)})
  listen(video,'playing',()=>{if(playing)buffer(false)})
  listen(video,'pause',()=>{if(playing&&!video.ended&&video.paused)stop()})
  listen(document,'visibilitychange',()=>{if(document.hidden&&playing)stop()})
  listen(document,'keydown',e=>{
    if(e.code!=='Space'||e.target.closest('button,input,textarea,dialog,a,select')||e.repeat)return
    e.preventDefault();switchPlayback()
  })
  listen(mount,'pointermove',wake)
  listen(mount,'pointerdown',wake)
  listen(mount,'focusin',wake)
  listen(portrait,'change',()=>{
    if(['orbit','screen'].includes(phase))draw()
    else if(phase==='end')video.style.objectPosition=portrait.matches?reel.scenes.at(-1)[2][1]+'% 50%':''
  })
  one('#vy-start').onclick=one('#vy-replay').onclick=start
  one('#vy-skip').onclick=finish
  toggle.onclick=resume.onclick=switchPlayback
  full.onclick=()=>{
    const all=mount.classList.toggle('vy-fit')
    full.setAttribute('aria-pressed',String(all))
    full.innerHTML=icon(all?'expand':'shrink',19)
    draw()
  }
  one('#vy-info').onclick=()=>{
    if(playing)stop()
    popup(name+' · '+credits,sources(reel))
  }
  for(const item of $$('[data-reel]',mount))item.onclick=()=>{
    const key=item.dataset.reel
    if(key===id)start()
    else {
      nextSound=soundOn?key:null
      go('voyage',key,true,{via:'play'},true)
    }
  }
  soundDisplay()
  setPhase('ready')
  if(auto)start()
  return ()=>{
    disposed=true;life.abort()
    cancelAnimationFrame(frame);clearTimeout(delay);clearTimeout(restTimer)
    orbit.close()
    video.pause();video.removeAttribute('src');video.load()
  }
}
