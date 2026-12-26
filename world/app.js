import {hasArrival} from './lib/arrival-edition.js'
import {screenings,filmLink,series} from './lib/voyage-status.js'
import {frames,photoJournal} from './lib/reality-journal.js'
import {intention} from './lib/direction.js'
import {reperage,visits} from './lib/reperage.js'
import {feed} from './lib/feed.js'
import {hasScene,hasLand} from './lib/scenes.js'
import {studies,studioURL} from './lib/cinema-catalog.js'
import {photoFlights} from './lib/street-entry.js'
import {realCities,tracks,realityURL} from './lib/reality-cities.js'
import {souvenir} from './lib/kyoto-names.js'
import {sets,walkable,hasStreet} from './lib/street-places.js'
import {withDay} from './lib/crossings.js'
import {dress} from './lib/light.js'
import {quiet} from './lib/wind.js'
import {hasLiving,scripts as livingCities} from './lib/living-cities.js'
import {leave} from './lib/landing.js'
import {prepare,latest,climate,signal,mapped,label as measure,ref} from './lib/facts.js'
import {todayLink} from './lib/kyoto-thread.js'
import { $, $$, storiesTitle, names as n, t, lang, icon, esc, button, row, tile, mark, parent, number, byValue, db, places, countries, cities, saved, store, normalize, seed, dayKey, load, fmt, usd, clock } from './lib/catalog.js'
import { Planet, arc, distance, reduce } from './lib/planet.js'
import { fetchJSON, source, photo } from './lib/catalog.js'

const stage=$('#stage'), modal=$('#modal'), head=$('#head'), hint=$('#hint')
let flight=[],target,loading
const initial={lat:22,lon:28}
let view='',current,onPick,noticeTimer,filter='',solar=0
let pins=[],hovered=0
const earth=new Planet($('#planet'),{
  draw:drawLabels,full:()=>view==='globe',
  hover(hit,e){
    const p=byValue[hit?.value]
    hint.hidden=!p||view==='game'||!!e.target.closest('button')
    if(hint.hidden)return
    hint.textContent=p.name+(filter?' · '+measure(filter,latest(p,filter)):'')
    hint.style.left=Math.min(e.clientX+16,innerWidth-hint.offsetWidth-12)+'px'
    hint.style.top=Math.min(e.clientY+18,innerHeight-65)+'px'
  },
  select(hit){
    hint.hidden=true
    const p=byValue[hit.value]
    if(view==='game')return play?.guess(hit)
    if(p)go('place',p.id)
    else if(hit.value)notify(t('Ce territoire n’a pas encore de guide.','No guide for this area yet.','Esta zona aún no tiene guía.'))
    else earth.fly(hit,earth.zoom,600)
  }
})
function notify(text){
  const el=$('#toast')
  el.textContent=text;el.classList.add('visible')
  clearTimeout(noticeTimer)
  noticeTimer=setTimeout(()=>el.classList.remove('visible'),2800)
}
function popup(title,html){
  modal.innerHTML=`<div class="spread"><h2 id="modal-title">${esc(title)}</h2>${button('close','x',n.close)}</div>${html}`
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
modal.addEventListener('click',e=>{
  if(e.target!==modal)return
  const b=modal.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()
})
function walkResult({id,kept,stop}){
  const r=tracks[id]
  const detail=r.forks.length?t('Avec embranchement','Branching route','Con bifurcación'):r.loop?t('Boucle','Loop','Circuito'):t('Parcours linéaire','Linear route','Ruta lineal')
  return `<article class="result-walk">
    <a class="result" href="${esc(realityURL(r.city,lang,id)+(stop?'&at='+stop.at:''))}" data-walk="${esc(id)}">
      <img alt="" loading="lazy" src="media/reality/${esc(id)}/cover.webp?v=${esc(r.cover)}" width="92" height="62">
      <span><b>${esc(r[lang])}</b>${esc(stop?.name||r.area)}<small>${kept?icon('bookmark-check',14)+t('Dans mon carnet','In my journal','En mi cuaderno')+' · ':''}${detail} · ${r.count} ${t('vues','views','vistas')}</small></span>${icon('arrow-up-right',18)}
    </a>
    <div><a target="_blank" rel="noopener noreferrer" href="${esc(r.source)}">© ${esc(r.credit)} · ${t('recadrage','crop','recorte')}</a> · <a target="_blank" rel="noopener noreferrer" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></div>
  </article>`
}
function search(callback,options={}){
  const pool=options.pool||places
  const showPhotos=!callback&&!options.pool&&view==='home'
  const kept=new Set(showPhotos?frames().map(f=>f.track):[])
  const walks=showPhotos?Object.entries(tracks).map(([id,r])=>({
    id,kept:kept.has(id),search:normalize([r[lang],r.city,r.fr,r.en,r.es,r.area,r.country,db[r.country]?.name].join(' '))
  })):[]
  const streetKey=s=>normalize(s).replace(/[’'–-]/g,' ').replace(/\s+/g,' ').trim()
  const streets=walks.map(w=>{
    const route=tracks[w.id]
    const stops=[...Object.entries(route.landmarks||{}),...(route.roads||[]).map(([name,spans])=>[spans[0][0],name])]
    return {...w,stops:stops.map(([at,name])=>({at,name,term:streetKey(name)}))}
  })
  const filters=[['',n.all,places.length],['country',n.country,countries.length],['city',n.cities,cities.length]]
  if(walks.length)filters.push(['photos','Reality 360°',walks.length])
  let type=options.photos&&walks.length?'photos':''
  onPick=callback||null
  popup(options.title||n.trip,`<div class="stack"><input type="search" id="search" placeholder="${n.find}" aria-label="${n.find}" autocomplete="off">${options.pool?'':`<div class="wrap">${filters.map(([k,v,count])=>`<button class="chip" data-type="${k}" aria-pressed="${k===type}">${v} · ${count}</button>`).join('')}</div>`}</div><div id="results"></div>`)
  const input=$('#search')
  const update=()=>{
    const str=normalize(input.value)
    const photos=type==='photos'
    input.placeholder=photos?t('Ville, pays ou quartier','City, country or district','Ciudad, país o barrio'):n.find
    input.setAttribute('aria-label',input.placeholder)
    const result=photos?walks.filter(r=>r.search.includes(str)):pool.filter(p=>(!type||Boolean(p.parent)===(type==='city'))&&p.search.includes(str))
    if(str)result.sort((a,b)=>a.search.indexOf(str)-b.search.indexOf(str))
    else if(photos)result.sort((a,b)=>Number(b.kept)-Number(a.kept))
    else if(!options.pool)result.sort((a,b)=>Number(saved.has(b.id))-Number(saved.has(a.id)))
    const list=$('#results')
    list.replaceChildren()
    list.scrollTop=0
    const term=streetKey(str)
    if((!type||photos)&&term.length>=3){
      for(const walk of streets){
        if(walk.search.includes(str))continue
        const stop=walk.stops.find(s=>s.term.includes(term))
        if(stop)list.insertAdjacentHTML('beforeend',walkResult({...walk,stop}))
      }
    }
    if(!result.length&&list.children.length)return
    if(!result.length){
      list.innerHTML=`<p class="empty" role="status">${t('Aucun lieu trouvé.','No matches.','Sin resultados.')}</p>`
      return
    }
    let start=0
    function page(){
      const end=Math.min(start+18,result.length)
      list.insertAdjacentHTML('beforeend',result.slice(start,end).map(photos?walkResult:row).join(''))
      if(end<result.length){
        list.insertAdjacentHTML('beforeend',`<button class="result more-results">${icon('plus',18)}${t('Voir la suite','Show more','Ver más')} · ${end} / ${result.length}</button>`)
        list.lastElementChild.onclick=e=>{
          e.currentTarget.remove()
          page()
          $$('.result',list)[end].focus()
        }
      }
      start=end
    }
    page()
  }
  $$('[data-type]',modal).forEach(b=>b.onclick=()=>{
    type=b.dataset.type
    $$('[data-type]',modal).forEach(x=>x.ariaPressed=String(x===b))
    update()
  })
  input.oninput=update
  input.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();modal.close();return}
    if(e.key==='Enter'||e.key==='ArrowDown'){
      e.preventDefault()
      const first=$('#results .result')
      if(e.key==='Enter')first?.click();else first?.focus()
    }
  }
  $('#results').onkeydown=e=>{
    if(!['ArrowDown','ArrowUp'].includes(e.key))return
    const entries=$$('#results .result'),i=entries.indexOf(e.target)
    if(i<0)return
    e.preventDefault()
    if(e.key==='ArrowDown')entries[i+1]?.focus()
    else (entries[i-1]||input).focus()
  }
  input.value=options.term||''
  update();input.focus()
}
const more=t('Plus','More','Más')
const imagine=t('Une journée ailleurs','A day elsewhere','Un día en otro lugar')
let endDay
function loadDay(){
  const pending=document.createElement('span')
  pending.className='loading';pending.textContent='WiggLife'
  stage.replaceChildren(pending)
  let style=$('#day-style')
  if(!style){
    style=document.createElement('link')
    style.id='day-style';style.rel='stylesheet';style.href='./day.css'
    document.head.append(style)
  }
  arrival=import('./lib/day.js').then(({dayView})=>{
    if(pending.isConnected)endDay=dayView({stage,current,search,go,popup,share})
  }).catch(err=>{
    console.error(err)
    if(view==='day')stage.innerHTML=`<a href="" id="debug">${t('Réessayer','Retry','Reintentar')}</a>`
  })
}
function menu(){
  const pages=[
    [t('Trouver','Find','Encontrar'),[
      ['match','sparkles','WiggMatch',t('Décrire ma vie, trouver ma ville','Describe my life, find my city','Describir mi vida, encontrar mi ciudad')],
      ['globe','earth',n.globe,t('Explorer sans plan','Explore without a plan','Explorar sin plan')],
      ['compare','scale',t('Comparer','Compare','Comparar'),t('Deux ou trois villes, mon budget','Two or three cities, my budget','Dos o tres ciudades, mi presupuesto')]
    ]],
    [t('Ressentir','Experience','Sentir'),[
      ['living','sunrise',t('Un mardi ailleurs','A Tuesday elsewhere','Un martes en otro lugar'),t('Vivre une journée et faire ses choix','Live a day, make the choices','Vivir un día y decidir')],
      ['morning','coffee',t('Un matin à Kyoto','A morning in Kyoto','Una mañana en Kioto'),t('Un café, un voisin, une rue','A coffee, a neighbour, a street','Un café, un vecino, una calle')],
      ['cinema','images',t('Marcher dans les rues','Walk the streets','Pasear por las calles'),t('Kyoto et Rio, en 3D ou à 360°','Kyoto and Rio, in 3D or 360°','Kioto y Río, en 3D o 360°')],
      ['stories','book-open',storiesTitle,t('Les villes par le récit','Cities through stories','Ciudades y relatos')],
      ['game','gamepad-2',t('Jouer','Play','Jugar'),n.day]
    ]],
    [t('Avancer','Move forward','Avanzar'),[
      ['reperage','map-pinned',t('Mon repérage','My scouting trip','Mi visita'),t('Tester une ville en trois étapes','Try a city in three steps','Probar una ciudad en tres pasos')],
      ['community','messages-square',t('Demander à quelqu’un sur place','Ask someone who lives there','Preguntar a alguien de allí'),t('Une question pour la ville','A question for the city','Una pregunta para la ciudad')],
      ['saved','bookmark',t('Mon monde','My world','Mi mundo'),t('Mes villes et mes notes','My cities and notes','Mis ciudades y notas')]
    ]]
  ]
  popup('WiggMap',`<div class="page-menu departure-menu">${pages.map(([section,items])=>`
      <section><h3>${section}</h3>
      ${items.map(([key,glyph,label,sub])=>`<button data-nav="${key}">${icon(glyph,21)}<span>${label}<small>${sub}</small></span></button>`).join('')}</section>`).join('')}</div>
    <div class="menu-footer"><button class="text" data-action="about">${icon('info',16)}${n.source}</button>
    <a class="text" href="/${lang}/privacy.html">${t('Confidentialité','Privacy','Privacidad')} ↗</a></div>`)
}
function heading(){
  const sections={home:t('Villes','Cities','Ciudades'),globe:t('Globe','Globe','Globo'),match:t('Trouver','Find','Encontrar'),connect:t('Échanger','Connect','Conectar')}
  const myWorld=t('Mon monde','My world','Mi mundo')
  head.innerHTML=`<button class="brand" data-nav="home"><img src="media/brand.svg" alt="">WiggMap</button>
    <nav aria-label="WiggMap">${[['home','images'],['globe','earth'],['match','sparkles'],['connect','users-round']].map(([key,glyph])=>{
      const active=key===view||key==='connect'&&view==='community'||key==='home'&&view==='place'
      return `<button data-nav="${key==='connect'?'community':key}" ${active?'class="active" aria-current="page"':''}>${icon(glyph,19)}${sections[key]}</button>`
    }).join('')}<button data-action="menu" aria-haspopup="dialog" class="${['day','reader','stories','reperage','game','compare'].includes(view)?'active':''}">${icon('layout-grid',19)}<span>${more}</span></button></nav>
    <div class="flex">${button('find','search',n.search,'round')}<button data-action="lang" class="lang" aria-label="Language">${icon('globe',18)}${lang.toUpperCase()}${icon('chevron-down',14)}</button>
    <button class="pill" id="journal" data-nav="saved" aria-label="${myWorld}">${icon('bookmark',18)}<span>${myWorld}</span>${saved.size||frames().length||visits().length?'<i></i>':''}</button></div>`
}
window.addEventListener('wigg-visits',heading)
let matchText=''
function home(){
  endVista=feed({stage,go,notify})
}
function setPins(){
  const known=['lisbon','istanbul','dubai','kenya','thailand','iceland','rio-de-janeiro','new-york','tokyo','sydney','vancouver','bali','cancun','peru','south-africa','paris','kyoto','montreal','portugal','mexico-city','barcelona','indonesia','buenos-aires']
  const ids=flight.length?[current.id,target.id]:view==='game'?[]:view==='place'?[current.id,...parent(current).children.map(p=>p.id)]:[...known,...(view==='globe'?cities.map(p=>p.id):[])]
  pins=[...new Set(ids)].map(id=>db[id]).filter(Boolean)
  $('#pins').innerHTML=pins.map(p=>`<button data-open="${p.id}" class="${current===p?'selected':''}">${esc(p.name)}</button>`).join('')
  drawLabels(earth)
}
// City labels use callout lines when several guides occupy the same pixel
// cluster (Lisbon and Porto, for example). Anchors never move off their cities.
function clusters(model){
  const size=model.size,nodes=$('#pins').children,lines=[]
  const busy=[]
  for(let i=0;i<pins.length;i++){
    const [x,y,z]=model.xy(pins[i]),node=nodes[i]
    node.hidden=z<.15||x<0||y<0||x>size||y>size
    if(node.hidden)continue
    const width=Math.max(68,pins[i].name.length*7+27)
    const minY=innerWidth<=900?size*.22:Math.max(28,(size-innerHeight+145)/2)
    let slot=null
    for(const dy of [0,-43,43,-86,86,-129,129]){
      for(const left of [x<size/2,x>=size/2]){
        const end=x+(left?-1:1)*(dy?43:18),cx=end+(left?-width/2:width/2),cy=y+dy
        if(cy<minY||cy>size-minY||cx-width/2<1||cx+width/2>size-5)continue
        if(busy.some(b=>Math.abs(b.x-cx)<(b.w+width)/2+18&&Math.abs(b.y-cy)<40))continue
        slot={x:cx,y:cy,w:width,end,left}
        break
      }
      if(slot)break
    }
    if(!slot){node.hidden=true;continue}
    busy.push(slot)
    node.classList.toggle('left',slot.left)
    node.style.left=(slot.end+(slot.left?16:-16))+'px';node.style.top=slot.y+'px'
    const color=i===0?'#99ffdb':'#fff'
    lines.push(`<path d="M${x},${y} L${slot.end},${slot.y}" stroke="${color}" stroke-width="1.25"/><circle cx="${x}" cy="${y}" r="${i===0?5:3}" fill="${color}" stroke="#052336"/>`)
  }
  $('#paths').innerHTML=lines.join('')
}
function drawLabels(model){
  if(view==='voyage'||document.body.classList.contains('arriving'))return
  if(view==='home')return
  if(view==='place'&&pins.length)return clusters(model)
  const seen=[],nodes=$('#pins').children
  const size=model.size
  for(let i=0;i<pins.length;i++){
    const [x,y,z]=model.xy(pins[i]),node=nodes[i]
    const left=x>size-90||(x<size*.48&&x>94)
    const cx=x+(left?-55:55)
    const hidden=((!flight.length&&(cx<38||cx>size-38))||z<(flight.length?.02:.30))||x<0||y<0||x>size||y>size||seen.length>=(view==='home'?4:12)||
      seen.some(([u,v])=>Math.abs(u-cx)<126&&Math.abs(v-y)<(size<540?40:48))
    node.hidden=hidden
    if(hidden)continue
    node.classList.toggle('left',left)
    node.style.left=x+'px';node.style.top=y+'px'
    seen.push([cx,y])
  }
  if(flight.length){
    let d='',visible=false
    for(const point of flight){
      const [x,y,z]=model.xy(point)
      if(z>0)d+=(visible?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)
      visible=z>0
    }
    $('#paths').innerHTML='<path d="'+d+'" stroke="#06182070" fill="none" stroke-width="4"/><path d="'+d+'" class="journey-line" fill="none" stroke="#a8ffe1" stroke-width="2" stroke-dasharray="6 6"/>'
  }
  if(view==='globe'&&!flight.length){
    const focus=$('#approach'),place=model.zoom>1.55&&byValue[model.center()]
    if(focus){
      focus.hidden=!place
      if(place&&focus.dataset.open!==place.id){
        focus.dataset.open=place.id
        focus.textContent=t('Explorer','Explore','Explorar')+' · '+place.name+' ↗'
      }
    }
  }
  if(view==='game')play?.drawGuesses()
  if($('#coords'))$('#coords').textContent=coord(model.lat,model.lon)
}
const coord=(lat,lon)=>Math.abs(lat).toFixed(1)+'° '+(lat>=0?'N':'S')+'   '+Math.abs(lon).toFixed(1)+'° '+(lon>=0?'E':t('O','W','O'))
function tools(){
  const full=view==='globe'||view==='game'
  $('#tools').innerHTML=(full?button('plus','plus','Zoom +')+button('minus','minus','Zoom −'):button('expand','maximize',n.globe))+
    (!full?button('layers','layers',n.layers,'round'+(filter||earth.time!==null?' on':'')):'')+
    button('reset','rotate-ccw',t('Recentrer','Recenter','Centrar'))
}
function language(){
  popup('Language · Langue · Idioma',['fr','en','es'].map((l,i)=>`<button class="result" lang="${l}" data-lang="${l}">${['Français','English','Español'][i]}${l===lang?icon('check'):''}</button>`).join(''))
}
function share(text=location.href){
  navigator.clipboard?.writeText(text).then(()=>notify(t('Lien copié','Link copied','Enlace copiado'))).catch(()=>manual(text))??manual(text)
}
function manual(text){
  popup(n.link,`<input readonly value="${esc(text)}" aria-label="${n.link}">`)
  $('input',modal).select()
}
let take=0,cut,flightTimer
function interrupt(){
  ++take
  clearTimeout(flightTimer)
  cut?.skipTransition()
  cut=null
  delete document.documentElement.dataset.cut
  document.body.classList.remove('departing')
}
function go(mode,id='',replace=false,params={},instant=false){
  interrupt()
  const frame=take
  const url=new URL(location.href)
  url.hash=''
  for(const key of ['to','challenge','resume','topic','story','temp','m','band','pace','start','limit','month','date','at','trip','edition','pose','walk','scene','stand','light','doc','mode','look','engine','via','full'])url.searchParams.delete(key)
  for(const [key,value] of Object.entries(params))url.searchParams.set(key,value)
  if(mode==='home')url.searchParams.delete('view')
  else url.searchParams.set('view',mode)
  if(id)url.searchParams.set('id',id)
  else url.searchParams.delete('id')
  const commit=()=>{
    if(frame!==take)return
    history[replace?'replaceState':'pushState']({within:true},'',url)
    render()
  }
  const landing=mode==='place'&&db[id]
  if(instant||reduce.matches||quiet()||document.hidden||url.searchParams.has('lite')||navigator.connection?.saveData){
    commit();return
  }
  const fromSpace=landing&&view==='globe'&&earth.renderer&&$('#planet').getBoundingClientRect().bottom>innerHeight*.28
  const root=document.documentElement
  const roll=()=>{
    if(frame!==take)return
    document.body.classList.remove('departing')
    if(!document.startViewTransition){
      commit()
      stage.animate?.([{opacity:.5,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:280})
      return
    }
    root.dataset.cut=landing&&hasScene(id)&&!Object.keys(params).length&&!fromSpace?'enter':view==='place'&&mode==='home'?'enter':fromSpace?'orbit':view==='place'&&landing?'horizon':landing?'iris':mode==='home'?'lift':'page'
    cut=document.startViewTransition(async()=>{
      if(frame!==take)return
      commit()
      const picture=$('.view-landscape, .portrait-inset img, .cy-picture img, .fc.here img')
      const ready=picture?.decode().catch(()=>{})||arrival
      if(ready)await Promise.race([ready,new Promise(r=>setTimeout(r,340))])
    })
    cut.ready.catch(()=>{})
    cut.finished.then(()=>{
      if(frame===take){delete root.dataset.cut;cut=null}
    }).catch(err=>console.error(err))
  }
  modal.close()
  if(fromSpace&&hasArrival(id)&&!Object.keys(params).length){
    // Retain the current viewpoint. The arrival moves the atlas exactly once.
    commit()
  }else if(fromSpace){
    // Let the globe turn during image loading. No extra interstitial screen.
    const picture=new Image()
    picture.src=db[id].photo
    document.body.classList.add('departing')
    earth.fly(db[id],1.68,410)
    flightTimer=setTimeout(roll,380)
  }else roll()
}
let endVista,endExpedition,arrival
// Heavy rooms load when a visitor heads for them, or quietly once the first
// page has settled. The home page then starts with a third of the code.
let play,library
const rooms={
  city:()=>import('./lib/city.js'),country:()=>import('./lib/country.js'),dossier:()=>import('./lib/dossier.js'),
  projects:()=>import('./lib/projects.js'),casebook:()=>import('./lib/casebook.js'),
  match:()=>import('./lib/compass.js'),compare:()=>import('./lib/life.js'),
  game:()=>import('./lib/game.js').then(m=>play=m),globe:()=>import('./lib/expedition.js'),
  reader:()=>import('./lib/reader.js').then(m=>library=m)
}
function enter(needs,run){
  const pending=document.createElement('span')
  pending.className='loading';pending.textContent='WiggMap'
  stage.replaceChildren(pending)
  arrival=Promise.all(needs.map(k=>rooms[k]())).then(modules=>{if(pending.isConnected)return run(...modules)}).catch(err=>{
    console.error(err)
    if(pending.isConnected)pending.innerHTML=`<a href="">${t('Réessayer','Retry','Reintentar')}</a>`
  })
}
function warm(){
  if(navigator.connection?.saveData||new URLSearchParams(location.search).has('lite'))return
  const next=['city','country','dossier','match','globe','compare','reader','game']
  const step=()=>{const k=next.shift();if(k)rooms[k]().catch(()=>{}).then(()=>setTimeout(step,400))}
  setTimeout(()=>(window.requestIdleCallback||setTimeout)(step),view==='home'?900:3500)
}
// No account code or account requests until the visitor chooses a social
// surface. Guard against a slow download completing after another navigation.
const additional={
  community:()=>import('./lib/community.js'),
  connect:()=>import('./lib/connect.js')
}
function openAdditional(key){
  const pending=document.createElement('span')
  pending.className='loading'
  pending.textContent='Connect'
  stage.replaceChildren(pending)
  arrival=additional[key]().then(module=>{
    if(pending.isConnected)return module[key]({stage,current,search,notify,popup,go,share})
  }).catch(err=>{
    if(!pending.isConnected)return
    console.error(err)
    pending.innerHTML=`<a href="">${t('Réessayer','Retry','Reintentar')}</a>`
  })
}
// Retired views keep working: every old link lands on the page that now
// answers the same question. Nothing here needs an entry in browser history.
function settle(){
  const url=new URL(location.href),q=url.searchParams
  const view=q.get('view'),p=db[q.get('id')]
  const move=(next,drop=[],scene)=>{
    q.set('view',next)
    for(const key of drop)q.delete(key)
    if(scene)q.set('scene',scene)
    history.replaceState(history.state,'',url)
  }
  if(view==='relief')move(p?'place':'globe',['pose','trip','scene'])
  else if(view==='seasons')move(p?'place':'match',['m','band','start','limit','month',...(p?['temp']:[])])
  else if(view==='crossings')move('globe',['trip','edition','id'])
  else if(view==='parallel')move('compare')
  else if(view==='work')move(p?'place':'match')
  else if(view==='archive')move('stories')
  else if(view==='place'&&q.get('scene')==='trial'&&p){
    if(hasLiving(p.id))move('place',['date'],'living')
    else if(p.id==='kyoto')move('place',['date'],'today')
    else if(p.zone)move('day',['scene'])
    else move('place',['scene','date'])
  }
}
// A city opens on its scene. The full record keeps its own address, and any
// older link that asks for a tool, a date or a view still lands on it.
const simple=url=>(hasScene(url.searchParams.get('id'))||hasLand(url.searchParams.get('id')))&&!['full','scene','at','date','trip','edition','pose','walk','stand','topic','to','temp','month'].some(k=>url.searchParams.has(k))
function render(){
  const ask=new URLSearchParams(location.search)
  if(!complete&&(ask.get('view')||'home')!=='home'){
    if(view!=='home')stage.innerHTML='<span class="loading">WiggMap</span>'
    arrival=rest().then(render)
    return
  }
  settle()
  const arriving=new URLSearchParams(location.search)
  let origin
  const toCity=arriving.get('view')==='place'&&hasArrival(arriving.get('id'))
  const fromGuide=toCity&&(view==='home'||view==='globe'||view==='place'&&current?.id==='japan')
  const autoArrival=toCity&&!quiet()&&(!view||fromGuide)&&!document.activeElement?.closest('.ct-budget')
  if(view==='globe'&&earth.renderer&&(toCity||arriving.get('view')==='voyage'&&arriving.get('via')==='globe')){
    const {x,y,width,height}=earth.host.getBoundingClientRect()
    if(width>0)origin={lat:earth.lat,lon:earth.lon,zoom:earth.zoom,
      x:(x+width/2)/innerWidth,y:(y+height/2)/innerHeight,diameter:width/Math.min(innerWidth,innerHeight)}
  }
  leave();library?.closeReader()
  endVista?.();endVista=null
  endExpedition?.();endExpedition=null
  arrival=null
  if(stage.contains($('#system')))stage.before($('#system'))
  endDay?.();endDay=null
  clearTimeout(noticeTimer)
  $('#toast').classList.remove('visible')
  $('#toast').textContent=''
  const url=new URL(location.href)
  const next=url.searchParams.get('view')
  view=['voyage','reperage','day','community','reader','stories','match','compare','game','saved','place','globe','connect'].includes(next)?next:'home'
  current=db[url.searchParams.get('id')]
  if(view==='voyage'){
    if(!screenings.length)view='home'
    else if(!screenings.includes(current?.id))current=db[screenings[0]]
  }
  target=db[url.searchParams.get('to')]
  if(view==='reader')current=db[url.searchParams.get('story')]
  flight=view==='globe'&&current&&target&&current!==target?arc(current,target):[]
  cancelAnimationFrame(earth.frame)
  $('#planet').ariaLabel=n.globe+' · '+t('Flèches pour tourner, entrée pour sélectionner','Arrows to rotate, enter to select','Flechas para girar, intro para elegir')
  if(view==='place'&&!current||view==='reperage'&&!current?.parent)view='home'
  document.body.dataset.view=view
  dress(current)
  document.title=({reperage:t('Mon repérage','My scouting trip','Mi visita')+' · '+current?.name,community:'Connect',match:'WiggMatch',stories:storiesTitle,place:current?.name}[view]||n[view]||n.home)+' · WiggMap'
  modal.close();hint.hidden=true
  onPick=null
  window.scrollTo(0,0)
  stage.focus({preventScroll:true})
  heading()
  if(toCity){pins=[];$('#pins').replaceChildren()}
  $('#paths').replaceChildren()
  $('#tools').replaceChildren()
  earth.highlight=hovered=0
  if(view!=='globe'){earth.borders=false;earth.layer=false;earth.time=null;filter=''}
  const ground=view==='globe'&&current&&!target&&['atlas','region','horizon'].includes(url.searchParams.get('pose'))
  if(!ground&&(['globe','voyage'].includes(view)))loadPlanet()
  if(view==='voyage'){
    pins=[];$('#pins').replaceChildren()
    const mount=document.createElement('section')
    mount.id='voyage'
    mount.innerHTML='<span class="loading">'+series+'</span>'
    stage.replaceChildren(mount)
    document.title=series+' · '+current.name+' · WiggMap'
    arrival=import('./lib/voyage.js').then(({voyage})=>{
      if(mount.isConnected)endVista=voyage({mount,earth,p:current,popup,go,notify,origin,via:arriving.get('via'),quiet:quiet()})
    })
  }
  if(view==='day')loadDay()
  if(view==='home')home()
  if(view==='reperage')endVista=reperage({stage,p:current,go,notify,search})
  if(view==='reader'||view==='stories'){const list=view==='stories';enter(['reader'],m=>m.readView({stage,go,popup,notify},list))}
  if(view==='match'){
    // An old shared link may ask for a temperature: keep that wish.
    const wanted=url.searchParams.get('temp'),near=/^-?\d{1,2}$/.test(wanted||'')?+wanted:null
    const phrase=matchText||(near!=null&&near>=0&&near<=32?t(`hiver ${near-6} °C, été ${near+6} °C`,`winter ${near-6} °C, summer ${near+6} °C`,`invierno ${near-6} °C, verano ${near+6} °C`):'')
    enter(['match'],m=>m.compass({stage,search,go,popup,notify,phrase}))}
  matchText=''
  if(Object.hasOwn(additional,view))openAdditional(view)
  if(view==='globe')globe()
  if(view==='place'){
    const active=current
    if(active.id==='kyoto'&&url.searchParams.get('scene')==='today'){
      const mount=document.createElement('section')
      mount.id='street'
      mount.innerHTML='<div class="st-loading">Kyoto</div>'
      stage.replaceChildren(mount)
      document.body.classList.add('in-street')
      let cleanup
      arrival=import('./lib/kyoto-day.js').then(({kyotoDay})=>{
        if(mount.isConnected)cleanup=kyotoDay({mount,go,notify,share})
      }).catch(e=>{
        console.error(e)
        if(mount.isConnected)mount.innerHTML='<button data-open="kyoto" class="pill st-loading">← Kyoto</button>'
      })
      endVista=()=>{cleanup?.();document.body.classList.remove('in-street')}
    }else if(url.searchParams.get('scene')==='living'&&hasLiving(active.id)){
      const mount=document.createElement('section')
      mount.innerHTML=`<div class="st-loading">${esc(active.name)}</div>`
      stage.replaceChildren(mount)
      document.body.classList.add('in-living')
      let cleanup
      arrival=import('./lib/living.js').then(({living})=>living({mount,p:active,go,notify,share})).then(end=>{if(mount.isConnected)cleanup=end;else end?.()}).catch(e=>{
        console.error(e)
        if(mount.isConnected)mount.innerHTML=`<button data-open="${active.id}" class="pill st-loading">← ${esc(active.name)}</button>`
      })
      endVista=()=>{cleanup?.();document.body.classList.remove('in-living')}
    }else if(url.searchParams.get('scene')==='street'&&hasStreet(active.id)){
      const mount=document.createElement('section')
      mount.id='street'
      mount.innerHTML=`<div class="st-loading">${esc(active.name)}</div>`
      stage.replaceChildren(mount)
      document.body.classList.add('in-street')
      let cleanup
      const walk=active.id==='kyoto'&&!['doc','stand'].some(k=>url.searchParams.has(k))&&url.searchParams.get('mode')!=='prints'
      arrival=(walk?import('./lib/kyoto-walk.js'):import('./lib/street.js')).then(({street})=>{
        if(mount.isConnected)cleanup=street({mount,p:active,go,popup,notify,share})
      }).catch(e=>{
        console.error(e)
        if(mount.isConnected)mount.innerHTML=`<button class="pill st-loading" data-open="${active.id}">${n.open} ${esc(active.name)} →</button>`
      })
      endVista=()=>{cleanup?.();document.body.classList.remove('in-street')}
    }else if(simple(url)&&hasLand(active.id))enter(['country'],m=>{endVista=m.country({stage,p:active,go,notify})})
    else if(simple(url))enter(['city'],m=>{endVista=m.city({stage,p:active,go,notify,popup,autoArrival,origin,earth})})
    else enter(['dossier'],m=>{endVista=m.dossier({stage,current:active,go,popup,notify})})
  }
  if(view==='compare'){const chosen=current;enter(['compare'],m=>m.life({stage,current:chosen,search,notify,go,popup}))}
  if(view==='game')enter(['game'],m=>{if(m.usesGlobe()){loadPlanet();setPins();tools()}return m.game({stage,earth,search,notify,popup,go,share})})
  if(view==='saved')journal()
}
function save(id){
  if(saved.has(id))saved.delete(id);else saved.add(id)
  if(!store.write('saved',[...saved]))notify(t('Stockage indisponible','Storage unavailable','Almacenamiento no disponible'))
  $$('.mark[data-id="'+id+'"]').forEach(el=>{el.outerHTML=mark(db[id])})
  heading()
  if(view==='saved')journal()
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button')
  if(!el||el.disabled)return
  const {nav,action,open,id,lang:locale}=el.dataset
  if(el.hasAttribute('data-today')){go('place','kyoto',false,{scene:'today'});return}
  if(el.dataset.street){
    go('place',el.dataset.street,false,{scene:'street',...(el.dataset.stop?{at:el.dataset.stop}:{})});return
  }
  if(el.dataset.live){
    const {live,seasonMonth:month,origin:base}=el.dataset
    const at=view==='place'&&live===current.id&&$('#sky-hour')?.dataset.slot
    go('day',live,false,{...(view==='place'?withDay():{}),...(at?{at}:{}),...(month?{month}:{}),...(base?{to:base}:{})})
    return
  }
  if(el.dataset.read){go('reader','',false,{story:el.dataset.read});return}
  if(nav==='morning'){go('place','kyoto',false,{scene:'today'});return}
  if(nav==='living'){
    const live=city=>go('place',city.id,false,{scene:'living'})
    if(hasLiving(id))live(db[id])
    else search(live,{pool:Object.keys(livingCities).map(k=>db[k]),title:t('Où passer ton mardi ?','Where to spend your Tuesday?','¿Dónde pasar tu martes?')})
    return
  }
  if(['cinema','live-day','tuesdays'].includes(nav)){
    const film=nav==='cinema',voices=nav==='tuesdays'
    const cities=film?walkable:[...walkable,'bangkok']
    if(voices&&current?.zone){go('community',current.id,false,{topic:'tuesday'});return}
    popup($('span',el).firstChild.textContent,`${film?photoFlights():''}<div class="menu-places">${cities.map(k=>
      `<button data-visit-city="${k}"><img width="112" height="66" src="media/cinema/${k==='kyoto'?'kyoto-lane-sm':k==='bangkok'?'bangkok-river':'rio-beach-sm'}.webp" alt="">${esc(db[k].name)} ${icon('arrow-right')}</button>`).join('')}</div>`)
    $$('[data-visit-city]',modal).forEach(b=>b.onclick=()=>go(voices?'community':'place',b.dataset.visitCity,false,
      voices?{topic:'tuesday'}:{scene:film?'street':'trial'}))
    if(film){
      const list=$('.menu-places',modal)
      studies().then(items=>{
        if(!list?.isConnected)return
        for(const {id,title} of items){
          if(!db[id]||cities.includes(id))continue
          const button=document.createElement('button')
          button.dataset.workshop=id
          button.innerHTML=`<img width="112" height="66" src="media/workshop/${id}/panorama/cover.webp" alt="">${esc(db[id].name)} ${icon('arrow-right')}`
          button.title=title[lang]
          button.onclick=()=>location.assign(studioURL(id,lang))
          list.append(button)
        }
      })
    }
    return
  }
  if(nav==='voyage'&&screenings.includes(id)&&el.dataset.play!=='no'&&view!=='home'){
    go('voyage',id,false,{via:view==='globe'?'globe':'play'},true)
    return
  }
  if(nav==='reperage'){
    const start=p=>go('reperage',p.id,false,el.dataset.mode?{mode:el.dataset.mode}:intention()==='visit'?{mode:'holiday'}:{})
    const dest=id?db[id]:current
    if(dest?.parent)start(dest)
    else search(start,{pool:cities,title:t('Où faire ton repérage ?','Where do you want to explore?','¿Qué ciudad quieres conocer?')})
    return
  }
  if(nav==='walk'){
    modal.close()
    const url=new URL(location.pathname,location.origin)
    const a=el.dataset.a,b=el.dataset.b||current?.id
    const params=new URLSearchParams()
    if(db[a]?.zone)params.set('a',a)
    if(db[b]?.zone)params.set('b',b)
    url.search=new URLSearchParams({lang})
    if(new URL(location.href).searchParams.has('lite'))url.searchParams.set('lite','')
    url.hash='evening?'+params
    interrupt()
    history.pushState({within:true},'',url)
    render()
    return
  }
  if(nav==='game'&&el.closest('#head,.journey-divider')){
    go('game','',false,{challenge:'frames'})
    return
  }
  if(nav){
    const focus=view==='day'?db[new URL(location.href).searchParams.get('id')]:current
    const contextual=['day','community','connect','compare','globe']
    const inherit=contextual.includes(nav)
    go(nav,db[id]?.id||(inherit?focus?.id:'')||'')
    return
  }
  if(open){
    if(modal.open&&onPick){const pick=onPick;modal.close();onPick=null;pick(db[open])}
    else go('place',open)
    return
  }
  if(locale){
    const url=new URL(location.href)
    url.searchParams.set('lang',locale)
    store.write('lang',locale)
    location.assign(url)
    return
  }
  if(!action)return
  const actions={
    menu,find:()=>search(),close:()=>modal.close(),save:()=>save(id),lang:language,
    random:()=>go('place',places[Math.floor(Math.random()*places.length)].id),
    expand:()=>go('globe',current?.id),layers:()=>layers(),
    plus:()=>earth.fly(earth,earth.zoom*1.35,300),minus:()=>earth.fly(earth,earth.zoom/1.35,300),
    reset:()=>earth.fly(flight.length?flight[Math.floor(flight.length/2)]:current||initial,1),share:()=>share(),about:()=>about(),
  }
  if(actions[action])actions[action]()
  else routeAction(action,el)
})
window.addEventListener('popstate',()=>{interrupt();render()})
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.target.matches('input,textarea,select')||e.metaKey||e.ctrlKey)return
  if(e.key==='/'){e.preventDefault();search()}
  if(e.key==='Escape'&&(view!=='home'||document.body.classList.contains('departing')))go('home')
})
document.documentElement.lang=lang
function loadPlanet(){
  if(!loading)loading=earth.load().catch(err=>{
    console.error(err)
    notify(t('Globe indisponible · recherche active','Globe unavailable · search is available','Globo no disponible · búsqueda activa'))
  })
}
const initialRoute=new URL(location.href).searchParams
if(initialRoute.get('view')==='crossings'||initialRoute.get('view')==='globe'&&!initialRoute.has('pose'))loadPlanet()
// The home page only needs the list of places. Figures and the other pages'
// styles arrive just behind it; every other page waits for them.
let complete=false,waiting
const rest=()=>waiting??=Promise.all([prepare(),...$$('link[data-later]').map(link=>link.sheet||new Promise(done=>{
  link.onload=link.onerror=done
  if(!link.href)link.href=link.dataset.later
}))]).then(()=>{complete=true})
if(document.body.dataset.view!=='home')rest()
load().then(()=>{render();rest().then(warm)}).catch(error=>{
  console.error(error)
  stage.innerHTML='<a href="" id="debug">'+t('Réessayer','Retry','Reintentar')+'</a>'
})

const layerLabels={natural:t('Terre','Earth','Tierra'),...Object.fromEntries(mapped.map(k=>[k,signal[k]]))}
const sunLabel=t('Jour et nuit','Day & night','Día y noche')
function layers(){
  if(view!=='globe')go('globe',current?.id,false,{},true)
  const atlas=endExpedition?.atlas
  const mode=filter||atlas?.mode()||'natural'
  const groups=[
    ['wallet',t('Vivre et travailler','Living and working','Vivir y trabajar'),['prices','wage','annual','minimum','jobless','inflation']],
    ['train-front',t('Le quotidien','Daily life','La vida diaria'),['travel','food','fun','net','health','school']],
    ['heart-pulse',t('Santé et environnement','Health and environment','Salud y entorno'),['life','air','homicide','renewables','pop','urban']]
  ]
  const indicator=k=>`<button data-layer="${k}" aria-pressed="${k===mode}">
    <span>${signal[k]}<small>${ref(k)}</small></span><small>${countries.filter(p=>latest(p,k)!==null).length} / ${countries.length}</small>
  </button>`
  popup(n.layers,`<div class="atlas-layers stack">
    <div class="wrap"><button data-layer="natural" aria-pressed="${mode==='natural'}" class="chip">${icon('earth',17)}${layerLabels.natural}</button>
      ${atlas?`<button data-layer="photos" aria-pressed="${mode==='photos'}" class="chip">${icon('images',17)} Reality 360° · ${Object.keys(realCities).length}</button>
      <button data-layer="walk" aria-pressed="${mode==='walk'}" class="chip">${icon('navigation',17)}${t('Visites immersives','Immersive visits','Visitas inmersivas')} · ${walkable.length}</button>
      ${saved.size?`<button data-layer="saved" aria-pressed="${mode==='saved'}" class="chip">${icon('bookmark',16)}${n.saved} · ${saved.size}</button>`:''}`:''}</div>
    <label class="spread">${t('Frontières','Borders','Fronteras')}<input type="checkbox" id="borders" ${earth.borders?'checked':''}></label>
    <div class="atlas-indicators">
      <small>${t('Indicateurs nationaux · pays couverts','National indicators · countries covered','Indicadores nacionales · países con datos')}</small>
      ${groups.map(([glyph,title,keys],i)=>`<details ${keys.includes(mode)||!i&&!filter?'open':''}>
        <summary>${icon(glyph,18)}${title}${icon('chevron-down',18)}</summary>
        ${keys.map(indicator).join('')}</details>`).join('')}
    </div>
    <div class="atlas-season">
      <div class="wrap">
        <button class="chip" data-atlas-season>${icon('cloud-sun',16)}${t('Saisons miroirs','Mirror seasons','Estaciones espejo')} ↗</button>
      </div>
      <label class="spread">${sunLabel}<input type="checkbox" id="sunlight" ${earth.time===null?'':'checked'}></label>
      <small>${t('Lumière calculée en UTC. Nuages et lumières urbaines fixes.','Light calculated in UTC. Clouds and city lights are static.','Luz calculada en UTC. Nubes y luces urbanas fijas.')}</small>
    </div>
    <button class="cta" data-action="close">${n.globe} ${icon('arrow-right')}</button></div>`)
  $$('[data-layer]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.layer
    filter=['natural','walk','photos','saved'].includes(k)?'':k
    modal.close()
    atlas?.change(filter,filter?'natural':k)
    updateMap()
  })
  $('[data-atlas-season]').onclick=()=>go('globe',atlas?.here()?.id||current?.id,false,{pose:'mirrors'})
  $('#borders').onchange=e=>{earth.borders=e.target.checked;earth.paint()}
  $('#sunlight').onchange=e=>{earth.time=e.target.checked?Date.now():null;solar=0;updateMap()}
}
function globe(){
  const pose=new URLSearchParams(location.search).get('pose')
  const mirrors=pose==='mirrors'
  filter=''
  if(!flight.length&&pose?.startsWith('stat-')){
    const key=pose.slice(5)
    filter=[...mapped,'minimum','travel','food','fun','health','school'].includes(key)?key:''
  }
  stage.innerHTML=`<div class="mapbar flex">${button('exit','arrow-left',n.back)}<button class="pill" data-action="find" aria-label="${n.search}">${icon('search')}${n.search}</button><button class="pill" data-action="layers">${icon('layers')}<span>${n.layers}</span></button></div>
    <div id="legend"></div><button hidden id="approach" class="cta flight"></button>
    ${flight.length?`<button class="flight pill" id="pairing">${esc(current.name)}${icon('move-right')}${esc(target.name)} · ${fmt(distance(current,target))} km</button>`:''}
    <div class="mapfoot">${filmLink(screenings.includes(current?.id)?current.id:screenings[0])}<div class="flex"><button data-action="about" class="text">${icon('info',16)}${n.source}</button><small id="coords"></small></div>
    <small class="flex">${icon('hand',16)}${t('Fais pivoter la Terre et choisis un lieu','Drag Earth and choose a place','Gira la Tierra y elige un lugar')}</small></div>`
  setPins()
  if(flight.length){
    $('#pairing').onclick=()=>go('compare',current.id,false,{to:target.id})
    earth.fly(flight[Math.floor(flight.length/2)],1,900)
  }else earth.fly(current||(mirrors?earth:db.kyoto),1,490)
  // Moving the range changes only the leading marker within a lens.
  // Keep the remaining buttons intact while the user scrubs.
  let previousSet
  const repin=(list,focus)=>{
    current=focus
    dress(focus)
    const box=$('#pins'),key=list.map(p=>p.id).sort().join(',')
    if(key===previousSet){
      box.querySelector('.selected')?.classList.remove('selected')
      const first=box.querySelector('[data-open="'+focus.id+'"]')
      first.classList.add('selected')
      box.prepend(first)
      pins=[focus,...pins.filter(p=>p!==focus)]
    }else{
      pins=list
      box.innerHTML=pins.map(p=>`<button data-open="${p.id}" class="${p===focus?'selected':''}">${esc(p.name)}</button>`).join('')
      previousSet=key
    }
    drawLabels(earth)
  }
  const setLayer=k=>{
    filter=k
    endExpedition.atlas.change(k)
    updateMap()
  }
  const bar=$('.mapbar')
  arrival=rooms.globe().then(({expedition})=>{
  if(!bar.isConnected)return
  endExpedition=expedition({stage,earth,current,target,search,popup,notify,go,share,repin,setLayer,metric:filter,initialMode:pose==='photos'?'photos':'natural'})
  if($('#legend'))updateMap()
  }).catch(err=>console.error(err))
}
function updateMap(){
  const metrics=countries.map(p=>latest(p,filter)).filter(Number.isFinite).sort((a,b)=>a-b)
  const scale=new Uint8Array(1024)
  for(const p of countries){
    const value=latest(p,filter)
    if(value===null)continue
    const ratio=metrics.indexOf(value)/Math.max(1,metrics.length-1)
    scale.set([42+210*ratio,85+139*ratio,188-74*ratio,208],4*p.value)
  }
  earth.palette=scale
  earth.layer=!!filter
  const label=v=>measure(filter,v)
  const last=metrics.at(-1)
  const atlas=endExpedition?.atlas
  const active=filter||(atlas&&atlas.mode()!=='natural')||earth.time!==null
  $('.mapbar [data-action=layers]').classList.toggle('on',!!active)
  $('#legend').innerHTML=`<div class="layers-box stack">
    ${filter&&!atlas?`<div><div class="spread"><b>${signal[filter]}</b><button data-action="layers" aria-label="${n.layers}">${icon('sliders-horizontal',16)}</button></div>
    <div class="spectrum"></div><div class="spread"><small>${label(metrics[0])}</small><small>${label(last)}</small></div><small>${ref(filter)} · ${metrics.length}/${countries.length}</small></div>`:''}
    ${earth.time!==null?`<div><label>${sunLabel} · <output id="utc">${clock('UTC',earth.time)}</output> UTC<input id="time" type="range" min="0" max="1440" step="10" value="${solar}"></label></div>`:''}

  </div>`
  if($('#time'))$('#time').oninput=e=>{
    solar=Number(e.target.value)
    earth.time=Date.now()+solar*60000
    $('#utc').textContent=clock('UTC',earth.time)
    earth.paint(true)
  }
  tools();earth.paint()
}
function about(){
  popup(n.source,`<div class="stack credits">
    <p>${t('Données nationales issues de la Banque mondiale, de l’OCDE et d’Eurostat. Les couches représentent un seul indicateur à période constante. Les traces cartographiques proviennent de Natural Earth et GeoNames.','National data from World Bank, OECD and Eurostat. Layers show one measure for a fixed period. Cartography by Natural Earth and GeoNames.','Datos nacionales del Banco Mundial, la OCDE y Eurostat. Las capas muestran una medida para un periodo fijo. Cartografía de Natural Earth y GeoNames.')}</p>
    <a class="text accent" href="./data/upstream.json">${n.source} · JSON ↗</a>
    <h3>${t('Anciennes fiches','Legacy guides','Fichas anteriores')}</h3>
    <p>${t('Les chiffres sont des estimations éditoriales. Les tables pays sont datées du 17 mars 2026 dans Git. Les millésimes des observations peuvent différer. Ouvre une ligne pour voir la note d’origine.','These editorial estimates come from country tables dated March 17, 2026 in Git. Observation dates vary. Expand each row for its original note.','Las estimaciones proceden de tablas nacionales del 17 de marzo de 2026 en Git. Las fechas de observación varían. Abre cada fila para leer la nota original.')}</p>
    <div class="wrap"><a class="chip" href="${source}">WiggMap · ${n.country} ↗</a>${current?`<a class="chip" href="?lang=${lang}&view=place&id=${current.id}">${esc(current.name)} ↗</a>`:''}</div>
    <p>${t('Sur 148 salaires chiffrés dans les résumés SEO, 145 diffèrent du tableau. Ces chiffres sont exclus des calculs, comme le loyer soudanais d’avant-guerre. L’accord entre langues ne constitue pas une vérification indépendante.', '145 of 148 pay figures in SEO summaries differ from the tables. These figures and the pre-war rent for Sudan are excluded from calculations. Agreement across translations is not independent verification.', '145 de los 148 salarios de los resúmenes SEO difieren de las tablas. Estas cifras y el alquiler anterior a la guerra en Sudán quedan excluidos de los cálculos. Las traducciones no son una verificación independiente.')}</p>
    <p>${t('La couleur indique le rang de la valeur parmi les pays renseignés. Les zones sans données conservent leur aspect naturel. Les frontières et les repères sont indicatifs.','Color shows rank among countries with data. Missing areas retain natural colors. Borders and markers are approximate.','El color indica el rango entre los países con datos. Las zonas sin datos mantienen sus colores naturales. Fronteras y marcadores orientativos.')}</p>
    <small>${t('Illustrations de destinations','Destination illustrations','Ilustraciones de destinos')} · WiggMap<br>
    <a href="https://www.solarsystemscope.com/textures/">Earth textures · Solar System Scope</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · WebP, GLSL<br>
    <a href="https://www.naturalearthdata.com/">Natural Earth</a> · <a href="https://www.geonames.org/">GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a><br>
    <a href="media/dm.txt">DM Sans</a> · <a href="media/is.txt">Instrument Serif</a> · <a href="media/lucide.txt">Lucide</a></small>
  </div>`)
}
function routeAction(action,el){
  if(action==='exit'){if(history.state?.within)history.back();else go('home')}
  if(action==='solar'){earth.time=Date.now();solar=0;updateMap()}
}

function journal(){enter(['compare','game'],notebook)}
function notebook({shortlist},{stamps,passport}){
  const short=shortlist(),won=stamps()
  stage.innerHTML=`<section class="page-heading spread journal-top">
    <div><div class="eyebrow">WiggMap</div><h1>${t('Mon <em>monde.</em>','My <em>world.</em>','Mi <em>mundo.</em>')}</h1>
    <p>${icon('lock-keyhole',15)}${t('Tes repérages, tes favoris et ton passeport restent dans ce navigateur.','Your trips, saved places and passport stay in this browser.','Tus visitas, favoritos y pasaporte se guardan en este navegador.')}</p></div>
    <div class="wrap"><button class="pill" data-nav="match">${icon('sparkles',18)}WiggMatch</button><button class="cta" data-action="find">${icon('search',18)}${n.search}</button></div></section>
    <div class="notebook stack">${todayLink()}<section id="projects" class="stack"></section><div id="live-days" hidden></div>
    ${souvenir()}
    <section id="photo-book" hidden></section>
    <h3>${t('Lieux à garder','Saved places','Lugares guardados')}${saved.size?' · '+saved.size:''}</h3>
    <div class="wrap saved-streets">${walkable.filter(id=>saved.has(id)).map(id=>`<button class="pill" data-street="${id}">${icon('navigation',16)} ${sets[id].name} · ${esc(db[id].name)}</button>`).join('')}</div>
    ${saved.size?`<div class="tiles bookshelf">${[...saved].map(k=>tile(db[k])).join('')}</div>`:`<div class="empty-note flex">${icon('bookmark')}${t('Marque une destination pour la retrouver ici.','Bookmark a destination to keep it here.','Marca un destino para guardarlo aquí.')}</div>`}
    ${short.length?`<div class="surface stack"><div class="spread wrap"><h3>WiggLife</h3><button class="text negative" id="clear-short">${n.remove}</button></div>
      <div class="wrap">${short.map(id=>`<button class="chip" data-open="${id}">${esc(db[id].name)}</button>`).join('')}
      <button id="resume" class="text accent">${n.compare} →</button></div><div class="stack" id="next-steps"></div></div>`:''}
    <div class="spread wrap"><h3>${n.passport} · ${won.length}</h3><button class="pill" data-nav="game">${icon('gamepad-2',17)}${n.day}</button></div>
    ${passport()}
    ${won.length?`<div class="wrap">${won.map(id=>`<button class="stamp" data-open="${id}">${icon('plane',27)}${esc(db[id].name)}<small>${parent(db[id]).iso} · ${Math.abs(db[id].lat).toFixed(2)}°</small></button>`).join('')}</div>`:`<div class="empty-note flex">${icon('ticket-check')}${t('Une bonne réponse dans WiggGame te rapporte un tampon.','Earn a stamp with a correct answer in WiggGame.','Gana un sello con una respuesta correcta en WiggGame.')}</div>`}
    <div class="wrap"><button class="text" data-action="about">${icon('info',17)}${n.source}</button>
    <button class="text" data-nav="stories">${storiesTitle} →</button>
    <a class="text" href="/${lang}/privacy.html">${t('Confidentialité','Privacy','Privacidad')} ↗</a></div>
    </div>`
  rooms.projects().then(m=>{const n=$('#projects');if(n)m.projects(n,go)}).catch(console.error)
  photoJournal($('#photo-book'))
  rooms.casebook().then(m=>{if(short.isConnected)m.checklist(short,go,notify)}).catch(console.error)
  const entry=$('#live-days')
  if(store.read('diary',null)?.length)import('./lib/diary.js').then(({journalDays,restoreDay,forget})=>{
    if(!entry.isConnected)return
    const pages=journalDays()
    entry.hidden=!pages.length
    entry.className='surface stack'
    entry.innerHTML=`<h3>${imagine}</h3>`+pages.map((d,i)=>`<div class="spread wrap"><button class="text" data-restore="${i}">${icon('sunrise',16)} ${esc(db[d.city].name)} · ${d.date} ↗</button>
      <button class="text negative" data-forget="${i}">${n.remove}</button></div>`).join('')
    $$('[data-restore]',entry).forEach(b=>b.onclick=()=>{
      const d=pages[+b.dataset.restore]
      restoreDay(d);go('day',d.city,false,{date:d.date})
    })
    $$('[data-forget]',entry).forEach(b=>b.onclick=()=>{
      if(forget(+b.dataset.forget))journal()
      else notify(t('Stockage indisponible','Storage unavailable','Almacenamiento no disponible'))
    })
  })
  if($('#resume'))$('#resume').onclick=()=>go('compare','',false,{resume:1})
  if($('#clear-short'))$('#clear-short').onclick=()=>{store.write('shortlist',[]);store.write('checks',{});journal()}
}
