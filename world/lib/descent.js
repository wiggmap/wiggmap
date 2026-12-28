import {$,names as n,t,icon,esc,fetchJSON,fmt,lang,dayKey,parent,db} from './catalog.js'
import {clamp,wrap} from './planet.js'
import {unpack} from './landform.js'
import {sample,coordinate,daylight,panorama,regionalMap} from './lookout.js'
import {safeDate,serial,minuteLabel,localMinute} from './rhythm.js'
import {streetEntry} from './street-entry.js'
import {camera} from './sky-view.js'

const labels={
  atlas:t('Pays','Country','País'),region:t('Relief','Terrain','Relieve'),horizon:t('Horizon 360°','360° horizon','Horizonte 360°')
}
const morning=t('Premier rayon','First light','Primer rayo')
const evening=t('Dernier rayon','Last light','Último rayo')
const locationLabel=t('Changer de lieu','Change location','Cambiar de lugar')
const selectLabel=t('Déplacer le point de vue','Move the viewpoint','Mover el punto de vista')
const timeLabel=t('Heure d’observation','Viewing time','Hora de observación')
const meter=a=>fmt(Math.round(a))+' m'
const km=a=>Number((a/1000).toFixed(1)).toLocaleString(lang)+' km'
const position=({lat,lon})=>Math.abs(lat).toFixed(3)+'° '+(lat<0?'S':'N')+' · '+Math.abs(lon).toFixed(3)+'° '+(lon<0?t('O','W','O'):'E')
const option=(key,glyph,label,active=false)=>`<button data-survey="${key}" ${active?'aria-pressed="true"':''} title="${label}" aria-label="${label}" class="round">${icon(glyph,18)}</button>`
const title=p=>`<h1 style="--rx-length:${Math.max(...p.name.split(/[ -]/).map(s=>s.length),7)}"><button data-open="${p.id}">${esc(p.name)} ${icon('arrow-up-right',22)}</button></h1>`
const detail=t('Lecture du paysage','Reading the landscape','Cómo leer el paisaje')
const source=t('Données et hypothèses','Data and assumptions','Datos y supuestos')
const face=t('Cap, en degrés depuis le nord','Bearing in degrees from north','Rumbo en grados desde el norte')

function about(popup,p,mesh){
  popup(detail,`<div class="stack">
    <strong>${esc(p.name)} · ${position(mesh)}</strong>
    <p>${t('Le territoire affiche une fenêtre de la carte Natural Earth et les villes de l’atlas. Un point pays ouvre un site choisi pour son relief, parfois frontalier. Aucun site ne représente tout un pays.',
    'The country view shows a Natural Earth map window and atlas cities. A country opens a selected landscape, sometimes near a border. One site cannot represent an entire country.',
    'La vista del país muestra una zona de Natural Earth y las ciudades del atlas. Un país abre un paisaje elegido, a veces fronterizo. Ningún lugar representa a todo el país.')}</p>
    <p>${t('La grille Mapzen Terrarium couvre 80 km de côté. Les 257 × 257 hauteurs sont espacées de 312,5 m. Le centre de la carte se déplace dans le carré intérieur. Les valeurs sous le niveau de la mer sont ramenées à zéro pour le rendu. Le bleu peut donc aussi représenter une dépression.',
    'The 80 km Mapzen Terrarium grid contains 257 × 257 heights spaced 312.5 m apart. Move the viewpoint inside the central square. Negative heights are drawn at sea level, so blue can also indicate a depression.',
    'La malla de 80 km de Mapzen Terrarium contiene 257 × 257 alturas cada 312,5 m. El punto de vista se mueve dentro del cuadrado central. Las alturas negativas se dibujan al nivel del mar. El azul puede indicar una depresión.')}</p>
    <p>${t('Le panorama est une reconstruction. Chaque rayon suit la grille jusqu’au bord du cercle inscrit autour du point. On mesure l’angle maximal après interpolation bilinéaire et correction de la courbure terrestre. La ligne verticale marque cet horizon local. La projection amplifie les angles proches de zéro. Les couleurs, les étoiles et la taille du Soleil sont illustratives.',
    'The panorama is reconstructed. Rays extend to the edge of the inscribed circle around the viewpoint. We measure the highest angle using bilinear interpolation and Earth curvature. The vertical line marks this local horizon. Small angles near zero are magnified. Colours, stars and solar disc size are illustrative.',
    'El panorama es una reconstrucción. Los rayos llegan hasta el borde del círculo inscrito alrededor del punto de vista. Medimos el ángulo máximo con interpolación bilineal y curvatura terrestre. La línea vertical indica el horizonte local. Los ángulos cercanos a cero se amplifican. Los colores, estrellas y tamaño del Sol son ilustrativos.')}</p>
    <p>${t('Le premier et le dernier rayon correspondent aux minutes où le centre du Soleil est au-dessus de 0° et de la crête calculée. L’écart compare cette estimation à un horizon plat au même point. Les équations approchées NOAA sont évaluées chaque minute. Sans réfraction, météo, végétation, immeubles ni relief lointain. Ne convient pas à la navigation.',
    'First and last light mark the first and last minute with the centre of the Sun above both 0° and the computed ridge. The difference is relative to a flat horizon at that point. Approximate NOAA equations evaluated each minute. Refraction, weather, vegetation, buildings and distant terrain are omitted. Unsuitable for navigation.',
    'El primer y último rayo son los minutos en que el centro del Sol supera 0° y la cresta calculada. La diferencia se mide frente a un horizonte plano en ese punto. Ecuaciones aproximadas de la NOAA cada minuto. Sin refracción, clima, vegetación, edificios ni relieve lejano. No apto para navegación.')}</p>
    <a class="text accent" href="./data/terrain-credits.txt" target="_blank" rel="noopener">Mapzen Terrarium · 2026-12-19 ↗</a>
    <a class="text accent" href="https://gml.noaa.gov/grad/solcalc/solareqns.PDF" target="_blank" rel="noopener noreferrer">NOAA · Solar equations ↗</a>
  </div>`)
}

function atlasMap(root,country,mesh,d){
  const paths=['country','land','lake','state','river','road'].map(k=>d[k]?`<path class="v-${k}" d="${esc(d[k])}" fill-rule="evenodd"/>`:'').join('')
  const image=d.km>220||d.height?`<image href="./terrain/${country.id}.webp" width="1000" height="1000" preserveAspectRatio="none" style="mix-blend-mode:overlay"/>`:''
  const position=p=>[50+wrap(p.lon-country.lon)*Math.cos(country.lat*Math.PI/180)*11119.5/d.km,50-(p.lat-country.lat)*11119.5/d.km]
  const points=[...country.children.map(p=>[p,p.id,p.name]),[mesh,country.id,labels.region]]
  const labelsSeen=[]
  const pins=points.map(([p,id,name])=>{
    const [x,y]=position(p)
    if(x<0||y<0||x>100||y>100)return ''
    const right=x>65
    let shift=0
    for(const delta of [0,-38,38,-76,76]){
      const mid=x*root.clientWidth/100+(right?-52:52),dy=y*root.clientHeight/100+delta
      if(labelsSeen.some(([a,b])=>Math.abs(a-mid)<110&&Math.abs(b-dy)<34))continue
      labelsSeen.push([mid,dy]);shift=delta;break
    }
    return `<button class="rx-pin ${right?'west':''} ${p===mesh?'peak':''}" data-site="${id}" style="left:${x}%;top:${y}%;--rise:${shift}px" aria-label="${esc(name)}"><span>${esc(name)}</span></button>`
  }).join('')
  root.innerHTML=`<svg aria-hidden="true" viewBox="0 0 1000 1000"><rect width="1000" height="1000" fill="#102c49"/>${paths}${image}</svg>${pins}`
}

function explorer(state){
  const {p,country,level}=state
  const area=level==='atlas',place=area?country:p
  const markers=country.children.map(q=>`<button data-site="${q.id}" class="chip" ${q===p?'aria-pressed="true"':''}>${esc(q.name)}</button>`)
  return `<div class="rx-geography">
    <div class="rx-info">
      <div class="eyebrow">${area?labels.atlas:esc(country.name)+' · 80 × 80 km'}</div>${title(place)}
      ${area?`<p>${t('Choisis un relief ou une ville pour poser ton regard sur la ligne d’horizon.','Pick a landscape or city to see where the sky meets the land.','Elige un relieve o una ciudad para contemplar el horizonte.')}</p>
       ${markers.length?`<div class="rx-locations">${markers.join('')}</div>`:''}`:`
       <p>${t('Déplace le repère sur la carte pour choisir ton point de vue.','Move the marker on the map to choose your viewpoint.','Mueve la marca en el mapa para elegir tu punto de vista.')}</p>
       <div class="rx-readout"><b></b><small></small></div>`}
      <div class="rx-depart"><button class="cta" data-site="${area?country.id:p.id}" data-next="${area?'region':'horizon'}">
        ${area?t('Entrer dans le relief','Explore terrain','Explorar el relieve'):t('Voir depuis ce point','See from here','Ver desde aquí')} ${icon('arrow-right',18)}</button>
        ${!area?option('center','crosshair',t('Recentrer','Recenter','Centrar')):''}</div>
    </div>
    <div class="rx-map">
      ${area?'':`<canvas aria-hidden="true"></canvas>
      <div class="rx-grid" tabindex="0" role="application" aria-label="${selectLabel} · ${t('Touches fléchées','Arrow keys','Teclas de flecha')}"><i></i></div>`}
    </div>
    <div class="rx-scale">${area?'Natural Earth · '+fmt(state.data.km)+' km':'Mapzen Terrarium · 80 km'} · N ↑</div>
  </div>`
}

function bindMap(state,scene){
  const {country,mesh,level,data}=state
  const map=$('.rx-map',scene)
  if(level==='atlas'){atlasMap(map,country,mesh,data);return}
  regionalMap(mesh,$('canvas',map))
  const grid=$('.rx-grid',map),point=$('i',grid)
  function move(x,y){
    x=state.x=clamp(Math.round(x),64,192)
    y=state.y=clamp(Math.round(y),64,192)
    point.style.left=(x-64)/1.28+'%'
    point.style.top=(y-64)/1.28+'%'
    const elevation=meter(sample(mesh,x,y))
    const pos=position(coordinate(mesh,x,y))
    $('.rx-readout b',scene).textContent=t('Altitude estimée','Estimated elevation','Altitud estimada')+' · '+elevation
    $('.rx-readout small',scene).textContent=pos
    grid.setAttribute('aria-label',selectLabel+' · '+pos+' · '+elevation)
  }
  move(state.x,state.y)
  $('[data-survey=center]',scene).onclick=()=>move(128,128)
  const drag=e=>{
    const box=grid.getBoundingClientRect()
    move(64+(e.clientX-box.left)*128/box.width,64+(e.clientY-box.top)*128/box.height)
  }
  map.onpointerdown=e=>{
    if(e.button)return
    map.setPointerCapture(e.pointerId)
    drag(e)
  }
  map.onpointermove=e=>{if(map.hasPointerCapture(e.pointerId))drag(e)}
  grid.onkeydown=e=>{
    const delta={ArrowDown:[0,1],ArrowUp:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
    if(delta){
      e.preventDefault()
      const step=e.shiftKey?8:1
      move(state.x+delta[0]*step,state.y+delta[1]*step)
    }
  }
}

function horizon(state){
  const {p,country}=state
  return `<canvas class="rx-sky" tabindex="0" role="slider" aria-label="${face}" aria-valuemin="0" aria-valuemax="359" aria-valuenow="0"></canvas>
    <div class="rx-bearing">${option('left','chevron-left',t('Gauche','Left','Izquierda'))}<b></b>${option('right','chevron-right',t('Droite','Right','Derecha'))}</div>
    <div class="rx-place">
      <div class="eyebrow">${p===country?t('Site de relief','Terrain window','Zona de relieve'):esc(country.name)}</div>
      ${title(p)}
      <small class="rx-position"></small>
    </div>
    <div class="rx-bottom">
      <div class="rx-facts">
        <div><small>${t('Horizon dans cette direction','Horizon in this direction','Horizonte en esta dirección')}</small><b class="rx-ridge"></b></div>
        <div class="rx-actions">
          <button data-survey="eye" class="chip"></button>
          <button data-survey="aim" class="chip">${icon('sun',16)}${t('Suivre le soleil','Follow the sun','Seguir el sol')}</button>
        </div>
      </div>
      <div class="rx-hours">
        <div class="rx-day">
          <b class="rx-time"></b>
          <input type="date" min="2020-01-01" max="2039-12-31" aria-label="${t('Date','Date','Fecha')}" value="${state.date}">
          <span class="rx-zone">${esc(p.zone||'UTC')}</span>
        </div>
        <div class="rx-events">
          <button data-edge="rise">${icon('sunrise',17)}<span>${morning}</span><b></b></button>
          <button data-edge="set">${icon('sunset',17)}<span>${evening}</span><b></b></button>
        </div>
      </div>
      <div class="rx-line"><canvas aria-hidden="true"></canvas><input type="range" min="0" aria-label="${timeLabel}"></div>
      <div class="rx-result">
        <button data-survey="about">${icon('info',15)}<span></span></button>
        <button class="text accent" ${p.zone?`data-survey="day">${n.live}`:`data-open="${p.id}">${n.open}`} ${icon('arrow-right',16)}</button>
      </div>
    </div>`
}

function bindSky(state,scene){
  const {p,mesh,x,y}=state
  const zone=p.zone||'UTC',lean=innerWidth<700||navigator.connection?.saveData||state.lite
  const time=$('.rx-time',scene),slider=$('.rx-line input',scene),date=$('.rx-day input',scene)
  const output=$('.rx-result span',scene),eye=$('[data-survey=eye]',scene),aim=$('[data-survey=aim]',scene)
  const stamp=t=>minuteLabel(localMinute(t,zone))
  const sync=value=>{state.track=value;aim.ariaPressed=String(value)}
  let model,view,day
  function select(index,track){
    const row=day.times[index]
    if(!row)return
    state.minute=index
    slider.value=index
    slider.setAttribute('aria-valuetext',stamp(row.t)+' · '+zone)
    time.textContent=stamp(row.t)
    sync(track)
    view.update(row,track)
    const text=day.rise===0&&day.set===day.times.length-1?t('Soleil au-dessus de 0° toute la journée','Sun above 0° all day','Sol sobre 0° todo el día')
      :day.rise===undefined?t('Soleil sous l’horizon','Sun below horizon','Sol bajo el horizonte')
      :day.firstRay===undefined?t('Soleil masqué par le relief','Sun behind terrain','Sol oculto por el relieve')
      :t('Effet estimé du relief','Estimated terrain effect','Efecto estimado del relieve')+' · '+t('matin','morning','mañana')+' +'+(day.firstRay-day.rise)+' min · '+t('soir','evening','tarde')+' −'+(day.set-day.lastRay)+' min'
    output.textContent=text
  }
  function snap(edge){
    state.at=edge
    const at=edge==='rise'?day.firstRay:day.lastRay
    select(at??day.times.reduce((best,p,i)=>p.angle>day.times[best].angle?i:best,0),true)
  }
  function calculate(keep){
    day=daylight(model.profile,zone,serial(state.date))
    const {times,firstRay,lastRay}=day
    const line=$('.rx-line canvas',scene)
    line.width=times.length;line.height=30
    const ctx=line.getContext('2d')
    for(let i=0;i<times.length;i++){
      const row=times[i]
      ctx.fillStyle=row.lit?'#fbc78a':row.angle>=0?'#ab7680':'#485e78'
      const h=i%60===0?28:i%10===0?18:8
      ctx.fillRect(i,15-h/2,1,h)
    }
    slider.max=times.length-1
    for(const [key,i] of [['rise',firstRay],['set',lastRay]]){
      const button=$(`[data-edge="${key}"]`,scene)
      button.disabled=i===undefined
      $('b',button).textContent=i==null?'—':stamp(times[i].t)
      button.onclick=()=>snap(key)
    }
    if(keep&&Number.isInteger(state.minute))select(clamp(state.minute,0,times.length-1),state.track)
    else snap(state.at)
  }
  function build(keep){
    view?.close()
    model=panorama(mesh,x,y,state.eye,lean)
    eye.innerHTML=icon('chevrons-up-down',16)+t('Vue','View','Vista')+' +'+meter(state.eye)
    eye.ariaPressed=String(state.eye===2)
    eye.title=t('Changer la hauteur du regard','Change viewing height','Cambiar la altura de la vista')
    view=camera($('.rx-sky',scene),model,(cap,z,d,az)=>{
      $('.rx-bearing b',scene).textContent=cap
      $('.rx-ridge',scene).textContent='≈ '+meter(z)+' · '+km(d)
      state.az=Math.round(az)%360
    },()=>sync(false))
    $('.rx-position',scene).textContent=position(model.profile)
    calculate(keep)
    if(!state.track)view.set(state.az)
  }
  build(true)
  for(const [id,d] of [['left',-30],['right',30]]){
    $(`[data-survey="${id}"]`,scene).onclick=()=>{sync(false);view.set(state.az+d)}
  }
  eye.onclick=()=>{state.eye=state.eye===120?2:120;build(false)}
  aim.onclick=()=>select(state.minute,!state.track)
  slider.oninput=()=>select(+slider.value,state.track)
  date.onchange=()=>{
    if(!safeDate(date.value)){date.value=state.date;return}
    state.date=date.value
    calculate(false)
  }
  return ()=>view.close()
}

// Switching between the map and its horizon reuses a single 132 kB grid.
// A national map must always use the country's own reference coordinates.
let lastSite
async function getSite(id){
  if(lastSite?.id===id)return lastSite.mesh
  const mesh=await fetchJSON('./mesh/'+id+'.json').then(unpack)
  lastSite={id,mesh}
  return mesh
}

export async function descent({scene,current,search,popup,go,share,params}){
  const country=parent(current)
  const value=(key,lo,hi,fallback)=>{
    const a=Number(params.get(key))
    return params.has(key)&&Number.isInteger(a)&&a>=lo&&a<=hi?a:fallback
  }
  const state={
    p:current,country,level:params.get('pose'),lite:params.has('lite'),
    x:value('start',64,192,128),y:value('limit',64,192,128),eye:params.get('band')==='low'?2:120,
    date:safeDate(params.get('date'))?params.get('date'):dayKey(),at:params.get('at')==='rise'?'rise':'set',
    minute:value('m',0,1499,null),az:value('scene',0,359,0),track:!params.has('scene')
  }
  const data=state.level==='atlas'?fetchJSON('./terrain/'+country.id+'.json'):null
  const reference=state.level==='atlas'?country:current
  ;[state.mesh,state.data]=await Promise.all([getSite(reference.id),data])
  if(!scene.isConnected)return
  const level=state.level
  const location=(pose,p=current)=>{
    const query={pose,date:state.date,at:state.at}
    if(p===current&&pose!=='atlas'){
      Object.assign(query,{start:state.x,limit:state.y})
      if(state.eye===2)query.band='low'
    }
    return query
  }
  const travel=(p,pose)=>go('globe',p.id,false,location(pose,p))
  scene.innerHTML=`<div class="rx-head">
    <div class="flex">
      <button class="pill" data-survey="exit" aria-label="${n.globe}">${icon('arrow-left',18)}<span>${t('Globe','Globe','Globo')}</span></button>
      ${option('find','search',locationLabel)}
    </div>
    <div class="rx-steps">${Object.entries(labels).map(([id,label])=>`<button data-scale="${id}" aria-pressed="${level===id}">${label}</button>`).join('')}</div>
    <div class="flex">${option('about','info',source)}${option('share','share-2',n.link)}</div>
  </div>
  ${level==='horizon'?horizon(state):explorer(state)}`
  streetEntry($('.rx-head .flex:last-child',scene),reference,popup,go)
  const cleanup=level==='horizon'?bindSky(state,scene):bindMap(state,scene)
  scene.onclick=e=>{
    const button=e.target.closest('button')
    if(!button)return
    const {scale,survey,site,next}=button.dataset
    if(site&&db[site])travel(db[site],next||'region')
    if(scale&&scale!==level)travel(scale==='atlas'?country:current,scale)
    if(survey==='find')search(p=>travel(p,p.parent?'region':'atlas'))
    if(survey==='exit')go('globe',current.id,true)
    if(survey==='about')about(popup,reference,state.mesh)
    if(survey==='day')go('day',current.id,false,{date:state.date})
    if(survey==='share'){
      const opts=location(level)
      if(level==='horizon'){
        opts.m=state.minute
        if(!state.track)opts.scene=state.az
      }
      const url=new URL(window.location.pathname,window.location.origin)
      url.search=new URLSearchParams({lang,view:'globe',id:current.id,...opts})
      share(url.href)
    }
  }
  const escape=e=>{
    if(e.key==='Escape'&&!$('dialog[open]')){
      e.stopPropagation()
      go('globe',current.id,true)
    }
  }
  document.addEventListener('keydown',escape,true)
  return ()=>{document.removeEventListener('keydown',escape,true);cleanup?.()}
}
