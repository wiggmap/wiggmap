import {$,$$,names as n,t,lang,icon,esc,parent,field,fetchJSON,photo,loadLegacy} from './catalog.js'
import {observations,thermal,bindThermal} from './facts.js'
import {workTitle} from './work.js'
import {storiesTitle} from './stories.js'
import {landing} from './landing.js'
import {sets,hasStreet} from './street-places.js'
import {vista,family} from './vista.js'
import {localGuide,scout,placeQuestion} from './guide-city.js'
import {intention} from './direction.js'
import {reliefTitle,withDay} from './crossings.js'
import {moveIn,arrivalTitle} from './move-in.js'
import {evenings} from './after-work.js'
import {studies,studioURL} from './cinema-catalog.js'
import {isReal,realityURL,tracks} from './reality-cities.js'
import {frames,frameURL} from './reality-journal.js'
const shared=t('Vies parallèles','Parallel lives','Vidas paralelas')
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

const call=t('Ce qu’il faut vérifier sur place','What to check locally','Qué comprobar sobre el terreno')
const ask=t('Préparer ma question','Draft my question','Preparar mi pregunta')
const archive=t('Archives','Archive','Archivo')
const gaps=t('Les prix ci-dessous viennent des anciennes fiches. Leurs dates, définitions et sources varient. Ne les utilise pas pour bâtir ton budget.',
  'The figures below come from older guides. Dates, definitions and sources vary. Keep them out of your budget.',
  'Estas cifras proceden de fichas antiguas. Las fechas, definiciones y fuentes varían. Evita usarlas para elaborar tu presupuesto.')
const editorial=t('Archive éditoriale · affirmations à vérifier','Editorial archive · claims require verification','Archivo editorial · afirmaciones por verificar')
const topics={
  housing:[t('Logement','Housing','Vivienda'),t('Avant une visite, demande un décompte écrit du premier versement, de la caution, des frais et des charges. Compare deux annonces pour une même surface dans le quartier visé.',
    'Before a viewing, ask for a written breakdown of the first payment, deposit, fees and bills. Compare two listings of the same size in your target neighbourhood.',
    'Antes de la visita, pide un desglose por escrito del primer pago, fianza, comisiones y suministros. Compara dos anuncios de la misma superficie en el barrio elegido.')],
  transport:[t('Transports','Transport','Transporte'),t('Choisis deux adresses précises. Essaie le trajet un matin de semaine et un soir après la dernière correspondance. Inclus le retour dans ton budget.',
    'Pick two addresses. Try the trip on a weekday morning and after the last connection at night. Budget for the return as well.',
    'Elige dos direcciones. Prueba la ruta una mañana laborable y por la noche tras el último enlace. Presupuesta también la vuelta.')],
  work:[t('Emploi','Work','Empleo'),t('Pour une offre précise, confirme le brut annuel, le nombre de versements et les retenues. Demande à quelle date arrivera le premier salaire.',
    'For a specific offer, confirm annual gross pay, the number of payments and deductions. Ask for the date of the first paycheck.',
    'Para una oferta concreta, confirma el bruto anual, el número de pagas y las retenciones. Pregunta cuándo recibirás el primer sueldo.')],
  care:[t('Santé','Healthcare','Salud'),t('Vérifie par écrit ta date d’affiliation, les exclusions et les avances à régler. Identifie un cabinet qui accepte de nouveaux patients dans ta langue.',
    'Get written confirmation of coverage dates, exclusions and upfront costs. Find a practice taking new patients in your language.',
    'Confirma por escrito la fecha de cobertura, las exclusiones y anticipos. Busca una consulta que admita nuevos pacientes en tu idioma.')],
  school:[t('École','School','Escuela'),t('Contacte deux écoles pour connaître les places disponibles, les conditions d’inscription et les frais annexes. Demande aussi les horaires de garde.',
    'Ask two schools about places, enrolment and extra fees. Check the hours for childcare as well.',
    'Consulta con dos escuelas las plazas, la matrícula y los gastos adicionales. Pregunta por los horarios de cuidado.')],
  paper:[t('Séjour','Residence','Residencia'),t('Avant de réserver, confirme auprès de l’autorité compétente les droits de séjour et de travail pour ton passeport, ton activité et la durée envisagée.',
    'Before booking, confirm residence and work rights with the competent authority for your passport, activity and intended stay.',
    'Antes de reservar, confirma con la autoridad competente los permisos de residencia y trabajo para tu pasaporte, actividad y duración prevista.')],
  night:[t('Sécurité','Safety','Seguridad'),t('Consulte les consignes officielles pour tes dates et les transports locaux. Demande comment rentrer le soir par plusieurs itinéraires.',
    'Review official guidance for your dates and local transit. Ask about several ways to get home at night.',
    'Consulta las recomendaciones oficiales para tus fechas y el transporte local. Pregunta por varias rutas para regresar de noche.')],
  culture:[t('Vie sociale','Social life','Vida social'),t('Repère un rendez-vous régulier adapté à ta langue et à tes horaires. Quelle activité est encore facile à rejoindre après le premier mois ?',
    'Look for a regular gathering that fits your language and schedule. What would still be easy to join after the first month?',
    'Busca una actividad habitual que encaje con tu idioma y horarios. ¿Qué sería fácil seguir haciendo después del primer mes?')]
}
const extra={housing:'compare',work:'work',culture:'stories',transport:'parallel'}
function questions(node,p,go,guide){
  const host=$('.local-questions',node),selector=$('select',host)
  selector.onchange=()=>{
    const k=selector.value
    const to=k==='paper'?parent(p):p
    const link=extra[k]
    const action=k==='transport'&&p.zone?
      `<button class="text" data-nav="reperage" data-id="${p.id}" data-mode="${guide.angle==='visit'?'holiday':'move'}">${scout} ${icon('arrow-up-right',15)}</button>`:
      link&&!(link==='parallel'&&!p.zone&&!p.children.length)?`<button class="text" data-nav="${link}">${({compare:n.compare,work:workTitle,stories:storiesTitle,parallel:shared})[link]} ${icon('arrow-up-right',15)}</button>`:''
    $('.local-check',host).innerHTML=`<p>${topics[k][1]}</p><div class="spread wrap"><button class="text accent" id="ask-here">${icon('messages-square',17)}${ask} · ${esc(to.name)}</button>${action}</div>`
    $('#ask-here',host).onclick=()=>go('community',to.id,false,{topic:k})
  }
  const choose=angle=>{
    const commute=['bangkok','lisbon','new-york','paris','lyon','rio-de-janeiro'].includes(p.id)
    selector.value={curious:'culture',move:!p.zone?'paper':commute?'transport':'housing',visit:'transport'}[angle]
    selector.onchange()
  }
  choose(guide.angle)
  localGuide(node,p,guide.angle,angle=>{
    // Keep this guide in sync without changing the visitor’s global intention.
    guide.angle=angle
    $('#vista .verse').textContent=placeQuestion(p,angle)
    $('#vista [data-nav=reperage]').dataset.mode=angle==='visit'?'holiday':'move'
    choose(angle)
  })
}
const tabs={
  overview:t('Ici','Here','Aquí'),
  move:t('Installation','Moving in','Mudanza'),
  data:t('Données','Data','Datos'),
  read:t('Récit','Story','Relato'),
  cost:archive
}
export function dossier({stage,current:p,go,popup,notify}){
  const params=new URL(location.href).searchParams
  const scene=params.get('scene')
  if(scene==='trial'||scene==='calculator'){
    const pending=document.createElement('span')
    pending.className='loading'
    pending.textContent='WiggMap…'
    stage.replaceChildren(pending)
    let dispose
    document.body.classList.add('in-trial')
    const show=async()=>{
      if(scene==='trial'){
        const {hasDay,lived}=await import('./lived.js')
        if(!pending.isConnected)return
        if(hasDay(p)){
          dispose=lived({mount:stage,p,go,notify,popup})
          return
        }
      }
      const {trial}=await import('./trial.js')
      if(pending.isConnected)dispose=trial({stage,current:p,go})
    }
    show().catch(err=>{
      if(!pending.isConnected)return
      console.error(err)
      pending.innerHTML='<a href="">'+t('Réessayer','Retry','Reintentar')+'</a>'
    })
    return ()=>{document.body.classList.remove('in-trial');dispose?.()}
  }
  let tab=scene==='move-in'?'move':'overview',stopEvening
  const eveningState={},guide={angle:intention()}
  const near=parent(p).children.filter(k=>k!==p)
  const localFrames=isReal(p.id)?frames().filter(f=>tracks[f.track].city===p.id):[]
  const kept=localFrames.find(f=>f.track===params.get('walk')&&String(f.at)===params.get('at'))||localFrames[0]
  const src=`<button class="text" data-action="about">${icon('info',15)}${estimate} · ${esc(p.updated||(!p.lead?'2026-03-17':n.source))}</button>`
  const more=`<button class="text accent" data-read="${p.lead?p.id:parent(p).id}">${p.lead?n.read:n.guide}${icon('arrow-up-right',16)}</button>`
  stage.innerHTML=`<article id="dossier">
    <header id="vista" tabindex="-1"></header>
    <section class="atlas-spread" data-atlas="${family(p)}" tabindex="-1">
      <div class="atlas-intro"><header id="atlas-head"></header>
        <div class="flex pair"><button class="pill" data-nav="compare">${icon('scale',18)}${n.compare}</button>
        <button class="pill" data-nav="community">${icon('users-round',18)}${t('Échanger','Ask someone','Conversar')}</button></div>
      </div>
      <div class="dossier-body">
        <div id="tabs">${Object.entries(tabs).map(([k,label])=>`<button data-tab="${k}" aria-controls="facts">${label}</button>`).join('')}</div>
        <div id="facts"></div>
        <div id="sun-slot"></div>
        <div class="atlas-gates">
        ${isReal(p.id)?`<a class="pill" data-reality="${p.id}" href="${esc(realityURL(p.id,lang))}">${icon('images',17)} Reality · 360°</a>`:''}
        ${kept?`<a class="text frame-return" href="${esc(frameURL(kept))}">${icon('bookmark-check',17)}${t('Retrouver ma vue','Return to my view','Volver a mi vista')} · ${esc(tracks[kept.track].area)}</a>`:''}
        ${hasStreet(p.id)?`<button class="pill street-entry" data-street="${p.id}">${icon('navigation',17)} ${t('Entrer dans','Step into','Entrar en')} ${sets[p.id].name}</button>`:''}
        <button class="pill" id="to-trial"></button>
        <button class="pill" id="atlas-sculpt" data-relief="${p.id}">${icon('mountain-snow',18)}${reliefTitle}</button>
        <div id="atlas-day"></div>
        </div></div>
    </section></article>`
  $('.atlas-spread').append($('#system'))
  if(p.zone&&!hasStreet(p.id)){
    const gates=$('.atlas-gates',stage)
    studies().then(items=>{
      const row=items.find(n=>n.id===p.id)
      if(!row||!gates?.isConnected)return
      const visit=document.createElement('a')
      visit.className='pill street-entry'
      visit.href=studioURL(row.id,lang)
      visit.innerHTML=icon('navigation',17)+esc(t('Balade 3D','3D walk','Paseo 3D')+' · '+row.title[lang])
      gates.prepend(visit)
    })
  }
  // Preserve the selected date for both the regional map and city strip.
  $('.atlas-spread').onclick=e=>{
    const city=e.target.closest('button[data-open]')
    if(!city)return
    e.stopPropagation()
    go('place',city.dataset.open,false,withDay())
  }
  const endVista=vista(p,{go,popup,notify})
  const node=$('#facts'),sun=$('#sun-slot'),gates=$('.atlas-gates')
  $$('[data-tab]',stage).forEach(el=>el.onclick=()=>{
    tab=el.dataset.tab
    placeTab()
    const top=$('#tabs').getBoundingClientRect().top
    if(top<0||top>innerHeight*.42)$('#tabs').scrollIntoView()
  })
  placeTab()
  landing(p,notify)
  if(scene==='move-in'){
    $('[data-tab=move]').focus({preventScroll:true})
    $('#tabs').scrollIntoView({block:'start',behavior:'instant'})
  }
  return ()=>{stopEvening?.();endVista()}

  function openTab(key){
    const button=$('[data-tab='+key+']')
    button.focus({preventScroll:true})
    button.click()
  }
  function placeTab(){
    stopEvening?.()
    $$('[data-tab]',stage).forEach(b=>b.ariaPressed=String(b.dataset.tab===tab))
    // Keep the solar control and immersive links mounted across tab changes.
    node.after(sun,gates)
    if(tab==='overview'){
      const cities=near.length?`<h3>${n.cities} · ${esc(parent(p).name)}</h3><p id="city-evening" class="small"></p><div class="city-row">${near.map(k=>`<button data-open="${k.id}">${photo(k)}${esc(k.name)}<small data-light="${k.id}"></small></button>`).join('')}</div>`:''
      const national=`${observations(p)}<button class="text" id="see-data">${n.source} →</button>`
      node.innerHTML=`${p.zone?'<section class="local-guidebook"></section>':cities||national}
        <div class="local-questions"><label for="local-topic">${call}</label>
          <select id="local-topic">${Object.entries(topics).map(([k,[v]])=>`<option value="${k}">${v}</option>`).join('')}</select>
          <div class="local-check"></div></div>
        <button id="open-arrival"><span>${arrivalTitle}</span>${icon('arrow-right',19)}</button>
        <h3 id="visit-here">${t('Se projeter ici','Picture yourself here','Imagínate aquí')}</h3>
        ${p.zone?cities:''}
        ${p.zone?thermal(p):''}
        <div class="wrap reading-actions">${more}
        ${p.zone||p.children.length?`<button class="text accent" data-nav="parallel">${icon('clock-3',16)}${shared} →</button>`:''}</div>
        ${p.zone||cities?national:''}
        <div id="afterwork"></div>`
      $('#visit-here').after(gates)
      $('#afterwork').after(sun)
      stopEvening=evenings($('#afterwork'),p,popup,go,eveningState)
      bindThermal(node,p)
      questions(node,p,go,guide)
      $('#open-arrival').onclick=()=>openTab('move')
      $('#see-data').onclick=()=>openTab('data')
    }else if(tab==='move'){
      moveIn(node,p,go)
    }else if(tab==='data'){
      node.innerHTML=`<p class="small">${t('Ouvre une ligne pour voir la série, sa définition et sa source. Un chiffre national ne décrit pas ton quartier.',
        'Open a row for its time series, definition and source. National figures do not describe your neighbourhood.',
        'Abre una fila para consultar su serie, definición y fuente. Las cifras nacionales no describen tu barrio.')}</p>`+observations(p,true)
    }else if(tab==='cost'){
      if(!p.fields){
        node.innerHTML='<p class="small">WiggMap…</p>'
        loadLegacy().then(()=>{
          if(node.isConnected&&tab==='cost')placeTab()
        }).catch(()=>{
          if(!node.isConnected||tab!=='cost')return
          node.innerHTML=`<button class="pill">${t('Réessayer','Retry','Reintentar')}</button>`
          $('button',node).onclick=placeTab
        })
        return
      }
      node.innerHTML=`<div class="archival"><p>${gaps}</p>${src}</div>
        ${metricsHTML(p,['salary','rent','utilities_monthly','electricity','mobile','transport_pass','coffee','meal','price_sqm','internet_mbps','sun','crime','health','healthcare','pollution','airport_access','english_level','expat_scene','min_wage','income_tax','vat','immigration','population'])}
        <div class="wrap"><button class="text accent" data-nav="work">${icon('briefcase-business',18)}${workTitle} →</button>${more}</div>`
    }else{
      node.innerHTML=`<div class="archival">${editorial} · ${esc(p.updated||'WiggMap')}</div>
        <div id="excerpt" class="prose"></div><div class="wrap">${more}<button class="text" data-nav="stories">${icon('book-open',18)}${storiesTitle}</button></div>`
      const el=$('#excerpt')
      if(p.lead)el.textContent=p.lead
      else if(p.id==='santo-domingo')el.textContent=p.subtitle
      else fetchJSON('/data/details'+(lang==='en'?'':'-'+lang)+'/'+p.id+'.json').then(data=>{
        if(!el.isConnected)return
        const dish=data.goDeeper?.national_dish
        // Avoid surfacing figures or rankings from the unreviewed statistical preamble.
        const story=String(data.article||'').split(/\n\s*\n/)[0].replace(/^.{0,60}\*\*.*?\*\*\s*\n/u,'').replace(/\*\*/g,'')
        const first=story.match(/^(.+?[.!?])(?:\s|$)/u)?.[1]
        const lede=first&&!/\d|\b(?:plus|most|largest|primera?|première?|second|deuxième|mayor|más|meilleur|best)\b/iu.test(first)?first:''
        const intro=lede||!dish?.name?`<p>${esc(lede||editorial)}</p>`:''
        el.innerHTML=`${intro}${dish?.name?`<h3>${icon('chef-hat')} ${esc(dish.name)}</h3><p>${esc(dish.note||editorial)}</p>`:''}`
      }).catch(()=>el.textContent=p.subtitle)
    }
  }
}
