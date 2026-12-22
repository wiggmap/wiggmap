import {$,$$,t,esc,icon,parent,db} from './catalog.js'
import {reduce} from './planet.js'
import {reels,sources} from './voyage-reels.js'
import {series,screenings} from './voyage-status.js'
import {todayLabel,todaysPlan} from './kyoto-thread.js'
import {approach,descent} from './voyage-orbit.js'
import {score} from './voyage-sound.js'

const media='media/voyages/'
const credits=t('Images et son','Picture and sound','Imagen y sonido')
const enter=t('Lancer le voyage','Start the journey','Empezar el viaje')
const replay=t('Revoir','Replay','Repetir')
const close=t('Quitter la séance','Exit screening','Salir de la proyección')
const sound=t('Création sonore','Original score','Música original')
const play=t('Reprendre','Resume','Continuar')
const pause=t('Pause','Pause','Pausa')
const fit=t('Voir le cadre entier','Show entire frame','Ver todo el encuadre')
const skip=t('Passer','Skip','Saltar')
const retry=t('Réessayer','Retry','Reintentar')
const twod=n=>String(n).padStart(2,'0')
function strip(id){
  return screenings.map((key,i)=>`<button data-reel="${key}" ${key===id?'aria-current="true"':''}>
    <img alt="" src="${media}${key}-still.webp" width="104" height="58">
    <span><small>${twod(i+1)} &nbsp; / &nbsp; ${esc(parent(db[key]).name)}</small>${esc(db[key].name)}</span>
    ${icon('arrow-up-right',19)}</button>`).join('')
}
function labelled(label,glyph){
  return `title="${label}" aria-label="${label}">${icon(glyph,19)}`
}
export function voyage({mount,earth,p,popup,go,notify}){
  const id=p.id, reel=reels[id], name=esc(p.name)
  const file=media+id+'.mp4'
  const pos=[p.lat,p.lon].map((x,i)=>Math.abs(x).toFixed(2)+'° '+(i?(x>=0?'E':t('O','W','O')):(x>=0?'N':'S'))).join('   ')
  const desc=reel.scenes.map(s=>s[1]).join(' → ')
  const noMotion=reduce.matches
  const flight=noMotion?0:descent
  mount.dataset.phase='ready'
  mount.innerHTML=`
  <video muted playsinline preload="none" disablepictureinpicture aria-label="${name} · ${esc(desc)}"></video>
  <canvas aria-hidden="true"></canvas>
  <div class="vy-mark" aria-hidden="true"><i></i><small>${pos}</small></div>
  <div class="vy-gradient"></div>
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
    <button class="cta" id="vy-start">${icon('play')} ${enter} <span>${20+flight} s</span></button>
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
  const orbit=approach({earth,p,mount,reel}), canvas=one('canvas')
  let phase,frame,at,clock,music,disposed=false,soundOn=false,playing=false,waiting=false,delay,run=0
  let lastTime='',lastScene=''
  function setPhase(next){
    phase=mount.dataset.phase=next
    intro.hidden=next!=='ready'
    end.hidden=next!=='end'
    bar.hidden=next==='end'||next==='ready'
    choices.hidden=!bar.hidden
    full.hidden=next!=='screen'
    video.style.visibility=(next==='screen'&&video.readyState>=2||next==='end'&&video.currentTime>0)?'visible':'hidden'
  }
  function soundDisplay(){
    const label=soundOn?t('Son activé','Sound on','Con sonido'):t('Activer le son','Sound off','Activar sonido')
    audio.setAttribute('aria-pressed',String(soundOn))
    audio.setAttribute('aria-label',sound+' · '+label)
    one('#vy-audio span').textContent=label
  }
  function playScore(){
    music?.close();music=null
    if(!soundOn||!playing)return
    try{music=score(id,at+(noMotion?descent:0))}
    catch{soundOn=false;soundDisplay();notify(t('Son indisponible','Audio unavailable','Sonido no disponible'))}
  }
  audio.onclick=()=>{soundOn=!soundOn;soundDisplay();playScore()}
  if(!window.AudioContext)audio.hidden=true
  function buffer(slow){
    waiting=slow
    clearTimeout(delay)
    if(!slow)status.textContent=''
    else delay=setTimeout(()=>{status.textContent=t('Chargement du film…','Loading film…','Cargando la película…')},560)
    music?.active(playing&&!waiting)
  }
  function onScreen(){
    toggle.title=playing?pause:play
    toggle.setAttribute('aria-label',toggle.title)
    toggle.innerHTML=icon(playing?'pause':'play',19)
    resume.hidden=playing||phase==='ready'||phase==='end'
    resume.innerHTML=phase==='error'?icon('rotate-ccw')+retry:icon('play')+play
  }
  function stop(){
    playing=false
    cancelAnimationFrame(frame);buffer(false)
    video.pause()
    onScreen()
  }
  function finish(){
    ++run
    stop();music?.close();music=null
    setPhase('end');orbit.draw(descent+1);onScreen()
    if(!video.currentTime)mount.style.backgroundImage=`url(${media}${id}-still.webp)`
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
      if(e.name==='NotAllowedError'){stop();resume.focus({preventScroll:true})}
      else fail()
    })
  }
  function tick(now){
    if(!playing||disposed)return
    if(phase==='orbit'){
      at=Math.min(flight,at+Math.min(.1,Math.max(0,now-clock)/1000))
      if(at>=flight){
        setPhase('screen');requestFilm()
      }
    }
    clock=now
    const inFilm=phase==='screen'
    if(inFilm)at=flight+video.currentTime
    if(!inFilm||video.currentTime<1.12||!canvas.hidden)orbit.draw(noMotion?(video.readyState>=2?descent+1:0):at)
    const length=flight+Math.round(video.duration||20)
    const time='0:'+twod(Math.ceil(Math.max(0,length-at)))
    if(time!==lastTime){timer.textContent=lastTime=time}
    const scene=inFilm?reel.scenes.filter(s=>s[0]<=video.currentTime).at(-1)[1]:series
    if(lastScene!==scene){
      city.textContent=p.name+'  ·  '+(inFilm?reel.stamp:pos)
      caption.textContent=lastScene=scene
    }
    progress.style.transform=`scaleX(${Math.min(1,at/length)})`
    frame=requestAnimationFrame(tick)
  }
  function start(){
    if(disposed)return
    ++run
    mount.style.backgroundImage=''
    at=0;clock=performance.now()
    if(!noMotion)orbit.prepare()
    const reload=phase==='error'||!video.hasAttribute('src')
    if(reload){video.src=file;video.preload="auto";video.load()}
    else video.currentTime=0
    setPhase('orbit')
    playing=true;onScreen();playScore()
    toggle.focus({preventScroll:true})
    tick(clock)
  }
  function switchPlayback(){
    if(playing)return stop()
    if(phase!=='orbit'&&phase!=='screen')return start()
    playing=true;clock=performance.now()
    if(!music)playScore()
    music?.active(true)
    if(phase==='screen')requestFilm()
    toggle.focus({preventScroll:true})
    onScreen();tick(clock)
  }
  const life=new AbortController()
  const listen=(target,type,fn)=>target.addEventListener(type,fn,{signal:life.signal})
  listen(video,'error',fail)
  listen(video,'ended',finish)
  listen(video,'waiting',()=>{if(phase==='screen'&&playing)buffer(true)})
  listen(video,'playing',()=>{
    if(playing&&phase==='screen'){video.style.visibility='visible';buffer(false)}
  })
  listen(video,'pause',()=>{if(playing&&phase==='screen'&&!video.ended&&video.paused)stop()})
  listen(document,'visibilitychange',()=>{if(document.hidden&&playing)stop()})
  listen(document,'keydown',e=>{
    if(e.code!=='Space'||e.target.closest('button,input,textarea,dialog,a,select')||e.repeat)return
    e.preventDefault();switchPlayback()
  })
  one('#vy-start').onclick=one('#vy-replay').onclick=start
  one('#vy-skip').onclick=finish
  toggle.onclick=resume.onclick=switchPlayback
  full.onclick=()=>{
    const all=mount.classList.toggle('vy-fit')
    full.setAttribute('aria-pressed',String(all))
    full.innerHTML=icon(all?'expand':'shrink',19)
  }
  one('#vy-info').onclick=()=>{
    if(playing)stop()
    popup(name+' · '+credits,sources(reel))
  }
  for(const item of $$('[data-reel]',mount))item.onclick=()=>{
    const key=item.dataset.reel
    if(key===id)start()
    else go('voyage',key,true,{},true)
  }
  soundDisplay()
  setPhase('ready')
  return ()=>{
    disposed=true;life.abort()
    cancelAnimationFrame(frame);clearTimeout(delay)
    music?.close();orbit.close()
    video.pause();video.removeAttribute('src');video.load()
  }
}
