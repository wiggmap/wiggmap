import {streetSpace} from './cinema-space.js'
import {joystick,stride} from './cinema-drive.js'

const query=new URLSearchParams(location.search)
const lang=['fr','en','es'].includes(query.get('lang'))?query.get('lang'):'fr'
const t=(fr,en,es)=>({fr,en,es})[lang]
const cities={
  bangkok:'Bangkok',
  'rio-de-janeiro':t('Rio de Janeiro','Rio de Janeiro','Río de Janeiro'),
  kyoto:t('Kyoto','Kyoto','Kioto')
}
const city=Object.hasOwn(cities,query.get('city'))?query.get('city'):'bangkok'
const name=cities[city]
const $=s=>document.querySelector(s)
const canvas=$('canvas'),dialog=$('dialog')
const small=query.get('quality')==='low'||(query.get('quality')!=='high'&&(
  innerWidth<780||navigator.connection?.saveData||navigator.deviceMemory<=4))
const url=(place,language=lang)=>{
  const next=new URL(location.href)
  next.searchParams.set('city',place)
  next.searchParams.set('lang',language)
  return next.href
}
const label=(el,text)=>el.setAttribute('aria-label',text)
function add(parent,tag,text){
  const child=document.createElement(tag)
  child.textContent=text
  parent.append(child)
  return child
}
const walk='./?lang='+lang+'&view=place&id=kyoto&scene=street&engine=free'
document.documentElement.lang=lang
document.title=name+' · WiggMap Studio'
$('#home').href='./?lang='+lang
label($('#home'),'WiggMap')
$('#prototype').textContent=t('Prototype · Fiction IA','Prototype · AI fiction','Prototipo · Ficción IA')
$('#city').textContent=name
$('#walk').href=walk
$('#walk').textContent=t('La promenade complète à Kyoto','Full Kyoto walk','Paseo completo por Kioto')+' ↗'
label($('#cities'),t('Villes','Cities','Ciudades'))
for(const [id,place] of Object.entries(cities)){
  const a=add($('#cities'),'a',place)
  a.href=url(id)
  if(id===city)a.setAttribute('aria-current','page')
}
label($('#lang'),t('Langue','Language','Idioma'))
$('#lang').value=lang.toUpperCase()
$('#lang').onchange=e=>location.assign(url(city,e.target.value.toLowerCase()))
const book=t('Carnet','Field notes','Cuaderno')
label($('#notes'),book)
$('#notes span').textContent=book
$('#book').textContent=book+' · '+name
label($('#close'),t('Fermer','Close','Cerrar'))
$('#close').onclick=()=>dialog.close()
function openNotes(){
  dialog.showModal()
  dialog.scrollTop=0
}
$('#status span').textContent=t('Entrée dans le décor…','Entering the set…','Entrando en la escena…')
label($('progress'),t('Chargement','Loading','Cargando'))
label($('#route'),t('Étapes','Stops','Paradas'))
label($('.c-stick'),t('Se déplacer','Move','Desplazarse'))
$('#hint').textContent=matchMedia('(pointer:coarse)').matches?
  t('Glisse pour regarder · Joystick pour marcher','Drag to look · Joystick to walk','Desliza para mirar · Palanca para andar'):
  t('Glisse pour regarder\nFlèches pour marcher et tourner','Drag to look around\nArrow keys to walk and turn','Arrastra para mirar\nFlechas para andar y girar')

async function notes(){
  const response=await fetch('references/local-life.json')
  if(!response.ok)throw Error('Missing sources')
  const facts=(await response.json())[city]
  for(const {title,text,source} of facts){
    const article=add($('#facts'),'article','')
    add(article,'h2',title[lang])
    add(article,'p',text[lang])
    const link=add(article,'a',source.name+' ↗')
    const sourceURL=new URL(source.url)
    if(sourceURL.protocol==='https:'){
      link.href=sourceURL.href
      link.target='_blank'
      link.rel='noopener noreferrer'
    }
    const date=new Date(source.consulted+'T12:00Z').toLocaleDateString(lang,{dateStyle:'medium',timeZone:'UTC'})
    add(article,'footer',source.scope[lang]+' · '+t('Consulté le ','Accessed ','Consultado el ')+date)
  }
}
notes().catch(()=>add($('#facts'),'p',t('Sources indisponibles','Sources unavailable','Fuentes no disponibles')))

const controls=new AbortController()
const {signal}=controls
let renderer
function start(){
  const {title,notice,route,bounds}=renderer.set
  const pose={x:route[0].x,s:route[0].s,heading:route[0].heading??0,pitch:-.02,fov:59}
  const keys=new Set()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let last=0,id=0,flight,drag,index=-1
  const pad=joystick($('.c-stick'),signal,wake)
  $('.c-stick').onclick=e=>{
    if(e.detail)return
    flight=null
    Object.assign(pose,stride(pose,0,1,.65,bounds))
    wake()
  }
  function reset(){
    keys.clear()
    pad.reset()
    drag=null
    flight=null
  }
  $('h1').textContent=title[lang]
  label(canvas,title[lang])
  $('#notice').textContent=notice[lang]
  $('#notes').disabled=false
  $('#notes').onclick=()=>{reset();openNotes()}

  const stops=route.map(({label:caption,x,s,heading=0})=>{
    const b=add($('#route'),'button','')
    label(b,caption[lang])
    b.title=caption[lang]
    b.onclick=()=>{
      reset()
      const a=heading-pose.heading
      flight={from:{...pose},x,s,rotation:Math.atan2(Math.sin(a),Math.cos(a)),start:performance.now(),
        duration:Math.min(2300,720+Math.abs(s-pose.s)*130)}
      wake()
    }
    return b
  })
  function render(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    const scale=Math.min(devicePixelRatio,Math.sqrt((small?780000:1910000)/(w*h)))
    pose.fov=w<h?74:59
    renderer.view(pose,Math.round(w*scale),Math.round(h*scale))
    renderer.compose()
    const near=route.reduce((a,b,i)=>Math.abs(pose.s-b.s)<Math.abs(pose.s-route[a].s)?i:a,0)
    if(near!==index){
      stops[index]?.removeAttribute('aria-current')
      index=near
      stops[index].setAttribute('aria-current','step')
      $('#count').textContent='0'+(index+1)+' / 0'+route.length
      $('#label').textContent=route[index].label[lang]
    }
  }
  function wake(){
    if(!id&&!signal.aborted)id=requestAnimationFrame(frame)
  }
  const pressed=(...codes)=>Number(codes.some(key=>keys.has(key)))
  function frame(now){
    id=0
    const dt=Math.min(.09,Math.max(0,(now-last)/1000))
    last=now
    const forward=pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')+pad.y
    const side=pressed('KeyD')-pressed('KeyA')+pad.x
    const turn=pressed('ArrowRight')-pressed('ArrowLeft')
    if(forward||side||turn){
      flight=null
      pose.heading+=turn*dt*1.74
      Object.assign(pose,stride(pose,side,forward,dt*3.1,bounds))
      wake()
    }
    if(flight){
      const {from,x,s,rotation,start,duration}=flight
      const k=reduced.matches?1:Math.max(0,Math.min(1,(now-start)/duration))
      const mix=k*k*(3-2*k)
      pose.x=from.x+(x-from.x)*mix
      pose.s=from.s+(s-from.s)*mix
      pose.heading=from.heading+rotation*mix
      pose.pitch=from.pitch+(-.02-from.pitch)*mix
      if(k<1)wake()
      else flight=null
    }
    render()
  }
  const moves=['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowUp','ArrowDown','ArrowRight']
  window.addEventListener('keydown',e=>{
    if(dialog.open||e.target===$('#lang')||e.ctrlKey||e.altKey||e.metaKey||!moves.includes(e.code))return
    e.preventDefault()
    if(!keys.has(e.code)){
      keys.add(e.code)
      flight=null
      wake()
    }
  },{signal})
  window.addEventListener('keyup',e=>keys.delete(e.code),{signal})
  window.addEventListener('blur',reset,{signal})
  window.addEventListener('resize',wake,{signal})
  canvas.addEventListener('pointerdown',e=>{
    if(e.button||drag)return
    flight=null
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,h:pose.heading,v:pose.pitch}
  },{signal})
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id)return
    const scale=pose.fov*Math.PI/(180*canvas.clientHeight)
    pose.heading=drag.h-(e.clientX-drag.x)*scale
    pose.pitch=Math.min(1.09,Math.max(-1.04,drag.v+(e.clientY-drag.y)*scale))
    wake()
  },{signal})
  canvas.addEventListener('lostpointercapture',e=>{if(e.pointerId===drag?.id)drag=null},{signal})
  signal.addEventListener('abort',()=>cancelAnimationFrame(id),{once:true})
  render()
  $('#status').hidden=true
  $('#controls').hidden=false
}
function unavailable(){
  controls.abort()
  renderer?.stop()
  canvas.hidden=true
  $('#controls').hidden=true
  $('#notes').onclick=openNotes
  $('#notes').disabled=false
  $('#walk').href='./?lang='+lang+'&view=place&id=kyoto&scene=street&engine=360'
  $('#status').hidden=false
  $('#status span').textContent=t('Décor 3D indisponible. WebGL 2 est nécessaire.','3D scene unavailable. WebGL 2 is required.','Escena 3D no disponible. Requiere WebGL 2.')
  $('progress').hidden=true
  const link=$('#status a')
  link.hidden=false
  link.href='./?lang='+lang
  link.textContent=t('Explorer le monde','Explore the world','Explorar el mundo')+' ↗'
}
canvas.addEventListener('webglcontextlost',unavailable,{once:true})
window.addEventListener('pagehide',e=>{
  if(!e.persisted){controls.abort();renderer?.stop()}
})
try{
  renderer=await streetSpace(canvas,'media/workshop/'+city+'/set.json',{
    low:small,signal,onLoad:p=>{$('progress').value=p}
  })
  if(!signal.aborted)start()
}catch(e){
  if(!signal.aborted)unavailable()
}
