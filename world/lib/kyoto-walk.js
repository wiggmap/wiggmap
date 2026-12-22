import {lang,t,icon,names as n,esc,store} from './catalog.js'
import {points,edges,byId,norm,bearing,route,itinerary,stops} from './kyoto-plan.js'
import {roam} from './kyoto-roam.js'
import {initial,detailed} from './kyoto-light.js'
import {places as castLocations} from './kyoto-set.js'
import {projection} from './kyoto-air.js'
import {name,areas,number,kept} from './kyoto-names.js'
import {stories} from './kyoto-stories.js'
import {tasting,bindTasting} from './kyoto-taste.js'
import {pair,together} from './kyoto-pair.js'
import {title as detail,goals,filmGoals,introduction,aim,print} from './kyoto-focus.js'

const pi=Math.PI,deg=180/pi
const modelAngle=p=>({tea:-2.21,door:-pi/2,garden:-2.08,shop:pi/2,sill:pi/2,water:.57,bridge:2.55,bank:.6,tower:0,cedar:pi,gate:0})[p.id]??0
const modes={
  free:[t('Cinéma libre','Free cinema','Cine libre'),t('Remonte les 40 m de la rue ou entre au salon de thé avec le disque ou ZQSD. O pour tourner autour du vélo, P pour figer les passants. Les autres rues et la boutique restent en 360°.','Walk the 40 m street or enter the tea room with the pad or WASD. O orbits the bicycle, P freezes the walkers. Other streets and the shop remain in 360°.','Recorre los 40 m de la calle o entra en la casa de té con el disco o WASD. O para rodear la bici, P para pausar a los peatones. Las otras calles y la tienda siguen en 360°.')],
  light:[t('Cinéma','Cinema','Cine'),t('51 vues à 360°. La rue des lanternes et ses passants partagent le même décor. Images générées par IA.','51 views in 360°. Lantern Street and its pedestrians share one set. AI-generated imagery.','51 vistas de 360°. La calle de los faroles y sus peatones comparten un mismo escenario. Imágenes generadas por IA.')],
  '3d':[t('Marche 3D','3D walk','Paseo 3D'),t('Déplacement continu dans la maquette. WebGL 2 requis.','Continuous movement through the model. Requires WebGL 2.','Movimiento continuo por la maqueta. Requiere WebGL 2.')],
  '360':[t('Maquette légère','Light model','Maqueta ligera'),t('51 panoramas fixes du modèle en 3D.','51 still panoramas of the 3D model.','51 panoramas estáticos del modelo en 3D.')]
}
const reasons={
  data:t('Économie de données activée. Visite en 360°.','Data saver is on. Using 360° views.','Ahorro de datos activado. Visita en 360°.'),
  textures:t('Une texture manque. Reprise en 360°.','A texture is unavailable. Resuming in 360°.','Falta una textura. Continúas en 360°.'),
  context:t('Contexte WebGL perdu. Reprise au même endroit en cinéma 360°.','WebGL context lost. Resuming at the same spot in 360° cinema.','Se perdió el contexto WebGL. Continúas en el mismo sitio en cine 360°.'),
  startup:t('Impossible de démarrer la 3D. Cinéma 360° activé.','3D failed to start. 360° cinema enabled.','No se pudo iniciar el modo 3D. Cine 360° activado.'),
  software:t('Accélération graphique indisponible. Le cinéma continue sans WebGL.','Graphics acceleration unavailable. Cinema continues without WebGL.','Aceleración gráfica no disponible. El cine continúa sin WebGL.')
}
const save=t('Garder cet endroit','Save this spot','Guardar este lugar')
const saved=t('Retirer du carnet','Remove from journal','Quitar del cuaderno')
const mapTitle=t('Plan de la promenade','Walk map','Plano del paseo')
const audioTitle=t('Ambiance sonore','Soundscape','Sonido ambiente')
const label=t('Décor imaginaire · IA','Imagined scene · AI','Escena imaginaria · IA')
const guideTitle=t('Promenade guidée','Guided walk','Paseo guiado')
const stopGuide=t('Arrêter le guidage','Stop guidance','Terminar la guía')
const forward=t('Avancer','Walk ahead','Avanzar')
const back=t('Revenir sur ses pas','Walk back','Volver atrás')
const info=t('Dans le vrai Kyoto','In real Kyoto','En el Kioto real')
const real=t('Photographies à 360°','360° photographs','Fotografías de 360°')
const invite=t('Partager ce point de vue','Share this viewpoint','Compartir esta vista')
const again=t('Réessayer','Retry','Reintentar')
const directions=[t('N','N','N'),'NE','E','SE','S',t('SO','SW','SO'),t('O','W','O'),t('NO','NW','NO')]
const btn=(k,glyph,text,extra='')=>`<button class="k-button" data-k="${k}" title="${esc(text)}" aria-label="${esc(text)}" ${extra}>${icon(glyph,20)}</button>`
const row=(k,glyph,text,extra='')=>`<button class="k-row" data-k="${k}" ${extra}>${icon(glyph,19)}<span>${text}</span>${icon('chevron-right',17)}</button>`
const desc=t('Fais glisser pour regarder autour de toi. Clique pour avancer.','Drag to look around. Click to walk.','Arrastra para mirar a tu alrededor. Haz clic para avanzar.')
const retryText=t('Vue indisponible','View unavailable','Vista no disponible')
function line(nodes){
  return nodes.map((p,i)=>(i?'L':'M')+p.x+' '+p.z).join(' ')
}
// Footprints for the drawing of the set. They never enter routing or GPS.
const blocks=[1,-1].map(s=>`
  <g transform="scale(1 ${s})" stroke-width=".08">
    <path d="M-25 22H-18V25H-25Z M-17 22H-10V26H-17Z M-9 22H-3V25H-9Z M3 22H11V25H3Z M12 22H18V25H12Z
      M3 2H8V8H3Z M9 2H17V6H9Z M13 7H17V12H13Z M14 13H17V18H14Z
      M3 8.5H11V15.2H3Z M3 15.7H13V18H3Z M-11 2H-3V7H-11Z M-11 8H-3V15.8H-11Z M-17 16.4H-3V18H-17Z
      M-17 12H-12V16H-17Z M-25 12H-22V18H-25Z" fill="#ddd7ab" fill-opacity=".09" stroke="#f9d49e4f"/>
    <path d="M5 2V8M5 9V15M7 16V18M12 2V6M13 9H17M14 15H17M-9 8V16M-7 2V7M-10 16.5V18" stroke="#fff3" fill="none"/>
    <g fill="#7abd85" opacity=".29">
     ${[[-16,4],[-14,6],[-23,8],[-14,9],[-22,4],[-18,9],[-19,12],[-4,19],[3,7],[2.5,17],[16,8],[21,16],[21,6],[9,9]].map(([x,z],i)=>`<circle cx="${x}" cy="${z}" r="${.47+(i%4)*.26}"/>`).join('')}
    </g>
    <path d="M20 24H26" stroke-width="1" stroke="#d18057"/>
  </g>`).join('')
function diagram(at,heading,seen,marks,destination,mini){
  const path=destination?route(at,destination,detailed):[]
  const stop=p=>`<circle cx="${p.x}" cy="${p.z}" r="${mini?.72:.57}" fill="${seen.has(p.id)?'#fff7cf':'#869490'}"/>`
  return `<svg viewBox="-25 -25 50 50" class="k-streets" aria-hidden="true">
    <g fill="#72ae89" opacity=".29"><path d="M-25 -10 H-15 Q-12 -7 -12.8 1 T-15 10 H-25Z"/>
    <circle cx="-19" cy="-12" r="2"/><circle cx="-14" cy="12" r="2.7"/></g>
    <path d="M24 -25V25" stroke="#4292ae" stroke-width="3.3" opacity=".54"/>
    ${mini?'':blocks}
    <g stroke="#d7d4be" stroke-linecap="round" fill="none" stroke-width="${mini?.58:.48}">
      <path d="${edges.map(e=>line(e)).join('')}"/>
      <path d="M-6 10 H-10 V14 H-6Z M6 -10 H10 V-14 H6Z" fill="#d2a261" stroke="none"/>
      ${path.length?`<path stroke="#ffb452" stroke-width="1" d="${line([at,...path])}"/>`:''}
    </g>
    ${points.map(stop).join('')}
    ${marks.map(id=>`<circle r="1.25" fill="#ffbe74" cx="${byId[id].x}" cy="${byId[id].z}"/>`).join('')}
    <g class="k-locator" transform="translate(${at.x} ${at.z}) rotate(${heading*deg})"><circle r="${mini?4.7:2.5}" fill="#52e1bf" opacity=".26"/>
     <path transform="scale(${mini?1.45:.87})" d="M0 -3.25 L2.05 2 0 1.16 -2.05 2Z" fill="#93ffe0" stroke="#0c2821" stroke-width=".34"/></g>
   </svg>`
}
function waypoint(p,h){
  // Quantise the camera once, rather than each edge separately. Even at an
  // exact diagonal a four-way crossing must retain four distinct controls.
  const edge=Math.round(bearing(p[0],p[1])*2/pi)
  return ['ahead','right','behind','left'][(edge-Math.round(h*2/pi)+4)%4]
}
function sign(a,b){
  if(a.id==='tea'||a.id==='shop')return t('Sortir','Exit','Salir')
  if(b.id==='door')return t('Entrer au salon','Enter tea room','Entrar en la casa de té')
  if(b.id==='sill')return t('Entrer dans la boutique','Enter the shop','Entrar en la tienda')
  if(b.id==='tea'||b.id==='shop')return name(b)
  if(a.area==='tea'||a.area==='shop')return t('Sortir','Exit','Salir')
  if(a.links.length<3)return ''
  if(a.x===b.x){
    if(a.x>0)return b.z<a.z?areas.bridge:areas.bank
    if(a.x<0)return a.z===0?(b.z<0?areas.cedar:areas.gate):areas.garden
    return b.z<a.z?t('Pagode','Pagoda','Pagoda'):t('Lanternes','Lanterns','Faroles')
  }
  if(a.x!==0)return t('Centre','Centre','Centro')
  if(a.id==='start')return b.x<0?areas.gate:areas.bank
  if(a.id==='tower')return b.x<0?areas.cedar:areas.bridge
  return b.x<a.x?t('Jardin','Garden','Jardín'):t('Canal','Canal','Canal')
}
const glimpses={
  tea:[-7,-19,t('Au comptoir','At the counter','En la barra')],
  shop:[2,-20,t('Le geste du potier','The potter at work','El alfarero')],
  garden:[-137,4.6,t('La lanterne','Stone lantern','La linterna')],
  tower:[0,49,t('Au sommet','The spire','La aguja')],
  water:[89,-18,t('Au fil de l’eau','By the water','Junto al agua')]
}
// The routes are orthogonal. The archways in the illustrations can be
// slightly off-axis. These optical corrections only affect where we point.
const sightlines={
  start:{lantern:0,gate3:0,bank3:0},curtain:{door:0},
  door:{tea:3,curtain:0},tea:{door:0},kiln:{sill:0},sill:{shop:1},shop:{sill:-14},
  cross:{garden3:-3,water3:0},garden1:{garden:-8},bank:{bank1:-30,bank4:-14}
}
const topic=p=>p.topic||({tea:'tea',shop:'craft',water:'water',garden:'garden'})[p.area]||
  (p.x>0?'shop':p.x<0?'garden':p.z>=14?'tea':p.z<=-14?'tower':p.z<0?'craft':'lane')

export function street({mount,go,notify,share,day}){
  const params=new URLSearchParams(location.search)
  // A local scenario can follow the existing walk, never an invented trail.
  if(day){
    params.set('at',day.at)
    params.set('engine','light')
    if(day.look!=null)params.set('look',day.look)
    params.set('via',day.goal)
  }
  let at=byId[params.get('at')]||byId.start
  const look=Number(params.get('look'))
  const use=params.get('engine')||(params.has('lite')?'360':store.read('kyoto-engine',navigator.connection?.saveData?'light':'free'))
  let engine=['free','light','gl','360','3d'].includes(use)?use:'light',failure='',frozen=false
  const film=()=>engine==='light'||engine==='gl'||engine==='free'
  const canPlay=()=>film()&&!navigator.connection?.saveData&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  const holdLabel=()=>frozen?t('Relancer les mouvements','Resume motion','Reanudar movimiento'):
    t('Figer la scène','Freeze the scene','Pausar la escena')
  function freeze(){
    frozen=!frozen
    camera.hold(frozen)
    notify(frozen?t('Scène figée · P pour reprendre','Scene paused · P to resume','Escena en pausa · P para seguir'):
      t('Mouvement rétabli','Motion resumed','Movimiento reanudado'))
  }
  // The cup has a position in the room. Keep its discovery attached to
  // the counter as the eye moves. Framing returns to the authored mark.
  function teaView(p){
    const x=-6.6-p.x,s=p.z-10.55
    return [Math.atan2(x,s)*deg,Math.atan2(-.535,Math.hypot(x,s))*deg,glimpses.tea[2]]
  }
  const glimpse=(p,v)=>day?.goal==='cross'&&p.id==='cross'?day.crossHint:engine==='free'&&p.id==='tea'?teaView(v):glimpses[p.id]
  const subjects=()=>engine==='free'?{...filmGoals,tea:[...teaView(byId.tea).slice(0,2),
    t('Le bol au comptoir','The bowl on the counter','El cuenco de la barra')]}:film()?filmGoals:goals
  const angle=p=>engine==='free'&&p.id==='tea'?teaView(p)[0]/deg:film()?initial(p):modelAngle(p)
  let heading=params.has('look')&&Number.isFinite(look)&&Math.abs(look)<=360?look/deg:angle(at)
  const retained=history.state?.kyoto
  const marks=kept(),seen=new Set(retained?.seen||[]),trail=(retained?.trail||[]).map(id=>byId[id]).filter(Boolean)
  let path=(params.get('via')||'').split('.').slice(0,12).filter(id=>byId[id])
  let target=byId[path[0]],pending,realOff,disposed=false,sound=false,spatial=false
  const get=sel=>mount.querySelector(sel),key=k=>get('[data-k="'+k+'"]')
  mount.dataset.render='passage'
  mount.innerHTML=`<section class="k-walk" aria-label="Kyoto">
    <div class="k-scene" tabindex="0" role="region" aria-label="${desc}"></div>
    <div class="k-grade"></div>
    <div class="k-progress" role="status">Kyoto <progress aria-label="Kyoto" max="1"></progress></div>
    <div class="k-top">
      <button data-k="exit">${icon('arrow-left',20)}<span>Kyoto</span></button>
      <button data-k="about">${label} <span></span></button>
      <div class="k-sky">${btn('sound','audio-lines',audioTitle,'aria-pressed="false"')}${btn('wide','expand',t('Masquer l’interface','Hide interface','Ocultar interfaz'))}${btn('menu','menu','Menu')}</div>
    </div>
    <div class="k-float"><button class="k-direct" data-k="map" hidden></button>
      <button class="k-direct" data-k="duo" hidden></button>
      <button class="k-direct" data-k="reverse" aria-keyshortcuts="R" hidden>${icon('rotate-ccw',16)}${t('Demi-tour','Turn around','Dar la vuelta')}</button></div>
    <div class="k-signs"></div>
    <button class="c-stick" title="${forward}" aria-label="${forward}" hidden><i></i></button>
    <button class="k-direct k-orbit" data-k="orbit" aria-keyshortcuts="O" hidden>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="10" r="3"/><path d="M5 10C-2 14 4 19 12 19s14-5 7-9m-1 6-1 2.5 3 1"/></svg>
      <span>${t('Tourner autour','Circle the bicycle','Rodear la bici')}</span>
      <span>${t('Reprendre la main','Walk freely','Caminar libremente')}</span>
    </button>
    <button class="k-peek" data-k="peek" hidden></button>
    <div class="k-camera" hidden>
      <div class="k-subject"><span></span>${btn('abort','x',n.close)}</div>
      <div class="k-target"></div>
      <div class="k-shutter"><span aria-live="polite"></span>${btn('snap','focus',t('Déclencher','Take the shot','Disparar'))}</div>
    </div>
    <div class="k-bottom">
      <div class="k-titles">
        <div class="k-over"><span class="k-chapter"></span><i></i><span class="k-bearing"></span></div>
        <h1 aria-live="polite"></h1>
        <div class="k-actions"><button data-k="story">${icon('book-open',17)}<span></span>${icon('chevron-right',14)}</button>
          ${btn('keep','bookmark',save)}</div>
      </div>
      <button class="k-mini" data-k="map" aria-label="${mapTitle}" title="${mapTitle}"><span></span><b>${icon('map',15)} ${t('Plan','Map','Plano')}</b></button>
    </div>
    <div class="k-hint">${icon('hand',16)}<span></span></div>
    ${btn('restore','shrink',t('Afficher l’interface','Show interface','Mostrar interfaz'))}
    <div class="k-fail" hidden><span>${retryText}</span>${row('retry','rotate-cw',again)}</div>
    <dialog class="k-sheet"></dialog>
  </section>`
  const ui=get('.k-walk'),modal=get('dialog'),surface=get('.k-scene'),signs=get('.k-signs')
  get('.c-stick').addEventListener('click',e=>{if(!e.detail)camera.walk(byId[signs.querySelector('.k-ahead')?.dataset.move])})
  let travelTo,layout='',hintTimer,remember
  const peek=key('peek')
  let mission=retained?.mission,framing=false,view,card
  const duo=pair({
    notify,view:()=>({at:at.id,look:Math.round(heading*deg+360)%360}),
    change({active,peer,lost}){
      const label=get('.k-float [data-k=duo]')
      label.hidden=!active
      label.innerHTML=icon('users',16)+esc(duo.status())
      for(const svg of ui.querySelectorAll('.k-streets'))markPeer(svg)
      if(modal.open&&modal.classList.contains('k-duo')){
        const status=get('.k-online')
        if(!active||!status||(peer&&key('copyduo')))show('duo')
        else{
          if(status.textContent!==duo.status())status.textContent=duo.status()
          key('meet').hidden=!peer||lost
        }
      }
    }
  })
  function markPeer(svg){
    svg.querySelector('.k-guest')?.remove()
    const guest=duo.peer()
    if(!guest)return
    const {x,z}=guest.point
    svg.insertAdjacentHTML('beforeend',`<g class="k-guest" transform="translate(${x} ${z}) rotate(${guest.look})">
        <circle r="2.64" stroke="#ff9f91" fill="none" stroke-width=".66"/><path d="M-1 -3L0 -5 1 -3Z" fill="#ff9f91"/></g>`)
  }
  function resume(){
    if(disposed||new URLSearchParams(location.search).get('scene')!=='street')return
    const url=new URL(location.href)
    url.searchParams.set('at',at.id)
    url.searchParams.set('look',Math.round(heading*deg))
    if(path.length)url.searchParams.set('via',path.join('.'))
    else url.searchParams.delete('via')
    if(url.searchParams.get('challenge')==='kyoto')url.searchParams.delete('challenge')
    history.replaceState({...history.state,kyoto:{seen:[...seen],trail:trail.map(p=>p.id),mission}},'',url)
  }
  function launch(){return roam({
    surface,start:at,heading,engine,frameLimit:day?62:94,
    onVisit,onView,onKey,
    onReplay:()=>notify(t('Nouveau passage du vélo','Bicycle scene restarted','Nuevo paso de la bicicleta')),
    onLoad:progress=>{if(!disposed)get('progress').value=progress},
    onError:(failed,reason)=>{
      if(disposed)return
      if(failed){get('.k-progress').hidden=true;get('.k-fail').hidden=false}
      else {engine='light';failure=reasons[reason];notify(failure)}
    }
  })}
  let camera=launch()
  function switchTo(choice){
    if(!Object.hasOwn(modes,choice))return
    close()
    camera.dispose()
    ui.classList.remove('k-ready')
    get('.k-progress').hidden=false
    get('progress').removeAttribute('value')
    get('.k-fail').hidden=true
    sound=false;key('sound').setAttribute('aria-pressed','false')
    engine=choice;failure='';frozen=false
    store.write('kyoto-engine',engine)
    const url=new URL(location.href)
    url.searchParams.set('engine',engine)
    history.replaceState(history.state,'',url)
    resume();camera=launch();surface.focus({preventScroll:true})
  }
  function updateMarks(){
    const marked=marks.includes(at.id),label=marked?saved:save
    key('keep').innerHTML=icon(marked?'bookmark-check':'bookmark',18)
    key('keep').title=label;key('keep').setAttribute('aria-label',label)
    key('keep').setAttribute('aria-pressed',String(marked))
    get('.k-mini span').innerHTML=diagram(at,heading,seen,marks,target,true)
    markPeer(get('.k-mini svg'))
  }
  function guide(){
    target=byId[path[0]]
    travelTo=target?route(at,target,detailed)[0]:null
    get('.k-direct').hidden=!target
    key('reverse').hidden=!!target||!film()||castLocations.indexOf(at.id)<1
    if(target)get('.k-direct').innerHTML=icon('route',16)+esc(name(target))+' '+icon('chevron-right',14)
    layout='';updateMarks()
  }
  function frame(id){
    framing=!!id;mission=id
    camera.lock(framing)
    get('.k-camera').hidden=!framing
    ui.classList.toggle('k-framing',framing)
    if(framing){
      get('.k-subject span').textContent=subjects()[id][2]
      key('snap').focus({preventScroll:true})
    }else {
      if(view)placeArrows(at,view)
      surface.focus({preventScroll:true})
    }
  }
  function aimAt(pose){
    const hint=aim(mission,pose,subjects())
    const status=get('.k-shutter span')
    const msg=hint||t('Déclenche !','Take the shot!','¡Dispara!')
    if(status.textContent!==msg)status.textContent=msg
    ui.classList.toggle('k-aligned',!hint)
    key('snap').setAttribute('aria-disabled',String(!!hint))
  }
  function onVisit(p){
    at=p;mount.dataset.at=p.id
    if(day&&!mission&&(!path.length||path[0]===day.goal))path=p.id===day.goal?[]:[day.goal]
    if(trail.at(-1)!==p){
      trail.push(p);if(trail.length>80)trail.shift()
    }
    seen.add(p.id)
    if(target===p){
      path.shift()
      if((!day||target.id!==day.goal)&&!path.length&&!mission)notify(t('Arrivée','You’ve arrived','Has llegado')+' · '+name(p))
    }
    guide()
    if(mission===p.id)frame(mission)
    get('.k-chapter').textContent=number(p)+' / '+points.length
    ui.classList.toggle('k-film',film())
    get('.k-hint span').textContent=surface.dataset.space==='true'&&p.area==='tea'?
      t('Tourne-toi vers le comptoir ou le jardin','Look toward the counter or the garden','Mira hacia la barra o el jardín'):
      surface.dataset.space==='true'?
      t('ZQSD pour marcher · Touche un passant pour le suivre','WASD to walk · Tap a pedestrian to follow','WASD para caminar · Toca a un peatón para seguirlo'):
      t('Glisse pour regarder autour de toi','Drag to look around','Arrastra para mirar alrededor')
    ui.classList.toggle('k-room',p.id==='tea'||p.id==='shop')
    if(get('h1').textContent!==name(p))get('h1').textContent=name(p)
    get('[data-k=story] span').textContent=stories[topic(p)].title
    if(!ui.classList.contains('k-ready')){
      ui.classList.add('k-ready');get('.k-progress').hidden=true
      hintTimer=setTimeout(()=>ui.classList.add('k-explored'),5200)
      if(duo.invited)show('duo')
      else if(params.get('challenge')==='kyoto'&&!framing)show('focus')
    }else ui.classList.add('k-explored')
    if(day)day.arrive(p.id,{
      step(){
        if(modal.open)return
        if(target?.id!==day.goal){path=[day.goal];guide()}
        if(travelTo)camera.walk(travelTo)
      },
      guide(next){day.goal=next;begin([next])},
      story(){show('story')},
      face(){camera.turn(norm((p.id==='cross'?Math.PI/2:angle(p))-heading),p.id==='tea'?-.22:0)}
    })
  }
  function placeArrows(p,pose){
    const w=surface.clientWidth,h=surface.clientHeight
    const lens=Math.tan((pose.fov||60)/deg/2)
    const arrow=signs.querySelector('.k-ahead')
    if(arrow){
      const dest=byId[arrow.dataset.move],correction=film()?sightlines[p.id]?.[dest.id]||0:0
      const rel=norm(bearing(surface.dataset.space==='true'?pose:p,dest)+correction/deg-heading)
      const focal=h/(2*lens)
      const x=w*.5+Math.tan(rel)*focal
      const limit=Math.min(w*.35,Math.max(58,w*.115))
      arrow.style.left=Math.max(limit,Math.min(w-limit,x))+'px'
      arrow.querySelector('svg').style.rotate=rel*deg*.66+'deg'
    }
    const hint=film()&&glimpse(p,pose)
    peek.hidden=!hint||framing||!!mission
    if(peek.hidden)return
    const [horiz,vert,title]=hint,delta=norm(horiz/deg-heading)
    const subject=projection(pose,w,h)(horiz/deg,vert/deg)
    const locked=subject&&subject.x>w*.21&&subject.x<w*.79&&subject.y>h*.25&&subject.y<h*.66
    const kind=locked?'read':Math.abs(delta)<.46?(vert/deg>pose.pitch?'up':'down'):delta>0?'right':'left'
    if(peek.dataset.state!==kind||peek.dataset.at!==p.id){
      peek.dataset.at=p.id;peek.dataset.state=kind
      const caption=day?.caption(p.id,locked)||(locked&&p.id==='tea'?t('Le prix du thé','What tea costs','El precio del té'):title)
      peek.innerHTML=icon(locked?'book-open':'chevron-'+kind,16)+'<span>'+caption+'</span>'
    }
    const side=kind==='left'?.24:kind==='right'?.76:.5
    // Keep the cue off the hands, the faces and the tip of the pagoda.
    const aside=['tea','shop','tower'].includes(p.id)
    const x=locked?subject.x-(aside?Math.min(w*.21,152):0):w*(aside&&side===.5?.24:side)
    const service=engine==='free'&&p.id==='tea'&&locked
    const y=service?Math.min(h*.28,subject.y-h*.22):locked?subject.y-h*.095:kind==='up'?h*.28:h*.42
    // Keep a finger's width between a discovery and the route controls.
    // Use their CSS anchors rather than forcing layout on every camera frame.
    const sideExit=x<230&&signs.querySelector('.k-left')||w-x<230&&signs.querySelector('.k-right')
    const top=h<=700?.37:w<=740?.42:.46
    const cap=sideExit?top*h-43:arrow?(h<=700?.55:w<=740?.59:.63)*h-43:h*.57
    const landscape=h<=510&&w>h
    const low=landscape?76:w<=740&&h<=700?h*.16+74:h*.24
    peek.style.left=(landscape&&sideExit?w*.5:Math.max(82,Math.min(w-82,x)))+'px'
    peek.style.top=Math.max(low,Math.min(cap,y))+'px'
  }
  function onView(p,pose,is3d){
    clearTimeout(remember);remember=setTimeout(day?()=>day.remember(at.id,heading*deg):resume,425)
    spatial=is3d
    heading=pose.heading
    view=pose
    if(framing)aimAt(pose)
    const direction=Math.round(heading*deg+360)%360,marker=String(direction).padStart(3,'0')+'° '+directions[Math.round(direction/45)%8]
    if(get('.k-bearing').textContent!==marker)get('.k-bearing').textContent=marker
    const spot=get('.k-locator')
    if(spot)spot.setAttribute('transform',`translate(${pose.x} ${pose.z}) rotate(${direction})`)
    const continuous=surface.dataset.space==='true'
    key('orbit').hidden=!continuous||!!target||p.area==='tea'
    const mode=continuous?modes.free[0]:spatial?'3D':film()?modes.light[0]+' 360°':'360°'
    if(get('[data-k=about] span').textContent!==mode)get('[data-k=about] span').textContent=mode
    const ways=p.links.map(to=>({to,side:waypoint([p,to],heading)}))
    const code=p.id+ways.map(x=>x.side).join('')
    if(layout===code){placeArrows(p,pose);return}
    layout=code
    const focus=signs.contains(document.activeElement)?document.activeElement.dataset.move:null
    signs.innerHTML=ways.map(({to,side})=>{
      const guided=to===travelTo,arrow={ahead:'up',left:'left',right:'right',behind:'down'}[side]
      const text=day&&guided&&['door','tea','cross'].includes(to.id)?sign(p,to)||name(to):guided&&side==='ahead'&&p.x===to.x&&p.area==='street'?forward:
        sign(p,to)||(side==='ahead'?forward:side==='behind'?back:name(to))
      return `<button class="k-way k-${side}${guided?' k-guide':''}${to.id==='door'||to.id==='sill'?' k-doorway':''}" data-move="${to.id}" aria-label="${esc(text+' · '+number(to))}" title="${esc(text)}">
        <i>${icon('chevron-'+arrow,side==='ahead'?34:23)}</i>
        <span>${guided?icon('route',14):''}${esc(text)}</span></button>`
    }).join('')
    placeArrows(p,pose)
    if(focus)(get('[data-move="'+focus+'"]')||surface).focus({preventScroll:true})
  }
  function onKey(k,e){
    if(e.repeat)return false
    if(framing){
      if(k==='escape')frame()
      else if((k===' '||k==='enter')&&document.activeElement!==key('abort'))key('snap').click()
      else return false
      return true
    }
    if(k==='escape'){
      if(ui.classList.contains('k-hidden'))ui.classList.remove('k-hidden')
      else {resume();go('place','kyoto')}
    }else if(k==='m')show('map')
    else if(k==='h')ui.classList.toggle('k-hidden')
    else if(k==='p'&&canPlay())freeze()
    else if(k==='r')reverse()
    else if(k==='o'&&!key('orbit').hidden)circle()
    else return false
    return true
  }
  function reverse(){
    camera.turn(pi,film()&&castLocations.includes(at.id)?0:undefined)
  }
  function circle(){
    camera.circle()
  }
  function toggle(){
    const index=marks.indexOf(at.id)
    if(index>=0)marks.splice(index,1)
    else marks.push(at.id)
    const persisted=store.write('passage',marks)
    updateMarks()
    notify(!persisted?t('Stockage indisponible','Storage unavailable','Almacenamiento no disponible'):index>=0?t('Retiré du carnet','Removed from journal','Eliminado del cuaderno'):t('Dans ton carnet','Saved to journal','En tu cuaderno'))
  }
  function map(selected){
    const choices=[...new Set([...marks,...stops,...trail.slice(-4).reverse().map(p=>p.id)])]
    pending=selected||target||at
    const buttons=points.map(p=>`<button data-pin="${p.id}" style="left:${50+2*p.x}%;top:${50+2*p.z}%" title="${esc(name(p))}" aria-label="${number(p)} · ${esc(name(p))}" aria-pressed="${pending===p}">${stops.includes(p.id)?`<b>${number(p)}</b>`:''}</button>`).join('')
    return `<div class="k-grid">
      <div><div class="k-plan">${diagram(at,heading,seen,marks,pending,false)}${buttons}</div>
        <small>${seen.size} / ${points.length} · ${t('points explorés ici','spots explored here','puntos explorados aquí')} · ${label}</small>
        <div class="k-dest">${selectedPoint()}</div>
      </div>
      <div class="k-list">
        ${target?row('stop','x',stopGuide+' · '+name(target)):row('tour','route',guideTitle)}
        ${row('recent','history',t('Mes pas','My steps','Mis pasos'))}
        ${marks.length>1?row('send','share-2',t('Partager mes étapes','Share my stops','Compartir mis paradas')):''}
        ${choices.map(id=>row('select',marks.includes(id)?'bookmark-check':'map-pin',number(byId[id])+' · '+name(byId[id]),`data-select="${id}"`)).join('')}
      </div></div>`
  }
  function selectedPoint(){
    return `<strong>${number(pending)} · ${name(pending)}</strong>${at===pending?`<button class="k-ok" data-k="close">${t('Tu es ici','You are here','Estás aquí')} ${icon('check',16)}</button>`:`
      <div><button data-k="jump">${t('Y aller','Jump there','Ir allí')}</button><button class="k-ok" data-k="guide">${t('Me guider','Guide me','Guiarme')} ${icon('route',16)}</button></div>`}`
  }
  function narrative(){
    const s=stories[topic(at)]
    return `<article><p>${esc(s.body)}</p>
      <a target="_blank" rel="noopener noreferrer" href="${esc(s.url)}">${esc(s.source)} ${icon('external-link',15)}</a>
      <small>${t('Consulté le','Accessed','Consultado el')} ${new Intl.DateTimeFormat(lang,{dateStyle:'long',timeZone:'UTC'}).format(new Date(s.date))}</small>
      ${tasting(at.id)}
      <aside class="k-local"></aside>
      <blockquote>${esc(s.question)}</blockquote>
      ${row('ask','message-circle-heart',t('Préparer cette question dans Connect','Draft this question in Connect','Preparar la pregunta en Connect'))}
      ${row('day','sunrise',n.live)}
      ${row('storybook','book-marked',n.read)}
      ${row('real','images',real)}
    </article>`
  }
  function show(which){
    if(which==='real'){
      modal.className='k-sheet k-real'
      modal.setAttribute('aria-label',real)
      modal.innerHTML=`<section class="k-real-mount"></section>`
      if(!modal.open)modal.showModal()
      camera.pause(true)
      const place=get('.k-real-mount')
      if(sound){sound=false;camera.sound();key('sound').setAttribute('aria-pressed','false')}
      import('./kyoto-real.js').then(({realWalk})=>{
        if(!disposed&&modal.open&&place.isConnected)realOff=realWalk({mount:place,close})
      }).catch(()=>{if(place.isConnected){close();notify(retryText)}})
      return
    }
    const title={focus:detail,card:subjects()[at.id]?.[2],duo:together,map:mapTitle,story:stories[topic(at)].title,menu:'Kyoto',send:t('Viens te promener','Come for a walk','Ven de paseo'),about:label,recent:t('Mes pas','My steps','Mis pasos')}[which]
    let content=''
    if(which==='menu')content=`
       ${row('map','map',mapTitle)}
       ${canPlay()?row('freeze',frozen?'play':'pause',holdLabel()+' · P'):''}
       ${canPlay()&&(castLocations.includes(at.id)||['tea','shop'].includes(at.id))?
          row('replay','rotate-ccw',t('Revoir la scène','Replay this scene','Volver a ver la escena')):''}
       ${row(target?'stop':'tour','route',target?stopGuide:guideTitle)}
       ${row('duo','users',together)}
       ${row('focus','focus',detail)}
       ${row('real','images',info+' · 360°')}
       <a class="k-row" href="./studio.html?city=lisbon&amp;lang=${lang}">${icon('compass',20)}<span>${t('Explorer les autres villes en 3D','Explore other cities in 3D','Explorar otras ciudades en 3D')}</span>${icon('arrow-up-right',17)}</a>
       ${row('prints','image',t('Tableaux illustrés','Illustrated scenes','Escenas ilustradas'),'data-prints')}
       ${row('send','share-2',t('Inviter à la promenade','Invite someone along','Invitar al paseo'))}
       ${row('about','info',t('Commandes et fabrication','Controls and making of','Controles y producción'))}
       <small>WiggMap</small>
       ${row('exit','house',n.guide)}${row('day','sunrise',n.live)}${row('story','book-open',stories[topic(at)].title)}
       ${row('tuesday','users','Connect · '+t('Montre-moi ton mardi','Show me your Tuesday','Muéstrame tu martes'))}
       ${row('compare','wallet',n.compare)}${row('saved','bookmark',n.saved)}
       ${row('globe','earth',n.globe)}${row('match','compass','WiggMatch')}${row('game','gamepad-2','WiggGame')}`
    if(which==='duo')content=duo.body()
    if(which==='focus')content=introduction(subjects())
    if(which==='card')content=card+row('story','book-open',stories[topic(at)].title)
    if(which==='story')content=narrative()
    if(which==='map')content=map()
    if(which==='send')content=`<p>${t('Le lien ouvre la vue que tu as choisie. Pour créer un parcours, garde plusieurs étapes dans le carnet, dans l’ordre souhaité.','The link opens the view you chose. Save several stops in order to create a route.','El enlace abre tu vista. Guarda varias paradas en orden en el cuaderno para crear una ruta.')}</p>
      ${row('share','link-2',invite)}
      ${marks.length>1?`<p>${marks.slice(0,12).map(id=>number(byId[id])+' '+name(byId[id])).join(' → ')}</p>
         ${row('itinerary','route',t('Copier ce parcours','Copy this route','Copiar esta ruta'))}`:''}
      <small>${t('Le lien contient seulement la langue, les repères choisis et la direction du regard. Il n’ouvre aucune session en direct.','The link carries only your language, chosen stops and viewing direction. No live session opens.','El enlace solo incluye el idioma, las paradas y la dirección de la mirada. No abre ninguna sesión en directo.')}</small>`
    if(which==='recent')content=`<p>${t('Historique temporaire de cette promenade.','Temporary history for this walk.','Historial temporal de este paseo.')}</p>
      ${[...trail].reverse().map(p=>row('return','history',number(p)+' · '+name(p),`data-select="${p.id}"`)).join('')}`
    if(which==='about')content=`<article>
       <p>${desc} ${t('Flèches ou ZQSD pour marcher et tourner. R pour faire demi-tour, M pour le plan, H pour masquer les repères.','Arrows or WASD to walk and turn. R turns around, M opens the map, H hides the controls.','Flechas o WASD para caminar y girar. R para dar la vuelta, M para el plano, H para ocultar los controles.')}</p>
       ${row('turn','rotate-ccw',t('Faire demi-tour','Turn around','Dar la vuelta'))}
       ${failure?`<p role="status">${failure}</p>`:''}
       ${['free','light','3d','360'].map(id=>{
         const [text,hint]=modes[id]
         const active=id===(engine==='gl'?'light':engine)
         return row('quality',active?'circle-check':'layers',text+'<small>'+hint+'</small>',`data-engine="${id}" aria-pressed="${active}"`)
       }).join('')}
       ${engine==='free'?`<p>${t('Touche un passant pour le suivre. Glisse pour choisir ton angle, avance pour reprendre la main. Si la passante est déjà loin, « Tourner autour » rejoue son passage.','Tap a pedestrian to follow. Drag to choose your angle and walk forward to leave. If the woman has gone by, “Circle the bicycle” replays her walk.','Toca a un peatón para seguirlo. Arrastra para cambiar el ángulo y avanza para volver a caminar. Si la mujer ya se ha alejado, «Rodear la bici» vuelve a mostrar su paso.')}</p>`:''}
       ${film()?`<p>${t('Remonte la rue vers la pagode. Dépasse la passante au vélo et les deux amis, puis fais demi-tour pour les voir arriver. Tu peux aussi regarder le marchand ajuster son store, entrer prendre le thé et retrouver le potier. Certains personnages du décor restent fixes.',
         'Walk towards the pagoda. Pass the woman with the bicycle and the two friends, then turn around to watch them approach. Look for the shopkeeper adjusting his blind, step inside for tea and find the potter. Some background figures remain still.',
         'Camina hacia la pagoda. Adelanta a la mujer de la bicicleta y a los dos amigos, luego date la vuelta para verlos acercarse. Busca al comerciante que ajusta su persiana, entra a tomar un té y encuentra al alfarero. Algunas figuras del fondo permanecen inmóviles.')}</p>
        ${!canPlay()?`<p>${t('Animation désactivée par le réglage de mouvement réduit ou d’économie de données de cet appareil.','Animation is disabled by the reduced motion or data saver setting on this device.','Las animaciones están desactivadas por los ajustes de movimiento reducido o ahorro de datos.')}</p>`:''}`:''}
       <p>${t('Un quartier de fiction inspiré de Kyoto. Rues, enseignes, silhouettes et sons sont imaginés. Plusieurs matières, arbres et arrière-plans proviennent d’images générées par IA. Les noms et les positions du plan sont propres au décor.','A fictional district inspired by Kyoto. The streets, shops, figures and sounds are imagined. Several textures, trees and backgrounds use AI-generated images. Names and positions refer to the set.','Un barrio ficticio inspirado en Kioto. Las calles, tiendas, figuras y sonidos son imaginarios. Algunas texturas, árboles y fondos usan imágenes generadas por IA. Los nombres y posiciones pertenecen a la escena.')}</p>
       ${row('real','images',info+' · 360°')}
       <small>Three.js © Three.js Authors · MIT · <a target="_blank" href="./lib/three.LICENSE.txt">MIT</a> · <a target="_blank" href="./media/kyoto/garden-credits.txt">CC0</a></small>
       </article>`
    modal.className='k-sheet k-'+which
    modal.setAttribute('aria-label',title)
    modal.innerHTML=`<header><div><span>${which==='story'?info:'WiggMap · Kyoto'}</span><h2>${esc(title)}</h2></div>${btn('close','x',n.close)}</header>${content}`
    if(!modal.open)modal.showModal()
    if(which==='map')markPeer(get('.k-plan svg'))
    if(which==='story'){
      bindTasting(modal)
      const host=get('.k-local')
      const subject=at.area==='tea'?'tea':['curtain','paper','cotton','bell','lattice'].includes(at.id)?'housing':'facade'
      fetch('references/local-life.json').then(r=>r.json()).then(data=>{
        const note=data.kyoto.find(n=>n.id==='kyoto-'+subject)
        if(!host.isConnected||!note)return
        const {source}=note
        if(!source.url.startsWith('https://'))return
        const date=new Intl.DateTimeFormat(lang,{dateStyle:'long',timeZone:'UTC'}).format(new Date(source.consulted))
        host.innerHTML=`<h3>${esc(note.title[lang])}</h3><p>${esc(note.text[lang])}</p>
          <a target="_blank" rel="noopener noreferrer" href="${esc(source.url)}">${esc(source.name)} ${icon('external-link',15)}</a>
          <small>${esc(source.scope[lang])} · ${t('Consulté le','Accessed','Consultado el')} ${date}</small>`
      }).catch(()=>host.remove())
    }
    modal.scrollTop=0;camera.pause(true);key('close').focus({preventScroll:true})
  }
  function close(){
    realOff?.();realOff=null
    modal.close();camera.pause(false)
    if(modal.classList.contains('k-card')||modal.classList.contains('k-duo'))modal.replaceChildren()
  }
  modal.oncancel=e=>{e.preventDefault();close()}
  function copy(all){
    const url=new URL(location.pathname,location.origin)
    const first=all?byId[marks[0]]:at
    const query=new URLSearchParams({lang,view:'place',id:'kyoto',scene:'street',at:first.id,look:String(Math.round((all?angle(first):heading)*deg))})
    if(all)query.set('via',marks.slice(1,12).join('.'))
    url.search=query;close();share(url.href)
  }
  function begin(ids,goal){
    close();mission=goal;path=ids.filter(id=>byId[id])
    if(path[0]===at.id)path.shift()
    guide();onView(at,view||{...at,heading,fov:60,pitch:0},spatial)
    if(mission===at.id)frame(mission)
    if(travelTo)camera.turn(norm(bearing(at,travelTo)-heading))
  }
  function select(point){
    pending=point
    get('.k-dest').innerHTML=selectedPoint()
    get('.k-plan svg').outerHTML=diagram(at,heading,seen,marks,pending,false)
    markPeer(get('.k-plan svg'))
    for(const pin of modal.querySelectorAll('[data-pin]'))pin.setAttribute('aria-pressed',String(pin.dataset.pin===point.id))
    get('.k-dest').scrollIntoView({block:'nearest'})
  }
  const goTo={
    exit:['place','kyoto'],globe:['globe','kyoto'],match:['match'],game:['game'],saved:['saved'],
    storybook:['reader','',false,{story:'kyoto'}],compare:['compare','kyoto'],
    day:['place','kyoto',false,{scene:'trial'}],
    tuesday:['community','kyoto',false,{topic:'tuesday'}],
    prints:['place','kyoto',false,{scene:'street',mode:'prints'}]
  }
  ui.onclick=async e=>{
    e.stopPropagation()
    const b=e.target.closest('button')
    if(!b){
      if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)close()
      return
    }
    const {k,pin,move,select:id}=b.dataset
    if(day&&((k==='story'||k==='peek'&&peek.dataset.state==='read')&&!modal.open)&&day.inspect(at.id))return
    if(move){
      const threshold=['tea','shop'].includes(at.area)||['tea','shop'].includes(byId[move].area)
      camera.walk(byId[move],b.classList.contains('k-behind')&&!(film()&&threshold))
      return
    }
    if(pin)return select(byId[pin])
    if(!k)return
    if(k in goTo){if(day)day.remember(at.id,heading*deg);resume();close();go(...goTo[k]);return}
    switch(k){
      case 'reverse':reverse();break
      case 'orbit':circle();break
      case 'freeze':close();freeze();break
      case 'replay':{
        close()
        if(frozen)freeze()
        const south=castLocations.indexOf(at.id)>=3&&Math.cos(heading)<-.4
        const [yaw,pitch]=at.id==='tea'||at.id==='shop'?glimpse(at,view):[south?180:0,1]
        camera.replay(yaw/deg)
        camera.turn(norm(yaw/deg-heading),pitch/deg)
        break
      }
      case 'peek':{
        if(peek.dataset.state==='read')show('story')
        else{
          const [yaw,pitch]=glimpse(at,view)
          camera.turn(norm(yaw/deg-heading),pitch/deg)
        }
        break
      }
      case 'hunt':begin([b.dataset.goal],b.dataset.goal);break
      case 'abort':frame();resume();break
      case 'snap':
        if(framing&&view&&!aim(mission,view,subjects())){
          card=print(mission,camera.print(),subjects())
          frame();resume();show('card');card=null
        }
        break
      case 'openduo':await duo.open();break
      case 'copyduo':{
        const input=get('.k-duo input')
        await duo.copyLink(input)
        if(input?.isConnected&&document.activeElement!==input)b.textContent=t('Invitation copiée','Invitation copied','Invitación copiada')
        break
      }
      case 'endduo':duo.leave();close();break
      case 'meet':{
        const peer=duo.peer()
        if(peer){close();camera.jump(peer.point,peer.look/deg)}
        break
      }
      case 'ask':resume();close();go('community','kyoto',false,{topic:'kyoto-'+topic(at)});break
      case 'wide':case 'restore':
        ui.classList.toggle('k-hidden');key(k==='wide'?'restore':'wide').focus({preventScroll:true});break
      case 'sound':
        b.disabled=true;sound=await camera.sound();b.disabled=false
        b.setAttribute('aria-pressed',String(sound));break
      case 'keep':toggle();break
      case 'close':close();break
      case 'select':select(byId[id]);break
      case 'tour':begin(itinerary);break
      case 'stop':begin([]);break
      case 'guide':begin([pending.id]);break
      case 'return':case 'jump':{
        const p=id?byId[id]:pending
        close();camera.jump(p,angle(p));break
      }
      case 'turn':close();reverse();break
      case 'share':case 'itinerary':copy(k==='itinerary');break
      case 'quality':switchTo(b.dataset.engine);break
      case 'retry':get('.k-fail').hidden=true
        if(!ui.classList.contains('k-ready'))get('.k-progress').hidden=false
        camera.retry()
        break
      default:show(k)
    }
  }
  return ()=>{
    disposed=true;clearTimeout(hintTimer);clearTimeout(remember);realOff?.();camera.dispose();duo.dispose()
    if(modal.open)modal.close()
    ui.onclick=null
  }
}
