import {crossings,crossingsTitle,reliefTitle,withDay} from './lib/crossings.js'
import {quiet} from './lib/wind.js'
import {horizons} from './lib/horizons.js'
import {vista} from './lib/vista.js'
import {seasons,seasonsTitle,drawSeason,routeLink} from './lib/seasons.js'
import {checklist} from './lib/casebook.js'
import {community} from './lib/community.js'
import {readView,closeReader} from './lib/reader.js'
import {landing,leave} from './lib/landing.js'
import {prepare,latest,climate,signal,mapped,label as measure,observations,thermal,bindThermal,ref} from './lib/facts.js'
import {work,workTitle} from './lib/work.js'
import {stories,storiesTitle} from './lib/stories.js'
import {compass} from './lib/compass.js'
import {connect} from './lib/connect.js'
import {game, guess, drawGuesses, stamps, passport} from './lib/game.js'
import {parallel} from './lib/parallel.js'
import {life, shortlist} from './lib/life.js'
import { $, $$, names as n, t, lang, icon, esc, button, row, tile, mark, parent, kind, field, number, byValue, db, places, countries, cities, saved, store, normalize, seed, dayKey, load, fmt, usd, clock } from './lib/catalog.js'
import { Planet, arc, distance, reduce } from './lib/planet.js'
import { fetchJSON, source, photo, loadLegacy } from './lib/catalog.js'

const stage=$('#stage'), modal=$('#modal'), head=$('#head'), hint=$('#hint')
let flight=[],target,loading
const initial={lat:22,lon:28}
let view='',current,offset=0,onPick,noticeTimer,tab='overview',filter='',solar=0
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
    if(view==='game')return guess(hit)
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
function search(callback,options={}){
  const pool=options.pool||places
  let type=''
  onPick=callback||null
  popup(options.title||n.trip,`<div class="stack"><input type="search" id="search" placeholder="${n.find}" aria-label="${n.find}" autocomplete="off">${options.pool?'':`<div class="wrap">${[['',n.all],['country',n.country],['city',n.cities]].map(([k,v])=>`<button class="chip" data-type="${k}" aria-pressed="${!k}">${v} · ${k==='country'?countries.length:k==='city'?cities.length:pool.length}</button>`).join('')}</div>`}</div><div id="results"></div>`)
  const input=$('#search')
  const update=()=>{
    const str=normalize(input.value)
    const result=pool.filter(p=>(!type||Boolean(p.parent)===(type==='city'))&&p.search.includes(str))
    if(str)result.sort((a,b)=>a.search.indexOf(str)-b.search.indexOf(str))
    $('#results').innerHTML=result.map(row).join('')||`<p class="empty">${t('Aucun lieu trouvé.','No matches.','Sin resultados.')}</p>`
    $('#results').scrollTop=0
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
      const first=$('#results button')
      if(e.key==='Enter')first?.click();else first?.focus()
    }
  }
  $('#results').onkeydown=e=>{
    if(e.key==='ArrowDown'){e.preventDefault();e.target.nextElementSibling?.focus()}
    if(e.key==='ArrowUp'){e.preventDefault();(e.target.previousElementSibling||input).focus()}
  }
  update();input.focus()
}
const more=t('Plus','More','Más')
const shared=t('Vies parallèles','Parallel lives','Vidas paralelas')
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
    ['crossings','route',crossingsTitle],['day','sun',imagine],['seasons','sunrise',seasonsTitle],['globe','earth',n.globe],['stories','book-open',storiesTitle],['match','sparkles','WiggMatch'],
    ['parallel','panels-top-left',shared],['work','briefcase-business',workTitle],['saved','bookmark',n.saved]
  ]
  popup('WiggMap',`<div class="page-menu">${pages.map(([key,glyph,label])=>
    `<button data-nav="${key}">${icon(glyph,24)}${label}${key==='seasons'?'<small>'+t('Imaginer un itinéraire selon le climat','Plan a trip around the climate','Planificar una ruta según el clima')+'</small>':''}</button>`).join('')}</div>
    <div class="spread wrap"><button class="text" data-action="about">${icon('info',16)}${n.source}</button>
    <a class="text" href="/${lang}/privacy.html">${t('Confidentialité','Privacy','Privacidad')} ↗</a></div>`)
}
function heading(){
  head.innerHTML=`<button class="brand" data-nav="home"><img src="media/brand.svg" alt="">WiggMap</button>
    <nav aria-label="WiggMap">${[['home','compass'],['compare','scale'],['connect','users-round'],['game','gamepad-2']].map(([key,glyph])=>{
      const active=key===view||key==='connect'&&view==='community'||key==='home'&&['place','globe','relief'].includes(view)
      return `<button data-nav="${key==='connect'?'community':key}" ${active?'class="active" aria-current="page"':''}>${icon(glyph,19)}${n[key]}</button>`
    }).join('')}<button data-action="menu" aria-haspopup="dialog" class="${['crossings','day','seasons','reader','archive','stories','match','work','parallel'].includes(view)?'active':''}">${icon('layout-grid',19)}<span>${more}</span></button></nav>
    <div class="flex"><button data-action="lang" class="lang" aria-label="Language">${icon('globe',18)}${lang.toUpperCase()}${icon('chevron-down',14)}</button>
    <button class="pill" id="journal" data-nav="saved" aria-label="${n.saved}">${icon('bookmark',18)}<span>${n.saved}</span>${saved.size?'<i></i>':''}</button></div>`
}
function home(){
  stage.innerHTML=`<section class="hero">
    <div class="eyebrow">Where is the grass greener?</div>
    <h1>${t('Une planète.','One planet.','Un planeta.')}<em>${t('Mille vies.','A thousand lives.','Mil vidas.')}</em></h1>
    <p>${t('Explore le monde, compare le quotidien et imagine ta vie ailleurs.','Explore the world, compare everyday life and imagine a new home.','Explora el mundo, compara el día a día e imagina tu vida en otro lugar.')}</p>
    <button class="find" data-action="find">${icon('search',22)} ${n.find} <i>${icon('arrow-right',23)}</i></button>
    <div class="flex quick"><button data-nav="crossings">${icon('route')}${crossingsTitle}</button><button data-nav="day">${icon('sunrise')}${imagine}</button>${button('random','shuffle',n.surprise,'shuffle')}</div></section>
    <section id="rail"><div class="spread">
    <h2>${icon('sunrise',24)}${t('Escales du jour','Today’s stops','Escalas del día')}</h2>
    <div class="flex rail-actions"><button class="text" data-nav="match">${icon('sparkles',16)}WiggMatch</button><button class="text" data-action="find">${t('Tout voir','View all','Ver todo')}${icon('arrow-up-right',16)}</button>
    ${button('prev','chevron-left',t('Précédent','Previous','Anterior'))}${button('next','chevron-right',t('Suivant','Next','Siguiente'))}</div></div><div class="tiles"></div></section>`
  rail()
  endVista=horizons({stage,go,share,popup})
  tools()
  setPins()
  earth.fly(initial,1,400)
}
function rail(){
  const sets=[['kyoto','lisbon','bali','rio-de-janeiro','vancouver'],['porto','tokyo','phuket','new-york','istanbul'],['bali','paris','kyoto','bariloche','sydney']]
  const curated=sets[seed(dayKey())%sets.length]
  const choices=[...curated,...cities.map(p=>p.id).filter(k=>!curated.includes(k)).sort((a,b)=>seed(a+dayKey())-seed(b+dayKey()))]
  const start=(offset%choices.length+choices.length)%choices.length
  const items=choices.concat(choices).slice(start,start+5)
  const list=$('#rail .tiles')
  list.innerHTML=items.map(k=>tile(db[k])).join('')
  list.scrollLeft=0
  $$('.tile',list).forEach((el,i)=>{
    el.onmouseenter=()=>highlight(parent(db[items[i]]).value)
    el.onmouseleave=()=>highlight(0)
  })
}
function highlight(value){
  if(hovered===value)return
  hovered=value
  earth.highlight=value;earth.paint()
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
  if(view==='seasons')return drawSeason(model)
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
  if(view==='game')drawGuesses()
  if($('#coords'))$('#coords').textContent=coord(model.lat,model.lon)
}
const coord=(lat,lon)=>Math.abs(lat).toFixed(1)+'° '+(lat>=0?'N':'S')+'   '+Math.abs(lon).toFixed(1)+'° '+(lon>=0?'E':t('O','W','O'))
function tools(){
  const full=view==='globe'||view==='game'
  $('#tools').innerHTML=(full?button('plus','plus','Zoom +')+button('minus','minus','Zoom −'):button('expand','maximize',n.globe))+
    (view!=='game'?button('layers','layers',n.layers,'round'+(filter||earth.time!==null?' on':'')):'')+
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
  for(const key of ['to','challenge','resume','topic','story','temp','m','band','pace','start','limit','month','date','at','trip','edition','pose'])url.searchParams.delete(key)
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
  const fromSpace=landing&&['home','globe'].includes(view)&&earth.renderer&&$('#planet').getBoundingClientRect().bottom>innerHeight*.28
  const root=document.documentElement
  const roll=()=>{
    if(frame!==take)return
    document.body.classList.remove('departing')
    if(!document.startViewTransition){
      commit()
      stage.animate?.([{opacity:.5,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:280})
      return
    }
    root.dataset.cut=fromSpace?'orbit':mode==='relief'?'terrain':view==='place'&&landing?'horizon':landing?'iris':mode==='home'?'lift':'page'
    cut=document.startViewTransition(async()=>{
      if(frame!==take)return
      commit()
      const picture=$('.view-landscape, .portrait-inset img')
      const ready=picture?.decode().catch(()=>{})||arrival
      if(ready)await Promise.race([ready,new Promise(r=>setTimeout(r,340))])
    })
    cut.ready.catch(()=>{})
    cut.finished.then(()=>{
      if(frame===take){delete root.dataset.cut;cut=null}
    }).catch(err=>console.error(err))
  }
  modal.close()
  if(fromSpace){
    // Let the globe turn during image loading. No extra interstitial screen.
    const picture=new Image()
    picture.src=db[id].photo
    document.body.classList.add('departing')
    earth.fly(db[id],1.68,410)
    flightTimer=setTimeout(roll,380)
  }else roll()
}
let endVista,endRelief,arrival
function render(){
  leave();closeReader()
  endVista?.();endVista=null
  endRelief?.();endRelief=null
  arrival=null
  if(stage.contains($('#system')))stage.before($('#system'))
  endDay?.();endDay=null
  clearTimeout(noticeTimer)
  $('#toast').classList.remove('visible')
  $('#toast').textContent=''
  const url=new URL(location.href)
  const next=url.searchParams.get('view')
  view=['crossings','relief','day','seasons','community','reader','archive','stories','work','match','parallel','compare','game','saved','place','globe','connect'].includes(next)?next:'home'
  current=db[url.searchParams.get('id')]
  target=db[url.searchParams.get('to')]
  if(view==='reader')current=db[url.searchParams.get('story')]
  flight=view==='globe'&&current&&target&&current!==target?arc(current,target):[]
  cancelAnimationFrame(earth.frame)
  $('#planet').ariaLabel=n.globe+' · '+t('Flèches pour tourner, entrée pour sélectionner','Arrows to rotate, enter to select','Flechas para girar, intro para elegir')
  if(['place','relief'].includes(view)&&!current)view='home'
  document.body.dataset.view=view
  document.title=({community:'Connect',match:'WiggMatch',work:workTitle,stories:storiesTitle,parallel:shared,place:current?.name}[view]||n[view]||n.home)+' · WiggMap'
  modal.close();hint.hidden=true
  onPick=null
  window.scrollTo(0,0)
  stage.focus({preventScroll:true})
  heading()
  $('#paths').replaceChildren()
  $('#tools').replaceChildren()
  earth.highlight=hovered=0
  if(view!=='globe'){earth.borders=false;earth.layer=false;earth.time=null;filter=''}
  if(['home','globe','game','seasons'].includes(view))loadPlanet()
  if(view==='day')loadDay()
  if(view==='seasons')seasons({stage,earth,search,popup,go,notify})
  if(view==='home')home()
  if(view==='reader'||view==='archive')readView({stage,go,popup,notify},view==='archive')
  if(view==='work')work({stage,current,go,notify})
  if(view==='stories')stories({stage,current,go})
  if(view==='match')compass({stage,search,go,popup,notify})
  if(view==='parallel')parallel({stage,current,search,go,share})
  if(view==='globe')globe()
  if(view==='crossings')crossings({stage,go})
  if(view==='place')place()
  if(view==='relief')loadRelief()
  if(view==='compare')life({stage,current,search,notify,go,popup})
  if(view==='game'){setPins();tools();game({stage,earth,search,notify,popup,go,share})}
  if(view==='saved')journal()
  if(view==='community')community({stage,current,search,notify,go})
  if(view==='connect')connect({stage,current,search,notify,popup,go})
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
  if(el.dataset.live){
    const {live,seasonMonth:month,origin:base}=el.dataset
    const at=view==='place'&&live===current.id&&$('#sky-hour')?.dataset.slot
    go('day',live,false,{...(view==='place'?withDay():{}),...(at?{at}:{}),...(month?{month}:{}),...(base?{to:base}:{})})
    return
  }
  if(el.dataset.season){
    const from=+$('.therm-bars [aria-pressed=true]').dataset.month
    const c=climate(db[el.dataset.season])
    go('seasons',el.dataset.season,false,{start:from,m:from,temp:Math.min(32,Math.max(-5,Math.round(c.months[from])))})
    return
  }
  if(el.dataset.read){go('reader','',false,{story:el.dataset.read});return}
  if(nav){
    const focus=['day','stories'].includes(view)?db[new URL(location.href).searchParams.get('id')]:current
    go(nav,['day','community','connect','compare','parallel','work','stories','globe'].includes(nav)?focus?.id:'')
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
    prev:()=>{offset-=5;rail()},next:()=>{offset+=5;rail()},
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
  if(modal.open||e.target.matches('input,textarea,select')||e.metaKey||e.ctrlKey)return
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
if(!['place','crossings','relief','day','community','reader','archive','work','stories','match','compare','connect','saved','parallel'].includes(new URL(location.href).searchParams.get('view')))loadPlanet()
Promise.all([prepare(),load()]).then(render).catch(error=>{
  console.error(error)
  stage.innerHTML='<a href="" id="debug">'+t('Réessayer','Retry','Reintentar')+'</a>'
})

const layerLabels={natural:t('Terre','Earth','Tierra'),...Object.fromEntries(mapped.map(k=>[k,signal[k]]))}
const sunLabel=t('Jour et nuit','Day & night','Día y noche')
function layers(){
  if(view!=='globe')go('globe',current?.id,false,{},true)
  popup(n.layers,`<div class="stack">
    <div class="wrap">${Object.entries(layerLabels).map(([k,label])=>`<button data-layer="${k}" aria-pressed="${k===(filter||'natural')}" class="chip">${label}</button>`).join('')}</div>
    <button class="pill" data-nav="seasons">${icon('sunrise',17)}${seasonsTitle} ↗</button>
    <label class="spread">${t('Frontières','Borders','Fronteras')}<input type="checkbox" id="borders" ${earth.borders?'checked':''}></label>
    <label class="spread">${sunLabel}<input type="checkbox" id="sunlight" ${earth.time===null?'':'checked'}></label>
    <p>${t('Le mode solaire calcule la lumière selon l’heure UTC. Les nuages et les lumières urbaines sont des textures fixes.','Solar mode calculates sunlight using UTC. Clouds and city lights are static textures.','El modo solar calcula la luz según la hora UTC. Las nubes y las luces urbanas son texturas fijas.')}</p>
    <button class="cta" data-action="close">${n.globe} ${icon('arrow-right')}</button></div>`)
  $$('[data-layer]').forEach(b=>b.onclick=()=>{
    filter=b.dataset.layer==='natural'?'':b.dataset.layer
    modal.close();updateMap()
  })
  $('#borders').onchange=e=>{earth.borders=e.target.checked;earth.paint()}
  $('#sunlight').onchange=e=>{earth.time=e.target.checked?Date.now():null;solar=0;updateMap()}
}
function globe(){
  stage.innerHTML=`<div class="mapbar flex">${button('exit','arrow-left',n.back)}<button class="pill" data-action="find">${icon('search')}${n.search}</button><button class="pill" data-action="layers">${icon('layers')}${n.layers}</button></div>
    <div id="legend"></div><button hidden id="approach" class="cta flight"></button>
    ${flight.length?`<button class="flight pill" id="pairing">${esc(current.name)}${icon('move-right')}${esc(target.name)} · ${fmt(distance(current,target))} km</button>`:''}
    <div class="mapfoot"><div class="flex"><button data-action="about" class="text">${icon('info',16)}${n.source}</button><small id="coords"></small></div>
    <small class="flex">${icon('hand',16)}${t('Fais pivoter la Terre et choisis un lieu','Drag Earth and choose a place','Gira la Tierra y elige un lugar')}</small></div>`
  setPins()
  updateMap()
  if(flight.length){
    $('#pairing').onclick=()=>go('parallel',current.id,false,{to:target.id})
    earth.fly(flight[Math.floor(flight.length/2)],1,900)
  }else earth.fly(current||earth,1,490)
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
  $('#legend').innerHTML=`<div class="layers-box stack">
    ${filter?`<div><div class="spread"><b>${layerLabels[filter]}</b><button data-action="layers" aria-label="${n.layers}">${icon('sliders-horizontal',16)}</button></div>
    <div class="spectrum"></div><div class="spread"><small>${label(metrics[0])}</small><small>${label(last)}</small></div><small>${ref(filter)} · ${metrics.length}/${countries.length}</small></div>`:''}
    ${earth.time!==null?`<div><label>${sunLabel} · <output id="utc">${clock('UTC',earth.time)}</output> UTC<input id="time" type="range" min="0" max="1440" step="10" value="${solar}"></label></div>`:''}
    ${!filter&&earth.time===null?`<button class="chip" data-action="solar">${icon('sun',17)}${sunLabel}</button>`:''}
  </div>`
  if($('#time'))$('#time').oninput=e=>{
    solar=Number(e.target.value)
    earth.time=Date.now()+solar*60000
    $('#utc').textContent=clock('UTC',earth.time)
    earth.paint(true)
  }
  tools();earth.paint()
}
const chartLabels={
  salary:n.salary,rent:n.rent,sun:n.sun,crime:n.crime,coffee:t('Café','Coffee','Café'),meal:t('Repas','Meal','Comida'),
  utilities_monthly:t('Charges','Utilities','Gastos'),transport_pass:t('Abonnement transport','Transit pass','Abono transporte'),
  price_sqm:t('Achat au m²','Price per m²','Precio por m²'),internet_mbps:'Internet',
  mobile:t('Téléphone','Mobile','Móvil'),electricity:t('Électricité','Electricity','Electricidad'),
  health:t('Santé','Healthcare','Salud'),healthcare:t('Santé','Healthcare','Salud'),
  pollution:t('Air','Air quality','Calidad del aire'),airport_access:t('Aéroport','Airport','Aeropuerto'),
  english_level:t('Anglais','English','Inglés'),expat_scene:t('Vie expatriée','Expat scene','Vida expatriada'),
  min_wage:t('Salaire minimum','Minimum wage','Salario mínimo'),income_tax:t('Impôt sur le revenu','Income tax','Impuesto sobre la renta'),
  immigration:t('Immigration','Immigration','Inmigración'),vat:t('TVA','VAT','IVA'),population:t('Population','Population','Población')
}
const safety=t('Sécurité','Safety','Seguridad')
const estimate=t('Estimations WiggMap','WiggMap estimates','Estimaciones WiggMap')
function metricsHTML(p,keys){
  return keys.filter(k=>field(p,k)).map(k=>{
    const f=field(p,k)
    const issue=k==='salary'?p.review.avg_salary:k==='rent'?p.review.rent_studio:null
    const warn=issue==='historical'?t('Valeur d’avant-guerre.','Pre-war figure.','Cifra anterior a la guerra.'):t('Autre montant dans le résumé SEO','Different amount in the SEO summary','Otra cifra en el resumen SEO')+' · '+issue
    return `<details class="stat"><summary><span>${k==='crime'&&p.lead?safety:k==='sun'&&p.lead?t('Climat','Climate','Clima'):chartLabels[k]}</span><b>${issue?'<small class="negative">'+t('À vérifier','Review','Revisar')+' · </small>':''}${esc(f.value)}</b>${icon('chevron-down',16)}</summary>${issue?`<p class="negative">${esc(warn)} · ${t('Écarté des calculs.','Excluded from calculations.','Se excluye del cálculo.')}</p>`:''}<p>${esc(f.hint||p.subtitle||estimate)}</p></details>`
  }).join('')
}
function place(){
  const p=current
  stage.innerHTML=`<article id="dossier">
    <header id="vista" tabindex="-1"></header>
    <section class="atlas-spread" tabindex="-1"><div class="dossier-body">
      <header id="atlas-head"></header><div class="flex pair">
      <button class="cta" data-nav="compare">${icon('scale',18)}${n.compare}</button>
      <button class="pill" data-nav="community">${icon('users-round',18)}Connect</button></div>
      <div id="atlas-day"></div>
      <button class="text" id="atlas-sculpt">${icon('mountain-snow',18)}${reliefTitle}</button>
      <div id="tabs"></div><div id="facts"></div></div></section></article>`
  $('.atlas-spread').append($('#system'))
  tab='overview'
  placeTab()
  endVista=vista(p,{go,popup,notify})
  landing(p,notify)
}
function loadRelief(){
  const p=current,pending=document.createElement('span')
  pending.className='loading'
  pending.textContent=reliefTitle
  stage.replaceChildren(pending)
  arrival=Promise.all([import('./lib/relief.js'),fetchJSON('./mesh/'+p.id+'.json')]).then(async ([mod,data])=>{
    const mesh=await mod.unpack(data)
    if(pending.isConnected)endRelief=mod.relief({stage,p,mesh,go,popup,share})
  }).catch(err=>{
    if(!pending.isConnected)return
    stage.innerHTML=`<div class="stack"><p>${t('Relief indisponible sur cet appareil.','Terrain unavailable on this device.','Relieve no disponible en este dispositivo.')}</p>
      <button class="cta" data-open="${p.id}">${esc(p.name)}</button></div>`
    console.warn(err)
  })
}
function placeTab(){
  const p=current
  const options={overview:t('Repères','Overview','Resumen'),data:t('Données','Data','Datos'),cost:t('Quotidien','Daily life','Vida diaria'),read:t('Récit','Story','Relato')}
  $('#tabs').innerHTML=Object.entries(options).map(([k,label])=>`<button data-tab="${k}" aria-pressed="${tab===k}">${label}</button>`).join('')
  $$('[data-tab]').forEach(el=>el.onclick=()=>{tab=el.dataset.tab;placeTab()})
  const node=$('#facts')
  const near=parent(p).children.filter(k=>k!==p)
  const src=`<button class="text" data-action="about">${icon('info',15)}${estimate} · ${esc(p.updated||(!p.lead?'2026-03-17':n.source))}</button>`
  const more=`<button class="text accent" data-read="${p.lead?p.id:parent(p).id}">${p.lead?n.read:n.guide}${icon('arrow-up-right',16)}</button>`
  if(tab==='overview'){
    node.innerHTML=`${p.zone?thermal(p):''}
      ${near.length?`<h3>${n.cities} · ${esc(parent(p).name)}</h3><div class="city-row">${near.map(k=>`<button data-open="${k.id}">${photo(k)}${esc(k.name)}</button>`).join('')}</div>`:''}
      <div class="wrap reading-actions">${more}
      ${p.zone||p.children.length?`<button class="text accent" data-nav="parallel">${icon('clock-3',16)}${shared} →</button>`:''}</div>
      ${observations(p)}
      <button class="text" id="see-data">${n.source} →</button>`
    bindThermal(node,p)
    $('#see-data').onclick=()=>$('[data-tab=data]').click()
  }else if(tab==='data'){
    node.innerHTML=observations(p,true)+src
  }else if(tab==='cost'){
    if(!p.fields){
      node.innerHTML='<div class="loading">WiggMap</div>'
      loadLegacy().then(()=>{
        if(node.isConnected&&tab==='cost')placeTab()
      }).catch(()=>{
        if(!node.isConnected||tab!=='cost')return
        node.innerHTML=`<button class="pill">${t('Réessayer','Retry','Reintentar')}</button>`
        $('button',node).onclick=placeTab
      })
      return
    }
    node.innerHTML=`<p class="small">${t('Archives éditoriales · périmètres et dates variables. Valeurs écartées des comparaisons.','Editorial archive · dates and definitions vary. Excluded from comparisons.','Archivo editorial · fechas y definiciones variables. No se usa para comparar.')}</p>
      ${metricsHTML(p,['salary','rent','utilities_monthly','electricity','mobile','transport_pass','coffee','meal','price_sqm','internet_mbps','sun','crime','health','healthcare','pollution','airport_access','english_level','expat_scene','min_wage','income_tax','vat','immigration','population'])}
      ${src}<div class="wrap"><button class="text accent" data-nav="work">${icon('briefcase-business',18)}${workTitle} →</button>${more}</div>`
  }else{
    node.innerHTML=`<div id="excerpt" class="prose"></div><div class="wrap">${more}<button class="text" data-nav="stories">${icon('book-open',18)}${storiesTitle}</button></div>`
    const el=$('#excerpt')
    if(p.lead)el.textContent=p.lead
    else if(p.id==='santo-domingo')el.textContent=p.subtitle
    else fetchJSON('/data/details'+(lang==='en'?'':'-'+lang)+'/'+p.id+'.json').then(data=>{
      if(!el.isConnected)return
      const story=String(data.article||'').split(/\n\s*\n/)[0].replace(/^.{0,60}\*\*.*?\*\*\s*\n/u,'').replace(/\*\*/g,'')
      const dish=data.goDeeper?.national_dish
      el.innerHTML=`<p>${esc(story)}</p>${dish?.name?`<h3>${icon('chef-hat')} ${esc(dish.name)}</h3><p>${esc(dish.note)}</p>`:''}`
    }).catch(()=>el.textContent=p.subtitle)
  }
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

function journal(){
  const short=shortlist(),won=stamps()
  stage.innerHTML=`<section class="page-heading spread">
    <div><div class="eyebrow">WiggMap</div><h1>${n.saved}<em>.</em></h1></div>
    <div class="wrap"><button class="pill" data-nav="match">${icon('sparkles',18)}WiggMatch</button><button class="cta" data-action="find">${icon('search',18)}${n.search}</button></div></section>
    <div class="notebook stack"><div id="live-days" hidden></div>
    <p class="small">${t('Tes favoris et tes tampons restent dans ce navigateur.','Your places and stamps stay in this browser.','Tus favoritos y sellos se guardan en este navegador.')}</p>
    <h3>${t('Lieux à garder','Saved places','Lugares guardados')} · ${saved.size}</h3>
    ${saved.size?`<div class="tiles bookshelf">${[...saved].map(k=>tile(db[k])).join('')}</div>`:`<div class="empty-note flex">${icon('bookmark')}${t('Marque une destination pour la retrouver ici.','Bookmark a destination to keep it here.','Marca un destino para guardarlo aquí.')}</div>`}
    ${short.length?`<div class="surface stack"><div class="spread wrap"><h3>WiggLife</h3><button class="text negative" id="clear-short">${n.remove}</button></div>
      <div class="wrap">${short.map(id=>`<button class="chip" data-open="${id}">${esc(db[id].name)}</button>`).join('')}
      <button id="resume" class="text accent">${n.compare} →</button></div><div class="stack" id="next-steps"></div></div>`:''}
    <div class="spread wrap"><h3>${n.passport} · ${won.length}</h3><button class="pill" data-nav="game">${icon('gamepad-2',17)}${n.day}</button></div>
    ${routeLink()}
    ${passport()}
    ${won.length?`<div class="wrap">${won.map(id=>`<button class="stamp" data-open="${id}">${icon('plane',27)}${esc(db[id].name)}<small>${parent(db[id]).iso} · ${Math.abs(db[id].lat).toFixed(2)}°</small></button>`).join('')}</div>`:`<div class="empty-note flex">${icon('ticket-check')}${t('Trouve le signal du jour pour obtenir ton premier tampon.','Find the daily signal to earn your first stamp.','Encuentra la señal del día y consigue tu primer sello.')}</div>`}
    <div class="wrap"><button class="text" data-action="about">${icon('info',17)}${n.source}</button>
    <button class="text" data-nav="stories">${storiesTitle} →</button><button class="text" data-nav="work">${workTitle} →</button>
    <a class="text" href="/${lang}/privacy.html">${t('Confidentialité','Privacy','Privacidad')} ↗</a></div>
    </div>`
  if($('#unsave-season'))$('#unsave-season').onclick=()=>{store.write('season',null);journal()}
  checklist(short,go,notify)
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
