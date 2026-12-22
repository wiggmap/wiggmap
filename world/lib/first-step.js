import {filmLink} from './voyage-status.js'
import {$,$$,t,icon,esc,kind,db,saved,cities,places,normalize,names as n} from './catalog.js'
import {tracks} from './reality-cities.js'
import {todayLink} from './kyoto-thread.js'
import {intention,setIntention} from './direction.js'
import {visits,readVisit} from './reperage.js'

const options={
  curious:['compass',t('Par curiosité','Just curious','Por curiosidad'),
    t('Et si ta meilleure vie se trouvait ailleurs ? Décris ton projet et essaie une journée à Kyoto.','What if your best life were elsewhere? Tell us your plans and try a day in Kyoto.','¿Y si tu mejor vida estuviera en otro lugar? Cuéntanos tus planes y prueba un día en Kioto.')],
  visit:['plane',t('En vacances','On holiday','De vacaciones'),
    t('Choisis une escapade. Repère les rues où flâner et les questions à poser sur place.','Choose a getaway. Find streets to wander and questions to ask when you get there.','Elige una escapada. Encuentra calles para pasear y preguntas para hacer al llegar.')],
  move:['house',t('Pour m’installer','Moving abroad','Para mudarme'),
    t('Compare les budgets, imagine un mardi ordinaire et prépare tes questions pour les habitants.','Compare budgets, picture a typical Tuesday and prepare your questions for locals.','Compara presupuestos, imagina un martes cualquiera y prepara tus preguntas para los vecinos.')]
}
const searchLabel=t('Ta situation ou une ville…','Your plans or a city…','Tu situación o una ciudad…')
const explore=t('Explorer','Explore','Explorar')
const scout=t('Préparer mon repérage','Plan a scouting trip','Preparar mi visita')
const surprise=t('Surprends-moi','Surprise me','Sorpréndeme')
const ideas=t('Pistes à explorer','Ideas to explore','Ideas para explorar')
const matching=t('Trouver ma ville','Find my city','Encontrar mi ciudad')
const tryWords=t('Décrire mes envies à WiggMatch','Tell WiggMatch what I want','Contarle a WiggMatch lo que busco')
const intentions=t('Ton projet','Your plans','Tus planes')
const cityName=id=>esc(db[id].name)

export function startHere(){
  return `<div class="compass-line" role="group" aria-label="${intentions}">
    ${Object.entries(options).map(([id,[glyph,title]])=>`<button data-intent="${id}" aria-pressed="false">${icon(glyph,18)}${title}</button>`).join('')}
  </div>
  <div class="place-finder">
    <form class="place-field" role="search">
      ${icon('search',23)}
      <input id="gateway" role="combobox" aria-controls="waypoints" aria-expanded="false" aria-autocomplete="list" aria-label="${searchLabel}" placeholder="${searchLabel}" maxlength="350" autocomplete="off">
      <button class="find" type="submit" aria-label="${n.search}">${icon('arrow-right',24)}</button>
    </form>
    <div id="waypoints" role="listbox" aria-label="${ideas}" hidden></div>
  </div>
  <div id="start-links"></div><div class="ky-shortcut">${todayLink()}${filmLink('kyoto',t('Les films','Films','Películas'))}</div>`
}

// Each entry is a question, not a city rating or a claim about a district.
const editions=[
  ['bangkok','bangkok-market',
    [t('À l’heure du marché','Market hour','A la hora del mercado'),
     t('Le temps d’une escale','A short stopover','Una escala breve'),
     t('Après le travail','After work','Después del trabajo')],
    [t('Que choisirais-tu au marché si tu n’avais qu’un soir à Bangkok ?','What would you pick at the market with just one night in Bangkok?','¿Qué elegirías en el mercado si solo tuvieras una noche en Bangkok?'),
     t('Qu’aimerais-tu voir à pied et que laisserais-tu pour un autre voyage ?','What would you explore on foot, and what would you leave for another trip?','¿Qué recorrerías a pie y qué dejarías para otro viaje?'),
     t('Avant de choisir un logement, quel trajet entre le travail et le marché accepterais-tu de refaire chaque jour ?','Before choosing a home, which route from work to the market would you make every day?','Antes de elegir vivienda, ¿qué trayecto entre el trabajo y el mercado repetirías a diario?')]],
  ['kyoto','kyoto-tea',
    [t('Derrière le rideau','Behind the curtain','Tras la cortina'),
     t('Un matin sans programme','A morning without a plan','Una mañana sin planes'),
     t('La langue du quotidien','Everyday language','El idioma cotidiano')],
    [t('Dans un salon de thé, que remarques-tu d’abord si tu laisses ton téléphone dans ta poche ?','What do you notice first in a tea house if you keep your phone in your pocket?','¿Qué te llama la atención en una casa de té si dejas el móvil en el bolsillo?'),
     t('Entre deux visites, où aimerais-tu t’asseoir sans regarder l’heure ?','Between visits, where would you sit and lose track of time?','Entre visitas, ¿dónde te sentarías sin mirar el reloj?'),
     t('Commander un thé, appeler un médecin, lire un bail. Pour quoi aurais-tu besoin d’aide en japonais ?','Ordering tea, calling a doctor, reading a lease. Where would you need help in Japanese?','Pedir té, llamar al médico, leer un contrato de alquiler. ¿Cuándo necesitarías ayuda en japonés?')]],
  ['rio-de-janeiro','rio-home',
    [t('À la fenêtre','By the window','Junto a la ventana'),
     t('Au-delà de la plage','Beyond the beach','Más allá de la playa'),
     t('Le prix de la vue','The price of a view','El precio de las vistas')],
    [t('Depuis ta fenêtre à Rio, qu’aimerais-tu entendre au réveil ?','What would you like to hear through your window when you wake up in Rio?','¿Qué te gustaría oír por tu ventana al despertar en Río?'),
     t('Si la pluie changeait tes plans, qu’aimerais-tu trouver à deux pas de ton hébergement ?','If rain changed your plans, what would you want within a short walk of your room?','Si la lluvia cambiara tus planes, ¿qué te gustaría tener a dos pasos de tu alojamiento?'),
     t('Quelle part de ton budget garderais-tu pour sortir, quitte à habiter plus loin de la mer ?','How much would you keep for going out, even if it meant living farther from the sea?','¿Cuánto reservarías para salir aunque supusiera vivir más lejos del mar?')]]
]
export function crossroads(){
  return `<section class="crossroad" tabindex="-1">
    <header><span class="eyebrow">${ideas}</span>
      <h2></h2></header>
    <div class="readings"><div id="city-choices"></div><div id="close-up"></div></div>
  </section>`
}

export function invite({stage,go,search,notify,match}){
  let mode=intention(),selected=mode==='visit'?1:mode==='move'?2:0
  function select(index){
    selected=index
    const [id,asset,,questions]=editions[index]
    const question=questions[Object.keys(options).indexOf(mode)]
    const shot=$('#close-up',stage)
    $$('[data-choice]',stage).forEach(b=>b.ariaPressed=String(+b.dataset.choice===index))
    shot.innerHTML=`<img loading="lazy" decoding="async" alt="" src="./media/cinema/${asset}.webp">
        <small>${t('Illustration IA','AI illustration','Ilustración IA')}</small>
        <div><p>${question}</p>
          <div class="wrap">
          ${mode==='curious'?`<button data-open="${id}">${explore} · ${cityName(id)} ${icon('arrow-up-right',19)}</button>`:
          `<button data-nav="reperage" data-id="${id}">${scout} ${icon('arrow-right',18)}</button>`}
          <button data-nav="community" data-id="${id}">${t('Poser ma question','Ask a question','Hacer mi pregunta')} ${icon('messages-square',17)}</button>
          </div></div>`
  }
  function apply(){
    stage.dataset.intent=mode
    $$('[data-intent]',stage).forEach(b=>b.ariaPressed=String(b.dataset.intent===mode))
    $('#promise').textContent=options[mode][2]
    const latest=visits()[0]
    const resumed=latest&&readVisit(latest)
    $('#start-links').innerHTML=`<button data-nav="${mode==='visit'?'reperage':'match'}">
      ${icon(mode==='visit'?'map':'sparkles',18)}${mode==='visit'?scout:matching}</button>
      ${resumed?`<button data-nav="reperage" data-id="${latest}" data-mode="${resumed.mode}">${icon('bookmark-check',17)}${t('Reprendre','Resume','Retomar')} · ${cityName(latest)}</button>`:
      `<button id="surprise">${icon('shuffle',17)}${surprise}</button>`}`
    const surpriseButton=$('#surprise')
    if(surpriseButton)surpriseButton.onclick=()=>go('place',cities[Math.floor(Math.random()*cities.length)].id)
    const idx=Object.keys(options).indexOf(mode)
    $('.crossroad h2',stage).innerHTML=[
      t('Un autre <em>quotidien.</em>','A different <em>daily life.</em>','Otro <em>día a día.</em>'),
      t('Quelques jours <em>ailleurs.</em>','A few days <em>away.</em>','Unos días <em>fuera.</em>'),
      t('Et si tu <em>restais ?</em>','What if you <em>stayed?</em>','¿Y si te <em>quedaras?</em>')
    ][idx]
    $('#city-choices').innerHTML=editions.map(([id,,titles],i)=>`<button data-choice="${i}" aria-controls="close-up">
     <small>0${i+1}</small><span><b>${cityName(id)}</b>${titles[idx]}</span>${icon('arrow-up-right',22)}</button>`).join('')
    $$('[data-choice]',stage).forEach((b,i)=>b.onclick=()=>select(i))
    select(selected)
  }
  $$('[data-intent]',stage).forEach(b=>b.onclick=()=>{
    mode=b.dataset.intent
    if(!setIntention(mode))notify(t('Ce choix ne sera pas conservé.','This choice won’t be saved.','Esta opción no se guardará.'))
    apply()
  })
  apply()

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
  return ()=>{delete stage.dataset.intent}
}
