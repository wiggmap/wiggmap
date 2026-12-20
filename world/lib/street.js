import {$,$$,icon,esc,t,names as n,clock,lang,parent} from './catalog.js'
import {reduce} from './planet.js'
import {quiet,score} from './wind.js'
import {streetNotes} from './street-notes.js'
import {cityWindow} from './window-city.js'
import {sequence} from './film-journey.js'
import {sets} from './street-places.js'
import {documentary,alternative} from './documentary.js'
import {gallery} from './projection.js'

const help=t('Mode d’emploi','Controls','Controles')
const generated=t('Scène générée par IA','AI-generated scene','Escena generada por IA')
const real=t('Photos réelles','Real photos','Fotos reales')
const drag=t('Fais glisser pour regarder autour de toi. Les flèches ← et → changent de scène. + et − règlent le zoom.',
 'Drag to look around. Use ← and → to switch scenes, + and − to zoom.',
 'Arrastra para mirar alrededor. Usa ← y → para cambiar de escena, + y − para ajustar el zoom.')
const origin=t('Le décor, les personnages, les horaires et les commerces sont imaginés. Les coupes entre les scènes ne décrivent pas un itinéraire. La bande-son est une création musicale.',
  'The setting, people, times and shops are imagined. Cuts between scenes do not describe a walking route. The soundtrack is an original composition.',
  'El entorno, la gente, las horas y las tiendas son imaginarios. Los cortes entre escenas no describen una ruta. La banda sonora es una composición original.')
const guide=t('Carnet du quartier','Neighbourhood guide','Guía del barrio')
const clue=t('Indice suivant','Next clue','Otra pista')
const clean=t('Masquer les repères','Hide controls','Ocultar controles')
const focus=t('Revoir les repères','Show controls','Ver controles')
const full=t('Voir le cadre entier','Show entire frame','Ver el encuadre completo')
const next=t('Étape suivante','Next scene','Siguiente escena')
const prev=t('Étape précédente','Previous scene','Escena anterior')
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const btn=(key,glyph,label,extra='')=>`<button class="cn-disk" data-st="${key}" aria-label="${esc(label)}" title="${esc(label)}" ${extra}>${icon(glyph,18)}</button>`
const num=i=>String(i+1).padStart(2,'0')

export function street({mount,p,go,notify,share,popup,puzzle}){
  let track=sequence(p.id)
  if(puzzle)track=track.slice(0,puzzle.length)
  const files=documentary.filter(d=>d.city===p.id)
  const url=new URL(location.href),start=url.searchParams.get('stand')
  let k=!puzzle&&/^[0-9]$/.test(start)&&track[start]?.src?Number(start):0
  let zoom=1,wide=false,dx=0,dy=0,point,frame=0,dead=false,collection,request=0,timer,prefetch
  const stop=()=>reduce.matches||quiet()
  const back=puzzle?t('Répondre','Guess','Responder'):p.name
  const ctrl=key=>$('[data-st="'+key+'"]',mount)
  const gameTitle=t('Où es-tu ?','Where are you?','¿Dónde estás?')
  mount.dataset.render='cinema'
  mount.innerHTML=`<div class="cinema" data-city="${p.id}">
    <div class="cn-scape" tabindex="0" role="group" aria-label="${drag}"></div>
    <div class="cn-light"></div>
    <header class="cn-head">
      <button class="cn-back" data-st="back">${icon('arrow-left',19)} <strong>${esc(back)}</strong></button>
      ${puzzle?'':`<span class="cn-country">${t('Tableaux','Tableaux','Estampas')} · ${esc(parent(p).name)}</span>
      <button data-st="local" class="cn-local">${icon('users-round',16)}${t('Les mardis des habitants','Local Tuesdays','Martes locales')}</button>`}
      <div class="cn-space"></div>
      ${puzzle?'':`<button class="cn-real" data-st="real">${icon('images',18)} ${real}</button>`}
      <button class="cn-disk" data-action="sound" aria-label="Audio"></button>
      ${puzzle?'':btn('post','share-2',t('Copier la scène','Copy scene link','Copiar escena'))}
      ${btn('clean','scan',clean)}
    </header>
    <div class="cn-tools">
      ${btn('zoom','plus',t('Agrandir','Zoom in','Ampliar'))}
      ${btn('reset','minus',t('Réduire','Zoom out','Reducir'))}
      ${btn('wide','expand',full)}
    </div>
    <div class="cn-points"></div>
    <div class="cn-foot">
      <section>
        <div class="cn-title" aria-live="polite"></div>
        <div class="cn-jump">
          <button data-st="guide">${puzzle?clue:icon('book-open',17)+guide}${icon(puzzle?'arrow-right':'chevron-up',16)}</button>
          ${puzzle?'':`<button data-st="day">${n.live} ${icon('arrow-up-right',16)}</button>`}
        </div>
      </section>
      <section class="cn-deck">
        <div class="cn-order">
          <span class="cn-count"></span><i></i>
          ${btn('prev','chevron-left',prev)} ${btn('next','chevron-right',next)}
        </div>
        <div class="cn-strip">
        ${track.map((s,i)=>`<button data-stand="${i}" aria-label="${num(i)} ${puzzle?'':s.title}" title="${puzzle?num(i):s.title}"><img alt="" src="${s.thumb}"></button>`).join('')}
        </div>
      </section>
    </div>
    <div class="cn-origin">${puzzle?generated:`<button data-st="help">${icon('info',14)}${generated}</button>
      <button data-st="window">${icon('clock-3',14)}<time></time> <span>${t('sur place','local time','hora local')}</span> · ${t('Caméras','Cameras','Cámaras')} ${icon('arrow-up-right',14)}</button>`}</div>
    <div class="cn-reveal">${btn('show','shrink',focus)}</div>
  </div>`
  const host=$('.cinema',mount),scape=$('.cn-scape',host),pins=$('.cn-points',host)
  const sound=score(mount,p,sets[p.id].score,notify)
  const tick=()=>{
    if(puzzle||dead)return
    $('time',host).textContent=clock(p.zone)
    timer=setTimeout(tick,60000-Date.now()%60000)
  }
  tick()
  const notes=kind=>streetNotes(p,kind,{popup,go,notify})
  function openArchive(target,fromPin=false,substitute=false){
    if(collection||!files.length||puzzle)return
    const scene=track[k]
    const origin=fromPin?$('[data-point=archive]',pins):ctrl('real')
    collection=gallery({mount,files,scene,target,share,p,substitute,cityWindow:()=>cityWindow(p,popup),
      onDismiss:()=>{
        collection=null
        const url=new URL(location.href)
        url.searchParams.delete('doc')
        history.replaceState(history.state,'',url)
        origin.focus({preventScroll:true})
      }})
  }
  function fit(){
    const w=host.clientWidth,h=host.clientHeight
    const scene=track[k],r=16/9
    const H=(wide?Math.min:Math.max)(w/r,h)*zoom,W=H*r
    const x0=wide?(w-W)/2:clamp(w/2-W*scene.focus,w-W,0)
    const y0=wide?(h-H)/2:scene.key==='lane'?0:(h-H)*.5
    dx=wide?0:clamp(dx,w-W-x0,-x0)
    dy=wide?0:clamp(dy,h-H-y0,-y0)
    const x=x0+dx,y=y0+dy
    const img=scape.lastElementChild
    if(img?.tagName==='IMG')Object.assign(img.style,{width:W+'px',height:H+'px',transform:`translate3d(${x}px,${y}px,0)`})
    let left=-10
    for(const [i,b] of [...pins.children].entries()){
      const [a,z]=scene.points[i]
      const short=w<750||h<515
      const bx=clamp(x+W*a,short?43:94,w-(short?50:98))
      const by=clamp(y+H*z,h*.23,short?h*.45:h*.58)
      b.style.left=bx+'px'
      const other=pins.firstElementChild
      const y1=other.offsetTop
      b.style.top=(i&&Math.abs(bx-left)<(short?288:345)&&Math.abs(by-y1)<57?
        y1+(y1>h*.35?-60:60):by)+'px'
      b.classList.toggle('cn-east',bx>w/2)
      b.classList.toggle('cn-edge',Math.abs(bx-x-W*a)>45)
      left=bx
    }
    ctrl('reset').disabled=zoom<=1
    ctrl('zoom').disabled=zoom>=2.4
    ctrl('wide').ariaPressed=String(wide)
    host.classList.toggle('is-wide',wide)
  }
  function scale(value,all=false){
    wide=all
    zoom=clamp(value,1,2.4)
    if(zoom===1)dx=dy=0
    fit()
  }
  function jump(index,anchor){
    const token=++request
    k=(track.length+index)%track.length
    const s=track[k],photo=new Image()
    photo.alt=puzzle?generated:generated+' · '+s.title
    photo.draggable=false
    photo.fetchPriority='high'
    photo.src=s.src
    host.setAttribute('aria-busy','true')
    clearTimeout(prefetch)
    photo.decode().then(()=>{
      if(dead||token!==request)return
      const old=scape.lastElementChild
      scape.replaceChildren(...(old?[old]:[]),photo)
      const speed=stop()?0:570
      if(old){
        // Keep the doorway under the same point during the brief push in.
        // The next view dissolves over it. Never stretch or animate people.
        if(anchor&&speed){
          const box=old.getBoundingClientRect()
          old.style.transformOrigin=clamp(anchor[0]-box.x,0,box.width)+'px '+clamp(anchor[1]-box.y,0,box.height)+'px'
        }
        const dissolve=anchor&&speed?[{scale:1,opacity:1},{scale:1.13,opacity:0}]:[{opacity:1},{opacity:0}]
        old.animate(dissolve,{duration:speed,easing:'ease-in-out'}).finished.then(()=>old.remove())
      }
      photo.animate([{opacity:0},{opacity:1}],{duration:speed,easing:'ease-out'})
      host.removeAttribute('aria-busy')
      host.dataset.at=s.key
      fit()
      if(!navigator.connection?.saveData&&!url.searchParams.has('lite'))prefetch=setTimeout(()=>{
        const im=new Image()
        im.fetchPriority='low'
        im.src=track[(k+1)%track.length].src
      },1600)
    }).catch(()=>{
      if(dead||token!==request)return
      host.removeAttribute('aria-busy')
      scape.replaceChildren()
      const retry=document.createElement('button')
      retry.className='cn-retry'
      retry.textContent=t('Recharger la scène','Reload scene','Recargar escena')
      retry.onclick=()=>jump(k)
      scape.append(retry)
    })
    zoom=1;wide=false;dx=dy=0;point=null
    if(!puzzle){
      const u=new URL(location.href)
      u.searchParams.set('stand',k)
      u.searchParams.delete('light')
      if(u.hash.startsWith('#shot='))u.hash=''
      history.replaceState(history.state,'',u)
    }
    $('.cn-count',host).innerHTML=`<b>${num(k)}</b> / ${num(track.length-1)}`
    if(puzzle)ctrl('guide').firstChild.textContent=k===track.length-1?back:clue
    $('.cn-title',host).innerHTML=`<div class="cn-place">${puzzle?icon('search',15)+t('Indice','Clue','Pista')+' '+num(k):`${icon(k===0?'sunrise':s.key==='night'?'moon':'sun',16)} ${s.time} <i></i> ${s.area}`}</div><h1>${puzzle?gameTitle:s.title}</h1><p>${puzzle?puzzle[k]:s.line}</p>`
    $$('[data-stand]',host).forEach((el,i)=>el.ariaPressed=String(i===k))
    pins.innerHTML=puzzle?'':s.points.map(([, ,key,label])=>`<button data-point="${key}"><i>${icon(({culture:'book-open',living:'house',transit:'train-front',day:'sunrise',archive:'images'})[key]||'arrow-up-right',16)}</i><span>${label}</span></button>`).join('')
    // Preserve the previous framing until the new shot decodes.
    if(!scape.firstChild)fit()
    else if(!stop())pins.animate([{opacity:0},{opacity:0,offset:.55},{opacity:1}],{duration:500})
  }
  const cleanUp=hide=>{
    host.classList.toggle('cn-clean',hide)
    ctrl(hide?'show':'clean').focus({preventScroll:true})
  }
  function change(action,anchor){
    if(collection)return
    const i=track.findIndex(s=>action===s.key)
    if(!puzzle&&i!==-1){jump(i,anchor);return}
    switch(action){
      case 'back':if(puzzle)mount.close();else go('place',p.id);break
      case 'prev':jump(k-1);break
      case 'next':jump(k+1);break
      case 'guide':if(!puzzle)notes(k===0?'culture':'home');else if(k===track.length-1)mount.close();else jump(k+1);break
      case 'culture':case 'transit':case 'living':notes(action==='living'?'home':action);break
      case 'day':go('place',p.id,false,{scene:'trial'});break
      case 'local':go('community',p.id,false,{topic:'tuesday'});break
      case 'zoom':scale(zoom+.35);break
      case 'reset':scale(zoom-.35);break
      case 'wide':scale(1,!wide);break
      case 'clean':cleanUp(true);break
      case 'show':cleanUp(false);break
      case 'post':{
        const link=new URL(location.pathname,location.origin)
        link.search=new URLSearchParams({lang,view:'place',id:p.id,scene:'street',stand:k})
        share(link.href)
        break
      }
      case 'archive':openArchive(undefined,true);break
      case 'real':openArchive();break
      case 'window':cityWindow(p,popup);break
      case 'help':popup(help,`<p>${drag}</p><p>${origin}</p><p>${t('Les images réelles sont des archives datées. Les caméras s’ouvrent chez leurs diffuseurs.','Real images are dated archives. Cameras open on their providers’ sites.','Las imágenes reales son archivos fechados. Las cámaras se abren en las páginas de sus operadores.')}</p>`);break
    }
  }
  host.onclick=e=>{
    const button=e.target.closest('button')
    if(!button)return
    if(button.dataset.stand!=null)jump(+button.dataset.stand)
    else if(button.dataset.point){
      const {x,y,width,height}=$('i',button).getBoundingClientRect()
      change(button.dataset.point,[x+width/2,y+height/2])
    }else change(button.dataset.st)
  }
  scape.onpointerdown=e=>{
    if(e.button||!e.isPrimary||e.target.closest('button'))return
    point=[e.clientX-dx,e.clientY-dy,e.pointerId]
    scape.setPointerCapture(e.pointerId)
  }
  scape.onpointermove=e=>{
    if(point?.[2]!==e.pointerId)return
    dx=e.clientX-point[0];dy=e.clientY-point[1]
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;fit()})
  }
  scape.onlostpointercapture=()=>{point=null}
  scape.ondblclick=()=>scale(zoom===1?1.65:1)
  scape.onwheel=e=>{if(!e.ctrlKey&&!e.metaKey){e.preventDefault();scale(zoom-e.deltaY*.002)}}
  const keys=e=>{
    if(collection||e.metaKey||e.altKey||e.ctrlKey||$('#modal[open]'))return
    const action=({ArrowRight:'next',ArrowLeft:'prev',ArrowUp:'zoom',ArrowDown:'reset','+':'zoom','-':'reset','=':'zoom',Escape:host.classList.contains('cn-clean')?'show':'back'})[e.key]
    if(action){e.preventDefault();e.stopImmediatePropagation();change(action)}
    if(e.key===' '&&e.target===scape){e.preventDefault();change('next')}
  }
  document.addEventListener('keydown',keys,true)
  const observer=new ResizeObserver(fit)
  observer.observe(host)
  jump(k)
  const doc=url.searchParams.get('doc')
  if(!puzzle&&doc){
    const legacy=alternative[p.id]
    if(files.some(f=>f.id===doc))openArchive(doc)
    else if(legacy&&Object.hasOwn(legacy,doc))openArchive(legacy[doc],false,true)
  }
  return ()=>{
    dead=true
    observer.disconnect()
    clearTimeout(timer);clearTimeout(prefetch)
    cancelAnimationFrame(frame)
    document.removeEventListener('keydown',keys,true)
    collection?.()
    sound()
  }
}
