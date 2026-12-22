import {$,t,icon,esc,lang,store} from './catalog.js'
import {tracks,selectTrack,realCities,isReal,realityURL,realityFlight} from './reality-cities.js'
import {toggleFrame,hasFrame,frameURL,frames} from './reality-journal.js'
import {huntGame} from './reality-hunt.js'
import {streets,leg,forward,thread} from './reality-streets.js'
import {layout,trail,itinerary,network,delta,norm,project} from './reality-route.js'
import {lens} from './reality-lens.js'
import {plan} from './reality-plan.js'
import {atmosphere} from './reality-audio.js'

const params=new URLSearchParams(location.search)
const city=isReal(params.get('city'))?params.get('city'):'kyoto'
const track=selectTrack(city,params.get('walk'))
const route=tracks[track]
const base='media/reality/'+track+'/'
const title=realCities[city][lang]
document.documentElement.lang=lang
document.title=title+' · WiggMap Reality'
const lite=params.get('quality')==='low'||params.get('quality')!=='high'&&(
  navigator.connection?.saveData||['slow-2g','2g','3g'].includes(navigator.connection?.effectiveType)||navigator.deviceMemory<=2||(navigator.deviceMemory<=4&&innerWidth<700))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const scene=$('#view'),dialog=$('dialog'),sheet=$('#sheet')
const named=(el,label)=>{el.title=label;el.setAttribute('aria-label',label)}
const action=(id,key,label,fn,visible=false)=>{
  const el=$('#'+id)
  named(el,label)
  el.innerHTML=icon(key,19)+(visible?`<span>${esc(label)}</span>`:'')
  el.onclick=fn
  return el
}
const link=(url,caption,cls='by')=>`<a class="${cls}" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(caption)} ${icon('arrow-up-right',14)}</a>`
const jump=(view,cityId=city)=>'./?'+new URLSearchParams({lang,view,id:cityId})
const row=(url,glyph,name,sub='')=>`<a class="row" href="${esc(url)}">${icon(glyph)}<span>${esc(name)}<small>${esc(sub)}</small></span>${icon('arrow-right',17)}</a>`
const clip=(v,a,b)=>Math.max(a,Math.min(v,b))
const count=n=>String(n).padStart(2,'0')
const date=s=>new Date(s.slice(0,10)+'T12:00:00Z').toLocaleDateString(lang,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const pad=t('Plan','Map','Plano')
const journal=t('Sur place','Local life','Vida local')
const playText=t('Parcours guidé','Guided tour','Ruta guiada')
const nextText=t('Vue suivante','Next view','Vista siguiente')
const sim=t('Ambiance sonore simulée','Simulated soundscape','Ambiente sonoro simulado')
const openText=t('Afficher les commandes','Show controls','Mostrar controles')
const challenge=t('À toi de trouver','Find the detail','Busca el detalle')
const cinema=t('Cinéma · Décor fictif en 3D','Cinema · Fictional 3D set','Cine · Escena ficticia en 3D')
const navHint=t('Glisse pour regarder · ↑ avancer · R demi-tour','Drag to look · ↑ move · R turn around','Arrastra para mirar · ↑ avanzar · R girar')
const vision=t('Photosphère datée','Dated photosphere','Fotoesfera fechada')
const mode={
  bike:t('Série à vélo','Bike survey','Serie en bicicleta'),
  unknown:t('Prise de vue 360°','360° capture','Captura 360°'),
  taxi:t('Depuis un taxi','From a taxi','Desde un taxi'),
  car:t('Depuis une voiture','From a car','Desde un coche'),
  foot:t('À pied','On foot','A pie')
}
const viewpoint=mode[route.vehicle]
const compass=t('N NE E SE S SO O NO','N NE E SE S SW W NW','N NE E SE S SO O NO').split(' ')
const cardinal=az=>compass[Math.round(norm(az)/45)%8]
const gapText=e=>'≈ '+Math.max(1,Math.round(e.d))+' m'
const lowData=!!navigator.connection?.saveData||['slow-2g','2g'].includes(navigator.connection?.effectiveType)
const cover=id=>'media/reality/'+id+'/cover.webp?v='+tracks[id].cover
const tone=on=>{
  document.body.classList.toggle('warm',on)
  if($('#tone'))$('#tone').setAttribute('aria-pressed',String(on))
}
tone(store.read('reality-tone',false)===true)
let messageTimer
function notify(text,ms=2700){
  clearTimeout(messageTimer)
  $('#notice').textContent=text
  if(text)messageTimer=setTimeout(()=>$('#notice').textContent='',ms)
}

async function read(src){
  const res=await fetch(src)
  if(!res.ok)throw Error(src)
  return res.json()
}

// Licensed local derivatives only. Do not fetch a provider's CDN at runtime.
// A bounded working set avoids decoding an entire street on a phone.
function collection(data){
  const cache=new Map()
  function get(i,prior=false){
    const src=data.nodes[i].file
    if(!cache.has(i)){
      const img=new Image()
      img.decoding='async'
      img.fetchPriority=prior?'low':'high'
      const load=async path=>{img.src=base+path+src;await img.decode();return img}
      const promise=load(lite?'lite/':'').catch(()=>load(lite?'':'lite/')).catch(e=>{
        if(cache.get(i)===promise)cache.delete(i)
        throw e
      })
      cache.set(i,promise)
    }
    const current=cache.get(i)
    cache.delete(i);cache.set(i,current)
    while(cache.size>(lite?2:3))cache.delete(cache.keys().next().value)
    return current
  }
  return get
}

async function start(){
  const [data,layer,book,guide,places]=await Promise.all([
    read(base+'data.json'),read(base+'map.json'),read(route.local?'references/tracks/'+track+'.json':'references/reality.json'),
    route.district&&read('references/streets/'+track+'.json'),route.district?read('references/'+route.district+'.json'):[]
  ])
  const {street,sign,at,stories,label}=streets(data,guide,places)
  const passage=$('#passage'),sight=$('#sight')
  const {nodes}=data
  const notes=route.local?book:book[city],puzzle=notes.find(n=>n.clue)
  const graph=network(data,route.bearings),{path,exits}=graph
  const photo=collection(data),audio=atmosphere(track)
  const pair=[...scene.children].map(host=>({host,...lens(host,params.get('engine')==='canvas')}))
  const mini=plan($('#map canvas'),data,layer)
  const initial=params.has('at')&&Object.hasOwn(nodes,+params.get('at'))?+params.get('at'):data.start
  const walk=trail(graph,initial)
  const point=()=>({track,at:index,...pose})
  const standard=()=>innerWidth<innerHeight?83:Math.min(69,2*Math.atan(1.48*innerHeight/innerWidth)*180/Math.PI)
  let pose={yaw:route.yaw,pitch:route.pitch,fov:standard()}
  if(initial!==data.start){
    pose.yaw=exits[initial].find(e=>e.id===initial+1)?.az??nodes[initial].heading
    pose.pitch=0
  }
  if(params.has('yaw')&&Number.isFinite(+params.get('yaw')))pose.yaw=norm(+params.get('yaw'))
  if(params.has('pitch'))pose.pitch=clip(+params.get('pitch')||0,-78,78)
  if(params.has('fov'))pose.fov=clip(+params.get('fov')||standard(),32,94)
  let eye=-1,index=initial,ticket=0,loading=false,nextFrame=0,settle,spin=0
  let queue=[],tourTimer,playing=false,task=false,bigMap,sounding=false
  const gameKey='reality-'+track+'-'+nodes[puzzle.index].file
  let solved=store.read(gameKey,false)
  const moment=$('#moment')
  let linger,prefetchTimer,storyTour=false
  const heard=new Set()
  const heading=$('#heading span'),ruler=$('#heading i')
  const panels=['#caption','#inset','#hunt','#quit'].map(s=>$(s))
  let currentImage,drifting=false,ribbon=null
  const trailButton=$('#thread')
  const composeText=t('Composer ma balade','Plan my walk','Crear mi paseo')
  const wayText=t('Mon itinéraire','My route','Mi ruta')
  const suggested=()=>ribbon&&!hunt.active()&&!task?ribbon.route.steps[0]:undefined
  const pauseText=t('Faire une pause','Pause here','Pausa')
  const nearText=t('À proximité','Nearby','Cerca')
  const nextCross=t('Marcher jusqu’au prochain choix','Walk to the next choice','Caminar hasta la próxima decisión')
  const pointName=i=>at(i)?.name??label(i)
  // Reuse the two decoded scenes on immediate backtracking, even on Lite.
  const sceneFor=id=>pair.find(p=>p.id===id)
  const hunt=huntGame({data,graph,track,discover,stories,travel,action,notify,look,show,base,dialog,pose,
    current:()=>index,ready:()=>!loading&&eye>=0,redraw:request,interrupt})
  const viewAngle=()=>String(Math.round(pose.yaw)%360).padStart(3,'0')+'°'
  function preload(){
    clearTimeout(prefetchTimer)
    if(lowData||task||document.hidden)return
    prefetchTimer=setTimeout(()=>{
      if(loading||document.hidden||eye<0)return
      const score=e=>e.id===queue[0]?-1:Math.abs(delta(e.az,pose.yaw))
      const adjacent=[...exits[index]].sort((a,b)=>score(a)-score(b))
      // Decode the most likely step only. Never fetch an entire branch.
      if(adjacent.length&&!sceneFor(adjacent[0].id))photo(adjacent[0].id,true).catch(()=>{})
    },170)
  }
  const stopTour=()=>{
    clearTimeout(tourTimer)
    clearTimeout(linger)
    if(playing)cancelAnimationFrame(spin)
    moment.hidden=true
    queue=[];playing=false;storyTour=false;heard.clear()
    drifting=false;offer()
    $('#play').setAttribute('aria-pressed','false')
    $('#play').innerHTML=icon('play',17)
    named($('#play'),playText)
    $('#arrows button.guide')?.classList.remove('guide')
  }
  const hide=on=>{
    if(task||hunt.active())return
    document.body.classList.toggle('clean',on)
    $('#restore').hidden=!on
  }
  function show(name,html){
    interrupt()
    bigMap?.stop();bigMap=null
    $('#title').textContent=name
    sheet.innerHTML=html
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
  }
  dialog.onclose=()=>{bigMap?.stop();bigMap=null}
  dialog.onclick=e=>{if(e.target===dialog){
    const r=dialog.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
  }}
  action('close','x',t('Fermer','Close','Cerrar'),()=>dialog.close())

  function render(moving=false){
    if(eye<0)return
    pair[eye].draw(pose,moving)
    const line=!playing&&ribbon&&!hunt.active()&&!task?ribbon.route.steps:queue
    mini.update(index,pose.yaw,line.at(-1),line,walk.visited)
    audio.aim(pose.yaw,index)
    const w=scene.clientWidth,h=scene.clientHeight
    const list=[...$('#arrows').children]
    const blocked=panels.map(el=>el.getBoundingClientRect()).filter(r=>r.height>0)
    const markers=layout(exits[index],pose,w,h,blocked)
    const lead=guide&&!hunt.active()&&exits[index].length>2?forward(graph,index,pose.yaw):null
    const here=at(index)
    let inView=false
    if(here&&!playing&&!task&&!hunt.active()){
      // The beacon gives a bearing to an address, never a promise of line of sight.
      const [x,y,z]=project(here.az,8,pose,w,h)
      if(z>.2&&x>85&&x<w-85&&y>95&&y<h*.6&&
        !markers.some(m=>Math.abs(x-m.x)<128&&Math.abs(y-m.y)<58)&&
        !blocked.some(r=>x>r.left-90&&x<r.right+90&&y>r.top-36&&y<r.bottom+36)){
        sight.style.left=x+'px';sight.style.top=y+'px';inView=true
      }
    }
    sight.hidden=!inView
    heading.textContent=cardinal(pose.yaw)+'  '+viewAngle()
    ruler.style.backgroundPositionX='calc(50% - '+(pose.yaw%30)*2+'px)'
    for(const [j,e] of exits[index].entries()){
      const {x,y,side,angle}=markers[j],el=list[j]
      el.classList.toggle('signed',!side&&lead?.id===e.id&&Math.abs(angle)<32&&x>116&&x<w-116&&h>510)
      el.classList.toggle('side',side)
      el.classList.toggle('left',angle<0)
      el.classList.toggle('behind',Math.abs(angle)>138)
      el.style.left=x+'px'
      el.style.top=y+'px'
      el.style.setProperty('--tilt',(side?Math.sign(angle)*Math.min(153,Math.max(80,Math.abs(angle))):angle*.63)+'deg')
      el.classList.toggle('guide',queue[0]===e.id)
      el.classList.toggle('threaded',!playing&&suggested()===e.id)
    }
  }
  function request(){
    if(!nextFrame)nextFrame=requestAnimationFrame(()=>{
      nextFrame=0
      render(true)
      clearTimeout(settle);settle=setTimeout(()=>{render();preload()},150)
    })
  }
  function look(yaw,pitch,duration=630){
    cancelAnimationFrame(spin)
    const a=pose.yaw,b=pose.pitch,range=delta(yaw,a)
    const then=performance.now()
    const turn=now=>{
      const u=reduced.matches?1:clip((now-then)/duration,0,1)
      const f=u*u*(3-2*u)
      pose.yaw=norm(a+range*f);pose.pitch=b+(pitch-b)*f
      request()
      if(u<1)spin=requestAnimationFrame(turn)
    }
    if(reduced.matches){pose.yaw=norm(yaw);pose.pitch=pitch;render()}
    else turn(then)
  }
  function interrupt(){
    cancelAnimationFrame(spin)
    if(playing)stopTour()
    if(loading&&eye>=0){ticket++;loading=false;notify('');scene.ariaBusy='false'}
  }
  function updatePin(){
    const saved=hasFrame(track,index)
    const label=saved?t('Retirer du carnet','Remove from journal','Quitar del cuaderno'):t('Garder ce point de vue','Save viewpoint','Guardar esta vista')
    const pin=action('pin',saved?'bookmark-check':'bookmark',label,()=>{
      if(!toggleFrame(track,index,pose))return notify(t('Stockage indisponible','Storage unavailable','Almacenamiento no disponible'))
      notify(saved?t('Vue retirée du carnet','View removed','Vista eliminada'):t('Cadrage enregistré dans Mon carnet','View saved to My journal','Vista guardada en Mi cuaderno'))
      updatePin()
    })
    pin.setAttribute('aria-pressed',String(saved))
  }
  function follow(){
    if(!ribbon){trailButton.hidden=true;return}
    const {remaining}=ribbon.enter(index)
    if(!remaining.length){
      ribbon=null
      trailButton.hidden=true
      return true
    }
    const total=ribbon.stops.length
    const name=at(remaining[0]).name
    trailButton.innerHTML=icon('route',16)+'<span>'+(total-remaining.length+1)+' / '+total+' · '+esc(name)+'</span>'+icon('chevron-right',14)
    named(trailButton,wayText+' · '+name)
    trailButton.hidden=false
  }
  function adapt(){
    const node=nodes[index]
    $('h1').textContent=title
    $('#area').textContent=index===data.start?data.area:street(index)
    $('#archive').innerHTML=icon('images',16)+t('Photo','Photo','Foto')+' · '+viewpoint+' · '+esc(date(node.date))
    named($('#archive'),vision+' · '+viewpoint+' · '+date(node.date)+' · '+count(index+1)+' / '+nodes.length)
    $('#credit').innerHTML='© '+esc(node.credit)+' · '+esc(node.provider)+(node.original?' / Mapillary':'')+' · CC BY-SA 4.0 '+icon('info',13)
    const {back,ahead}=walk.options(pose.yaw)
    const fork=exits[index].length>2
    const visits=count(walk.visited.size)+' / '+count(nodes.length)
    $('#steps').innerHTML=icon('route',17)+'<span class="here">'+visits+'</span>'
    named($('#steps'),pad+' · '+t('Vues explorées','Views explored','Vistas exploradas')+' '+visits)
    const choose=t('Choisir une direction','Choose a direction','Elegir una dirección')
    $('#next').innerHTML=icon(fork?'waypoints':'arrow-up',19)
    $('#next').classList.toggle('fork',fork)
    named($('#next'),fork?choose:nextText)
    $('#prev').disabled=!back
    $('#next').disabled=!ahead.length
    const note=notes.find(n=>n.stop===index)
    const detail=$('#detail')
    const local=at(index)
    detail.hidden=!note&&!local
    if(local){
      detail.innerHTML=icon('map-pin',16)+esc(local.name)+icon('arrow-up-right',14)
      sight.innerHTML=icon('map-pin',18)+'<span>'+esc(local.name)+'<small>'+nearText+' · '+gapText(local)+'</small></span>'
      detail.onclick=sight.onclick=()=>discover(local)
    }else if(note){
      detail.innerHTML=icon(note.kind==='transit'?'train-front':'focus',16)+esc(note.title[lang])+icon('arrow-up-right',14)
      detail.onclick=()=>story(note.kind)
    }
    offer()
    updatePin()
    hunt.update()
    scene.setAttribute('aria-label',title+' · '+data.area+' · '+(index+1)+' / '+nodes.length+' · '+navHint)
    scene.dataset.index=index
    $('#arrows').replaceChildren()
    for(const e of exits[index]){
      const button=document.createElement('button')
      button.dataset.to=e.id
      button.innerHTML=`<i>${icon('chevron-up',29)}</i><small>${cardinal(e.az)} · ${gapText(e)}</small>`
      named(button,t('Aller à la vue','Go to view','Ir a la vista')+' '+(e.id+1)+' · '+cardinal(e.az)+' '+gapText(e))
      const streetName=sign(index,e.id)
      if(streetName){
        named(button,streetName+' · '+cardinal(e.az)+' '+gapText(e))
        if(fork)button.dataset.sign=streetName
      }
      if(suggested()===e.id){
        named(button,wayText+' · '+button.getAttribute('aria-label'))
        button.setAttribute('aria-current','step')
      }
      button.onclick=()=>{if(!loading)travel(e.id,true)}
      $('#arrows').append(button)
    }
    const url=new URL(location.href)
    url.searchParams.set('at',index)
    for(const k of ['pitch','yaw','fov','hunt'])url.searchParams.delete(k)
    history.replaceState(null,'',url)
  }
  function schedule(afterStop=false){
    if(!playing)return
    if(drifting){
      if(!queue.length){
        stopTour()
        request()
        if(exits[index].length>2)notify(t('À toi de choisir','Your turn to choose','Tú eliges')+' · '+label(index),1900)
        return
      }
      const step=exits[index].find(e=>e.id===queue[0])
      if(!step)return stopTour()
      const angle=Math.abs(delta(step.az,pose.yaw))
      if(angle>6)look(step.az,2,Math.min(630,210+angle*2.35))
      preload()
      tourTimer=setTimeout(()=>travel(queue.shift(),true,true),reduced.matches?1550:Math.max(740,step.d*25))
      return
    }
    const note=at(index)||notes.find(n=>n.stop===index)
    if(note&&!afterStop&&!heard.has(index)&&(queue.length||storyTour)){
      heard.add(index)
      moment.innerHTML=`<span>${esc(note.caption[lang])}</span>${icon('arrow-up-right',19)}`
      moment.hidden=false
      moment.onclick=()=>note.id&&at(index)===note?discover(note):story(note.kind)
      if(note.clue)look(note.heading,note.pitch,1350)
      linger=setTimeout(()=>{
        moment.hidden=true
        schedule(true)
      },6800)
      return
    }
    if(!queue.length){
      stopTour()
      notify(t('Fin du parcours · Ouvre le carnet « Sur place »','End of tour · Open Local life','Fin del recorrido · Abre Vida local'))
      return
    }
    const step=exits[index].find(e=>e.id===queue[0])
    if(!step){stopTour();return}
    if(Math.abs(delta(step.az,pose.yaw))>35||Math.abs(pose.pitch)>15)look(step.az,0,1100)
    tourTimer=setTimeout(()=>travel(queue.shift(),true,true),reduced.matches?4800:3300)
  }
  async function travel(to,align=false,guided=false,arrival=null,jump=false){
    if(!nodes[to])return
    clearTimeout(prefetchTimer)
    clearTimeout(settle)
    if(!guided)stopTour()
    cancelAnimationFrame(spin)
    const n=++ticket
    loading=true
    scene.ariaBusy='true'
    const step=exits[index].find(e=>e.id===to)
    const spinner=setTimeout(()=>{if(n===ticket)notify(t('Chargement…','Loading…','Cargando…'))},850)
    try{
      const previous=sceneFor(to)
      // Decode during the turn. Delayed or cancelled loads can never advance the walk.
      const turn=step&&align&&!arrival&&Math.abs(delta(step.az,pose.yaw))>15
      let aligned
      if(turn&&!reduced.matches){
        const ms=150+Math.abs(delta(step.az,pose.yaw))*2.35
        look(step.az,0,ms)
        aligned=new Promise(resolve=>setTimeout(resolve,ms+18))
      }
      const [img]=await Promise.all([previous?.image||photo(to),aligned])
      if(n!==ticket)return
      const next=(eye+1)%2
      const target=pair[next]
      const old=pair[eye]
      target.host.className=''
      if(target.id!==to){
        target.load(img,nodes[to])
        target.id=to;target.image=img
      }
      if(arrival)Object.assign(pose,arrival)
      else if(step&&align){
        if(turn)pose.yaw=step.az
        pose.pitch=clip(pose.pitch,-14,18)
      }else if(!step&&eye>=0&&to!==index){
        pose.yaw=exits[to].find(e=>e.id===to+1)?.az??nodes[to].heading
        pose.pitch=1
      }
      cancelAnimationFrame(spin)
      walk.enter(to,jump||!!arrival||!step&&to!==index)
      currentImage=img
      eye=next;index=to
      if(jump||arrival||task||hunt.active())ribbon=null
      const endOfWalk=follow()
      adapt()
      render()
      // Never composite two different camera positions. Cut on the turn,
      // with a short exposure ramp entirely on the incoming photo.
      if(old)old.host.className=''
      target.host.className='visible arrive'+(step&&!jump&&Math.abs(delta(step.az,pose.yaw))<34?' stride':'')
      $('#loading').hidden=true
      notify(endOfWalk?t('Dernière escale','Last stop','Última parada')+' · '+pointName(index):'')
      preload()
      if(playing)schedule()
    }catch(error){
      if(n!==ticket)return
      stopTour()
      if(eye<0)throw error
      request()
      notify(t('Photo indisponible. Vue précédente conservée.','Photo unavailable. Previous view retained.','Foto no disponible. Conservamos la vista anterior.'))
    }finally{
      clearTimeout(spinner)
      if(n===ticket){loading=false;scene.ariaBusy='false'}
    }
  }
  function offer(){
    passage.hidden=!guide||playing&&!drifting||!drifting&&(!!at(index)||notes.some(n=>n.stop===index))
    if(passage.hidden)return
    let content
    if(drifting){
      content=pauseText
      passage.onclick=()=>{interrupt();offer();request()}
    }else if(index===data.start&&walk.visited.size===1&&!ribbon){
      content=guide.call[lang]
      passage.onclick=()=>stroll(path(index,guide.departure)[0])
    }else if(exits[index].length>2){
      content=t('Choisir ma rue','Choose my street','Elegir mi calle')
      passage.onclick=chooseExit
    }else{
      const {ahead,back}=walk.options(pose.yaw)
      const next=exits[index].find(e=>e.id===suggested())||ahead[0]||back
      const end=leg(graph,index,next.id,at).at(-1)
      content=pointName(end)
      passage.onclick=()=>stroll(next.id)
    }
    passage.innerHTML=icon(drifting?'pause':'route',16)+'<span>'+esc(content)+'</span>'+(!drifting?icon('arrow-right',16):'')
    passage.title=drifting?pauseText:content+' · '+nextCross
  }
  function stroll(next){
    if(loading||task||hunt.active())return
    const steps=leg(graph,index,next,at)
    if(!steps.length)return
    interrupt()
    queue=steps;playing=drifting=true
    $('#play').setAttribute('aria-pressed','true')
    $('#play').innerHTML=icon('pause',17)
    named($('#play'),pauseText)
    offer()
    render()
    schedule()
  }
  function chooseExit(){
    interrupt()
    const candidates=[...exits[index]].sort((a,b)=>delta(a.az,pose.yaw)-delta(b.az,pose.yaw))
    const {back}=walk.options(pose.yaw)
    const direction=e=>{
      const a=delta(e.az,pose.yaw)
      return Math.abs(a)>137?t('Derrière toi','Behind you','Detrás'):Math.abs(a)<35?t('Tout droit','Straight ahead','De frente'):
        a<0?t('À gauche','To the left','A la izquierda'):t('À droite','To the right','A la derecha')
    }
    show(t('Quelle direction ?','Which way?','¿Por dónde?'),candidates.map(e=>{
      const photo=nodes[e.id]
      const name=sign(index,e.id)
      const end=guide&&!hunt.active()?leg(graph,index,e.id,at).at(-1):undefined
      const selected=suggested()===e.id
      return `<button class="row choice${selected?' threaded':''}" data-exit="${e.id}"><canvas aria-hidden="true"></canvas><i style="rotate:${delta(e.az,pose.yaw)}deg">${icon('navigation-2')}</i>
        <span>${selected?wayText+' · ':''}${name&&!hunt.active()?esc(name)+'<br>':''}${direction(e)} · ${cardinal(e.az)} <small>${gapText(e)} · ${date(photo.date)}${e===back?' · '+t('Retour','Back','Volver'):''}</small></span>${icon('chevron-right')}</button>
      ${end!==undefined&&end!==e.id?`<button class="along" data-along="${e.id}">${icon('route',16)}${t('Marcher','Walk','Caminar')} → ${esc(pointName(end))}</button>`:''}`
    }).join('')+(hunt.active()?'':`<button id="toMap" class="cta">${icon('map')}${pad}</button>`)+
      `<p class="fine">${t('Directions cadrées depuis ta position','Crops from your current position','Vistas desde tu posición')} · © ${esc(nodes[index].credit)} · CC BY-SA 4.0</p>`)
    // Project the current sphere, without downloading other streets or
    // suggesting that the next image will have an identical perspective.
    const sample=document.createElement('div')
    Object.defineProperties(sample,{clientWidth:{value:212},clientHeight:{value:146}})
    const preview=lens(sample,true)
    preview.load(currentImage,nodes[index])
    for(const b of sheet.querySelectorAll('[data-exit]')){
      const step=candidates.find(e=>e.id===+b.dataset.exit)
      preview.draw({yaw:step.az,pitch:1,fov:64})
      const c=$('canvas',b)
      c.width=212;c.height=146
      c.getContext('2d').drawImage(sample.firstChild,0,0,c.width,c.height)
      b.onclick=()=>{dialog.close();travel(step.id,true)}
    }
    for(const b of sheet.querySelectorAll('[data-along]'))b.onclick=()=>{dialog.close();stroll(+b.dataset.along)}
    if($('#toMap'))$('#toMap').onclick=map
  }
  function sequence(dir){
    if(task||loading)return
    const {back,ahead}=walk.options(pose.yaw)
    if(dir<0){if(back)travel(back.id);return}
    if(exits[index].length>2)return chooseExit()
    if(ahead.length)travel(ahead[0].id,true)
  }
  function move(dir){
    if(task||loading)return
    const step=forward(graph,index,pose.yaw+(dir<0?180:0))
    if(step)travel(step.id,dir>0&&Math.abs(delta(step.az,pose.yaw))>28)
    else{
      if(exits[index].length>1)return chooseExit()
      notify(t('Pas de photo dans cette direction','No photo in this direction','Sin fotos en esa dirección'),1800)
    }
  }
  function tour(goal,stops){
    if(playing){interrupt();request();return}
    if(loading)return
    const route=stops||path(index,goal)
    if(!route?.length)return
    if(ribbon){ribbon=null;follow();adapt()}
    storyTour=!!stops
    queue=route;playing=true;offer()
    $('#play').setAttribute('aria-pressed','true')
    $('#play').innerHTML=icon('pause',17)
    named($('#play'),t('Arrêter le parcours','Stop tour','Detener ruta'))
    notify(playText+' · '+queue.length+' '+t('vues','views','vistas'))
    render()
    schedule()
  }
  action('prev','undo-2',t('Revenir sur mes pas','Retrace my steps','Volver sobre mis pasos'),()=>sequence(-1))
  action('next','arrow-up',nextText,()=>sequence(1))
  action('play','play',playText,()=>tour(walk.destination()))
  action('turn','rotate-ccw',t('Demi-tour','Turn around','Dar la vuelta'),()=>{interrupt();look(pose.yaw+180,0)})
  named($('#heading'),t('Regarder vers le nord','Face north','Mirar al norte'))
  $('#heading').onclick=()=>{interrupt();look(0,0)}
  action('restore','expand',openText,()=>hide(false))
  named($('#earth'),t('Retour au globe','Back to the globe','Volver al globo'))
  $('#earth').href=jump('globe')+'&pose=photos'
  $('#hint').textContent=navHint

  function map(focus=index){
    if(hunt.active())return
    if(!Number.isInteger(focus))focus=index
    const edition=itinerary(graph,index,notes.map(n=>n.stop))
    show(pad,`<div class="summary"><small>${esc(data.area)} · ${viewpoint}</small>${link(layer.source,'© OpenStreetMap')}</div>
      <div id="mapframe"><canvas id="large"></canvas><div id="scale">
      <button id="enlarge" aria-label="${t('Agrandir le plan','Zoom in','Ampliar el plano')}">+</button>
      <button id="overview" aria-label="${t('Vue d’ensemble','Show all','Vista completa')}">${icon('expand',16)}</button>
      <button id="shrink" aria-label="${t('Réduire le plan','Zoom out','Reducir el plano')}">−</button></div></div>
      ${guide?`<select id="where" aria-label="${t('Aller vers','Go to','Ir a')}"><option value="">${t('Choisir un lieu sur le plan','Select a place on the map','Elige un lugar del plano')}</option>
      ${guide.highlights.map(i=>`<option value="${i}">${esc(label(i))}</option>`).join('')}</select>`:''}
      <label>${t('Vue','View','Vista')} <input type="range" min="1" max="${nodes.length}" value="${index+1}"><output></output></label>
      <div class="summary"><button id="direct" class="cta">${t('Voir ce point','Open view','Ver punto')}</button><button id="guide">${icon('route')} ${t('Me guider','Guide me','Guiarme')}</button></div>
      <div id="distance" class="fine" role="status"></div>
      ${route.forks.length?`<div class="forks">${icon('waypoints',16)} ${t('Bifurcations','Junctions','Cruces')} ${route.forks.map(i=>`<button data-stop="${i}">${guide?esc(label(i)):count(i+1)}</button>`).join('')}</div>`:''}
      ${stories.length?`<button class="row" id="planWalk">${icon('route',18)}<span>${ribbon?wayText:composeText}<small>${t('Au choix ou par thème','Choose places or a theme','Por lugar o por tema')}</small></span>${icon('chevron-right',17)}</button>`:''}
      ${edition?.steps.length?`<button id="stories" class="row">${icon('play',18)}<span>${t('Au fil des trois histoires','Follow three stories','Tres historias de camino')}<small>${gapText({d:edition.length})} · ${storyNames.culture} · ${storyNames.daily} · ${storyNames.transit}</small></span></button>`:''}
      <div class="stops">${[...notes,...stories].sort((a,b)=>a.stop-b.stop).map(n=>`<button data-stop="${n.stop}">
        ${count(n.stop+1)} <span>${esc(n.title[lang])}</span>${icon('map-pin',16)}</button>`).join('')}</div>
      <p class="fine">${t('Sélectionne un point sur le plan. Le tracé relie les prises de vue. Les positions GPS sont approximatives et ne constituent pas un itinéraire piéton.',
      'Pick a point on the map. The line links photographs. GPS positions are approximate. Do not follow this as a walking route.',
      'Elige un punto del plano. El trazado une las fotos. Las coordenadas GPS son aproximadas y no definen una ruta peatonal.')}</p>
      <div class="summary fine">ODbL · ${date(layer.date)} ${link(base+'map.json',t('Extrait','Extract','Extracto'))}</div>`)
    const range=$('input',sheet)
    let selected=index
    function select(i){
      const route=path(index,i)
      let distance=0,from=index
      for(const to of route||[]){
        distance+=exits[from].find(e=>e.id===to).d
        from=to
      }
      const unit=route?.length===1?t('étape','step','paso'):t('étapes','steps','pasos')
      const met=distance?gapText({d:distance})+' · '+route.length+' '+unit:t('Ta position','Your position','Tu posición')
      $('#distance').textContent=guide?pointName(i)+' · '+met:met
      if(guide)$('#where').value=guide.highlights.includes(i)?String(i):''
      selected=i
      range.value=i+1
      $('output',sheet).textContent=count(i+1)+' / '+nodes.length
      $('#direct').disabled=i===index
      $('#guide').disabled=!route?.length
      for(const b of sheet.querySelectorAll('[data-stop]'))b.setAttribute('aria-pressed',String(+b.dataset.stop===i))
      bigMap.update(index,pose.yaw,selected,route||[],walk.visited)
    }
    bigMap=plan($('#large'),data,layer,select)
    let factor=1
    function magnify(k){
      factor=bigMap.magnify(k,selected)
      $('#enlarge').disabled=factor>=8
      $('#shrink').disabled=$('#overview').disabled=factor<=1
    }
    $('#enlarge').onclick=()=>magnify(factor*2)
    $('#shrink').onclick=()=>magnify(factor/2)
    $('#overview').onclick=()=>magnify(1)
    if(guide)$('#where').onchange=e=>{if(e.target.value!=='')select(+e.target.value)}
    range.oninput=()=>select(+range.value-1)
    for(const b of sheet.querySelectorAll('[data-stop]'))b.onclick=()=>select(+b.dataset.stop)
    $('#direct').onclick=()=>{
      dialog.close()
      travel(selected,false,false,selected===puzzle.index?{yaw:puzzle.heading,pitch:puzzle.pitch}:null,true)
    }
    $('#guide').onclick=()=>{dialog.close();tour(selected)}
    if($('#planWalk'))$('#planWalk').onclick=compose
    if($('#stories'))$('#stories').onclick=()=>{dialog.close();tour(null,edition.steps)}
    select(focus)
    magnify(nodes.length>60?4:1)
  }
  action('steps','route',pad,map)
  $('#map span').innerHTML=icon('expand',14)+pad
  $('#map').onclick=map
  named($('#map'),pad)

  function credits(){
    const node=nodes[index]
    const source=node.provider==='Panoramax'?(node.image.includes('osm.tw')?'Panoramax · OSM Taiwan':'Panoramax · OSM France'):node.provider
    show(vision,`<h3>${esc(data.area)}</h3>
      <p>${viewpoint} · ${date(node.date)} · GPS ≈ ${node.lat.toFixed(5)}, ${node.lon.toFixed(5)}</p>
      <p>© ${esc(node.credit)} · ${esc(source)}</p>
      ${link(node.source,t('Notice de la photo','Photo record','Ficha de la foto'))}
      ${node.original?link(node.original,'Mapillary'):''}
      ${link(node.licenseUrl,'Creative Commons BY-SA 4.0')}
      <p>${t('Archive photographique, sans direct. Redimensionnement et compression WebP, métadonnées intégrées retirées. Affichage en perspective avec orientation estimée. Les adaptations restent sous CC BY-SA 4.0.',
      'Archived photograph, not live. Resized and compressed to WebP, embedded metadata removed. Perspective display with estimated orientation. Adaptations remain under CC BY-SA 4.0.',
      'Foto de archivo, sin directo. Redimensionada y comprimida en WebP, sin metadatos incrustados. Perspectiva con orientación estimada. Las adaptaciones conservan CC BY-SA 4.0.')}</p>
      ${link(base+node.file,t('Image adaptée','Adapted image','Imagen adaptada'))}
      ${link(base+'data.json',t('Sources des vues','View sources','Fuentes de las vistas'))}
      ${route.metadata?link(route.metadata,t('Métadonnées OSM France','OSM France metadata','Metadatos OSM Francia')+' · Etalab 2.0 / CC BY 4.0'):''}
      ${link(layer.source,'© OpenStreetMap contributors · ODbL 1.0')}
      ${document.body.classList.contains('warm')?`<p class="fine">${t('Lumière douce activée · teinte chaude à l’écran','Soft light on · warm display tint','Luz suave activada · tono cálido en pantalla')}</p>`:''}
      <p class="fine">${sim} · ${t('Les scènes 3D sont des créations séparées.','The 3D scenes are separate creations.','Las escenas 3D son creaciones independientes.')}</p>`)
  }
  $('#credit').onclick=$('#archive').onclick=credits
  const storyNames={
    culture:t('Culture','Culture','Cultura'),
    daily:t('Quotidien','Daily life','Vida diaria'),
    transit:t('Transports','Transit','Transporte')
  }
  const localButton=stories.length?`<button class="row" id="nearby">${icon('map-pin')}<span>${t('Détours dans le quartier','Around the neighbourhood','Rincones del barrio')}<small>${stories.length} ${t('histoires et repères','stories and landmarks','historias y lugares')}</small></span>${icon('chevron-right',17)}</button>`:''
  function detours(){
    const options=stories.map(n=>({...n,from:distanceAlong(index,n.stop)})).sort((a,b)=>a.from-b.from)
    show(t('Détours','Detours','Desvíos'),`<button class="row" id="compose">${icon('route',18)}<span>${ribbon?wayText:composeText}<small>${t('Choisis jusqu’à trois lieux','Pick up to three places','Elige hasta tres lugares')}</small></span>${icon('chevron-right',17)}</button>`+options.map(n=>`<button class="row" data-story="${n.stop}">
      <span>${esc(n.name)}<small>${esc(n.caption[lang])}</small></span>
      <small>${n.stop===index?nearText:gapText({d:n.from})}</small>${icon('chevron-right',16)}</button>`).join(''))
    $('#compose').onclick=compose
    for(const b of sheet.querySelectorAll('[data-story]'))b.onclick=()=>discover(at(+b.dataset.story))
  }
  trailButton.onclick=compose
  function compose(){
    const choices=stories.filter(s=>s.stop!==index)
    const themes=guide.themes||[]
    show(ribbon?wayText:composeText,`
      <p>${t('Choisis jusqu’à trois lieux. La flèche dorée te guide, même si tu fais un détour.',
        'Pick up to three places. The gold arrow adapts to your detours.',
        'Elige hasta tres lugares. La flecha dorada se adapta a tus desvíos.')}</p>
      <div id="threadInfo" role="status"></div>
      <button id="threadStart" class="cta"></button>
      ${ribbon?`<button id="threadStop" class="row">${icon('x',17)}${t('Arrêter le guidage','Stop guidance','Terminar la guía')}</button>`:''}
      <div class="tour-picks">${choices.map(s=>`<label><input type="checkbox" value="${s.stop}" ${ribbon?.route.remaining.includes(s.stop)?'checked':''}>${esc(s.name)}</label>`).join('')}</div>
      ${themes.map((g,i)=>`<button data-theme-walk="${i}" class="row theme-choice">${icon('route',18)}<span>${esc(g[lang])}<small>${g.stops.map(k=>esc(guide.anchors[k][1])).join(' · ')}</small></span></button>`).join('')}`)
    const inputs=[...sheet.querySelectorAll('.tour-picks input')]
    let draft
    function preview(){
      const picks=inputs.filter(b=>b.checked).map(b=>+b.value)
      for(const b of inputs)b.disabled=!b.checked&&picks.length>=3
      draft=picks.length?thread(graph,index,picks):null
      $('#threadStart').disabled=!draft
      $('#threadStart').textContent=t('Suivre la flèche dorée','Follow the gold arrow','Seguir la flecha dorada')+(draft?' · '+gapText({d:draft.route.length}):'')
      $('#threadInfo').textContent=draft?draft.route.remaining.map(i=>at(i).name).join(' → '):''
    }
    function apply(value){
      dialog.close()
      ribbon=value
      follow()
      adapt()
      render()
      if(ribbon)look(exits[index].find(e=>e.id===suggested()).az,1)
    }
    for(const b of inputs)b.onchange=preview
    for(const b of sheet.querySelectorAll('[data-theme-walk]'))b.onclick=()=>{
      const stops=themes[+b.dataset.themeWalk].stops.map(k=>guide.anchors[k][0])
      for(const box of inputs)box.checked=stops.includes(+box.value)
      preview()
      $('#threadStart').focus({preventScroll:true})
      dialog.scrollTop=0
    }
    if($('#threadStop'))$('#threadStop').onclick=()=>apply(null)
    $('#threadStart').onclick=()=>apply(draft)
    preview()
  }
  function distanceAlong(i,j){
    let d=0
    for(const k of path(i,j)||[]){d+=exits[i].find(e=>e.id===k).d;i=k}
    return d
  }
  function discover(n){
    const same=index===n.stop
    const k=t('Voir la direction','Face this direction','Mirar en esa dirección')
    show(n.name,`<div class="summary fine">${esc(street(n.stop))} · ${nearText} · ${gapText(n)} ${cardinal(n.az)}</div>
      <h3>${esc(n.title[lang])}</h3>
      <p>${esc(n.text[lang])}</p>
      ${link(n.url,n.source+' · '+date(n.checked))}
      ${n.reference?`<section class="money">
        <label>${t('Surface','Floor area','Superficie')} <input type="range" min="25" max="65" value="40"><b>40 m²</b></label>
        <div id="prices"></div><output id="savings"></output>
        <div class="fine">${esc(n.scenario[lang])}</div></section>`:''}
      <div class="summary"><button id="placeLook" class="cta">${icon('compass',18)}${same?k:t('Voir la vue proche','Open nearby view','Ver foto cercana')}</button>
      <button id="placeMap">${icon('map',17)}${pad}</button></div>
      <small class="fine">${t('Distance à vol d’oiseau depuis la photo. Un mur ou une rue peut masquer le lieu.','Approximate line of sight from the nearby photo. The place may be hidden or outside the frame.','Dirección y distancia aproximadas desde la foto cercana. Puede haber un muro o quedar fuera del encuadre.')}</small>
      ${same?'<button class="row" id="resumeStreet">'+icon('route',18)+nextCross+'</button>':''}
      ${localButton}
      ${row(jump('compare'),'scale',t('Comparer mon budget','Compare my budget','Comparar mi presupuesto'))}
      ${row(jump('community'),'users-round','WiggMap Connect')}
      <button class="row" id="moreLocal">${icon('book-open',18)}${journal} · ${title}</button>
      <div class="fine">${link(guide.geocoder.url,guide.geocoder.source)} · ${link(guide.osm.url,guide.osm.source)}</div>`)
    $('#nearby').onclick=detours
    $('#moreLocal').onclick=()=>story(n.kind)
    if(same)$('#resumeStreet').onclick=chooseExit
    $('#placeMap').onclick=()=>map(n.stop)
    $('#placeLook').onclick=()=>{
      dialog.close()
      if(same){interrupt();look(n.az,0)}
      else travel(n.stop,false,false,{yaw:n.az,pitch:0,fov:standard()},true)
    }
    if(n.reference){
      const size=$('.money input')
      const euros=x=>new Intl.NumberFormat(lang,{style:'currency',currency:'EUR'}).format(x)
      size.oninput=()=>{
        $('.money b').textContent=size.value+' m²'
        const diff=Math.abs(n.reference[0][1]-n.reference[1][1])*size.value/100
        $('#savings').textContent=t('Écart par mois','Monthly difference','Diferencia mensual')+' · '+euros(diff)
        $('#prices').innerHTML=n.reference.map(([name,cents])=>`<div class="summary"><span>${esc(name)}<small>${euros(cents/100)}/m²</small></span><strong>${euros(cents*size.value/100)}</strong></div>`).join('')
      }
      size.oninput()
    }
  }
  let peer='',tickets=2
  function story(kind,win=false){
    const note=notes.find(x=>x.kind===kind)||notes[0]
    kind=note.kind
    const fare=note.fare
    show(journal+' · '+title,`<div class="tabs">${notes.map(v=>`<button data-kind="${v.kind}" aria-pressed="${v===note}">${storyNames[v.kind]}</button>`).join('')}</div>
      ${win?`<div class="tag">${t('Détail trouvé','Detail found','Detalle encontrado')}</div>`:''}
      <h3>${esc(note.title[lang])}</h3><p>${esc(note.text[lang])}</p>
      ${link(note.url,note.source+' · '+t('consulté le ','checked ','consulta ')+date(note.checked))}
      ${note.clue?`<button id="see" class="cta">${icon('focus')} ${t('Voir le détail','See the detail','Ver el detalle')}</button>`:''}
      ${localButton}
      ${fare?`<section class="money"><span>${esc(fare.label[lang])}</span>
        <label>${t('Titres sur 7 jours','Tickets in 7 days','Billetes en 7 días')} <input type="range" value="${tickets}" min="1" max="24"><strong></strong></label>
        <output></output><small class="fine"></small><div class="projection"></div></section>`:''}
      ${(kind==='daily'||!notes.some(n=>n.kind==='daily'))?`<label class="summary">${t('Comparer avec','Compare with','Comparar con')}
        <select id="peer"><option value="">WiggLife</option>${Object.keys(realCities).filter(id=>id!==city).map(id=>
          `<option value="${id}" ${peer===id?'selected':''}>${esc(realCities[id][lang])}</option>`).join('')}</select></label>`:''}
      <div>${row(jump('compare')+(peer?'&to='+peer:''),'scale',t('Comparer mon budget','Compare my budget','Comparar mi presupuesto'))}
        ${kind==='daily'?row(jump('work'),'briefcase-business',t('Explorer les métiers','Explore occupations','Explorar profesiones'),t('Pistes au niveau national','Country-level leads','Pistas a nivel nacional')):''}
        ${row(jump('place'),'book-open',t('Le guide de la ville','City guide','Guía de la ciudad'))}
        ${row(jump('reader')+'&story='+city,'book-marked',t('La chronique','Read the feature','La crónica')+' · '+title)}
        ${row(jump('place',route.country),'globe',t('Le pays en chiffres','Country figures','El país en cifras'))}
        ${row(jump('community'),'users-round','WiggMap Connect')}
        ${row(jump('match'),'compass','WiggMatch')}
        ${row(jump('game'),'gamepad-2','WiggGame')}
        ${cinemaLink(t('Quitter la photographie pour une illustration IA','Leave the photograph for an AI illustration','Pasar de la fotografía a una ilustración IA'))}</div>`)
    for(const b of sheet.querySelectorAll('[data-kind]'))b.onclick=()=>story(b.dataset.kind)
    if($('#nearby'))$('#nearby').onclick=detours
    if($('#peer'))$('#peer').onchange=e=>{
      peer=e.target.value
      $('#sheet [href*="view=compare"]').href=jump('compare')+(peer?'&to='+peer:'')
    }
    if(note.clue)$('#see').onclick=()=>{
      dialog.close()
      travel(note.index,false,false,{yaw:note.heading,pitch:note.pitch,fov:standard()})
    }
    if(fare){
      const price=n=>new Intl.NumberFormat(lang,{style:'currency',currency:fare.currency}).format(n)
      const input=$('.money input')
      input.oninput=()=>{
        $('.money strong').textContent=input.value
        tickets=+input.value
        const week=Math.min(fare.unit*tickets,fare.cap??Infinity)
        $('.money output').textContent=price(week)
        $('.projection').textContent=t('Quatre semaines identiques','Four identical weeks','Cuatro semanas iguales')+' · '+price(week*4)
        $('.money small').textContent=input.value+' × '+price(fare.unit)+(fare.cap?' · '+t('plafond','cap','tope')+' '+price(fare.cap):'')
      }
      input.oninput()
    }
  }
  function cinemaLink(sub){
    const href=realCities[city].cinema
    return href?row(href+'&lang='+lang,'coffee',cinema,sub):''
  }
  action('notes','book-open',journal,()=>at(index)?discover(at(index)):story(notes.find(n=>n.stop===index)?.kind??(index<nodes.length*.66?'daily':'transit')),true)
  function finishGame(){
    task=false
    document.body.classList.remove('playing')
    $('#seek').hidden=$('#reticle').hidden=true
    $('#mission').setAttribute('aria-pressed',String(!!solved))
    notify('')
  }
  async function game(){
    if(task||loading||hunt.active())return
    hide(false)
    task=true
    document.body.classList.add('playing')
    $('#clue').textContent=puzzle.clue[lang]
    $('#reticle').hidden=$('#seek').hidden=false
    await travel(puzzle.index,false,false,{yaw:norm(puzzle.heading-88),pitch:0,fov:standard()})
    if(index!==puzzle.index)finishGame()
  }
  action('mission','crosshair',t('Jouer','Play','Jugar'),()=>{
    if(!hunt.active()&&!loading)hunt.menu(puzzle,solved,game)
  },true)
  action('cancel','x',t('Quitter le défi','Exit challenge','Salir del reto'),finishGame)
  action('found','focus',t('Vérifier','Check','Comprobar'),()=>{
    if(!task||loading||index!==puzzle.index)return
    const dx=delta(puzzle.heading,pose.yaw),dy=puzzle.pitch-pose.pitch
    if(Math.abs(dx)>17||Math.abs(dy)>16){
      notify(Math.abs(dx)>17?(dx>0?t('Tourne à droite','Turn right','Gira a la derecha'):t('Tourne à gauche','Turn left','Gira a la izquierda')):
        dy>0?t('Regarde plus haut','Look higher','Mira más arriba'):t('Regarde plus bas','Look lower','Mira más abajo'))
      return
    }
    solved=true
    store.write(gameKey,true);store.write('reality-done-'+track,true)
    finishGame()
    story('culture',true)
  },true).className='cta'
  finishGame()

  const switchCity=t('Promenades','Walks','Recorridos')
  function browse(){
    const sorted=Object.entries(tracks).sort((a,b)=>Number(b[1].city===city)-Number(a[1].city===city))
    const saved=frames()
    show(switchCity,`<div class="summary"><span>${Object.keys(realCities).length} ${t('villes','cities','ciudades')} · ${sorted.length} ${t('parcours','routes','rutas')}</span>
      <a href="${esc(jump('saved'))}">${icon('bookmark',16)} ${t('Mon carnet','My journal','Mi cuaderno')} · ${saved.length}</a></div>
      <div id="walks">`+sorted.map(([id,r])=>{
        const url=realityURL(r.city,lang,id)+(params.has('quality')?'&quality='+(lite?'low':'high'):'')
        return `<article><a class="walk" data-walk="${id}" href="${esc(url)}" ${id===track?'aria-current="true"':''}>
          <img alt="" loading="lazy" src="${cover(id)}" width="132" height="88">
          <span><b>${esc(r[lang])}${id===track?' '+icon('check',16):''}</b>${esc(r.area)}<small>${mode[r.vehicle]} · ${r.count} ${t('vues','views','vistas')}${r.forks.length?' · '+icon('waypoints',13)+' '+r.forks.length:''}</small></span>
          ${icon('chevron-right',18)}</a>
          <a class="source" href="${esc(r.source)}" target="_blank" rel="noopener noreferrer">© ${esc(r.credit)} · ${t('recadrage','crop','recorte')} · CC BY-SA 4.0 ↗</a></article>`
      }).join('')+'</div>'+link('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')+
      row(jump('globe')+'&pose=photos','earth',t('Retour au globe','Back to the globe','Volver al globo')))
  }
  const citySelector=action('cities','chevron-down',switchCity,browse)
  citySelector.insertAdjacentText('afterbegin',switchCity)
  const audioButton=action('audio','audio-lines',sim,async()=>{
    audioButton.disabled=true
    if(sounding){audio.stop();sounding=false}
    else{
      audio.aim(pose.yaw,index)
      try{sounding=await audio.start()}catch{sounding=false}
      notify(sounding?sim:t('Audio indisponible','Audio unavailable','Audio no disponible'))
    }
    audioButton.setAttribute('aria-pressed',String(sounding))
    audioButton.disabled=false
  })
  if(!window.AudioContext)audioButton.hidden=true
  action('light','eye-off',t('Masquer les commandes','Hide controls','Ocultar controles'),()=>hide(true))
  async function fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{notify(t('Plein écran indisponible','Fullscreen unavailable','Pantalla completa no disponible'))}
  }
  const fs=t('Plein écran','Fullscreen','Pantalla completa')
  action('full','maximize',fs,fullscreen).hidden=!document.fullscreenEnabled
  document.onfullscreenchange=()=>$('#full').innerHTML=icon(document.fullscreenElement?'minimize':'maximize')
  const settings=t('Options','Options','Opciones')
  action('settings','sliders-horizontal',settings,()=>{
    const language=l=>{
      const url=new URL(frameURL(point()),location.href)
      url.searchParams.set('lang',l)
      return esc(url.href)
    }
    show(settings,`<div class="tabs">${['fr','en','es'].map((l,i)=>`<a href="${language(l)}" ${l===lang?'aria-current="true"':''}>${['Français','English','Español'][i]}</a>`).join('')}</div>
      <p>${navHint} · ${t('Pince pour zoomer. Touche la photo pour masquer les commandes.','Pinch to zoom. Tap the photo to hide controls.','Pellizca para ampliar. Toca la foto para ocultar los controles.')}</p>
      <label>${t('Définition','Resolution','Resolución')} <select id="quality"><option value="high">HD</option><option value="low">${t('Légère','Light','Ligera')}</option></select></label>
      <p class="fine">${pair[eye].host.dataset.renderer==='canvas'?'Canvas 2D':'WebGL'} · ${t('Photos prises à des instants distincts. Pas de vidéo ni de direct.','Separate photographs. No video or live feed.','Fotografías de distintos instantes. Sin vídeo ni directo.')}</p>
      <button id="tone" class="row" aria-pressed="${document.body.classList.contains('warm')}">${icon('sunset')} <span>${t('Lumière douce','Soft light','Luz suave')}<small>${t('Rendu plus chaud à l’écran. Photo source inchangée.','Warmer display. Source image unchanged.','Tonos más cálidos en pantalla. El original se conserva.')}</small></span>${icon('check')}</button>
      <div><button id="copy" class="row">${icon('share-2')} ${t('Copier ce point de vue','Copy this viewpoint','Copiar esta vista')}</button>
      ${document.fullscreenEnabled?`<button id="wide" class="row">${icon('maximize')} ${fs}</button>`:''}
      ${row(realityFlight(city,lang,track),'orbit',t('Descendre depuis le globe','Fly in from orbit','Descender desde el globo'))}
      ${cinemaLink()}
      <button id="rights" class="row">${icon('info')} ${t('Sources et licences','Sources and licences','Fuentes y licencias')}</button></div>`)
    $('#tone').onclick=()=>{const on=!document.body.classList.contains('warm');tone(on);store.write('reality-tone',on)}
    const url=new URL(frameURL(point()),location.href)
    url.searchParams.set('yaw',pose.yaw.toFixed(1));url.searchParams.set('pitch',pose.pitch.toFixed(1))
    $('#quality').value=lite?'low':'high'
    $('#quality').onchange=e=>{url.searchParams.set('quality',e.target.value);location.replace(url)}
    $('#copy').onclick=async()=>{
      try{await navigator.clipboard.writeText(url.href);$('#copy').textContent=t('Lien copié','Link copied','Enlace copiado')}
      catch{const input=document.createElement('input');input.value=url.href;input.readOnly=true;$('#copy').replaceWith(input);input.select()}
    }
    if($('#wide'))$('#wide').onclick=()=>{dialog.close();fullscreen()}
    $('#rights').onclick=credits
  })

  const contacts=new Map()
  let dragging=false,origin,spread
  const gap=()=>{
    const [a,b]=contacts.values()
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  scene.onpointerdown=e=>{
    if(e.button||eye<0)return
    interrupt()
    scene.setPointerCapture(e.pointerId)
    contacts.set(e.pointerId,{x:e.clientX,y:e.clientY})
    origin={x:e.clientX,y:e.clientY}
    dragging=contacts.size>1
    if(dragging)spread=gap()
  }
  scene.onpointermove=e=>{
    const old=contacts.get(e.pointerId)
    if(!old)return
    const x=e.clientX,y=e.clientY
    if(!dragging&&Math.hypot(x-origin.x,y-origin.y)<3)return
    dragging=true
    contacts.set(e.pointerId,{x,y})
    if(contacts.size>=2){
      const size=gap()
      pose.fov=clip(pose.fov*spread/Math.max(4,size),32,94)
      spread=size
    }else{
      const k=pose.fov/scene.clientHeight
      pose.yaw=norm(pose.yaw-(x-old.x)*k)
      pose.pitch=clip(pose.pitch+(y-old.y)*k,-78,78)
    }
    request()
  }
  scene.onpointerup=e=>{
    if(!dragging&&contacts.has(e.pointerId))hide(!document.body.classList.contains('clean'))
    contacts.delete(e.pointerId)
  }
  scene.onlostpointercapture=scene.onpointercancel=e=>contacts.delete(e.pointerId)
  scene.onwheel=e=>{
    e.preventDefault()
    interrupt()
    pose.fov=clip(pose.fov+e.deltaY*.034,32,94)
    request()
  }
  window.addEventListener('keydown',e=>{
    if(!dialog.open&&eye>=0&&e.code==='Space'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&
       !e.target.closest('button,a,input,select')&&!task&&!hunt.active()&&!passage.hidden){
      e.preventDefault()
      if(!e.repeat)passage.click()
      return
    }
    if(dialog.open||eye<0||e.ctrlKey||e.altKey||e.metaKey)return
    const keys={
      ArrowLeft:()=>pose.yaw=norm(pose.yaw-7),ArrowRight:()=>pose.yaw=norm(pose.yaw+7),
      ArrowUp:()=>task?pose.pitch=clip(pose.pitch+7,-78,78):move(1),
      ArrowDown:()=>task?pose.pitch=clip(pose.pitch-7,-78,78):move(-1),
      PageUp:()=>pose.pitch=clip(pose.pitch+7,-78,78),
      PageDown:()=>pose.pitch=clip(pose.pitch-7,-78,78),
      KeyW:()=>move(1),KeyS:()=>move(-1),KeyR:()=>look(pose.yaw+180,0),
      Equal:()=>pose.fov=clip(pose.fov-6,32,94),Minus:()=>pose.fov=clip(pose.fov+6,32,94),
      Escape:()=>task?finishGame():hunt.active()?hunt.quit():hide(false)
    }
    if(!Object.hasOwn(keys,e.code))return
    e.preventDefault()
    if(loading||e.repeat&&['KeyR','KeyW','KeyS','ArrowUp','ArrowDown','Escape'].includes(e.code))return
    interrupt()
    keys[e.code]()
    request()
  })
  window.addEventListener('resize',()=>{pose.fov=standard();request()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()})
  window.addEventListener('pagehide',()=>{audio.stop();sounding=false;audioButton.setAttribute('aria-pressed','false');stopTour()})
  await travel(initial)
  if(hunt.requested)hunt.play()
}
function unavailable(message,retry=false){
  document.title=message+' · WiggMap Reality'
  const home='./?lang='+lang+'&view=globe&pose=photos'
  const panel=$('#loading')
  panel.classList.add('missing')
  panel.innerHTML=`<img width="58" height="58" src="media/brand.svg" alt="">
    <h1>${message}</h1>
    ${retry?`<a href="">${t('Réessayer','Retry','Reintentar')}</a>`:''}
    <a class="cta" href="${esc(home)}">${t('Voir les parcours sur le globe','See walks on the globe','Ver recorridos en el globo')}</a>`
  $('main').replaceChildren(panel)
}
if((params.has('city')&&!isReal(params.get('city')))||(params.has('walk')&&track!==params.get('walk'))){
  unavailable(t('Cette promenade est indisponible','This walk is unavailable','Este recorrido no está disponible'))
}else start().catch(e=>{
  console.error(e)
  unavailable(t('Vue indisponible','View unavailable','Vista no disponible'),true)
})
