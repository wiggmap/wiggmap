import {$,$$,icon,t,esc,button,names as n,fmt} from './catalog.js'
import {family,coordinates} from './vista.js'
import {reliefTitle,activeTrip,withScene} from './crossings.js'
import {solid,plan} from './landform.js'
import {reduce} from './planet.js'
import {quiet} from './wind.js'
export {unpack} from './landform.js'

const regions={
  japan:t('Mont Fuji','Mount Fuji','Monte Fuji'),brazil:t('Baie de Rio','Rio Bay','Bahía de Río'),iceland:'Vatnajökull',
  france:t('Massif du Mont-Blanc','Mont Blanc massif','Macizo del Mont Blanc'),
  norway:'Jostedalsbreen',canada:'Lake Louise',nepal:'Annapurna','new-zealand':'Milford Sound',
  morocco:t('Haut Atlas','High Atlas','Alto Atlas'),portugal:t('Estuaire du Tage','Tagus estuary','Estuario del Tajo'),
  argentina:t('Patagonie','Patagonia','Patagonia'),indonesia:'Bali',thailand:'Phuket',
  italy:t('Dolomites','Dolomites','Dolomitas'),'south-africa':t('Le Cap','Cape Town','Ciudad del Cabo'),
  spain:'Sierra Nevada','united-states':'Grand Canyon',australia:'Blue Mountains',chile:'Torres del Paine',
  mexico:'Popocatépetl',peru:t('Vallée sacrée','Sacred Valley','Valle Sagrado'),kenya:t('Mont Kenya','Mount Kenya','Monte Kenia'),
  tanzania:'Kilimanjaro','united-kingdom':'Ben Nevis',philippines:'Mayon',greece:t('Attique','Attica','Ática'),
  china:'Sichuan',turkey:t('Cappadoce','Cappadocia','Capadocia'),
  switzerland:t('Alpes bernoises','Bernese Alps','Alpes berneses'),india:'Himachal Pradesh'
}
const move=t('Fais pivoter le relief avec la souris, le doigt ou les flèches.','Turn the terrain with mouse, touch or arrow keys.','Gira el relieve con el ratón, el dedo o las flechas.')
const section=t('Coupe ouest-est','West–east profile','Perfil oeste-este')
const rowLabel=t('Déplacer la coupe du nord au sud','Move the profile north to south','Mover el perfil de norte a sur')
const lineLabel=t('Courbes de niveau','Contours','Curvas de nivel')
const planLabel=t('Vue en plan','Plan view','Vista en planta')
const plane=t('Vue verticale','Overhead','Desde arriba')
const tilt=t('En perspective','Perspective','Perspectiva')
const light=t('Direction de la lumière','Light direction','Dirección de la luz')
const high=t('Maximum de la coupe','Profile maximum','Máximo del perfil')
const here=t('Point choisi','Selected point','Punto elegido')
const probe=t('Sonder la coupe d’ouest en est','Read the profile from west to east','Explorar el perfil de oeste a este')
const gain=t('Hauteurs amplifiées','Heights exaggerated','Alturas exageradas')
const reset=t('Rétablir la vue','Reset view','Restablecer vista')
const west=t('O','W','O')
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
const circle=a=>(a%360+360)%360
const home={yaw:33,pitch:32,zoom:1,lamp:302,row:128,col:128,lines:false}
const position=t('Orientation','Orientation','Orientación')
const north=t('Orienter au nord','Face north','Orientar al norte')
const source=t('Lire ce relief','Reading the terrain','Cómo leer el relieve')
const intro=t('Altitude estimée par rapport au niveau de la mer à partir des tuiles Mapzen Terrarium. Une fenêtre locale, parfois transfrontalière, centrée sur les coordonnées indiquées.',
 'Height relative to sea level from Mapzen Terrarium tiles. A local window around the coordinates shown, which may span borders.',
 'Altitud estimada sobre el nivel del mar a partir de Mapzen Terrarium. Vista local centrada en las coordenadas indicadas que puede cruzar fronteras.')
const method=t('Grille de 257 × 257 valeurs, interpolation bilinéaire tous les 312,5 m environ. Un sommet étroit peut se trouver entre deux échantillons. Le tracé suit les valeurs de la grille, y compris sous zéro.',
 '257 × 257 bilinearly interpolated samples roughly 312.5 m apart. A narrow summit may fall between samples. The profile includes below-zero heights.',
 'Malla de 257 × 257 valores interpolados de forma bilineal cada 312,5 m aproximadamente. Una cima estrecha puede quedar entre dos muestras. El perfil incluye altitudes negativas.')
const caveat=t('Les points à zéro ou en dessous sont représentés en bleu sur un plan horizontal, même dans les dépressions terrestres. Les teintes et la lumière sont artistiques. La tranche sous le relief n’indique aucune couche géologique.',
 'Points at or below zero are drawn in blue on a horizontal plane, including land depressions. Colour and light are artistic. The base is not a geological section.',
 'Los puntos a cero o por debajo aparecen en azul en un plano horizontal, incluso en depresiones terrestres. El color y la luz son artísticos. La base no representa estratos geológicos.')
function readPose(){
  const raw=new URLSearchParams(location.search).get('pose')||''
  if(!/^\d{1,3}(\.\d{1,3}){6}$/.test(raw))return {...home}
  const [yaw,pitch,zoom,lamp,row,col,lines]=raw.split('.').map(Number)
  if(yaw>359||pitch<10||pitch>88||zoom<75||zoom>205||lamp>360||row>256||col>256||lines>1)return {...home}
  return {yaw,pitch,zoom:zoom/100,lamp,row,col,lines:!!lines}
}
function linked(p,state){
  const {yaw,pitch,zoom,lamp,row,col,lines}=state
  const pose=[circle(Math.round(yaw)),Math.round(pitch),Math.round(zoom*100),lamp,row,col,+lines].join('.')
  const url=new URL(location.pathname,location.origin)
  url.search=new URLSearchParams({lang:document.documentElement.lang,view:'relief',id:p.id,...withScene(activeTrip(p)?.params),pose})
  return url.href
}
function profile(mesh){
  const {n,metres,high:top,low,lat}=mesh
  const y=h=>(7+71*(top-h)/(top-low||1)).toFixed(2)
  const v=$('#cut-row'),label=$('.profile-label')
  const path=$('#ridge-path'),area=$('#ridge-area'),dot=$('#ridge-dot')
  const zero=$('#ridge-zero')
  zero.setAttribute('d',low<0?'M0 '+y(0)+'h512':'')
  let prev
  const input=$('#cut-probe'),guide=$('#probe-guide')
  return (row,col)=>{
    const a=metres.subarray(row*n,row*n+n)
    const lon=mesh.lon+40*(2*col/(n-1)-1)/(111.195*Math.cos(lat*Math.PI/180))
    const at=Math.abs(lon).toFixed(3)+'° '+(lon<0?west:'E')
    input.value=col
    input.setAttribute('aria-valuetext',at+' · '+fmt(a[col])+' m')
    guide.setAttribute('d','M'+col*2+' 0V85')
    $('#cut-mid').textContent=fmt(a[col])+' m'
    $('#cut-long').textContent=at
    if(row===prev)return
    prev=row
    const peak=Math.max(...a),k=a.indexOf(peak)
    const latitude=lat+40*(1-2*row/(n-1))/111.195
    const l=Math.abs(latitude).toFixed(3)+'° '+(latitude<0?'S':'N')
    const line=Array.from(a,(h,i)=>(i?'L':'M')+i*2+' '+y(h)).join('')
    path.setAttribute('d',line)
    area.setAttribute('d',line+'V85H0Z')
    dot.setAttribute('cx',k*2);dot.setAttribute('cy',y(peak))
    label.textContent=l
    v.value=row;v.setAttribute('aria-valuetext',l+' · '+high+' '+fmt(peak)+' m')
    $('#cut-peak').textContent=fmt(peak)+' m'
  }
}
function controls(mesh){
  return `<section class="contour-read">
    <div class="profile-view">
      <div class="spread"><h2>${section}</h2><span class="profile-label"></span></div>
      <div class="probe-band" title="${probe}"><svg viewBox="0 0 512 85" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="strata" x1="0" x2="0" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".54"/><stop offset="1" stop-color="currentColor" stop-opacity=".02"/></linearGradient></defs>
        <path id="ridge-area" fill="url(#strata)"/><path id="ridge-zero" stroke="white" opacity=".6" stroke-dasharray="3 5"/>
        <path id="ridge-path" stroke="currentColor" stroke-width="1.45" fill="none" vector-effect="non-scaling-stroke"/>
        <circle id="ridge-dot" r="3.7" fill="#fff3cd"/>
        <path id="probe-guide" stroke="#ff9957" stroke-width="2" fill="none" vector-effect="non-scaling-stroke"/>
      </svg><input id="cut-probe" type="range" min="0" max="256" aria-label="${probe}"></div>
      <div class="spread ends"><span>${west}</span><span>80 km</span><span>E</span></div>
    </div>
    <div class="readouts"><div><small>${high}</small><output id="cut-peak" for="cut-row"></output></div><div><small>${here}</small><output id="cut-mid" for="cut-probe"></output><small id="cut-long"></small></div></div>
    <div class="sliders">
      <label for="cut-row">${rowLabel}</label><div class="flex">N<input type="range" min="0" max="256" id="cut-row">S</div>
      <label for="sun-axis">${light} <span id="degrees"></span></label>
      <div class="flex">${icon('sunrise',17)}<input type="range" min="0" max="360" id="sun-axis">${icon('sunset',17)}</div>
    </div></section>`
}
export function relief({stage,p,mesh,go,popup,share}){
  const theme=family(p)
  const area=regions[p.id]||p.name
  document.title=area+' · '+reliefTitle+' · WiggMap'
  stage.innerHTML=`<section class="sculpt" data-theme="${theme}">
    <div class="spread relief-head">
      <button id="relief-back" class="pill">${icon('arrow-left',17)}<span>${esc(p.name)}</span></button>
      <div class="flex">${button('mesh-info','info',source)}${button('mesh-link','share-2',n.link)}</div>
    </div>
    <div class="exhibit">
      <div class="inscription"><div class="eyebrow"><span id="mesh-title">${reliefTitle}</span> · 80 × 80 km</div>
        <h1>${esc(area)}</h1>
        <div class="window-at">${coordinates(mesh.lat,mesh.lon)}</div>
        <div class="cut-notes"><button class="pill" id="lines-toggle">${icon('layers',16)}${lineLabel} · ${mesh.step} m</button>
        <button id="pose-switch" class="pill"></button></div>
        <div class="height-gain">${gain} × ${mesh.gain}</div>
        <a class="source-credit" href="./data/terrain-credits.txt" target="_blank" rel="noopener">Mapzen Terrarium ↗</a>
      </div>
      <div class="model"><div id="land-canvas"></div>
        <button class="compass-rose" aria-label="${north}" title="${north}">
          <svg width="66" height="66" viewBox="-35 -35 70 70" aria-hidden="true"><circle r="30" fill="none" stroke="currentColor" stroke-dasharray="1 4"/>
            <path fill="currentColor" d="M0 -15 5 4 0 0 -5 4Z"/><path fill="#fff7" d="M0 16 5 4 0 0 -5 4Z"/>
            <text fill="currentColor" y="-19" text-anchor="middle" font-size="9">N</text></svg>
        </button>
        <div class="mesh-tools">${button('closer','plus','Zoom +')}${button('away','minus','Zoom −')}${button('restore','rotate-ccw',reset)}</div>
        <div class="move-note">${icon('hand',16)}<span>${move}</span></div>
      </div>
    </div>
    ${controls(mesh)}</section>`
  const host=$('#land-canvas'),root=$('.sculpt')
  const state=readPose(),target={...state}
  const rose=$('.compass-rose'),zoomIn=$('[data-action=closer]'),zoomOut=$('[data-action=away]')
  const lines=$('#lines-toggle'),view=$('#pose-switch'),axis=$('#sun-axis')
  const paintProfile=profile(mesh)
  let engine,canvas,raf=0,dead=false,flat=false,last=0,drag=null,rendered=-1
  let level=matchMedia('(pointer:coarse)').matches?1:0,late=0,previousFrame=0
  let scrubbing=false,settled=0
  const nudge=()=>{
    if(!raf&&!dead)raf=requestAnimationFrame(frame)
  }
  function frame(ts){
    raf=0
    if(dead)return
    const delta=last?Math.min(ts-last,90):17
    last=ts
    let moving=false
    for(const k of ['yaw','pitch','zoom']){
      let diff=target[k]-state[k]
      if(k==='yaw')diff=circle(diff+180)-180
      if(reduce.matches||quiet()||drag||Math.abs(diff)<(k==='zoom'?.001:.08))state[k]=target[k]
      else{state[k]+=diff*(1-Math.exp(-delta/125));moving=true}
    }
    for(const k of ['row','col','lines','lamp'])state[k]=target[k]
    const key=state.row*mesh.n+state.col
    if(rendered!==key){paintProfile(state.row,state.col);rendered=key}
    const active=!flat&&(moving||drag||scrubbing)
    if(active&&previousFrame&&ts-previousFrame>38){
      if(++late>=2){level=Math.min(2,level+1);late=0}
    }
    previousFrame=active?ts:0
    const detail=active?level:0
    resolution(detail)
    engine.draw(state,detail)
    if(!flat){
      rose.firstElementChild.style.transform='rotate('+state.yaw+'deg)'
      canvas.ariaLabel=move+' '+position+' '+circle(Math.round(state.yaw))+'° / '+Math.round(state.pitch)+'°'
    }
    if(moving)nudge()
    else last=0
  }
  const update=()=>{
    target.yaw=circle(target.yaw)
    target.pitch=clamp(target.pitch,10,88)
    target.zoom=clamp(target.zoom,.75,2.05)
    zoomIn.disabled=target.zoom>=2.05
    zoomOut.disabled=target.zoom<=.75
    lines.ariaPressed=String(target.lines)
    view.innerHTML=target.pitch>=78?icon('mountain-snow',16)+tilt:icon('scan',16)+plane
    axis.value=target.lamp
    $('#degrees').textContent=target.lamp+'°'
    nudge()
  }
  let w=0,h=0
  function resolution(detail){
    if(!w||!h)return
    const ratio=Math.min(devicePixelRatio,1.8,[2048,890,550][detail]/w,[1320,670,400][detail]/h)
    const width=Math.round(w*ratio),height=Math.round(h*ratio)
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  }
  function size(){
    w=host.clientWidth;h=host.clientHeight
    nudge()
  }
  function scrub(){
    scrubbing=true
    clearTimeout(settled)
    settled=setTimeout(()=>{scrubbing=false;nudge()},130)
    nudge()
  }
  function fallback(){
    if(dead)return
    flat=true
    drag=null
    engine?.close()
    canvas=document.createElement('canvas')
    host.replaceChildren(canvas)
    engine=plan(canvas,mesh,theme)
    canvas.role='img';canvas.ariaLabel=planLabel+' · '+area
    root.dataset.engine='plan'
    $('#mesh-title').textContent=planLabel
    view.hidden=rose.hidden=zoomIn.hidden=zoomOut.hidden=$('.move-note').hidden=true
    size();update()
  }
  function orbit(){
    canvas.tabIndex=0;canvas.role='application'
    canvas.onpointerdown=e=>{
      if(drag||e.button!==0)return
      drag={x:e.clientX,y:e.clientY,id:e.pointerId,yaw:state.yaw,pitch:state.pitch}
      canvas.setPointerCapture(e.pointerId)
    }
    canvas.onpointermove=e=>{
      if(e.pointerId!==drag?.id)return
      target.yaw=drag.yaw+(e.clientX-drag.x)*.42
      target.pitch=drag.pitch+(e.clientY-drag.y)*.33
      update()
    }
    canvas.onlostpointercapture=()=>{drag=null;nudge()}
    canvas.onkeydown=e=>{
      const {key}=e
      if(key==='ArrowRight')target.yaw+=12
      else if(key==='ArrowLeft')target.yaw-=12
      else if(key==='ArrowDown')target.pitch-=6
      else if(key==='ArrowUp')target.pitch+=6
      else if(key==='+')target.zoom+=.15
      else if(key==='-')target.zoom-=.15
      else if(key==='Home')Object.assign(target,home)
      else return
      e.preventDefault();update()
    }
    canvas.addEventListener('webglcontextlost',fallback,{once:true})
    root.dataset.engine='webgl2'
    if(!reduce.matches&&!quiet()&&!navigator.connection?.saveData&&!new URLSearchParams(location.search).has('pose')){
      state.pitch=66;state.yaw-=20;state.zoom=.83
    }
    size();update()
  }
  canvas=document.createElement('canvas')
  host.append(canvas)
  if(!new URLSearchParams(location.search).has('lite')){
    try{engine=solid(canvas,mesh,theme)}catch(e){console.warn(e)}
  }
  if(engine)orbit()
  else fallback()
  const watch=new ResizeObserver(size)
  watch.observe(host)
  $('#relief-back').onclick=()=>go('place',p.id,false,withScene(activeTrip(p)?.params))
  $('[data-action=mesh-link]').onclick=()=>share(linked(p,target))
  $('[data-action=mesh-info]').onclick=()=>popup(source,`<div class="stack"><b>${esc(area)} · 80 × 80 km</b>
    <p>${intro}</p><small>${coordinates(mesh.lat,mesh.lon)} · ${gain} × ${mesh.gain}</small>
    <p>${method}</p><p>${caveat}</p>
    <a target="_blank" rel="noopener" class="accent" href="./data/terrain-credits.txt">Mapzen · ${n.source} ↗</a>
    <a target="_blank" rel="noopener" class="text" href="./data/mesh-sources.json">Terrarium · 2026-12-19 · SHA-256 ↗</a></div>`)
  $('#cut-row').oninput=e=>{target.row=+e.target.value;scrub()}
  $('#cut-probe').oninput=e=>{target.col=+e.target.value;scrub()}
  axis.oninput=e=>{target.lamp=+e.target.value;$('#degrees').textContent=target.lamp+'°';scrub()}
  lines.onclick=()=>{target.lines=!target.lines;update()}
  view.onclick=()=>{
    const top=target.pitch<78
    Object.assign(target,{pitch:top?88:home.pitch,yaw:top?0:home.yaw,zoom:top?1.14:1});update()
  }
  rose.onclick=()=>{target.yaw=0;update()}
  zoomIn.onclick=()=>{target.zoom+=.2;update()}
  zoomOut.onclick=()=>{target.zoom-=.2;update()}
  $('[data-action=restore]').onclick=()=>{Object.assign(target,home);update()}
  return ()=>{dead=true;watch.disconnect();cancelAnimationFrame(raf);clearTimeout(settled);engine.close()}
}
