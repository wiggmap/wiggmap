import {covers} from './living-cities.js'
import {$,t,icon,esc,kind,photo,parent,db,saved,cities,places,normalize,names as n} from './catalog.js'
import {tracks} from './reality-cities.js'
import {visits,readVisit} from './reperage.js'

const searchLabel=t('Un pays, une ville, une envie…','A country, a city, a wish…','Un país, una ciudad, un deseo…')
const ideas=t('Pistes à explorer','Ideas to explore','Ideas para explorar')
const tryWords=t('Décrire mes envies à WiggMatch','Tell WiggMatch what I want','Contarle a WiggMatch lo que busco')
const cityName=id=>esc(db[id].name)

const searchName=t('Décris la vie que tu cherches, ou tape une ville','Describe the life you want, or type a city','Describe la vida que buscas o escribe una ciudad')
export function startHere(){
  return `<div class="place-finder">
    <form class="place-field" role="search">
      ${icon('search',23)}
      <input id="gateway" role="combobox" aria-controls="waypoints" aria-expanded="false" aria-autocomplete="list" aria-label="${searchName}" placeholder="${searchLabel}" maxlength="350" autocomplete="off">
      <button class="find" type="submit" aria-label="${n.search}">${icon('arrow-right',24)}</button>
    </form>
    <div id="waypoints" role="listbox" aria-label="${ideas}" hidden></div>
  </div>
  <div class="doors">
    <button data-nav="match">${icon('sparkles',21)}<span>${t('Trouver ma ville','Find my city','Encontrar mi ciudad')}</span></button>
    <span id="doorway"></span>
    <button data-action="expand">${icon('earth',21)}<span>${t('Explorer le globe','Explore the globe','Explorar el globo')}</span></button>
  </div><div id="start-links"></div>`
}

const row=['lisbon','kyoto','rio-de-janeiro','montreal','barcelona','new-york','istanbul','buenos-aires']
export function discover(){
  const shown=row.filter(id=>db[id]).slice(0,8)
  return `<section class="today-in" tabindex="-1">
    <header><h2>${t('Découvrir les <em>villes.</em>','Explore the <em>cities.</em>','Descubre las <em>ciudades.</em>')}</h2>
      <button class="text" data-action="find">${t('Toutes les villes et tous les pays','All cities and countries','Todas las ciudades y países')} ${icon('arrow-right',18)}</button></header>
    <div class="door-row">${shown.map(id=>`<button data-open="${id}">${photo(db[id])}<span><b>${cityName(id)}</b>${esc(parent(db[id]).name)}</span></button>`).join('')}</div>
    <header class="simulation-heading"><div><h2>${t('Essayer le quotidien','Try daily life','Prueba la vida cotidiana')}</h2><p>${t('Des scénarios illustrés pour faire des choix et explorer leurs conséquences.','Illustrated scenarios to explore the consequences of your choices.','Escenarios ilustrados para explorar las consecuencias de tus decisiones.')}</p></div></header>
    <div class="home-simulations">
    <button class="feature" data-nav="living" data-id="bangkok">
      <img src="./media/cinema/bangkok-night.webp" alt="" loading="lazy" decoding="async">
      <span class="feature-text"><small>${t('Simulation interactive','Interactive simulation','Simulación interactiva')}</small>
        <strong>${t('Un mardi <em>à Bangkok.</em>','A Tuesday <em>in Bangkok.</em>','Un martes <em>en Bangkok.</em>')}</strong>
        <span>${t('Choisis où tu habites, ce que tu manges, qui tu retrouves le soir. À la fin, tu sais ce que cette vie coûte, et ce qui peut coincer.','Choose where you live, what you eat, who you meet at night. By the end you know what this life costs, and what could get in the way.','Elige dónde vives, qué comes y a quién ves por la noche. Al final sabrás cuánto cuesta esa vida y qué puede complicarla.')}</span>
        <b>${t('Essayer le scénario','Try the scenario','Probar el escenario')} ${icon('arrow-right',19)}</b></span>
      <small class="feature-ai">${t('Illustration IA','AI illustration','Ilustración IA')}</small></button>
    <div class="tuesdays">${Object.entries(covers).filter(([id])=>id!=='bangkok').slice(-2).map(([id,image])=>`<button data-nav="living" data-id="${id}"><img src="./media/cinema/${image}.webp" alt="" loading="lazy" decoding="async"><span><small>${t('Simuler une journée à','Simulate a day in','Simular un día en')}</small><b>${cityName(id)}</b></span><i>${t('Illustration IA','AI illustration','Ilustración IA')}</i></button>`).join('')}</div>
    </div>
    <div class="ask-line"><p>${t('Une question que personne ne t’a encore éclaircie ?','A question no one has cleared up for you yet?','¿Una duda que nadie te ha resuelto todavía?')}</p>
      <button class="pill" data-nav="community">${icon('messages-square',18)}${t('Demander à quelqu’un sur place','Ask someone who lives there','Preguntar a alguien de allí')}</button></div>
  </section>`
}

export function invite({go,search,match}){
  const latest=visits()[0]
  if(latest&&readVisit(latest))$('#start-links').innerHTML=`<button data-nav="reperage" data-id="${latest}" data-mode="${readVisit(latest).mode}">${icon('bookmark-check',17)}${t('Reprendre mon repérage','Resume my scouting trip','Retomar mi visita')} · ${cityName(latest)}</button>`

  const streets=Object.values(tracks).map(track=>normalize([
    track.fr,track.en,track.es,track.area,...Object.values(track.landmarks||{}),
    ...(track.roads||[]).map(([name])=>name)
  ].join(' ')))
  const form=$('.place-field'),input=$('#gateway'),list=$('#waypoints')
  let rows=[],index=0
  function close(){
    input.ariaExpanded='false'
    input.removeAttribute('aria-activedescendant')
    list.hidden=true
  }
  function highlight(j){
    index=(j+rows.length)%rows.length
    Array.from(list.children).forEach((el,k)=>el.ariaSelected=String(k===index))
    input.setAttribute('aria-activedescendant','waypoint-'+index)
    const selected=list.children[index]
    if(selected.offsetTop<list.scrollTop)list.scrollTop=selected.offsetTop
    else if(selected.offsetTop+selected.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=selected.offsetTop+selected.offsetHeight-list.clientHeight
  }
  function update(){
    const term=normalize(input.value)
    const result=term?places.filter(p=>p.search.includes(term)).sort((a,b)=>a.search.indexOf(term)-b.search.indexOf(term)):
      [...new Set([...visits(),...saved,'kyoto','lisbon','bangkok','paris'])].map(k=>db[k]).filter(Boolean)
    rows=result.slice(0,4).map(p=>[p.parent?'map-pin':'earth',p.name,kind(p),()=>go('place',p.id)])
    const street=term.length>=3&&streets.some(label=>label.includes(term))
    const more=()=>search(null,{term:input.value.trim(),photos:street})
    if(street)rows.push(['map','Reality 360°',t('Rues','Streets','Calles'),more])
    if(term)rows.push(['sparkles',tryWords,'',()=>match(input.value.trim())])
    if(!street)rows.push(['search',term?t('Chercher aussi dans les rues','Include streets in search','Buscar también en las calles'):t('Tous les lieux','All places','Todos los lugares'),'',more])
    list.hidden=false
    input.ariaExpanded='true'
    list.innerHTML=rows.map(([glyph,label,sub],i)=>`<div role="option" id="waypoint-${i}">${icon(glyph,17)} <b>${esc(label)}</b> <span>${esc(sub)}</span>${icon('arrow-up-right',16)}</div>`).join('')
    highlight(0)
  }
  function pick(i){close();rows[i][3]()}
  input.oninput=input.onfocus=update
  input.onclick=()=>{if(list.hidden)update()}
  input.onblur=()=>{if(!list.matches(':active'))close()}
  list.onmousedown=e=>e.preventDefault()
  list.onclick=e=>{
    const i=Array.from(list.children).indexOf(e.target.closest('[role=option]'))
    if(i>=0)pick(i)
  }
  input.onkeydown=e=>{
    if(e.isComposing)return
    if(e.key==='Escape'){e.preventDefault();close()}
    if(['ArrowDown','ArrowUp'].includes(e.key)){
      e.preventDefault()
      if(list.hidden)update()
      else highlight(index+(e.key==='ArrowDown'?1:-1))
    }
  }
  form.onsubmit=e=>{
    e.preventDefault()
    if(!rows.length||(!input.value.trim()&&e.submitter===form.querySelector('button')&&index===0))return search()
    pick(index)
  }
  return ()=>{}
}
