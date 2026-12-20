import {$,$$,icon,esc,t,names as n,clock,mark,parent,lang} from './catalog.js'
import {reduce} from './planet.js'
import {quiet,score} from './wind.js'
import {sets,cameraAt,still,restoreShot,shotLink} from './street-places.js'
import {clear} from './walk-mesh.js'
import {camera,look} from './walk-light.js'
import {streetNotes} from './street-notes.js'
import {cityWindow} from './window-city.js'

const hourNames=[t('Aube','Dawn','Amanecer'),t('Jour','Day','Día'),t('Crépuscule','Dusk','Atardecer'),t('Nuit','Night','Noche')]
const phases=['sunrise','sun','sunset','moon']
const kinds={
  start:[t('Le départ','Starting point','Punto de partida'),'compass'],
  culture:[t('Culture','Culture','Cultura'),'book-open'],
  home:[t('Habiter ici','Living here','Vivir aquí'),'house'],
  transit:[t('Se déplacer','Getting around','Moverse'),'train-front']
}
const photos=t('Carte postale','Postcard','Postal')
const enter=t('Dans le quartier','In the neighbourhood','En el barrio')
const guide=t('Carnet du quartier','Neighbourhood guide','Guía del barrio')
const title=t('Promenade illustrée','Illustrated walk','Paseo ilustrado')
const modes=t('Changer la lumière','Change the light','Cambiar la luz')
const help=t('Comment se déplacer','How to move','Cómo moverse')
const hint=t('Avance avec les flèches. Fais glisser pour regarder.','Move with the arrow keys. Drag to look around.','Avanza con las flechas. Arrastra para mirar.')
const touch=t('Avance avec le disque. Glisse pour regarder.','Move with the pad. Swipe to look around.','Usa el mando para avanzar y desliza para mirar.')
const light=t('Version légère · 4 points de vue','Light mode · 4 viewpoints','Modo ligero · 4 vistas')
const intro=t('Scène artistique inspirée du quartier. Le plan, les commerces et la lumière sont imaginés. Les repères ouvrent des récits sourcés sur les lieux réels.',
  'An artistic scene inspired by the neighbourhood. The layout, shops and lighting are imagined. The markers open sourced stories about the real places.',
  'Escena artística inspirada en el barrio. La disposición, los comercios y la luz son imaginarios. Los puntos abren relatos documentados de los lugares reales.')
const buttons=(key,glyph,label)=>`<button type="button" class="st-circle" data-st="${key}" title="${label}" aria-label="${label}">${icon(glyph,19)}</button>`
const chapter=t('Une journée ici','A day here','Un día aquí')
const real=t('Voir la ville réelle','See the real city','Ver la ciudad real')
const place=t('Ouvrir la fiche','City guide','Ver la ciudad')
const station=t('Point de vue','Viewpoint','Mirador')
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
const arrowNames={up:t('Avancer','Forward','Avanzar'),down:t('Reculer','Backwards','Retroceder'),left:t('Tourner à gauche','Turn left','Girar a la izquierda'),right:t('Tourner à droite','Turn right','Girar a la derecha')}
const keysMap={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'west',KeyD:'east',PageUp:'sky',PageDown:'floor'}
export function street({mount,p,go,notify,share,popup,puzzle}){
  const id=p.id,set=sets[id],rio=id==='rio-de-janeiro'
  const params=new URLSearchParams(location.search)
  const valid=(key,fallback)=>!puzzle&&/^[0-3]$/.test(params.get(key))?Number(params.get(key)):fallback
  let k=valid('stand',0),hour=valid('light',set.time),pos=cameraAt(set,k)
  let dead=false,scene,worker,block=[],pending,raf,fade,time,previous=0,mode='loading',held={},drag,pad,clockTimer,trip
  let refine,quickUntil=0
  const stopNames=rio?[t('La promenade','The promenade','El paseo'),t('Sur le sable','On the sand','En la arena'),t('Les balcons','The balconies','Los balcones'),t('Vers les collines','Towards the hills','Hacia las colinas')]:
    [t('La ruelle','The lane','La callejuela'),t('À l’intérieur','Inside','En el interior'),t('Le carrefour','The crossing','El cruce'),t('Sous les toits','Under the eaves','Bajo los aleros')]
  const ctrl=key=>$('[data-st="'+key+'"]',mount)
  const isTouch=matchMedia('(pointer:coarse)').matches
  const reduced=()=>reduce.matches||quiet()
  const stNav=i=>`<button data-stand="${i}" class="st-tick" title="${stopNames[i]}" aria-label="${stopNames[i]}">0${i+1}</button>`
  const identity=puzzle?t('Où es-tu ?','Where are you?','¿Dónde estás?'):set.name
  mount.innerHTML=`<div class="st-scene">
    <img alt="" class="st-poster" fetchpriority="high">
    <canvas id="street-canvas" tabindex="0" aria-label="${title} · ${identity}. ${hint}"></canvas>
    <div class="st-shade"></div>
    <div class="st-marks">${set.views.map((v,i)=>i?`<button hidden data-note="${v[5]}">${icon(kinds[v[5]][1],18)}<span>${kinds[v[5]][0]}</span></button>`:'').join('')}</div>
    <header class="st-head">
     <div class="st-info">
      <button class="st-back" data-st="back">${icon('arrow-left',18)} ${puzzle?t('Répondre','Guess','Responder'):esc(p.name)}</button>
      <h1>${identity}</h1>
      ${puzzle?`<div class="st-credit">${title} <span id="st-tech">…</span></div>`:`<button class="st-credit" data-st="help">${icon('info',15)} ${title} <span id="st-tech">…</span></button>`}
     </div>
     <div class="st-actions">
       ${puzzle?'':`<button class="st-window" data-st="window" title="${real}" aria-label="${real}">${icon('eye',17)}<span>${real}</span><time></time></button>`}
       <button class="st-circle" data-action="sound" aria-label="Audio"></button>
       ${puzzle?'':buttons('post','share-2',photos)}
     </div>
    </header>
    <div id="st-hint" role="status"></div>
    <div class="st-footer">
      <div class="st-pad" aria-label="${help}" role="group">
        ${Object.keys(arrowNames).map(dir=>buttons(dir,'chevron-'+dir,arrowNames[dir])).join('')}
        <div class="st-knob" aria-hidden="true"></div>
      </div>
      <div class="st-sequence">
        <div class="st-steps">${set.views.map((_,i)=>stNav(i)).join('')}</div>
        <div class="st-place" aria-live="polite"></div>
      </div>
      <div class="st-nav">
        <div class="st-sun" role="group" aria-label="${modes}">${phases.map((g,i)=>`<button aria-label="${hourNames[i]}" title="${hourNames[i]}" data-light="${i}">${icon(g,17)}</button>`).join('')}</div>
        <button data-st="guide" class="st-guide">${puzzle?t('Indice suivant','Next clue','Otra pista')+icon('arrow-right',17):icon('book-open',17)+guide+icon('chevron-up',15)}</button>
      </div>
    </div>
  </div>`
  const canvas=$('#street-canvas'),poster=$('.st-poster'),notice=$('#st-hint')
  const labels=$$('[data-note]',mount),knob=$('.st-knob'),padEl=$('.st-pad')
  const cleanupScore=score(mount,p,rio?'cove':'ink',notify)
  const updateClock=()=>{
    if(dead)return
    $('.st-window time',mount).textContent=clock(p.zone,new Date())
    clockTimer=setTimeout(updateClock,60000-Date.now()%60000)
  }
  if(!puzzle)updateClock()
  function message(text){
    clearTimeout(fade)
    notice.textContent=text
    notice.hidden=false
    fade=setTimeout(()=>{notice.hidden=true},5200)
  }
  function stop(){
    held={};drag=null;pad=null
    knob.style.transform=''
    previous=0
  }
  function describe(){
    const kind=set.views[k][5]
    $$('[data-stand]',mount).forEach((el,i)=>el.ariaPressed=String(i===k))
    if(puzzle){
      $('.st-place',mount).textContent=puzzle[k]
      return
    }
    $('.st-place',mount).innerHTML=k?`<button data-local="${kind}">${stopNames[k]} · ${kinds[kind][0]} ${icon('arrow-up-right',15)}</button>`:stopNames[0]
    const open=$('[data-local]',mount)
    if(open)open.onclick=()=>note(kind)
  }
  const route=()=>{
    if(puzzle)return
    const u=new URL(location.href)
    if(u.hash.startsWith('#shot='))u.hash=''
    u.searchParams.set('stand',k)
    u.searchParams.set('light',hour)
    history.replaceState(history.state,'',u)
  }
  function phase(i){
    hour=i
    $$('[data-light]',mount).forEach((el,j)=>el.ariaPressed=String(i===j))
    if(mode!=='3d')poster.src=still(id,k,hour)
    draw()
  }
  function note(kind){
    stop()
    streetNotes(p,kind,{popup,go,notify})
  }
  function jump(i){
    stop();k=i;trip?.cancel();trip=null
    const to=cameraAt(set,k)
    if(mode==='3d'&&!reduced()){
      // Jump between camera marks through a short iris rather than clipping walls.
      trip=mount.animate([{opacity:1},{opacity:.24},{opacity:1}],{duration:420,easing:'ease-in-out'})
      trip.onfinish=()=>{trip=null}
    }
    pos=to
    route();describe();phase(hour)
    notice.hidden=true
  }
  let aspect=1,focal=1.48
  function resize(moving=false){
    aspect=mount.clientWidth/Math.max(1,mount.clientHeight)
    focal=aspect<.85?1.27:1.58
    const limit=scene.soft?(moving?88000:510000):(moving?680000:1630000)
    const ratio=Math.min(devicePixelRatio,1.65,Math.sqrt(limit/(mount.clientHeight*mount.clientWidth)))
    const w=Math.round(mount.clientWidth*ratio),h=Math.round(mount.clientHeight*ratio)
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  }
  function paint(moving=false){
    if(!scene||dead)return
    resize(moving)
    scene.render(pos,hour,time||0,focal,aspect,moving)
    const basis=look(pos.yaw,pos.pitch)
    const used=[]
    const marks=[]
    labels.forEach((el,i)=>{
      const [x,y,z]=set.views[i+1][4]
      const dot=j=>basis[j]*(x-pos.x)+basis[j+3]*(y-pos.y)+basis[j+6]*(z-pos.z)
      const depth=dot(2),u=.5+dot(0)*focal/(2*depth*aspect),v=.5-dot(1)*focal/(2*depth)
      const near=Math.hypot(x-pos.x,z-pos.z)
      if(depth<.42||u<.07||u>.93||v<.28||v>.72||near>19||(!rio&&pos.x>4))el.hidden=true
      else marks.push({el,near,u,v})
    })
    marks.sort((a,b)=>a.near-b.near)
    for(const {el,near,u,v} of marks){
      const compact=near>11||mount.clientWidth<700
      el.hidden=used.some(x=>Math.abs(u-x)*mount.clientWidth<(compact?78:172))
      if(el.hidden)continue
      el.classList.toggle('compact',compact)
      el.style.left=u*100+'%';el.style.top=v*100+'%'
      used.push(u)
    }
    if(!trip){
      const next=set.views.findIndex(([x,z])=>Math.hypot(pos.x-x,pos.z-z)<2.9)
      if(next>=0&&next!==k){k=next;describe();route()}
    }
  }
  function shift(right,forward){
    const c=Math.cos(pos.yaw),s=Math.sin(pos.yaw)
    const x=pos.x+c*right+s*forward,z=pos.z+c*forward-s*right
    if(clear(rio,x,pos.z,block))pos.x=x
    if(clear(rio,pos.x,z,block))pos.z=z
  }
  function animate(now){
    raf=0
    if(dead||!scene)return
    const dt=Math.min(.085,previous?(now-previous)/1000:.03)
    previous=now;time=now/1000
    const moving=pad||Object.keys(held).length
    if(moving){
      const axis=(a,b)=>(held[a]||0)-(held[b]||0)
      pos.yaw+=axis('right','left')*dt*1.52
      pos.pitch=clamp(pos.pitch+axis('sky','floor')*dt,-1.17,1.24)
      const side=axis('east','west')+(pad?.x||0),forward=axis('up','down')+(pad?.z||0)
      const speed=dt*3.86/Math.max(1,Math.hypot(side,forward))
      shift(side*speed,forward*speed)
    }
    if(scene.busy()){draw();return}
    // On CPU renderers don't queue a full-resolution frame between two
    // taps. Resolve the last pose once the input has actually settled.
    const active=moving||drag
    const quick=scene.soft&&quickUntil>now
    paint(!!(active||quick))
    if(moving)draw()
    else{
      previous=0
      if(quick&&!drag)refine=setTimeout(draw,quickUntil-now+10)
    }
  }
  function draw(){
    if(!raf&&!dead&&scene)raf=requestAnimationFrame(animate)
  }
  function gesture(){
    clearTimeout(refine)
    quickUntil=performance.now()+200
    draw()
  }
  function keyboard(e){
    if(mode!=='3d'||e.type==='keydown'&&($('#modal').open||e.altKey||e.ctrlKey||e.metaKey))return
    const key=keysMap[e.code]||(e.key==='z'?'up':e.key==='q'?'west':null)
    if(!key)return
    e.preventDefault()
    if(e.type==='keyup')delete held[key]
    else{
      if(!e.repeat&&!held[key]){
        if(key==='up'||key==='down')shift(0,key==='up'?.31:-.31)
        else if(key==='left'||key==='right')pos.yaw+=key==='left'?-.083:.083
      }
      held[key]=1;notice.hidden=true
    }
    gesture()
  }
  const events=new AbortController(),signal=events.signal
  for(const name of ['keydown','keyup'])window.addEventListener(name,keyboard,{signal})
  window.addEventListener('blur',stop,{signal})
  document.addEventListener('visibilitychange',stop,{signal})
  const observer=new ResizeObserver(()=>draw())
  observer.observe(mount)
  canvas.onpointerdown=e=>{
    if(mode!=='3d'||e.button!==0||drag)return
    drag=[e.pointerId,e.clientX,e.clientY];notice.hidden=true;canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(!drag||drag[0]!==e.pointerId)return
    const dx=e.clientX-drag[1],dy=e.clientY-drag[2]
    pos.yaw-=dx*2.7/mount.clientWidth
    pos.pitch=clamp(pos.pitch+dy*2.1/mount.clientHeight,-1.17,1.24)
    drag[1]=e.clientX;drag[2]=e.clientY
    gesture()
  }
  canvas.onlostpointercapture=()=>{drag=null;gesture()}
  function changePad(e){
    const r=padEl.getBoundingClientRect()
    const dx=e.clientX-r.left-r.width/2,dz=r.top+r.height/2-e.clientY
    const m=Math.max(Math.hypot(dx,dz),r.width*.29)
    pad={id:e.pointerId,x:dx/m,z:dz/m}
    knob.style.transform=`translate(${pad.x*28}px,${-pad.z*28}px)`
    gesture()
  }
  padEl.onpointerdown=e=>{
    if(e.target.closest('button')||e.button!==0||pad)return
    padEl.setPointerCapture(e.pointerId);changePad(e);notice.hidden=true
  }
  padEl.onpointermove=e=>{if(pad?.id===e.pointerId)changePad(e)}
  padEl.onlostpointercapture=()=>{pad=null;knob.style.transform='';gesture()}
  for(const dir of Object.keys(arrowNames)){
    const el=ctrl(dir)
    el.onpointerdown=e=>{
      if(e.button!==0)return
      held[dir]=1;el.setPointerCapture(e.pointerId);notice.hidden=true;gesture()
    }
    el.onlostpointercapture=()=>{delete held[dir];gesture()}
    el.onclick=()=>{
      if(dir==='up'||dir==='down')shift(0,dir==='up'?.44:-.44)
      else pos.yaw+=dir==='right'?.18:-.18
      gesture()
    }
  }
  labels.forEach((el,i)=>{el.ariaLabel=kinds[el.dataset.note][0];el.onclick=()=>puzzle?jump(i+1):note(el.dataset.note)})
  $$('[data-stand]',mount).forEach((el,i)=>el.onclick=()=>jump(i))
  $$('[data-light]',mount).forEach((el,i)=>el.onclick=()=>{phase(i);route()})
  if(puzzle){
    ctrl('back').onclick=()=>mount.close()
    ctrl('guide').onclick=()=>jump((k+1)%set.views.length)
  }else{
    ctrl('back').onclick=()=>go('place',id)
    ctrl('window').onclick=()=>{stop();cityWindow(p,popup)}
    ctrl('help').onclick=()=>guideDialog(true)
    ctrl('guide').onclick=()=>guideDialog(false)
    ctrl('post').onclick=postcard
  }
  function guideDialog(info){
    stop()
    popup(info?help:set.name,`<div class="st-list">
      ${info?`<p>${intro}</p><p>${mode==='3d'?hint+' '+touch+' '+t('Utilise les touches Page précédente et Page suivante pour lever et baisser les yeux.','Use Page Up and Page Down to look up and down.','Usa Re Pág y Av Pág para mirar arriba y abajo.'):light}</p>
        <p>${t('Les quatre numéros permettent de changer de point de vue. Le son est composé pour WiggMap.','Use the four numbers to change viewpoints. Sound composed for WiggMap.','Los cuatro números cambian la vista. Sonido compuesto para WiggMap.')}</p>`:''}
      ${info&&mode==='3d'?`<button class="pill" data-st-lite>${light}</button>`:''}
      <div class="spread"><b>${enter}</b>${mark(p)}</div>
      ${set.views.map((v,i)=>`<div class="st-item">
        <button data-st-go="${i}" aria-label="${station} ${i+1} · ${stopNames[i]}"><img alt="" src="${still(id,i,hour)}"><span>${stopNames[i]}</span></button>
        ${i?`<button data-st-note="${v[5]}">${kinds[v[5]][0]} ${icon('arrow-up-right',15)}</button>`:`<button data-open="${id}">${place} ${icon('arrow-up-right',15)}</button>`}
      </div>`).join('')}
      <div class="wrap"><button class="pill" data-st-act="trial">${icon('sunrise',17)} ${chapter}</button>
        <button class="pill" data-st-act="people">${icon('users-round',17)} ${t('Montre-moi ton mardi','Show me your Tuesday','Muéstrame tu martes')}</button>
        <button data-nav="compare" class="pill">${n.compare}</button>
        <button class="pill" data-st-act="change">${icon('plane',17)} ${rio?'Kyoto':'Rio de Janeiro'}</button>
        <button class="text" data-st-act="earth">${n.globe} ↗</button>
        <button class="text" data-st-act="film">${t('Revoir la descente','Replay descent','Repetir el descenso')} ↗</button>
      </div></div>`)
    $$('[data-st-go]').forEach((el,i)=>el.onclick=()=>{$('#modal').close();jump(i)})
    $('[data-st-lite]')?.addEventListener('click',()=>{$('#modal').close();flat()})
    $$('[data-st-note]').forEach(el=>el.onclick=()=>note(el.dataset.stNote))
    $('[data-st-act=trial]').onclick=()=>go('place',id,false,{scene:'trial'})
    $('[data-st-act=people]').onclick=()=>go('community',id,false,{topic:'tuesday'})
    $('[data-st-act=change]').onclick=()=>go('place',rio?'kyoto':'rio-de-janeiro',false,{scene:'street'})
    $('[data-st-act=earth]').onclick=()=>go('globe',id)
    $('[data-st-act=film]').onclick=()=>go('globe',id,false,{pose:'flyin'})
  }
  function postcard(){
    stop()
    route()
    const picture=document.createElement('canvas'),g=picture.getContext('2d')
    const src=mode==='3d'?canvas:poster
    if(!scene&&!poster.naturalWidth)return
    if(scene)paint()
    const sw=src.naturalWidth||src.width,sh=src.naturalHeight||src.height
    const width=1080,height=1350,scale=Math.max(width/sw,height/sh)
    picture.width=width;picture.height=height
    g.drawImage(src,(width-sw*scale)/2,(height-sh*scale)/2,sw*scale,sh*scale)
    const grad=g.createLinearGradient(0,0,0,height)
    grad.addColorStop(0,'#0006');grad.addColorStop(.42,'#01091500');grad.addColorStop(1,'#021124ed')
    g.fillStyle=grad;g.fillRect(0,0,width,height)
    g.fillStyle='#fffcf3';g.font='600 42px DM,sans-serif';g.fillText('WiggMap',64,92)
    g.font='italic 158px Instrument, serif';g.fillText(set.name,59,1143,956)
    g.font='500 36px DM, sans-serif';g.fillText(p.name+' · '+parent(p).name+'   /   '+hourNames[hour],65,1223,945)
    g.fillStyle='#c8d3e2';g.font='28px DM,sans-serif';g.fillText(title+' · WiggMap',65,1281)
    picture.ariaLabel=title+' · '+set.name
    const link=shotLink(location.href,lang,id,k,hour,scene?pos:null)
    popup(photos,`<div class="st-export"></div><div class="wrap">
      <button class="pill" id="st-download">${t('Télécharger','Download','Descargar')} · JPG</button>
      <button id="st-copy" class="pill">${scene?t('Copier ma vue 3D','Copy my 3D view','Copiar mi vista 3D'):t('Lien vers l’étape','Link to this stop','Enlace a la parada')}</button></div>`)
    $('.st-export').append(picture)
    $('#st-copy').onclick=()=>share(link)
    $('#st-download').onclick=()=>{
      const a=document.createElement('a')
      a.href=picture.toDataURL('image/jpeg',.91)
      a.download='WiggMap-'+set.name+'.jpg'
      a.click()
    }
  }
  function flat(){
    if(dead)return
    stop()
    mode='still';mount.dataset.render=mode
    scene?.close();scene=null
    canvas.hidden=true;padEl.hidden=true
    labels.forEach(el=>el.hidden=true)
    $('#st-tech').textContent='· 2D'
    phase(hour);message(light)
  }
  function ready(mesh){
    if(dead||mode!=='loading')return
    clearTimeout(pending)
    try{
      block=mesh.block
      if(!puzzle)pos=restoreShot(location.hash,(x,z)=>clear(rio,x,z,block))||pos
      scene=camera(canvas,mesh,rio)
      paint()
      mode='3d';mount.dataset.render=mode
      $('#st-tech').textContent='· 3D'
      message(isTouch?touch:hint)
      if(!reduced())canvas.animate([{opacity:0},{opacity:1}],{duration:480})
    }catch{flat()}
  }
  describe();phase(hour)
  canvas.addEventListener('webglcontextlost',flat,{signal})
  if(params.has('lite')||!window.WebGL2RenderingContext||navigator.connection?.saveData)flat()
  else{
    try{
      worker=new Worker(new URL('./walk-worker.js',import.meta.url),{type:'module'})
      worker.onmessage=e=>{worker.terminate();ready(e.data)}
      worker.onerror=()=>{worker.terminate();flat()}
      worker.postMessage(rio)
      pending=setTimeout(()=>{worker?.terminate();flat()},11000)
    }catch{flat()}
  }
  return ()=>{
    dead=true;events.abort();observer.disconnect()
    worker?.terminate();cleanupScore();scene?.close();trip?.cancel()
    if(scene)canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()
    clearTimeout(refine);clearTimeout(clockTimer);clearTimeout(fade);clearTimeout(pending);cancelAnimationFrame(raf)
  }
}
