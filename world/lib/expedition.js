import {$,t,icon,esc,photo,names as n,lang,db,parent,cities,fmt,byValue} from './catalog.js'
import {approach,streetEntry,canFly} from './street-entry.js'
import {isReal} from './reality-cities.js'
import {atlas} from './atlas.js'
import {climate,citation,numeric} from './facts.js'
import {arc,along,distance,reduce} from './planet.js'

const departure=t('Ville de départ','Departure city','Ciudad de salida')
const arrival=t('Ville d’arrivée','Arrival city','Ciudad de llegada')
const title=t('Saisons miroirs','Mirror seasons','Estaciones espejo')
const fly=t('Survoler le trajet','Fly the route','Sobrevolar la ruta')
const method=t('Comparer les températures','Compare temperatures','Comparar temperaturas')
const trace=t('En survol','Flyover','Sobrevuelo')
const distanceNote=t('Distances à vol d’oiseau, arrondies au kilomètre. Le survol suit un grand cercle. Il ne représente ni une liaison réelle ni sa durée.','Great-circle distance to the nearest kilometre. The flyover illustrates the arc, not a real service or travel time.','Distancias en línea recta al kilómetro más cercano. El recorrido sigue un círculo máximo y no representa una conexión real ni su duración.')
const months=Array.from({length:12},(_,m)=>new Intl.DateTimeFormat(lang,{month:'short',timeZone:'UTC'}).format(Date.UTC(2020,m,1)))
const temp=x=>numeric(x)+'\u00a0°C'
const isMeasured=p=>!!p&&climate(p)?.months?.length===12&&climate(p).months.every(Number.isFinite)
const control=(key,glyph,label)=>`<button class="round" data-xp="${key}" title="${esc(label)}" aria-label="${esc(label)}">${icon(glyph,18)}</button>`
const route=(a,b)=>`${esc(a.name)} → ${esc(b.name)}`

// Twelve equal weights, comparing like-for-like monthly normals. Use tenths
// for stable sorting and round only the displayed mean. Missing is never zero.
export function echoes(a,pool,invert=false){
  if(!isMeasured(a))return []
  const candidates=[]
  for(const p of pool){
    if(!isMeasured(p)||a===p||p.parent===a.parent)continue
    const km=distance(a,p)
    if(km<3000||Math.sign(a.lat*p.lat)!==(invert?-1:1))continue
    const sum=climate(a).months.reduce((s,v,i)=>s+Math.round(10*Math.abs(v-climate(p).months[(i+(invert?6:0))%12])),0)
    candidates.push({p,km,sum})
  }
  return candidates.sort((a,b)=>a.sum-b.sum||b.km-a.km||(a.p.id<b.p.id?-1:1))
}

// One vertical scale for both stations. A native range gives the whole
// graph touch and keyboard scrubbing, with explicit localized readings.
function chart(root,a,b,offset,month,change){
  const data=[climate(a).months,climate(b).months.map((v,i,arr)=>arr[(i+offset)%12])]
  const low=Math.min(...data.flat()),span=Math.max(1,Math.max(...data.flat())-low)
  const x=i=>8+i*26,y=v=>64-54*(v-low)/span
  root.innerHTML=`<div class="xp-graph"><svg viewBox="0 0 302 74" preserveAspectRatio="none" aria-hidden="true">
    ${data[0].map((_,i)=>`<path d="M${x(i)} 3V70" stroke="#fff2"/>`).join('')}
    ${data.map((d,i)=>`<polyline points="${d.map((v,j)=>x(j)+','+y(v)).join(' ')}" fill="none" stroke="${i?'#0b6750':'#c26a0a'}" stroke-width="2.3" stroke-linejoin="round" ${i?'':'stroke-dasharray="4 3"'}/>`).join('')}
    <path d="M0 0V74" stroke="#2a1b30aa"/><circle r="4" fill="#c26a0a"/><circle r="4" fill="#0b6750"/></svg>
    <input type="range" min="0" max="11" value="${month}" aria-label="${method}"></div><div class="xp-readout"></div>`
  const slider=$('input',root)
  const show=()=>{
    const i=+slider.value
    $('path:last-of-type',root).setAttribute('transform',`translate(${x(i)} 0)`)
    const parts=[a,b].map((p,j)=>{
      const dot=root.querySelectorAll('circle')[j]
      dot.setAttribute('cx',x(i))
      dot.setAttribute('cy',y(data[j][i]))
      return [p.name,months[(i+j*offset)%12],temp(data[j][i])]
    })
    slider.setAttribute('aria-valuetext',parts.map(r=>r.join(' ')).join(', '))
    $('.xp-readout',root).innerHTML=parts.map(([name,m,v])=>`<div><span>${esc(name)}</span> ${m} <b>${v}</b></div>`).join('')
  }
  slider.oninput=()=>{show();change(+slider.value)}
  show()
}

function mountFlight({root,earth,a,b,track,autoplay}){
  const container=$('.xp-flight',root),km=distance(a,b)
  const slider=$('input',container),play=$('button',container),progress=$('span',container)
  let position=null,frame,timeout,running=false
  const label=()=>{
    const text=running?t('Pause','Pause','Pausa'):position===1?t('Rejouer','Replay','Repetir'):fly
    play.innerHTML=icon(running?'pause':position===1?'rotate-ccw':'play',19)
    play.title=text
    play.setAttribute('aria-label',text)
  }
  const seek=(t,moving)=>{
    position=t
    slider.value=Math.round(t*1000)
    progress.textContent=fmt(Math.round(km*t))+' / '+fmt(km)+' km'
    slider.setAttribute('aria-valuetext',progress.textContent)
    earth.follow(track,t,moving)
  }
  const stop=()=>{
    clearTimeout(timeout)
    cancelAnimationFrame(frame)
    running=false
    label()
  }
  const start=()=>{
    if(position===1)position=null
    if(reduce.matches){
      seek(1,false)
      label()
      return
    }
    const from=position||0
    const duration=Math.max(1,(1-from)*Math.min(8000,4000+km*.26))
    const begin=performance.now()
    const tick=now=>{
      if(!running)return
      const t=Math.max(0,Math.min(1,(now-begin)/duration))
      seek(from+(1-from)*t*t*(3-2*t),t<1)
      if(t<1)frame=requestAnimationFrame(tick)
      else stop()
    }
    running=true
    label()
    frame=requestAnimationFrame(tick)
  }
  const resume=()=>{
    if(running){
      stop()
      earth.paint()
    }else{
      stop()
      if(reduce.matches){start();return}
      running=true;label()
      earth.fly(along(track,position===1?0:position||0),1.62,640)
      timeout=setTimeout(start,665)
    }
  }
  play.onclick=()=>{if(running)cancelAnimationFrame(earth.frame);resume()}
  slider.oninput=()=>{stop();seek(slider.value/1000,true);label()}
  slider.onchange=()=>earth.paint()
  const previous=earth.actions.draw
  earth.actions.draw=model=>{
    previous(model)
    if(position===null)return
    const [x,y,z]=model.xy(along(track,position))
    if(z>0)$('#paths').insertAdjacentHTML('beforeend',`<g transform="translate(${x} ${y})"><circle r="12" fill="#ffbe8455" stroke="#fff3c9"/><circle r="5" fill="#ffac67" stroke="#261703"/></g>`)
  }
  const abort=new AbortController()
  const cancel=e=>{
    if(e.type==='visibilitychange'&&!document.hidden)return
    if(e.type==='pointerdown'&&e.target.closest('.xp-flight'))return
    if(running){stop();cancelAnimationFrame(earth.frame);earth.paint()}else clearTimeout(timeout)
  }
  for(const [el,event] of [[earth.host,'pointerdown'],[earth.host,'wheel'],[earth.host,'keydown'],[$('#tools'),'click'],[document,'visibilitychange'],[document,'click']]){
    el.addEventListener(event,event==='click'&&el===document?e=>{
      if(e.target.closest('button')!==play)cancel(e)
    }:cancel,{signal:abort.signal,capture:true})
  }
  label()
  if(autoplay&&!reduce.matches)timeout=setTimeout(resume,150)
  return ()=>{stop();abort.abort();earth.actions.draw=previous}
}

// An explicit change of city previews its arc. The first gesture on the
// planet restores free exploration, without leaving the climate comparison.
function preview(earth,a,b){
  const pins=$('#pins'),paths=$('#paths'),previous=earth.actions.draw
  const track=arc(a,b),abort=new AbortController()
  const endpoints=[a,b].map(p=>$('[data-open="'+p.id+'"]',pins))
  if(endpoints.some(el=>!el))return
  endpoints.forEach(el=>el.classList.add('xp-endpoint'))
  pins.classList.add('xp-preview')
  earth.actions.draw=model=>{
    previous(model)
    let path='',visible=false
    for(const point of track){
      const [x,y,z]=model.xy(point)
      if(z>0)path+=(visible?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)
      visible=z>0
    }
    paths.innerHTML=`<path d="${path}" fill="none" stroke="#031e2aa6" stroke-width="5"/><path d="${path}" fill="none" stroke="#bafee7" stroke-width="2" stroke-dasharray="6 6"/>`
    const near=([x,y])=>x<0||y<0||x>model.size||y>model.size
    const points=[model.xy(a),model.xy(b)]
    endpoints.forEach((el,i)=>{
      const [x,y,z]=points[i]
      el.hidden=z<=.01||near(points[i])
      if(el.hidden)return
      const left=x>model.size*.70||(x>model.size*.30&&x<points[1-i][0])
      el.classList.toggle('left',left)
      el.style.left=x+'px'
      el.style.top=y+'px'
    })
  }
  function restore(){
    if(abort.signal.aborted)return
    abort.abort()
    earth.actions.draw=previous
    pins.classList.remove('xp-preview')
    endpoints.forEach(el=>el.classList.remove('xp-endpoint'))
    paths.replaceChildren()
    previous(earth)
  }
  for(const [el,event] of [[earth.host,'pointerdown'],[earth.host,'wheel'],[earth.host,'keydown'],[$('#tools'),'click']]){
    el.addEventListener(event,e=>{if(!e.target.closest('.xp-endpoint'))restore()},{signal:abort.signal})
  }
  earth.fly(along(track,.5),1,850)
  return restore
}

// A third zoom step crosses into a survey map. Waiting for the camera
// to settle avoids starting a new view on every wheel or pinch event.
function surfaceGate({stage,earth,current,target,search,popup,go,share,here}){
  const pair=$('#pairing',stage),params=new URLSearchParams(location.search)
  const pose=params.get('pose')
  const active=!pair&&current&&['atlas','region','horizon'].includes(pose)
  const near=document.createElement('button')
  near.className='pill ground-link'
  near.innerHTML=icon('mountain-snow',18)+`<span>${t('Relief','Terrain','Relieve')}</span>`
  near.title=t('Du pays au panorama à 360°','From country to 360° panorama','Del país al panorama de 360°')
  near.setAttribute('aria-label',near.title)
  $('.mapbar',stage).append(near)
  if(!active&&pair)streetEntry($('.mapbar',stage),target||current,popup,go,true)
  const previous=earth.actions.draw
  let timer,close,stopped=false
  const destination=()=>{
    if(pair)return target
    const focus=here()||current
    if(focus&&distance(earth,focus)<90)return focus
    return byValue[earth.center()]
  }
  function enter(p){
    go('globe',p.id,false,{pose:p.parent?'region':'atlas'})
  }
  near.onclick=()=>{
    const p=destination()||here()||current
    if(p)enter(p)
    else search(enter)
  }
  earth.actions.draw=model=>{
    previous(model)
    clearTimeout(timer)
    if(active||pair||model.layer||model.time!==null||model.zoom<2.33||model.host.classList.contains('grabbing'))return
    const p=destination()
    if(p)timer=setTimeout(()=>{
      if(!$('dialog[open]')&&!document.body.classList.contains('departing'))enter(p)
    },280)
  }
  if(active){
    cancelAnimationFrame(earth.frame)
    const scene=document.createElement('section')
    scene.className='descent'
    scene.dataset.level=pose
    scene.innerHTML=`<div class="scope-loading">${icon('mountain-snow',28)} ${esc(current.name)}</div>`
    stage.append(scene)
    $('#system').inert=true
    import('./descent.js').then(async({descent})=>{
      if(stopped)return
      close=await descent({scene,current,search,popup,go,share,params})
      if(stopped)close?.()
    }).catch(()=>{
      if(stopped)return
      scene.innerHTML=`<div class="scope-loading stack"><p>${t('Relief indisponible sur cet appareil.','Terrain unavailable on this device.','Relieve no disponible en este dispositivo.')}</p>
        <button class="pill" data-nav="globe">${n.globe}</button><button class="cta" data-open="${current.id}">${esc(current.name)}</button></div>`
    })
  }
  return ()=>{
    stopped=true
    clearTimeout(timer)
    close?.()
    earth.actions.draw=previous
    if($('.descent',stage))$('#system').inert=false
  }
}

export function expedition({stage,earth,current,target,search,popup,go,share,repin,setLayer,metric,initialMode}){
  if(isReal(current?.id)&&!target&&new URLSearchParams(location.search).get('pose')==='reality'){
    return approach({stage,current,earth,go,reality:true})
  }
  if(canFly(current)&&!target&&new URLSearchParams(location.search).get('pose')==='flyin'){
    return approach({stage,current,earth,go})
  }
  const draw=earth.actions.draw
  earth.actions.draw=model=>{
    draw(model)
    earth.host.classList.toggle('xp-near',model.zoom>1.2)
  }
  let guide
  const exitSurface=surfaceGate({stage,earth,current,target,search,popup,go,share,here:()=>guide?.here()})
  const pair=$('#pairing',stage)
  const params=new URLSearchParams(location.search)
  const restore=()=>{
    exitSurface()
    earth.actions.draw=draw
    earth.host.classList.remove('xp-near')
  }
  if(!pair&&$('.descent',stage))return restore
  if(!pair&&params.get('pose')!=='mirrors'){
    guide=atlas({stage,earth,current,go,search,popup,repin,setLayer,metric,initialMode})
    return Object.assign(()=>{guide.close();restore()},{atlas:guide})
  }
  const pool=cities.filter(isMeasured)
  const origin=current?.parent?current:current?.children.find(p=>['paris','lisbon','tokyo'].includes(p.id))||current?.children.find(isMeasured)
  let a=pair?current:origin||db.paris
  let invert=!!pair&&params.get('band')==='mirror'
  let turn=0,unmount
  let month=/^(?:[0-9]|1[01])$/.test(params.get('m'))?Number(params.get('m')):new Date().getUTCMonth()
  let selected=params.has('m')
  const root=document.createElement('section')
  root.id='expedition'
  root.setAttribute('aria-label',pair?trace:title)
  stage.append(root)
  // On narrow screens the layer legend and the route share the same area.
  // Keep the layer active while returning to the route.
  const legend=$('#legend',stage),toggle=document.createElement('button')
  toggle.className='xp-legend-toggle text'
  const switchPane=show=>{
    legend.classList.toggle('xp-folded',show)
    toggle.innerHTML=show?icon('layers',15)+n.layers:icon('route',15)+(pair?trace:title)
  }
  toggle.onclick=()=>switchPane(!legend.classList.contains('xp-folded'))
  switchPane(false)
  const changes=new MutationObserver(()=>switchPane(false))
  changes.observe(legend,{childList:true})
  stage.append(toggle)
  const render=focus=>{
    const candidates=pair?[]:echoes(a,pool,invert)
    const result=candidates[turn],b=pair?target:result?.p
    const km=b?distance(a,b):0
    const graph=b&&isMeasured(a)&&isMeasured(b)
    const shift=invert?6:0
    const offset=temp((result?.sum||0)/120)
    const routeParams=(to,auto=false)=>({to,...(selected?{m:month}:{}),...(invert?{band:'mirror'}:{}),...(auto?{pose:'flight'}:{})})
    const dest=p=>go('globe',a.id,false,routeParams(p.id,true))
    const metric=invert?t('Six mois de décalage','Six months apart','Seis meses de diferencia'):t('Mêmes mois','Same months','Mismos meses')
    const where=b?.parent?parent(b).name:''
    root.classList.toggle('is-route',!!pair)
    unmount?.()
    root.innerHTML=`${b?photo(b,'xp-backdrop'):''}
      <div class="xp-heading">
        <div class="spread">
          <button data-xp="details" class="xp-title">${pair?icon('route',17):icon('sunrise',17)}${pair?trace:title}${icon('info',15)}</button>
          <div class="xp-switches">
            ${pair?control('reverse','arrow-left-right',t('Inverser le trajet','Reverse route','Invertir la ruta'))+control('change','pencil',arrival)+control('share','share-2',n.link):
              control('prev','chevron-left',t('Ville précédente','Previous city','Ciudad anterior'))+control('next','chevron-right',t('Ville suivante','Next city','Ciudad siguiente'))}
          </div>
        </div>
        <div class="xp-meta">
          <button data-xp="base" title="${departure}" aria-label="${departure} · ${esc(a.name)}">
            ${t('Depuis','From','Desde')} <b>${esc(a.name)}</b> ${icon('chevron-down',16)}
          </button>
          ${b?`<span>${icon('move-right',16)} ${fmt(km)} km</span>`:''}
        </div>
        <div aria-live="polite" aria-atomic="true">
          ${b?`<h1><button data-open="${b.id}" style="--letters:${Math.max(9,...b.name.split(/[\s-]/).map(s=>s.length))}">${esc(b.name)}${icon('arrow-up-right',24)}</button></h1>
          <div class="xp-subtitle">${where?`<span>${esc(where)}</span>`:''}
            ${result?`<button data-xp="details">${t('Écart moyen','Mean gap','Diferencia media')} ${offset} ${icon('chart-column-big',15)}</button>`:''}
          </div>`:`<p>${t('Pas de correspondance disponible. Choisis une autre ville de départ.','No match available. Pick another departure city.','Sin coincidencias. Elige otra ciudad de salida.')}</p>`}
        </div>
      </div>
      ${graph?`<div class="xp-plot">
        <button data-xp="details" class="spread xp-source"><span>${metric}</span> NOAA · 1991–2020</button>
        <div class="xp-chart"></div></div>`:''}
      ${pair?`<div class="xp-flight">
        <button class="round"></button>
        <label><span>0 / ${fmt(km)} km</span><input type="range" min="0" max="1000" value="0" aria-label="${route(a,b)}"></label>
        ${control('reset','earth',n.globe)}
      </div>`:''}
      <div class="xp-actions">
        ${pair?`<button class="cta" ${b.parent?`data-live="${b.id}" data-origin="${a.parent?a.id:''}"`:`data-open="${b.id}"`}>${b.parent?n.live:n.open}${icon('arrow-right',18)}</button>`:`
          ${b?`<button class="cta" data-xp="start">${icon('plane-takeoff',18)}${fly}</button>`:''}
          <button class="chip" data-xp="invert" aria-pressed="${invert}">${icon('repeat-2',16)}${t('Saisons inversées','Flip seasons','Invertir estaciones')}</button>`}
      </div>`
    if(!b){
      $('.xp-switches',root).hidden=true
      $('.xp-actions',root).hidden=true
    }
    if(graph){
      const live=$('[data-live]',root)
      function sync(i){
        selected=true
        month=i
        if(live)live.dataset.seasonMonth=String((month+shift)%12+1)
      }
      chart($('.xp-chart',root),a,b,shift,month,sync)
      if(selected)sync(month)
    }
    if(!pair&&focus&&b)unmount=preview(earth,a,b)
    if(pair){
      pair.className='chip'
      pair.innerHTML=icon('clock-3',16)+t('Heures communes','Shared hours','Horas comunes')
      if(!a.parent||!b.parent){
        pair.innerHTML=icon('scale',16)+n.compare
        pair.onclick=()=>go('compare',a.id,false,{to:b.id})
      }
      $('.xp-actions',root).append(pair)
      unmount=mountFlight({root,earth,a,b,track:arc(a,b),autoplay:params.get('pose')==='flight'})
    }
    const details=()=>{
      popup(pair?trace:title,`<div class="stack">
        ${b?`<h3>${route(a,b)} · ${fmt(km)} km</h3>`:''}
        ${graph?`
          <div class="xp-detail"></div>
          <p>${invert?
           t('On décale les mois d’une demi-année pour rapprocher les saisons des deux hémisphères. Janvier est comparé à juillet.','Months are offset by half a year to align seasons across hemispheres. January is compared with July.','Los meses se desplazan medio año para alinear las estaciones de ambos hemisferios. Se compara enero con julio.'):
           t('Chaque mois est comparé au même mois de l’autre ville.','Each month is compared with the same month in the other city.','Cada mes se compara con el mismo mes en la otra ciudad.')}</p>
          ${result?`<p>${t(`${turn+1} sur ${candidates.length} villes dans un autre pays à au moins 3 000 km, dans l’hémisphère ${invert?'opposé':'de départ'}. Tri par moyenne des 12 écarts absolus de température, puis par distance décroissante. Ici, l’écart moyen est de ${offset}.`,`${turn+1} of ${candidates.length} cities in a different country at least 3,000 km away, in the ${invert?'opposite':'same'} hemisphere. Ranked by the mean absolute difference over 12 months, then by greatest distance. The mean gap here is ${offset}.`,`${turn+1} de ${candidates.length} ciudades de otro país a 3000 km o más, en el hemisferio ${invert?'opuesto':'de origen'}. Se ordenan por la media de las 12 diferencias absolutas de temperatura y luego por distancia decreciente. La diferencia media aquí es de ${offset}.`)}</p>`:''}
          <p>${t('Températures moyennes, nuits comprises. Ni les pluies ni les extrêmes ne sont comparés.','Monthly mean temperatures including nights. Rainfall and extremes are not compared.','Temperaturas medias, incluidas las noches. No se comparan las lluvias ni los extremos.')}</p>
          <div>${[a,b].map(p=>`<small>${esc(p.name)} · ${esc(climate(p).name)} (${esc(climate(p).station)}) · ${numeric(climate(p).distance)} km</small>`).join('<br>')}</div>
          ${citation('climate')}`:`<p>${t('Comparaison indisponible faute de relevés mensuels compatibles.','No compatible monthly readings for a comparison.','Faltan registros mensuales compatibles para comparar.')}</p>`}
        <small>${distanceNote}</small>
        ${b?`<button class="cta" data-open="${b.id}">${n.open} · ${esc(b.name)}${icon('arrow-right',18)}</button>`:''}
      </div>`)
      if(graph)chart($('.xp-detail'),a,b,shift,month,i=>{
        const slider=$('.xp-chart input',root)
        slider.value=i
        slider.oninput()
      })
    }
    root.onclick=e=>{
      const key=e.target.closest('[data-xp]')?.dataset.xp
      if(!key)return
      if(key==='details')details()
      if(key==='base')search(p=>{
        if(pair)go('globe',p.id,false,{to:b.id})
        else{a=p;turn=0;render('base')}
      },{title:departure,pool:pair?cities.filter(p=>p!==b):pool})
      if(key==='change')search(p=>go('globe',a.id,false,{to:p.id}),{title:arrival,pool:cities.filter(p=>p!==a)})
      if(key==='reverse')go('globe',b.id,false,{...routeParams(a.id),...(selected?{m:(month+shift)%12}:{})})
      if(key==='share'){
        const url=new URL(location.pathname,location.origin)
        url.search=new URLSearchParams({lang,view:'globe',id:a.id,...routeParams(b.id)})
        share(url.href)
      }
      if(key==='reset')go('globe',a.id,false,{pose:'mirrors'})
      if(key==='start')dest(b)
      if(key==='invert'){invert=!invert;turn=0;render(key)}
      if((key==='prev'||key==='next')&&candidates.length){
        turn=(turn+(key==='next'?1:-1)+candidates.length)%candidates.length
        render(key)
      }
    }
    if(focus)$(`[data-xp="${focus}"]`,root)?.focus({preventScroll:true})
  }
  render()
  return ()=>{
    unmount?.()
    restore()
    changes.disconnect()
    toggle.remove()
    root.remove()
  }
}
