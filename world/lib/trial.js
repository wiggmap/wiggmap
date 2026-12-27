import {$,$$,t,lang,esc,icon,parent,photo,dayKey,fetchJSON} from './catalog.js'
import {safeDate,minuteLabel,serial,dayFrame,localMinute,sunlight} from './rhythm.js'
import {beginTrial,discardTrial,estimateTrial,lightTrial,nextWalk,trialUnits} from './trial-model.js'
import {plan} from './plan.js'
import {defaultCity} from './vista.js'
import {money,climate,numeric} from './facts.js'

const journey=t('Une journée d’essai','A trial day','Un día de prueba')
const next=t('Étape suivante','Next stop','Siguiente parada')
const close=t('Paysage','Landscape','Paisaje')
const dateName=t('Date de la visite','Visit date','Fecha de la visita')
const chosenCity=t('Ville à essayer','City to try','Ciudad de prueba')
const unit=t('Une seule devise, sans conversion','One currency, no conversion','Una sola divisa, sin conversión')
const ask=t('Demander sur Connect','Ask on Connect','Preguntar en Connect')
const download=t('Télécharger ma fiche','Download my notes','Descargar mi ficha')
const move=t('Calculer mon budget d’installation','Calculate moving costs','Calcular mi presupuesto inicial')
const privacy=t('Ces hypothèses restent dans cet onglet jusqu’au rechargement.','Your estimates stay in this tab until you reload.','Tus estimaciones permanecen aquí hasta recargar la página.')
const wipe=t('Effacer mes saisies','Clear my entries','Borrar mis datos')
const confirm=t('Confirmer l’effacement','Confirm deletion','Confirmar el borrado')
const diary=t('Mon bilan','My findings','Mi balance')
const unknown=t('À vérifier','To check','Por verificar')
const duration=m=>m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')
const local=t('Horaires proposés · heure locale','Suggested times · local time','Horarios sugeridos · hora local')
const generic=t('Horaires proposés · à adapter sur place','Suggested times · adjust locally','Horarios sugeridos · adáptalos al lugar')
const il=t('Illustration','Illustration','Ilustración')
const watch=t('Durée du jour au point de l’atlas','Day length at the atlas point','Duración del día en el punto del atlas')
const chapters=[
  [465,'transport',t('Le trajet','The commute','El trayecto'),t('La rue du matin','The morning street','La calle al despertar'),
    t('Pars de la porte du logement que tu envisages. Chronomètre le trajet jusqu’au travail ou à l’école, attente incluse. Reviens par le même chemin.',
    'Start at the door of a home you are considering. Time the trip to work or school, including the wait. Take the same route back.',
    'Sal de la puerta de la vivienda que te interesa. Mide el trayecto al trabajo o al colegio, con la espera incluida. Vuelve por el mismo camino.')],
  [675,'housing',t('Les clés','The keys','Las llaves'),t('La fenêtre ouverte','An open window','La ventana abierta'),
    t('Ouvre la fenêtre pendant la visite. Quels bruits entends-tu ? Demande par écrit le loyer hors charges et le dépôt, séparément.',
    'Open the window during the viewing. What can you hear? Ask for the rent excluding bills and the security deposit in writing, separately.',
    'Abre la ventana durante la visita. ¿Qué oyes? Pide por escrito el alquiler sin gastos y la fianza por separado.')],
  [900,'budget',t('Les courses','Groceries','La compra'),t('Dans ton panier','In your basket','En tu cesta'),
    t('Recompose une semaine de courses pour ton foyer. Relève le prix des quantités que tu achèterais vraiment ici. Garde le ticket et la date.',
    'Recreate a week of groceries for your household. Price the quantities you would actually buy here. Keep the receipt and date.',
    'Reproduce una semana de compra para tu hogar. Anota el precio de las cantidades que comprarías aquí. Guarda el recibo y la fecha.')],
  [1080,'culture',t('Le soir','Evening','La tarde'),t('Du temps dehors','Time outside','Tiempo al aire libre'),
    t('Après la journée et le trajet de retour, reste-t-il assez de jour pour une balade ? Essaie une autre date pour voir la saison changer.',
    'After the day and the trip home, is there still enough daylight for a walk? Try another date to see the season change.',
    'Al terminar la jornada y volver a casa, ¿queda luz para dar un paseo? Cambia la fecha para probar otra estación.')],
  [1260,null,diary,t('Ce que je sais','What I know','Lo que ya sé')]
]
// Editorial invitations. A question to test, not a local service guarantee.
const opening={
  'kyoto':t('La ruelle à vélo','By bike, down a lane','En bici por la callejuela'),
  'tokyo':t('De quai en quai','Platform to platform','De andén en andén'),
  'fukuoka':t('Vers la baie','Towards the bay','Hacia la bahía'),
  'osaka':t('Par quel pont ?','Which bridge?','¿Por qué puente?'),
  'rio-de-janeiro':t('Avant la plage','Before the beach','Antes de la playa'),
  'sao-paulo':t('De l’autre côté de l’avenue','Across the avenue','Al otro lado de la avenida'),
  'florianopolis':t('L’île ou le continent ?','Island or mainland?','¿Isla o continente?'),
  'salvador-de-bahia':t('La ville haute ou basse ?','Upper or lower town?','¿Ciudad alta o baja?'),
  'lisbon':t('Et la montée au retour ?','And the climb home?','¿Y la subida de vuelta?'),
  'porto':t('De part et d’autre du Douro','Across the Douro','A ambos lados del Duero'),
  'paris':t('À pied ou par le métro ?','On foot or by metro?','¿A pie o en metro?'),
  'lyon':t('Entre Rhône et Saône','Between Rhône and Saône','Entre el Ródano y el Saona'),
  'marseille':t('Du port aux collines','From port to hills','Del puerto a las colinas'),
  'nice':t('Un détour par la mer','A detour by the sea','Un desvío por el mar'),
  'istanbul':t('Changer de rive ?','Across the strait?','¿Cruzar el estrecho?'),
  'sydney':t('Et si on prenait le ferry ?','What about the ferry?','¿Y si tomamos el ferri?'),
  'iceland':t('Le chemin en hiver','The winter route','El camino en invierno'),
  'netherlands':t('Le chemin à vélo','The cycle route','El camino en bici'),
  'norway':t('Quand le jour raccourcit','As days grow shorter','Cuando el día se acorta')
}
const field={
  journey:t('Aller simple · min','One way · min','Solo ida · min'),
  rides:t('Allers-retours par semaine','Round trips per week','Idas y vueltas por semana'),
  fare:t('Coût d’un aller-retour','Round trip cost','Coste de ida y vuelta'),
  rent:t('Loyer pour 30 jours','Rent for 30 days','Alquiler por 30 días'),
  deposit:t('Dépôt de garantie','Security deposit','Fianza'),
  basket:t('Courses pour 7 jours','Groceries for 7 days','Compra para 7 días'),
  hour:t('Fin de journée','Finish time','Fin de jornada'),
  outside:t('Balade · min','Walk · min','Paseo · min')
}
const weeks=t('en trajet par semaine','commuting each week','de trayecto por semana')
const weeklyTime=t('Trajets par semaine','Weekly travel time','Tiempo semanal de viaje')
const upfront=t('au premier versement, hors frais','first payment, excluding fees','en el primer pago, sin gastos')
const provision=t('de courses sur 30 jours','for groceries over 30 days','de compra en 30 días')
const extra=t('de jour après le retour','of daylight after getting home','de luz al volver a casa')
const daylight=t('Estimation sur horizon plat, sans météo.','Estimated on a level horizon, regardless of weather.','Estimación en horizonte plano, sin tener en cuenta el tiempo.')
const total=t('Loyer, trajets et courses · 30 jours','Rent, commuting and groceries · 30 days','Alquiler, viajes y compra · 30 días')
const info=t('Trajets et courses sont multipliés par 30/7 à partir d’une semaine type, et arrondis séparément au centième. Eau, énergie, télécoms, santé, frais de séjour et autres dépenses restent à ajouter. Dépôt séparé.',
 'Weekly travel and groceries are multiplied by 30/7 and rounded separately to hundredths. Water, energy, phone, healthcare, residence fees and other expenses still need to be added. Deposit separate.',
 'Se multiplican los viajes y la compra de una semana por 30/7 y se redondean por separado a centésimas. Faltan agua, energía, teléfono, salud, trámites y otros gastos. Fianza aparte.')
const fare=t('Trajets','Commuting','Trayectos')
const fallback=t('L’horloge varie selon la localité. Choisis un rendez-vous régulier près du logement. Jusqu’à quelle heure peux-tu rentrer sans voiture ?',
 'The clock depends on the locality. Find a regular gathering near home. How late can you get back without a car?',
 'La hora depende de la localidad. Busca una actividad periódica cerca de casa. ¿Hasta qué hora puedes volver sin coche?')
const noClock=t('Sans ville de référence, la durée de jour est calculée au point de l’atlas. Le temps de lumière après le travail reste inconnu.',
 'With no reference city, day length is calculated at the atlas point. Daylight after work is unknown.',
 'Sin ciudad de referencia, calculamos la duración del día en el punto del atlas. Se desconoce la luz después del trabajo.')
const valid=t('Vérifie les champs signalés, sans montant négatif et avec deux décimales au maximum.',
  'Check the marked fields. Use non-negative amounts with at most two decimal places.',
  'Revisa los campos marcados. Usa importes no negativos con dos decimales como máximo.')
const intro=t('Quatre moments à essayer dans le même quartier. Utilise tes chiffres ou passe à la suite.',
  'Try four moments in one neighbourhood. Enter your own figures or skip ahead.',
  'Prueba cuatro momentos en un mismo barrio. Usa tus cifras o pasa al siguiente.')
const priceHint=t('Le premier versement suppose un loyer de 30 jours et le dépôt.','The first payment includes 30 days of rent plus the deposit.','El primer pago incluye 30 días de alquiler y la fianza.')
const basketHint=t('Une semaine répétée sur 30 jours, soit × 30/7.','A week repeated over 30 days, multiplied by 30/7.','Una semana repetida durante 30 días, multiplicada por 30/7.')
const ridesHint=t('Même durée au retour. Pour une semaine sans trajet, indique zéro aller-retour.',
 'Same duration each way. Enter zero round trips for a week without travel.',
 'Mismo tiempo de vuelta. Indica cero para una semana sin viajes.')
const note=t('Ce que je veux retenir','What I want to remember','Lo que quiero recordar')
const missing=t('Indique ton aller simple à l’étape 1 pour calculer la lumière disponible.',
 'Enter a one-way time in step 1 to calculate available daylight.',
 'Introduce el tiempo de ida en la etapa 1 para calcular la luz disponible.')
const trySoon=t('Quand ma balade tiendrait-elle de jour ?','When could I walk in daylight?','¿Cuándo podría pasear con luz?')
const absent=t('Aucune date trouvée dans les 365 jours suivants, dans la limite de 2039.','No date found in the next 365 days, up to 2039.','Ninguna fecha en los 365 días siguientes, hasta 2039.')
const nextFit=t('Prochaine date, week-end compris','Next date, including weekends','Próxima fecha, incluidos fines de semana')
const climateNote=t('Température moyenne du mois, jour et nuit','Monthly mean, day and night','Media mensual de día y noche')
const figures=t('Mes hypothèses','My estimates','Mis estimaciones')
const comes=t('Retour à','Home at','Regreso a las')
const works=t('Ta balade tient avant le coucher du soleil.','Your walk fits before sunset.','Te da tiempo a pasear antes del atardecer.')
const late=t('Ta balade ne tient pas entièrement en plein jour.','Part of your walk would fall outside daylight.','No hay luz durante todo el paseo.')
const times=t('Horaires indicatifs. Vérifie les accès, la sécurité et les horaires locaux avant de sortir.',
  'Suggested times only. Check local access, safety and opening hours before going out.',
  'Horarios orientativos. Comprueba el acceso, la seguridad y los horarios locales antes de salir.')
function save(p,date,lines){
  const file=new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'})
  const link=document.createElement('a')
  link.download='WiggMap-'+p.id+'-'+date+'.txt'
  link.href=URL.createObjectURL(file)
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}

export function trial({stage,current,go}){
  const p=defaultCity(current)||current,q=parent(p)
  let d=beginTrial(p.id,plan.currency)
  const params=new URLSearchParams(location.search)
  let date=safeDate(params.get('date'))?params.get('date'):dayKey()
  const dateLong=new Intl.DateTimeFormat(lang,{timeZone:'UTC',weekday:'long',day:'numeric',month:'long'})
  const fmt=v=>v===null?unknown:money(v/100,d.unit,2)
  const clock=()=>d.step===3?d.hour:chapters[d.step][0]
  document.title=journey+' · '+p.name+' · WiggMap'
  stage.innerHTML=`<section id="trial" data-country="${esc(q.iso)}">
    <div class="trial-scene">
      <div id="trial-image">${photo(p,'trial-photo',true)}</div>
      <div class="trial-back"><button id="leave-trial">${icon('arrow-left',17)}${close}</button>
      <span>${esc(p.zone?q.name:q.iso)}</span></div>
      <div class="trial-sky">
        <time id="trial-clock"></time>
        <div class="trial-location"><h1>${esc(p.name)}</h1>
          ${q.children.length>1?`<label>${icon('chevrons-up-down',19)}<select id="trial-city" aria-label="${chosenCity}">${q.children.map(k=>`<option value="${k.id}" ${k===p?'selected':''}>${esc(k.name)}</option>`).join('')}</select></label>`:''}
        </div>
        <div class="trial-meta"><span id="trial-date-name"></span><span id="trial-sun"></span></div>
      </div>
      <div id="trial-frame"></div>
    </div>
    <div class="trial-paper">
      <div class="trial-head"><strong>${journey}</strong>
        <input type="date" aria-label="${dateName}" id="trial-date" min="2020-01-01" max="2039-12-31" value="${date}">
      </div>
      <nav class="trial-rail" aria-label="${journey}">${chapters.map(([hour,,label],i)=>`
        <button data-trial-step="${i}" aria-controls="trial-step"><span>${i===4?icon('notebook-text',17):minuteLabel(hour)}</span>${label}</button>`).join('')}
      </nav>
      <div id="trial-step" tabindex="-1"></div>
      <div class="trial-foot"><div>${icon('lock-keyhole',14)}${privacy}</div>
        <button id="clear-trial">${wipe}</button></div>
    </div>
  </section>`
  const scene=$('#trial'),area=$('#trial-step'),input=$('#trial-date')
  let draw,canvas,raf,observer,frame
  const sky=()=>{
    if(!draw||!frame||!scene.isConnected)return
    const here=1440*frame.n+clock()
    const slot=frame.spans.find(x=>here>=x.start+x.bias&&here<x.end+x.bias)
    if(!slot)return
    draw(frame,here-slot.bias)
    canvas.dataset.ready='true'
  }
  if(p.zone)Promise.all([import('./panorama.js'),fetchJSON('./ridges/'+p.id+'.json')]).then(([{painter},bands])=>{
    if(!scene.isConnected)return
    canvas=document.createElement('canvas')
    canvas.ariaHidden='true'
    $('#trial-image').append(canvas)
    draw=painter(canvas,p,bands)
    observer=new ResizeObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(sky)})
    observer.observe(canvas)
    sky()
  }).catch(()=>canvas?.remove())
  const paint=()=>{
    const k=serial(date)
    frame=p.zone?dayFrame(k,p,p):null
    const s=frame?.sun||sunlight(k,p)
    $('#trial-clock').textContent=minuteLabel(clock())
    $('#trial-date-name').textContent=dateLong.format(k*86400000)
    $('#trial-sun').textContent=watch+' · ≈ '+duration(s.set-s.rise)
    const station=climate(p),month=+date.slice(5,7)-1
    const weather=station?climateNote+' · '+numeric(station.months[month])+' °C · NOAA 1991–2020':''
    $('#trial-frame').innerHTML='<span>'+esc((p.zone?local:generic)+' · '+il)+'</span>'
    if(station)$('#trial-frame').innerHTML+='<span>'+esc(weather)+' · '+esc(station.station)+' · '+numeric(station.distance)+' km</span>'
    $('#trial').dataset.act=d.step
    $('[data-trial-step="3"] span').textContent=minuteLabel(d.hour)
    sky()
  }
  $('#leave-trial').onclick=()=>go('place',current.id,false,{date})
  const selector=$('#trial-city')
  if(selector)selector.onchange=()=>go('place',selector.value,true,{scene:'trial',date})
  input.onchange=()=>{
    if(!safeDate(input.value)){input.value=date;return}
    date=input.value
    const url=new URL(location.href)
    url.searchParams.set('date',date)
    history.replaceState(history.state,'',url)
    paint()
    update()
  }
  const wipeButton=$('#clear-trial')
  wipeButton.onclick=()=>{
    if(wipeButton.textContent!==confirm){wipeButton.textContent=confirm;return}
    discardTrial(p.id)
    d=beginTrial(p.id,plan.currency)
    advance(0)
  }
  wipeButton.onblur=()=>wipeButton.textContent=wipe

  function widget(key){
    const limit={journey:180,rides:7}[key]
    if(key==='hour'||key==='outside'){
      const hours=key==='hour',values=Array.from({length:hours?25:8},(_,k)=>(hours?900:15)+k*15)
      return `<label>${field[key]}<select data-trial="${key}">${values.map(v=>`<option value="${v}" ${d[key]===v?'selected':''}>${hours?minuteLabel(v):v}</option>`).join('')}</select></label>`
    }
    return `<label>${field[key]}${limit?'':' · '+d.unit}<input data-trial="${key}" type="number" step="${limit?1:'.01'}" min="0" max="${limit||99999999.99}" autocomplete="off" inputmode="${limit?'numeric':'decimal'}" placeholder="—" value="${esc(d[key])}"></label>`
  }
  function update(){
    const a=estimateTrial(d)
    const result=$('#trial-result')
    const summary=()=>[
      [field.rent,fmt(a.rent)],
      [fare,fmt(a.travel)],
      [chapters[2][2],fmt(a.food)],
      [weeklyTime,a.weekly===null?unknown:duration(a.weekly)],
      [field.deposit,fmt(a.deposit)]
    ]
    const r=lightTrial(p,date,d)
    const out=r?[duration(r.free)+' '+extra,r.fits?works:late]:[p.zone?missing:noClock]
    if(d.step===4){
      result.innerHTML=`<div>${total}<strong>${fmt(a.subtotal)}</strong></div>
        <dl>${summary().map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <p>${out.join(' · ')}</p><small>${info}</small>`
      $('#trial-export').onclick=()=>{
        const lines=['WiggMap · '+journey+' · '+p.name,date+' · '+d.unit,'',figures]
        for(const [key,name] of Object.entries(field)){
          if(!p.zone&&['hour','outside'].includes(key))continue
          const v=key==='hour'?minuteLabel(d[key]):d[key]
          lines.push(name+' · '+(v==null||v===''?unknown:v))
        }
        lines.push('',total+' · '+fmt(a.subtotal),...summary().map(line=>line.join(' · ')),info,'',...out,daylight,'',times)
        chapters.slice(0,4).forEach(([h,,name,,copy],i)=>{
          lines.push('',minuteLabel(i===3?d.hour:h)+' · '+name,!p.zone&&i===3?fallback:copy)
        })
        lines.push('',note,d.note||'')
        save(p,date,lines)
      }
      return
    }
    if($('[data-trial]:invalid',area)){result.textContent=valid;return}
    const stat=(n,label,details)=>`${n===null?'':`<div><strong>${n}</strong> ${label}</div>`}<small>${details}</small>`
    if(d.step===0)result.innerHTML=stat(a.weekly===null?null:duration(a.weekly),weeks,ridesHint)
    if(d.step===1)result.innerHTML=stat(a.first===null?null:fmt(a.first),upfront,priceHint)
    if(d.step===2)result.innerHTML=stat(a.food===null?null:fmt(a.food),provision,basketHint)
    if(d.step===3){
      result.innerHTML=r?stat(duration(r.free),extra,comes+' '+minuteLabel(localMinute(r.home,p.zone))+' · '+out[1]):out[0]
      result.innerHTML+=`<small>${daylight} <a href="https://gml.noaa.gov/grad/solcalc/solareqns.PDF" target="_blank" rel="noopener noreferrer">NOAA ↗</a></small>`
      if(r&&!r.fits){
        const search=document.createElement('button')
        search.textContent=trySoon
        search.id='trial-find-date'
        result.append(search)
        search.onclick=()=>{
          const when=nextWalk(p,date,d)
          if(!when){
            search.replaceWith(document.createTextNode(absent))
            return
          }
          search.textContent=nextFit+' · '+dateLong.format(serial(when)*86400000)+' →'
          search.onclick=()=>{
            input.value=when
            input.onchange()
            input.focus()
          }
        }
      }
    }
  }
  function advance(i,focus=true){
    d.step=i
    $$('.trial-rail button').forEach((el,k)=>el.ariaPressed=String(i===k))
    const [,,label,title,copy]=chapters[i]
    const controls=[['journey','rides','fare'],['rent','deposit'],['basket'],p.zone?['hour','outside']:[],[]][i]
    const previous=t('Étape précédente','Previous stop','Parada anterior')
    area.innerHTML=`<div class="trial-counter"><span>${i===4?diary:'0'+(i+1)+' / 04   ·   '+label}</span>
      ${i<3?`<label class="trial-unit" title="${unit}"><select aria-label="${unit}" id="trial-unit">${trialUnits.map(u=>`<option ${u===d.unit?'selected':''}>${u}</option>`).join('')}</select></label>`:''}
    </div>
    <h2>${i===0?opening[p.id]||title:title}</h2>
    ${i===4?'':`<p>${!p.zone&&i===3?fallback:copy}</p>
      <div class="trial-fields">${controls.map(widget).join('')}</div>`}
    <div id="trial-result" aria-live="polite"></div>
    ${i===4||(!p.zone&&i===3)?`<label class="trial-note">${note}<textarea id="trial-note" rows="2" maxlength="600" autocomplete="off">${esc(d.note)}</textarea></label>`:''}
    <div class="trial-actions">
      ${i?`<button id="trial-prev" aria-label="${previous}">${icon('arrow-left',18)}</button>`:''}
      ${i===4?`<button id="trial-export">${download} ${icon('file-text',18)}</button>`:
      `<button id="trial-next">${i===3?diary:next} ${icon('arrow-right',18)}</button>`}
      <button id="trial-link">${i===4?move:ask} ${icon('arrow-up-right',16)}</button>
    </div>
    <div class="trial-help">${i===0?intro:i<3?unit:i===3?times:figures+' · '+unit}</div>`
    if(i<3)$('#trial-unit').onchange=e=>{d.unit=e.target.value;advance(i,false);$('#trial-unit').focus()}
    if($('#trial-note'))$('#trial-note').oninput=e=>d.note=e.target.value
    for(const entry of $$('[data-trial]',area))entry.oninput=()=>{
      const k=entry.dataset.trial
      if(entry.tagName==='SELECT'){d[k]=+entry.value;paint()}
      else d[k]=entry.validity.valid?entry.value:''
      update()
    }
    if(i)$('#trial-prev').onclick=()=>advance(i-1)
    if(i!==4)$('#trial-next').onclick=()=>advance(i+1)
    $('#trial-link').onclick=()=>i===4?go('place',p.id,false,{scene:'move-in',date}):go('community',p.id,false,{topic:chapters[i][1]})
    paint()
    update()
    if(focus){
      area.focus({preventScroll:true})
      window.scrollTo({top:0,behavior:'instant'})
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        area.animate?.([{opacity:.32,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'})
    }
  }
  $$('.trial-rail button').forEach((el,i)=>el.onclick=()=>advance(i))
  advance(d.step,false)
  return ()=>{observer?.disconnect();cancelAnimationFrame(raf)}
}
