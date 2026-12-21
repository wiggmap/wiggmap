// Both cameras use the authored station coordinates and the same sight lines.
// A station panorama can be explored before 3D is ready or without WebGL2.
import {streetSpace} from './cinema-space.js'
import {joystick,stride,corridors,floorRise} from './cinema-drive.js'
import {advance,pathTo,shopEye,direction} from './cinema-path.js'
import {lightLens} from './kyoto-light.js'

export const budgets={high:2120000,medium:1060000,low:510000}
export const kyotoStops=['start','curtain','cross','kiln','tower']
function sphere(id,i){
  if(id==='kyoto')return 'media/kyoto/crossing/sphere/'+kyotoStops[i]+'.webp'
  return 'media/workshop/'+id+'/panorama/'+i+'.webp'
}
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const keys=['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowUp','ArrowDown','ArrowRight']
const $=s=>document.querySelector(s)

export function room({set,quality,initial,indoorStart=false,stationOnly,update,changed,focus,failed,sign}){
  const scene=$('#scene'),canvas=$('#real'),preview=$('#preview')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const controls=new AbortController(),{signal}=controls
  const {route,store}=set
  const bounds=store?corridors(set.bounds,set.rooms):set.bounds
  const lens=lightLens(preview,false,true)
  const pose={...route[initial],pitch:-.02,fov:59,...(indoorStart?shopEye(set):null)}
  let inside=indoorStart
  const held=new Set()
  let mode='loading',space,index=initial,drag,flight
  let frame=0,last=0,clock=0,night=0,targetNight=0,motion=!reduced.matches
  let sound=false,loading=0,active=-1,timer,ready=false
  const stick=$('.c-stick')
  let tap=false
  stick.addEventListener('pointerdown',()=>{tap=true},{capture:true,signal})
  const pad=joystick(stick,signal,()=>{
    if(Math.hypot(pad.x,pad.y)>.2)tap=false
    flight=null
    wake()
  })
  let constrained=false,frameCost=0,samples=0,settle=0,moving=false
  const immersive=()=>!!space&&!!set.ambience&&mode==='3d'
  const animated=()=>immersive()&&typeof space.animate==='function'
  function reset(){
    held.clear()
    pad.reset()
    drag=null
    flight=null
  }
  function wake(){
    if(!frame&&!signal.aborted&&!document.hidden&&!$('dialog').open)
      frame=requestAnimationFrame(tick)
  }
  function setMode(next){
    mode=scene.dataset.mode=next
    changed(next,immersive(),animated(),motion)
    ready=true
  }
  function near(){
    return route.reduce((a,p,i)=>Math.abs(pose.s-p.s)<Math.abs(pose.s-route[a].s)?i:a,0)
  }
  function station(i){
    index=i
    scene.dataset.indoors=String(inside)
    update(i,inside)
  }
  function render(){
    const w=scene.clientWidth,h=scene.clientHeight
    if(!w||!h)return false
    pose.fov=w<h?74:Math.min(59,2*Math.atan(1.35*h/w)*180/Math.PI)
    if(store){
      pose.y=1.56+floorRise(pose.x,pose.s,set.rooms)
      sign(direction(pose,store,w,h,set.slope),inside,!!flight||mode==='loading')
    }
    if(mode!=='3d'){
      if(active!==-1)lens.aim(pose,null,!drag&&!held.size)
      return false
    }
    // Keep the material set. Lower only the number of shaded pixels when
    // the machine struggles. Return to full detail for still observations.
    const changing=moving||animated()&&motion
    const limit=constrained&&changing?(moving?188000:375000):budgets[quality]
    const scale=Math.min(devicePixelRatio,Math.sqrt(limit/(w*h)))
    const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale))
    if(animated()&&(motion||sound))return space.animate(pose,clock,width,height)&&motion
    space.view(pose,width,height)
    space.compose()
    return false
  }
  async function loadSphere(i,keepHeading=false,indoor=false,exit=false){
    const ticket=++loading
    const img=new Image()
    const key=indoor?'room':i
    img.src=sphere(set.id,key)
    try{
      await img.decode()
      if(ticket!==loading||signal.aborted||mode==='3d')return
      const target=indoor?shopEye(set):route[i]
      if(!keepHeading)Object.assign(pose,{pitch:-.02},target)
      else Object.assign(pose,{x:target.x,s:target.s})
      if(exit)pose.heading=0
      inside=indoor
      lens.install('station-'+key,img,pose.heading)
      active=key
      station(i)
      preview.hidden=false
      render()
      preview.dataset.station=String(key)
      canvas.hidden=true
      if(!ready)setMode(mode)
    }catch{
      if(ticket===loading&&mode==='360'&&!signal.aborted)failed()
    }
  }
  function go(i,indoor=false,exit=false){
    if(mode==='loading'||i<0||i>=route.length||indoor&&i!==store?.stop)return
    reset()
    if(mode!=='3d')return loadSphere(i,false,indoor,exit)
    flight=pathTo(set,{...pose},i,indoor,exit)
    wake()
  }
  function reverse(){
    if(mode!=='3d')return
    reset()
    // Pivot about the current eye, even mid-crossing. Two half-turns
    // must frame exactly the same part of the street.
    const from={...pose},to={...pose,heading:pose.heading+Math.PI}
    flight=[{from,to,yaw:Math.PI,duration:.85,pivot:0,elapsed:0}]
    wake()
  }
  const pressed=(...codes)=>Number(codes.some(key=>held.has(key)))
  function walk(side,forward,distance){
    const step=store&&pose.x<bounds.x[0]+.37?distance*.6:distance
    Object.assign(pose,stride(pose,side,forward,step,bounds,space.crowd))
  }
  function tick(now){
    frame=0
    if(document.hidden||$('dialog').open||signal.aborted)return
    const forward=pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')+pad.y
    const side=pressed('KeyD')-pressed('KeyA')+pad.x
    const turn=pressed('ArrowRight')-pressed('ArrowLeft')
    // Keep input tied to the display refresh. Limit redraws of the moving
    // scenery when the camera is at rest, especially on the lowest tier.
    if(animated()&&motion&&!(forward||side||turn||flight||drag)&&night===targetNight&&
       now-last<(quality==='low'?54:32)){
      wake()
      return
    }
    const dt=clamp((now-last)/1000,0,.1)
    if(!constrained&&last&&now-last<400&&mode==='3d'){
      frameCost+=now-last
      if(++samples===12){
        if(frameCost/samples>73)constrained=true
        samples=frameCost=0
      }
    }
    last=now
    if(forward||side||turn||flight||drag){
      moving=true
      clearTimeout(settle)
      settle=setTimeout(()=>{moving=false;wake()},230)
    }
    if(forward||side||turn){
      flight=null
      pose.heading+=turn*dt*1.74
      if(mode==='3d'&&(side||forward))walk(side,forward,dt*3.1)
      wake()
    }
    if(flight){
      if(advance(pose,flight,dt,reduced.matches))wake()
      else flight=null
    }
    const entered=!!store&&pose.x<store.x
    const closest=entered?store.stop:near()
    if(index!==closest||inside!==entered){
      inside=entered
      station(closest)
    }
    if(immersive()){
      if(motion)clock+=dt
      if(night!==targetNight){
        const d=targetNight-night
        night+=motion?Math.sign(d)*Math.min(Math.abs(d),dt*.95):d
        space.light(night)
        if(night!==targetNight)wake()
      }
    }
    try{
      if(render())wake()
    }catch{fallback()}
  }

  window.addEventListener('keydown',e=>{
    if($('dialog').open||e.ctrlKey||e.altKey||e.metaKey||!ready)return
    if(e.code==='Escape'&&document.body.classList.contains('focus'))return focus(false)
    if(e.code==='KeyR'&&mode==='3d'&&!e.repeat){
      e.preventDefault()
      reverse()
      return
    }
    if(e.code==='KeyP'&&animated()&&!e.repeat){
      e.preventDefault()
      $('#animate').checked=motion=!motion
      wake()
      return
    }
    if(store&&mode!=='loading'&&e.code==='KeyE'&&!e.repeat){
      e.preventDefault()
      go(store.stop,!inside,inside)
      return
    }
    if(!keys.includes(e.code))return
    e.preventDefault()
    if(mode!=='3d'&&!['ArrowRight','ArrowLeft'].includes(e.code)){
      if(!e.repeat)go(index+(['KeyW','ArrowUp','KeyD'].includes(e.code)?1:-1))
      return
    }
    if(!held.has(e.code)){
      held.add(e.code)
      flight=null
      // Short taps can start and finish before a single animation frame.
      if(e.code==='ArrowRight'||e.code==='ArrowLeft')pose.heading+=e.code==='ArrowRight'?.04:-.04
      else if(mode==='3d'){
        const side=Number(e.code==='KeyD')-Number(e.code==='KeyA')
        const forward=Number(['ArrowUp','KeyW'].includes(e.code))-Number(['ArrowDown','KeyS'].includes(e.code))
        walk(side,forward,.07)
      }
      wake()
    }
  },{signal})
  window.addEventListener('keyup',e=>held.delete(e.code),{signal})
  window.addEventListener('blur',reset,{signal})
  window.addEventListener('resize',wake,{signal})
  document.addEventListener('visibilitychange',()=>{
    reset()
    if(document.hidden&&sound)mute()
    if(!document.hidden){last=performance.now();wake()}
  },{signal})
  scene.addEventListener('pointerdown',e=>{
    if(e.button||drag||!ready)return
    flight=null
    scene.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,h:pose.heading,v:pose.pitch,moved:false}
  },{signal})
  scene.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id)return
    const scale=pose.fov*Math.PI/(180*scene.clientHeight)
    const x=e.clientX-drag.x,y=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(x,y)<4)return
    drag.moved=true
    pose.heading=drag.h-x*scale
    pose.pitch=clamp(drag.v+y*scale,-1.04,1.09)
    wake()
  },{signal})
  scene.addEventListener('pointerup',e=>{
    if(e.pointerId===drag?.id&&!drag.moved&&!pad.x&&!pad.y)
      focus(!document.body.classList.contains('focus'))
  },{signal})
  scene.addEventListener('lostpointercapture',e=>{if(e.pointerId===drag?.id)drag=null},{signal})
  stick.onclick=e=>{if(!e.detail||tap)reverse();tap=false}
  function mute(){
    if(sound)space?.audio(false)
    sound=false
    $('#sound').setAttribute('aria-pressed','false')
  }
  function release(){
    mute()
    space?.stop()
    space=null
  }
  function fallback(){
    if(mode==='360'||signal.aborted)return
    clearTimeout(timer)
    release()
    reset()
    setMode('360')
    if(active!==(inside?'room':index))loadSphere(index,true,inside)
    else{
      preview.hidden=false
      canvas.hidden=true
      wake()
    }
  }
  canvas.addEventListener('webglcontextlost',fallback,{once:true,signal})
  window.addEventListener('pagehide',e=>{
    mute()
    if(e.persisted)return
    controls.abort()
    clearTimeout(timer)
    clearTimeout(settle)
    cancelAnimationFrame(frame)
    lens.stop()
    release()
  },{signal})

  async function setup(){
    station(initial)
    if(stationOnly)return fallback()
    // Only decode the still when texture transfer is perceptible.
    timer=setTimeout(()=>loadSphere(initial,false,inside),200)
    try{
      const renderer=await streetSpace(canvas,'media/workshop/'+set.id+'/set.json',{
        set,low:quality!=='high',quality,signal,onLoad:p=>{$('progress').value=p}
      })
      clearTimeout(timer)
      if(signal.aborted||mode==='360'){renderer.stop();return}
      space=renderer
      constrained=renderer.software
      mode='3d'
      canvas.hidden=false
      if(render())wake()
      preview.hidden=true
      setMode('3d')
    }catch{fallback()}
  }
  setup()
  return {
    go,reset,wake,
    door(){if(store)go(store.stop,!inside,inside)},
    motion(enabled){motion=enabled;wake()},
    light(enabled){targetNight=enabled?1:0;wake()},
    async audio(enabled){
      if(!animated()||!space.audio)return false
      if(!enabled){mute();return false}
      try{
        const ok=await space.audio(true)
        sound=ok!==false
        if(sound)wake()
      }catch{sound=false}
      return sound
    }
  }
}
