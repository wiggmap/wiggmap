import {$,t,icon,esc,lang,store} from './catalog.js'
import {realCities,isReal,realityURL,realityFlight} from './reality-cities.js'
import {project,network,delta,norm} from './reality-route.js'
import {lens} from './reality-lens.js'
import {plan} from './reality-plan.js'
import {atmosphere} from './reality-audio.js'

const params=new URLSearchParams(location.search)
const city=isReal(params.get('city'))?params.get('city'):'kyoto'
const base='media/reality/'+city+'/'
const title=realCities[city][lang]
document.documentElement.lang=lang
document.title=title+' · WiggMap Reality'
const lite=params.get('quality')==='low'||params.get('quality')!=='high'&&(
  navigator.connection?.saveData||navigator.deviceMemory<=2||(navigator.deviceMemory<=4&&innerWidth<700))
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
const viewpoint={
  taxi:t('Depuis un taxi','From a taxi','Desde un taxi'),
  car:t('Depuis une voiture','From a car','Desde un coche'),
  foot:t('À pied','On foot','A pie')
}[realCities[city].vehicle]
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
  function get(i){
    const src=data.nodes[i].file
    if(!cache.has(i)){
      const img=new Image()
      img.decoding='async'
      const load=async path=>{img.src=base+path+src;await img.decode();return img}
      const promise=load(lite?'lite/':'').catch(()=>load(lite?'':'lite/')).catch(e=>{
        cache.delete(i)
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
  const [data,layer,book]=await Promise.all([read(base+'data.json'),read(base+'map.json'),read('references/reality.json')])
  const {nodes}=data
  const notes=book[city],puzzle=notes.find(n=>n.clue)
  const {path,exits,towards}=network(data)
  const photo=collection(data),audio=atmosphere(city)
  const pair=[...scene.children].map(host=>({host,...lens(host,params.get('engine')==='canvas')}))
  const mini=plan($('#map canvas'),data,layer)
  const initial=params.has('at')&&Object.hasOwn(nodes,+params.get('at'))?+params.get('at'):data.start
  const standard=()=>innerWidth<innerHeight?83:Math.min(69,2*Math.atan(1.48*innerHeight/innerWidth)*180/Math.PI)
  let pose={yaw:realCities[city].yaw??data.facing,pitch:realCities[city].pitch,fov:standard()}
  if(initial!==data.start){
    pose.yaw=exits[initial].find(e=>e.id===initial+1)?.az??nodes[initial].heading
    pose.pitch=0
  }
  if(params.has('yaw')&&Number.isFinite(+params.get('yaw')))pose.yaw=norm(+params.get('yaw'))
  if(params.has('pitch'))pose.pitch=clip(+params.get('pitch')||0,-78,78)
  let eye=-1,index=initial,ticket=0,loading=false,nextFrame=0,settle,spin=0
  let queue=[],tourTimer,playing=false,task=false,bigMap,fadeTimer,sounding=false
  const gameKey='reality-'+city+'-'+nodes[puzzle.index].file
  let solved=store.read(gameKey,false)
  const moment=$('#moment')
  let linger
  const stopTour=()=>{
    clearTimeout(tourTimer)
    clearTimeout(linger)
    if(playing)cancelAnimationFrame(spin)
    moment.hidden=true
    queue=[];playing=false
    $('#play').setAttribute('aria-pressed','false')
    $('#play').innerHTML=icon('play',17)
    named($('#play'),playText)
    $('#arrows button.guide')?.classList.remove('guide')
  }
  const hide=on=>{
    if(task)return
    document.body.classList.toggle('clean',on)
    $('#restore').hidden=!on
  }
  function show(name,html){
    stopTour()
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
    mini.update(index,pose.yaw,queue.at(-1),queue)
    audio.aim(pose.yaw,index)
    const w=scene.clientWidth,h=scene.clientHeight
    const list=[...$('#arrows').children]
    const sight=exits[index].map(e=>project(e.az,-12,pose,w,h))
    const inView=([x,,z])=>z>.1&&x>35&&x<w-35
    const offAxis=!sight.some(inView)
    for(const [j,e] of exits[index].entries()){
      const [x,y]=sight[j],el=list[j]
      const left=delta(e.az,pose.yaw)<0
      el.hidden=!offAxis&&!inView(sight[j])
      if(el.hidden)continue
      el.classList.toggle('side',offAxis)
      el.classList.toggle('left',left)
      el.style.left=(offAxis?(left?36:w-36):x)+'px'
      el.style.top=(offAxis?h*.48:clip(y,Math.min(h*.45,122),h*(w<620?.55:.63)))+'px'
      el.classList.toggle('guide',queue[0]===e.id)
    }
  }
  function request(){
    if(!nextFrame)nextFrame=requestAnimationFrame(()=>{
      nextFrame=0
      render(true)
      clearTimeout(settle);settle=setTimeout(()=>render(),150)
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
    turn(then)
  }
  function interrupt(){
    cancelAnimationFrame(spin)
    if(playing)stopTour()
    if(loading&&eye>=0){ticket++;loading=false;notify('');scene.ariaBusy='false'}
  }
  function adapt(){
    const node=nodes[index]
    $('h1').textContent=title
    $('#area').textContent=node.area||data.area
    $('#archive').innerHTML=icon('images',16)+t('Photo','Photo','Foto')+' · '+viewpoint+' · '+esc(date(node.date))+
      `<span> · ${count(index+1)} / ${nodes.length}</span>`
    named($('#archive'),vision+' · '+viewpoint+' · '+date(node.date)+' · '+count(index+1)+' / '+nodes.length)
    $('#credit').innerHTML='© '+esc(node.credit)+' · '+esc(node.provider)+(node.original?' / Mapillary':'')+' · CC BY-SA 4.0 '+icon('info',13)
    $('#steps').innerHTML=nodes.map((_,i)=>`<i class="${i===index?'here':i<index?'passed':''}"></i>`).join('')
    named($('#steps'),pad+' · '+count(index+1)+' / '+nodes.length)
    $('#prev').disabled=!index
    $('#next').disabled=index===nodes.length-1
    scene.setAttribute('aria-label',title+' · '+data.area+' · '+(index+1)+' / '+nodes.length+' · '+navHint)
    scene.dataset.index=index
    $('#arrows').replaceChildren()
    for(const e of exits[index]){
      const button=document.createElement('button')
      button.dataset.to=e.id
      button.innerHTML=`<i>${icon('chevron-up',29)}</i><small>${count(e.id+1)}</small>`
      named(button,t('Aller à la vue','Go to view','Ir a la vista')+' '+(e.id+1))
      button.onclick=()=>{if(!loading)travel(e.id,true)}
      $('#arrows').append(button)
    }
    const url=new URL(location.href)
    url.searchParams.set('at',index)
    url.searchParams.delete('pitch');url.searchParams.delete('yaw')
    history.replaceState(null,'',url)
  }
  function schedule(afterStop=false){
    if(!playing)return
    const note=notes.find(n=>n.stop===index)
    if(note&&!afterStop&&queue.length){
      moment.innerHTML=`<span>${esc(note.caption[lang])}</span>${icon('arrow-up-right',19)}`
      moment.hidden=false
      moment.onclick=()=>story(note.kind)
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
  async function travel(to,align=false,guided=false,arrival=null){
    if(!nodes[to])return
    if(!guided)stopTour()
    cancelAnimationFrame(spin)
    const n=++ticket
    loading=true
    scene.ariaBusy='true'
    const step=exits[index].find(e=>e.id===to)
    const spinner=setTimeout(()=>{if(n===ticket)notify(t('Chargement…','Loading…','Cargando…'))},850)
    try{
      const img=await photo(to)
      if(n!==ticket)return
      const next=(eye+1)%2
      const target=pair[next]
      const old=pair[eye]
      clearTimeout(fadeTimer)
      target.host.className=''
      target.load(img,nodes[to])
      if(arrival)Object.assign(pose,arrival)
      else if(step&&align){
        if(Math.abs(delta(step.az,pose.yaw))>54){
          // Turn before advancing. Rearward walking keeps the old bearing.
          if(!reduced.matches){
            look(step.az,0,430)
            await new Promise(resolve=>setTimeout(resolve,470))
            if(n!==ticket)return
          }
          pose.yaw=step.az
        }
        pose.pitch=clip(pose.pitch,-14,18)
      }else if(!step&&eye>=0&&to!==index){
        pose.yaw=exits[to].find(e=>e.id===to+1)?.az??nodes[to].heading
        pose.pitch=1
      }
      eye=next;index=to
      adapt()
      render()
      if(old){old.host.style.zIndex=0;old.host.className='visible'}
      target.host.style.zIndex=1
      target.host.className='visible arrive'
      fadeTimer=setTimeout(()=>{if(old)old.host.className=''},430)
      $('#loading').hidden=true
      notify('')
      if(!navigator.connection?.saveData){
        const score=e=>e.id===queue[0]?-1:Math.abs(delta(e.az,pose.yaw))+(e.id<index?8:0)
        const adjacent=[...exits[index]].sort((a,b)=>score(a)-score(b))
        for(const e of adjacent.slice(0,lite?1:2))photo(e.id).catch(()=>{})
      }
      if(playing)schedule()
    }catch(error){
      if(n!==ticket)return
      stopTour()
      if(eye<0)throw error
      notify(t('Photo indisponible. Vue précédente conservée.','Photo unavailable. Previous view retained.','Foto no disponible. Conservamos la vista anterior.'))
    }finally{
      clearTimeout(spinner)
      if(n===ticket){loading=false;scene.ariaBusy='false'}
    }
  }
  function sequence(dir){
    if(task||loading)return
    const next=index+dir
    if(nodes[next])travel(next,true)
    else notify(t('Limite de la séquence','End of sequence','Fin de la secuencia'))
  }
  function move(dir){
    if(task||loading)return
    const step=towards(index,pose.yaw+(dir<0?180:0))
    if(step)travel(step.id)
    else{
      const e=exits[index].find(e=>e.id===index+dir)??exits[index][0]
      if(e){look(e.az,0);notify(t('La rue continue par ici','The route continues here','La ruta sigue por aquí'),1500)}
    }
  }
  function tour(goal){
    if(playing){stopTour();return}
    if(loading)return
    const route=path(index,goal)
    if(!route?.length)return
    queue=route;playing=true
    $('#play').setAttribute('aria-pressed','true')
    $('#play').innerHTML=icon('pause',17)
    named($('#play'),t('Arrêter le parcours','Stop tour','Detener ruta'))
    notify(playText+' · '+queue.length+' '+t('vues','views','vistas'))
    render()
    schedule()
  }
  action('prev','chevron-left',t('Vue précédente','Previous view','Vista anterior'),()=>sequence(-1))
  action('next','chevron-right',nextText,()=>sequence(1))
  action('play','play',playText,()=>tour(index===nodes.length-1?0:nodes.length-1))
  action('restore','expand',openText,()=>hide(false))
  named($('#earth'),t('Retour au globe','Back to the globe','Volver al globo'))
  $('#earth').href=jump('globe')+'&pose=photos'
  $('#hint').textContent=navHint

  function map(){
    show(pad,`<div class="summary"><small>${esc(data.area)} · ${viewpoint}</small>${link(layer.source,'© OpenStreetMap')}</div>
      <canvas id="large"></canvas><label>${t('Vue','View','Vista')} <input type="range" min="1" max="${nodes.length}" value="${index+1}"><output></output></label>
      <div class="summary"><button id="direct" class="cta">${t('Voir ce point','Open view','Ver punto')}</button><button id="guide">${icon('route')} ${t('Me guider','Guide me','Guiarme')}</button></div>
      <div class="stops">${[...notes].sort((a,b)=>a.stop-b.stop).map(n=>`<button data-stop="${n.stop}">
        ${count(n.stop+1)} <span>${esc(n.title[lang])}</span>${icon('map-pin',16)}</button>`).join('')}</div>
      <p class="fine">${t('Sélectionne un point sur le plan. Le tracé relie les prises de vue. Les positions GPS sont approximatives et ne constituent pas un itinéraire piéton.',
      'Pick a point on the map. The line links photographs. GPS positions are approximate. Do not follow this as a walking route.',
      'Elige un punto del plano. El trazado une las fotos. Las coordenadas GPS son aproximadas y no definen una ruta peatonal.')}</p>
      <div class="summary fine">ODbL · ${date(layer.date)} ${link(base+'map.json',t('Extrait','Extract','Extracto'))}</div>`)
    const range=$('input',sheet)
    let selected=index
    function select(i){
      const route=path(index,i)
      selected=i
      range.value=i+1
      $('output',sheet).textContent=count(i+1)+' / '+nodes.length
      $('#direct').disabled=i===index
      $('#guide').disabled=!route?.length
      for(const b of sheet.querySelectorAll('[data-stop]'))b.setAttribute('aria-pressed',String(+b.dataset.stop===i))
      bigMap.update(index,pose.yaw,selected,route||[])
    }
    bigMap=plan($('#large'),data,layer,select)
    range.oninput=()=>select(+range.value-1)
    for(const b of sheet.querySelectorAll('[data-stop]'))b.onclick=()=>select(+b.dataset.stop)
    $('#direct').onclick=()=>{
      dialog.close()
      travel(selected,false,false,selected===puzzle.index?{yaw:puzzle.heading,pitch:puzzle.pitch}:null)
    }
    $('#guide').onclick=()=>{dialog.close();tour(selected)}
    select(index)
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
      ${realCities[city].metadata?link(realCities[city].metadata,t('Métadonnées OSM France','OSM France metadata','Metadatos OSM Francia')+' · Etalab 2.0 / CC BY 4.0'):''}
      ${link(layer.source,'© OpenStreetMap contributors · ODbL 1.0')}
      <p class="fine">${sim} · ${t('Les scènes 3D sont des créations séparées.','The 3D scenes are separate creations.','Las escenas 3D son creaciones independientes.')}</p>`)
  }
  $('#credit').onclick=$('#archive').onclick=credits
  const storyNames={
    culture:t('Culture','Culture','Cultura'),
    daily:t('Quotidien','Daily life','Vida diaria'),
    transit:t('Transports','Transit','Transporte')
  }
  let peer='',tickets=2
  function story(kind,win=false){
    const note=notes.find(x=>x.kind===kind)
    const fare=note.fare
    show(journal+' · '+title,`<div class="tabs">${notes.map(v=>`<button data-kind="${v.kind}" aria-pressed="${v===note}">${storyNames[v.kind]}</button>`).join('')}</div>
      ${win?`<div class="tag">${t('Détail trouvé','Detail found','Detalle encontrado')}</div>`:''}
      <h3>${esc(note.title[lang])}</h3><p>${esc(note.text[lang])}</p>
      ${link(note.url,note.source+' · '+t('consulté le ','checked ','consulta ')+date(note.checked))}
      ${note.clue?`<button id="see" class="cta">${icon('focus')} ${t('Voir le détail','See the detail','Ver el detalle')}</button>`:''}
      ${fare?`<section class="money"><span>${esc(fare.label[lang])}</span>
        <label>${t('Titres sur 7 jours','Tickets in 7 days','Billetes en 7 días')} <input type="range" value="${tickets}" min="1" max="24"><strong></strong></label>
        <output></output><small class="fine"></small><div class="projection"></div></section>`:''}
      ${kind==='daily'?`<label class="summary">${t('Comparer avec','Compare with','Comparar con')}
        <select id="peer"><option value="">WiggLife</option>${Object.keys(realCities).filter(id=>id!==city).map(id=>
          `<option value="${id}" ${peer===id?'selected':''}>${esc(realCities[id][lang])}</option>`).join('')}</select></label>`:''}
      <div>${row(jump('compare')+(peer?'&to='+peer:''),'scale',t('Comparer mon budget','Compare my budget','Comparar mi presupuesto'))}
        ${kind==='daily'?row(jump('work'),'briefcase-business',t('Explorer les métiers','Explore occupations','Explorar profesiones'),t('Pistes au niveau national','Country-level leads','Pistas a nivel nacional')):''}
        ${row(jump('place'),'book-open',t('Le guide de la ville','City guide','Guía de la ciudad'))}
        ${row(jump('community'),'users-round','WiggMap Connect')}
        ${cinemaLink(t('Quitter la photographie pour une illustration IA','Leave the photograph for an AI illustration','Pasar de la fotografía a una ilustración IA'))}</div>`)
    for(const b of sheet.querySelectorAll('[data-kind]'))b.onclick=()=>story(b.dataset.kind)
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
  action('notes','book-open',journal,()=>story(notes.find(n=>n.stop===index)?.kind??(index<nodes.length*.66?'daily':'transit')),true)
  function finishGame(){
    task=false
    document.body.classList.remove('playing')
    $('#seek').hidden=$('#reticle').hidden=true
    $('#mission').setAttribute('aria-pressed',String(!!solved))
    notify('')
  }
  async function game(){
    if(task||loading)return
    task=true
    hide(false)
    document.body.classList.add('playing')
    $('#clue').textContent=puzzle.clue[lang]
    $('#reticle').hidden=$('#seek').hidden=false
    await travel(puzzle.index,false,false,{yaw:norm(puzzle.heading-88),pitch:0,fov:standard()})
    if(index!==puzzle.index)finishGame()
  }
  action('mission','crosshair',challenge,game,true)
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
    store.write(gameKey,true);store.write('reality-done-'+city,true)
    finishGame()
    story('culture',true)
  },true).className='cta'
  finishGame()

  const switchCity=t('Changer de ville','Choose a city','Cambiar de ciudad')
  const citySelector=action('cities','chevron-down',switchCity,()=>{
    show(switchCity,Object.entries(realCities).map(([id,labels])=>row(realityURL(id,lang),id===city?'check':'map-pin',labels[lang],store.read('reality-done-'+id,false)?t('Défi résolu','Detail found','Reto resuelto'):'')).join('')+
      row(jump('globe')+'&pose=photos','earth',t('Retour au globe','Back to the globe','Volver al globo')))
  })
  citySelector.insertAdjacentText('afterbegin',title)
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
      const url=new URL(location.href)
      url.searchParams.set('lang',l)
      return esc(url.href)
    }
    show(settings,`<div class="tabs">${['fr','en','es'].map((l,i)=>`<a href="${language(l)}" ${l===lang?'aria-current="true"':''}>${['Français','English','Español'][i]}</a>`).join('')}</div>
      <p>${navHint} · ${t('Pince pour zoomer. Touche la photo pour masquer les commandes.','Pinch to zoom. Tap the photo to hide controls.','Pellizca para ampliar. Toca la foto para ocultar los controles.')}</p>
      <label>${t('Définition','Resolution','Resolución')} <select id="quality"><option value="high">HD</option><option value="low">${t('Légère','Light','Ligera')}</option></select></label>
      <p class="fine">${pair[eye].host.dataset.renderer==='canvas'?'Canvas 2D':'WebGL'} · ${t('Photos prises à des instants distincts. Pas de vidéo ni de direct.','Separate photographs. No video or live feed.','Fotografías de distintos instantes. Sin vídeo ni directo.')}</p>
      <div><button id="copy" class="row">${icon('share-2')} ${t('Copier ce point de vue','Copy this viewpoint','Copiar esta vista')}</button>
      ${document.fullscreenEnabled?`<button id="wide" class="row">${icon('maximize')} ${fs}</button>`:''}
      ${row(realityFlight(city,lang),'orbit',t('Descendre depuis le globe','Fly in from orbit','Descender desde el globo'))}
      ${cinemaLink()}
      <button id="rights" class="row">${icon('info')} ${t('Sources et licences','Sources and licences','Fuentes y licencias')}</button></div>`)
    const url=new URL(location.href)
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
    if(dialog.open||eye<0||e.ctrlKey||e.altKey||e.metaKey)return
    const keys={
      ArrowLeft:()=>pose.yaw=norm(pose.yaw-7),ArrowRight:()=>pose.yaw=norm(pose.yaw+7),
      ArrowUp:()=>task?pose.pitch=clip(pose.pitch+7,-78,78):move(1),
      ArrowDown:()=>task?pose.pitch=clip(pose.pitch-7,-78,78):move(-1),
      PageUp:()=>pose.pitch=clip(pose.pitch+7,-78,78),
      PageDown:()=>pose.pitch=clip(pose.pitch-7,-78,78),
      KeyW:()=>move(1),KeyS:()=>move(-1),KeyR:()=>look(pose.yaw+180,0),
      Equal:()=>pose.fov=clip(pose.fov-6,32,94),Minus:()=>pose.fov=clip(pose.fov+6,32,94),
      Escape:()=>task?finishGame():hide(false)
    }
    if(!Object.hasOwn(keys,e.code))return
    e.preventDefault()
    if(loading||e.repeat&&['KeyR','KeyW','KeyS','Escape'].includes(e.code))return
    interrupt()
    keys[e.code]()
    request()
  })
  window.addEventListener('resize',()=>{pose.fov=standard();request()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopTour()})
  window.addEventListener('pagehide',()=>{audio.stop();sounding=false;audioButton.setAttribute('aria-pressed','false');stopTour()})
  await travel(initial)
}
start().catch(e=>{
  console.error(e)
  $('#loading').innerHTML=`<b>${t('Vue indisponible','View unavailable','Vista no disponible')}</b><a href="">${t('Réessayer','Retry','Reintentar')}</a><a href="./?lang=${lang}&view=globe">${t('Retour au globe','Back to globe','Volver al globo')}</a>`
})
