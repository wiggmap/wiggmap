import {$,$$,t,icon,esc,parent,fetchJSON,dayKey,lang} from './catalog.js'
import {reduce,clamp,wrap} from './planet.js'
import {unpack} from './landform.js'
import {panorama,daylight} from './lookout.js'
import {camera} from './sky-view.js'
import {serial} from './rhythm.js'
import {quiet} from './wind.js'
import {mapPoint,cityTile,countryTile,terrain,mix,growth,smooth} from './airspace.js'

const chapters=[
  [0,.03,t('Terre','Earth','Tierra')],
  [.225,.354,t('Pays','Country','País')],
  [.49,.595,t('Ville','City','Ciudad')],
  [.715,.92,t('Horizon','Horizon','Horizonte')]
]
const duration=12400
const play=t('Lire la descente','Play descent','Reproducir descenso')
const pause=t('Mettre en pause','Pause','Pausar')
const next=t('Étape suivante','Next step','Siguiente paso')
const stepOnly=()=>reduce.matches||quiet()
const chapter=t('Étape de la descente','Stage of the descent','Etapa del descenso')
const scale=t('Échelle au centre','Scale at centre','Escala en el centro')
const earthTitle=t('La Terre','Earth','La Tierra')
const approximate=t('Relief accentué','Exaggerated relief','Relieve exagerado')
const dawn=t('À l’aube','At dawn','Al amanecer')
const dusk=t('Au couchant','At sunset','Al atardecer')
const composed=t('Panorama calculé · lumière illustrative','Computed panorama · illustrative lighting','Panorama calculado · luz ilustrativa')
const pos=p=>Math.abs(p.lat).toFixed(2)+'° '+(p.lat<0?'S':'N')+'   '+Math.abs(p.lon).toFixed(2)+'° '+(p.lon<0?t('O','W','O'):'E')
const chapterAt=t=>chapters.findLastIndex(([start])=>start<=t)
const alpha=(el,a)=>{
  const v=clamp(a,0,1).toFixed(3)
  if(el.style.opacity!==v)el.style.opacity=v
}
const output=(el,value)=>{if(el.textContent!==value)el.textContent=value}
const change=(key,iconName,label)=>`<button data-air="${key}" class="round" title="${esc(label)}" aria-label="${esc(label)}">${icon(iconName,17)}</button>`

// The country disappears before its raster becomes a blurry close-up. The
// second map and the perspective lens share the same 80 km terrain grid.
export function spanAt(t,km,orbital){
  if(t<=.17)return orbital
  if(t<.35)return growth(orbital,km*1.23,smooth(.17,.35,t))
  if(t<.61)return growth(km*1.23,74,smooth(.35,.61,t))
  return growth(74,3.8,smooth(.61,.91,t))
}

function earthReady(host){
  if(host.dataset.engine)return Promise.resolve()
  return new Promise(resolve=>{
    const finish=()=>{clearTimeout(timer);observer.disconnect();resolve()}
    const observer=new MutationObserver(()=>{if(host.dataset.engine)finish()})
    const timer=setTimeout(finish,4200)
    observer.observe(host,{attributes:true,attributeFilter:['data-engine']})
  })
}

export async function flyin({scene,current:p,earth,enter,reality=false}){
  const country=parent(p),rio=p.id==='rio-de-janeiro'
  const lite=new URLSearchParams(location.search).has('lite')
  const lean=lite||innerWidth<700||navigator.connection?.saveData
  const returning=history.state?.landed===p.id
  // Only requested when the visitor chooses the fly-in. A direct street
  // link never loads this module or decodes the atlas and elevation data.
  const [data,city,mesh]=await Promise.all([
    fetchJSON('./terrain/'+country.id+'.json'),
    fetchJSON('./terrain/'+p.id+'.json'),
    fetchJSON('./mesh/'+p.id+'.json').then(unpack)
  ])
  if(!scene.isConnected)return
  const [countryImage]=await Promise.all([countryTile(country,data,lean),earthReady(earth.host)])
  if(!scene.isConnected)return
  const localImage=cityTile(mesh,city)
  const map=panorama(mesh,128,128,120,true)
  const light=daylight(map.profile,p.zone,serial(dayKey()))
  const sun=light.times[rio?light.lastRay:light.firstRay]||light.times[0]
  const angle=wrap(sun.az)
  const [u0,v0]=mapPoint(p,country,data.km)
  const names=[earthTitle,country.name,p.name,rio?dusk:dawn]
  const captions=[
    t('En orbite vers','In orbit toward','En órbita hacia')+' '+p.name,
    'Natural Earth · '+country.iso,
    'Mapzen Terrarium · 80 × 80 km',
    composed
  ]
  scene.dataset.port=rio?'rio':'kyoto'
  scene.insertAdjacentHTML('afterbegin',`<canvas class="air-atlas" aria-hidden="true"></canvas>
    <div class="air-heights" aria-hidden="true"></div>
    <canvas class="air-mesh" aria-hidden="true"></canvas>
    <canvas class="air-dawn" aria-hidden="true"></canvas>
    <div class="air-shade"></div>
    <div class="air-track" aria-hidden="true">
      <svg viewBox="-54 -54 108 108" fill="none" stroke="currentColor">
       <circle r="50" stroke-dasharray="1 4" opacity=".8"/><circle r="38" stroke-width=".7" opacity=".65"/>
       <path d="M-50 0h19 M50 0H31 M0 -50v19 M0 50V31" stroke-width="1.4"/>
       <circle r="5" fill="#ffda91" stroke="white" stroke-width="1.5"/>
      </svg><span>${esc(p.name)}</span>
    </div>`)
  const title=$('.fly-title',scene)
  title.insertAdjacentHTML('beforeend',`<div class="fly-caption"></div><small>${pos(p)}</small>`)
  scene.insertAdjacentHTML('beforeend',`<div class="fly-base">
    <div class="fly-scale"><span></span><i></i></div>
    <div class="fly-controls">${change('play','play',play)}
      <div class="fly-rail">
        <input type="range" min="0" max="1000" value="0" aria-label="${chapter}">
        <div>${chapters.map((row,i)=>`<button data-stop="${i}">${row[2]}</button>`).join('')}</div>
      </div>
    </div>
  </div>`)
  const atlas=$('.air-atlas',scene),ctx=atlas.getContext('2d')
  const gl=$('.air-mesh',scene),haze=$('.air-heights',scene),horizon=$('.air-dawn',scene)
  const track=$('.air-track',scene),scaleBox=$('.fly-scale',scene),scaleLabel=$('span',scaleBox),bar=$('i',scaleBox)
  const heading=$('h1',title),caption=$('.fly-caption',title),eyebrow=$('.eyebrow',title)
  const start=$('[data-air=play]',scene),slider=$('.fly-rail input',scene),stops=$$('[data-stop]',scene)
  let renderer
  if(!lite&&!navigator.connection?.saveData){
    try{renderer=terrain(gl,mesh,localImage,lean)}catch{ /* native 2D atlas below */ }
  }
  scene.dataset.render=renderer?'perspective':'map'
  const vista=camera(horizon,map,()=>{},()=>{})
  vista.update(sun,true)
  let w,h,wRatio,cx,cy,frame=0,playing=false,disposed=false,prev,progress=0,stage=-1
  let cameraTime=-1
  const timing=lean?32:22
  function pose(t,precise,now){
    const u=smooth(0,.19,t)
    if(t<.30||cameraTime<0||precise){
      const offset=rio?47:-44
      const zoom=mix(.92,2.52,smooth(.015,.25,t))
      if(cameraTime<0||precise||now-cameraTime>=timing){
        earth.lat=mix(p.lat+(rio?19:-15),p.lat,u)
        earth.lon=wrap(p.lon+offset*(1-u))
        earth.zoom=zoom
        earth.paint(!precise)
        cameraTime=now
      }
    }
    const modelSize=earth.size||Math.min(w,h)
    const [x,y]=earth.xy(p)
    const px=t<.19?cx+x-modelSize/2:cx,py=t<.19?cy+y-modelSize/2:cy
    track.style.transform=`translate(${px}px,${py}px)`
    alpha(track,1-smooth(.655,.742,t))
    const fade=smooth(.15,.295,t)
    earth.host.style.setProperty('--atlas-fade',1-fade)
    const radians=h/(modelSize*(.92+1.6*smooth(.015,.25,Math.min(.17,t))))
    const km=spanAt(t,data.km,6371*2.28*radians)
    const scale=h/km
    ctx.clearRect(0,0,w,h)
    if(t>.13&&t<.69){
      const width=data.km*scale
      ctx.globalAlpha=smooth(.13,.25,t)*(1-smooth(.58,.69,t))
      ctx.drawImage(countryImage,px-u0*width,py-v0*width,width,width)
    }
    const glide=smooth(.575,.905,t)
    const local=80*scale
    const reveal=smooth(.46,.61,t)
    if(t>.46&&t<.92){
      const cs=renderer?1-smooth(.575,.648,t):1-smooth(.764,.90,t)
      if(cs>0){
        ctx.globalAlpha=cs*reveal
        ctx.drawImage(localImage,cx-local/2,cy-local/2,local,local)
      }
    }
    ctx.globalAlpha=1
    const enter3=smooth(.545,.615,t)
    const sky=smooth(.765,.88,t)
    if(renderer&&t>.545&&sky<1){
      renderer.draw({x:cx/w,y:cy/h,height:km,angle,progress:glide,rio})
    }
    alpha(gl,renderer?enter3*(1-sky):0)
    alpha(haze,smooth(.68,.815,t))
    alpha(horizon,sky)
    const part=chapterAt(t)
    if(stage!==part){
      stage=part
      scene.dataset.leg=part
      output(eyebrow,`0${part+1}   /   04   ·   ${chapters[part][2]}`)
      output(heading,names[part])
      stops.forEach((b,i)=>b.ariaPressed=String(i===part))
      slider.setAttribute('aria-valuetext',chapters[part][2]+' · '+names[part])
    }
    output(caption,t>.655&&t<.875&&renderer?'Mapzen Terrarium · '+approximate:captions[part])
    slider.value=Math.round(t*1000)
    slider.style.setProperty('--passed',t*100+'%')
    scaleBox.hidden=t>.65
    if(!scaleBox.hidden){
      const unit=10**Math.floor(Math.log10(100/scale))
      const length=[5,2,1].map(n=>n*unit).find(v=>v*scale<=101)||unit
      output(scaleLabel,'≈ '+length.toLocaleString(lang)+' km')
      bar.style.width=length*scale+'px'
    }
  }
  function draw(t,precise=true,now=performance.now()){
    progress=clamp(t,0,1)
    if(w>0&&h>0&&!disposed)pose(progress,precise,now)
  }
  function resize(){
    w=scene.clientWidth;h=scene.clientHeight
    cx=w*(w<760?.5:.605);cy=h*(w<760?.425:.455)
    wRatio=Math.min(1.5,devicePixelRatio,(lean?900:1560)/Math.max(w,h,1))
    for(const canvas of [atlas,gl]){
      canvas.width=Math.round(w*wRatio);canvas.height=Math.round(h*wRatio)
    }
    ctx.setTransform(wRatio,0,0,wRatio,0,0)
    draw(progress)
  }
  const label=()=>{
    const action=stepOnly()?next:playing?pause:play
    start.innerHTML=icon(stepOnly()?'chevron-right':playing?'pause':'play',19)
    start.title=action;start.setAttribute('aria-label',action)
    scene.dataset.playing=String(playing)
  }
  const stop=()=>{
    cancelAnimationFrame(frame);playing=false
    label()
  }
  function tick(now){
    if(!playing||disposed)return
    if(document.hidden||$('dialog[open]')||stepOnly()){stop();return}
    const elapsed=now-prev
    if(elapsed>=timing){
      prev=now
      draw(progress+Math.min(elapsed,160)/(reality?6500:duration),false,now)
      if(progress>=1){stop();enter();return}
    }
    frame=requestAnimationFrame(tick)
  }
  const run=()=>{
    if(stepOnly()){
      const at=chapterAt(progress)+1
      if(at>=4)enter()
      else draw(chapters[at][1])
      return
    }
    if(playing){stop();draw(progress);return}
    if(progress>=1)draw(0)
    prev=performance.now();playing=true;label()
    frame=requestAnimationFrame(tick)
  }
  const observer=new ResizeObserver(resize)
  observer.observe(scene)
  resize()
  const abort=new AbortController(),events={signal:abort.signal}
  gl.addEventListener('webglcontextlost',()=>{
    renderer=null
    scene.dataset.render='map'
    draw(progress)
  },events)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()},events)
  document.addEventListener('keydown',e=>{
    if($('dialog[open]'))return
    if(e.key==='Escape'){
      e.stopPropagation()
      $('[data-air=return]',scene).click()
    }else if(e.key===' '&&!e.target.closest('button,input,textarea,select')){
      e.preventDefault();run()
    }
  },{...events,capture:true})
  document.addEventListener('click',e=>{if(!scene.contains(e.target))stop()},{...events,capture:true})
  reduce.addEventListener?.('change',stop,events)
  start.onclick=run
  slider.oninput=()=>{stop();draw(slider.value/1000)}
  stops.forEach((button,i)=>button.onclick=()=>{stop();draw(chapters[i][1])})
  scaleBox.title=scale
  label()
  if(returning)draw(.92)
  else if(!stepOnly()&&!document.hidden&&!navigator.connection?.saveData)run()
  return ()=>{
    disposed=true;stop();abort.abort();observer.disconnect()
    vista.close()
    renderer?.close()
  }
}
