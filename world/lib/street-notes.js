import {$,$$,t,lang,esc,icon,mark} from './catalog.js'
import {streetSources,streetChecked} from './street-sources.js'
import {visits,nextTuesday,downloadVisits} from './street-calendar.js'
import {serial,atDate,minuteLabel} from './rhythm.js'

const labels={
  home:t('Habiter','Living here','Vivir aquí'),
  culture:t('Culture','Culture','Cultura'),
  transit:t('Transports','Transport','Transporte')
}
const district=t('Carnet de quartier','Neighbourhood notes','Cuaderno de barrio')
const guide=t('Décor inspiré du quartier. Les distances dans la scène sont illustratives.',
  'Inspired by the neighbourhood. Distances in this scene are illustrative.',
  'Escena inspirada en el barrio. Las distancias son ilustrativas.')
const bookmark=t('Le signet garde la ville et son accès au quartier dans ce navigateur.',
  'The bookmark saves the city with its neighbourhood shortcut in this browser.',
  'El marcador guarda la ciudad con su acceso al barrio en este navegador.')
const checked=t('Sources consultées le','Sources checked on','Fuentes consultadas el')
const ask=t('Demander sur Connect','Ask on Connect','Preguntar en Connect')
const testDay=t('Un mardi à l’essai','Try a Tuesday','Probar un martes')
const recollect=t('Raconter mon mardi','Tell my Tuesday story','Contar mi martes')
const read=t('Lire la chronique','Read the city story','Leer la crónica')
const compare=t('Comparer mon budget','Compare my budget','Comparar mi presupuesto')
const info=t('Repères à vérifier avant le départ. Ce schéma ne donne ni distances ni itinéraire accessible garanti.',
  'Check your route before leaving. This diagram shows neither distances nor guaranteed step-free access.',
  'Verifica el trayecto antes de salir. Este esquema no indica distancias ni garantiza una ruta accesible.')
const tryTwo=t('Le même trajet, deux fois','One walk, twice','El mismo paseo, dos veces')
const dateSelect=t('Mardi et dimanche','Tuesday and Sunday','Martes y domingo')
const hourLabel=t('Heure locale','Local time','Hora local')
const calendar=t('Télécharger les deux balades','Download both walks','Descargar ambos paseos')
const calendarHint=t('Deux créneaux libres de 30 min à importer dans ton agenda. Aucune réservation. Vérifie les accès et les conditions sur place.',
  'Two optional 30-minute slots to import into your calendar. No bookings. Check access and conditions locally.',
  'Dos franjas opcionales de 30 min para importar en tu calendario. Sin reservas. Comprueba el acceso y las condiciones locales.')
const pick=t('Quelle sortie choisir ?','Which exit to use?','¿Qué salida elegir?')
const languageDate=new Intl.DateTimeFormat(lang,{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'})
const shortDate=iso=>languageDate.format(serial(iso)*86400000)

const kyoto={
  area:'Higashiyama',
  home:{
    title:t('Rentrer par la pente','The uphill walk home','La cuesta de vuelta'),
    lead:t('Imagine le dernier virage, un sac de courses à chaque main. Quel chemin choisirais-tu sous la pluie ?',
      'Picture the last turn, a bag of groceries in each hand. Which side of the street would you take in the rain?',
      'Imagina la última curva, con una bolsa de la compra en cada mano. ¿Qué lado de la calle elegirías bajo la lluvia?'),
    text:t('Entre Ninenzaka et Sannenzaka, le guide municipal signale des marches. Près de Kiyomizu, il rappelle aussi de laisser le passage libre en prenant des photos.',
      'The city guide notes steps between Ninenzaka and Sannenzaka. Near Kiyomizu it also asks photographers to keep the way clear.',
      'La guía municipal señala escalones entre Ninenzaka y Sannenzaka. Cerca de Kiyomizu también pide dejar paso al hacer fotos.'),
    task:t('Depuis un point public près du logement, chronomètre le retour des courses. Note les marches, les détours et les endroits où tu dois attendre. Garde les entrées libres.',
      'From a public point near the home, time the walk back from the shops. Note steps, detours and places you have to wait. Keep doorways clear.',
      'Desde un punto público junto a la vivienda, mide la vuelta de la compra. Anota escalones, desvíos y esperas. Deja libres las entradas.'),
    docs:['htown','kcrowd']
  },
  culture:{
    title:t('Deux noms pour une pagode','Two names for one pagoda','Dos nombres para una pagoda'),
    lead:t('Tu cherches « Yasaka » sur le plan. Un sanctuaire apparaît. Pourtant, la silhouette que tu suis de toit en toit appartient à un autre lieu.',
      'Search the map for “Yasaka” and you might find a shrine. The silhouette you keep sighting above the roofs belongs to a different place.',
      'Buscas «Yasaka» en el mapa y aparece un santuario. Sin embargo, la silueta que sigues de tejado en tejado pertenece a otro lugar.'),
    text:t('Yasaka-no-tō est le nom familier de la pagode du temple Hōkan-ji. Elle se trouve entre le temple Kiyomizu-dera et le sanctuaire Yasaka-jinja.',
      'Yasaka-no-tō is the local name for the pagoda of Hōkan-ji Temple. It stands between Kiyomizu-dera Temple and Yasaka-jinja Shrine.',
      'Yasaka-no-tō es el nombre popular de la pagoda del templo Hōkan-ji. Se alza entre el templo Kiyomizu-dera y el santuario Yasaka-jinja.'),
    question:t('Qui était Nene, dont une rue porte le nom ?','Who gave Nene-no-Michi its name?','¿Quién dio nombre a Nene-no-Michi?'),
    answer:t('La rue pavée Nene-no-Michi porte le nom de Nene, aussi appelée Kitanomandokoro. Elle passa ses dernières années ici et fit édifier le temple Kōdai-ji en mémoire de son époux, Toyotomi Hideyoshi.',
      'The stone-paved Nene-no-Michi remembers Nene, also known as Kitanomandokoro. She spent her last years here and founded Kōdai-ji Temple in memory of her husband, Toyotomi Hideyoshi.',
      'La calle empedrada Nene-no-Michi recuerda a Nene, también conocida como Kitanomandokoro. Pasó aquí sus últimos años y fundó el templo Kōdai-ji en memoria de su marido, Toyotomi Hideyoshi.'),
    docs:['hokan','kcrowd']
  },
  transit:{
    title:t('Deux chemins vers les hauteurs','Two ways to the hills','Dos caminos hacia las colinas'),
    lead:t('Au départ de Kyoto Station, le guide de la ville signale des encombrements fréquents sur le trajet du bus vers Gojōzaka. Essaie ces deux accès au secteur de Kiyomizu-dera.',
      'The city guide warns of frequent congestion on the bus route from Kyoto Station to Gojōzaka. Compare these two approaches to the Kiyomizu-dera area.',
      'La guía municipal advierte de atascos frecuentes en la ruta de autobús desde Kyoto Station hasta Gojōzaka. Compara estas dos opciones para llegar al sector de Kiyomizu-dera.'),
    question:t('Quelle correspondance ?','Where to change?','¿Dónde cambiar?'),
    routes:[
      [t('Train','Train','Tren'),['Kyoto Station','Tōfukuji','Kiyomizu-Gojō'],['JR Nara','Keihan'],
        t('À Tōfukuji, quitte le réseau JR pour le train Keihan. Kiyomizu-Gojō est une gare. Garde du temps pour la marche jusqu’au temple.',
          'At Tōfukuji, switch from JR to Keihan. Kiyomizu-Gojō is a station. Allow time to continue on foot to the temple.',
          'En Tōfukuji, cambia de JR a Keihan. Kiyomizu-Gojō es una estación. Reserva tiempo para continuar a pie hasta el templo.')],
      [t('Métro','Subway','Metro'),['Kyoto Station','Karasuma Oike','Higashiyama'],['Karasuma','Tōzai'],
        t('À Karasuma Oike, prends la ligne Tōzai. Depuis Higashiyama, le parcours à pied proposé par la ville traverse le parc Maruyama et emprunte Nene-no-Michi.',
          'Change to the Tōzai Line at Karasuma Oike. From Higashiyama, the city’s suggested walk crosses Maruyama Park and follows Nene-no-Michi.',
          'En Karasuma Oike toma la línea Tōzai. Desde Higashiyama, el paseo que sugiere la ciudad cruza el parque Maruyama y recorre Nene-no-Michi.')]
    ],
    docs:['transit','kcrowd']
  }
}
const rio={
  area:'Ipanema',
  home:{
    title:t('Dimanche au balcon','Sunday on the balcony','Domingo en el balcón'),
    lead:t('La mer remplit la fenêtre. Ferme les yeux. Qu’entendrais-tu de ce balcon un mardi, à la même heure ?',
      'The sea fills the window. Close your eyes. What would you hear from this balcony at the same time on a Tuesday?',
      'El mar llena la ventana. Cierra los ojos. ¿Qué oirías desde este balcón un martes a la misma hora?'),
    text:t('Riotur situe la plage entre Arpoador et Jardim de Alah, le long de l’avenue Vieira Souto. Le dimanche, des voies du front de mer sont réservées aux loisirs. Vérifie les restrictions du jour.',
      'Riotur places the beach between Arpoador and Jardim de Alah, along Avenida Vieira Souto. On Sundays, lanes on the waterfront are set aside for recreation. Check the day’s restrictions.',
      'Riotur sitúa la playa entre Arpoador y Jardim de Alah, junto a la avenida Vieira Souto. Los domingos se reservan carriles del paseo marítimo para el ocio. Comprueba las restricciones del día.'),
    task:t('Compare la même marche entre l’avenue Vieira Souto et la rue du logement. Note le bruit, les traversées et les détours. Demande à quelle heure passent les livraisons.',
      'Compare the same walk between Avenida Vieira Souto and the street where you would live. Note noise, crossings and detours. Ask about delivery times.',
      'Compara el mismo paseo entre la avenida Vieira Souto y la calle de la vivienda. Anota ruido, cruces y desvíos. Pregunta por los horarios de reparto.'),
    docs:['ip']
  },
  culture:{
    title:t('Les peintres de la place','The painters in the square','Los pintores de la plaza'),
    lead:t('Pour changer de point de vue sur Ipanema, tourne le dos à la mer. Quel morceau du quartier tiendrait sur une toile ?',
      'For a different view of Ipanema, turn your back to the sea. Which corner of the neighbourhood would fit on a canvas?',
      'Para ver Ipanema desde otro ángulo, da la espalda al mar. ¿Qué rincón del barrio cabría en un lienzo?'),
    text:t('Sur la Praça General Osório, le marché du dimanche a deux noms. Le guide de Riotur présente la Feirarte de Ipanema sous son surnom, la Feira Hippie. Vérifie le calendrier avant de partir.',
      'The Sunday market on Praça General Osório goes by two names. Riotur lists Feirarte de Ipanema under its nickname, Feira Hippie. Check the calendar before going.',
      'El mercado dominical de la Praça General Osório tiene dos nombres. Riotur presenta la Feirarte de Ipanema por su apodo, Feira Hippie. Comprueba el calendario antes de salir.'),
    question:t('Pourquoi vendre des tableaux ici ?','Why sell paintings here?','¿Por qué vender cuadros aquí?'),
    answer:t('Riotur raconte qu’à la fin des années 1960, des artistes ont commencé à vendre des tableaux sur cette place pour régler leurs ardoises dans les bars du quartier. Et sur le chemin du métro vers la place, MetrôRio signale cinq panneaux colorés signés Alice Klesck.',
      'Riotur tells of artists who began selling paintings in this square in the late 1960s to settle their tabs at neighbourhood bars. On the way from the metro to the square, MetrôRio describes five colourful panels by Alice Klesck.',
      'Riotur cuenta que, a finales de los años sesenta, unos artistas empezaron a vender cuadros en la plaza para saldar sus deudas en los bares del barrio. De camino del metro a la plaza, MetrôRio señala cinco paneles de colores de Alice Klesck.'),
    docs:['riofood','osorio']
  },
  transit:{
    title:t('Retrouve-moi à la sortie','Meet me at the exit','Nos vemos en la salida'),
    lead:t('« Au métro » laisse beaucoup de place au malentendu. À Ipanema, donne le nom de la station et la lettre de la sortie.',
      '“At the metro” leaves room for confusion. In Ipanema, give both the station name and the exit letter.',
      '«En el metro» deja mucho margen a la confusión. En Ipanema, di el nombre de la estación y la letra de la salida.'),
    question:pick,
    routes:[
      ['General Osório',['Praça General Osório','Rua Jangadeiros','Lagoa'],['A','B','E'],
        t('MetrôRio indique des ascenseurs à l’accès E et à la mezzanine. Pour rejoindre la place du marché, le repère est l’accès A. Vérifie les équipements en service.',
          'MetrôRio lists lifts at entrance E and the mezzanine. Entrance A is the landmark for the market square. Check which facilities are operating.',
          'MetrôRio indica ascensores en el acceso E y el entresuelo. Para la plaza del mercado, la referencia es el acceso A. Comprueba qué equipos funcionan.')],
      ['Nossa Senhora da Paz',['Joana Angélica','Maria Quitéria'],['A','B'],
        t('La fiche de MetrôRio indique deux horaires contradictoires pour l’accès B. Pour rentrer le soir, confirme l’ouverture auprès du personnel plutôt que de retenir une heure incertaine.',
          'MetrôRio’s page gives conflicting hours for entrance B. For an evening return, confirm opening times with staff.',
          'La ficha de MetrôRio indica horarios contradictorios para el acceso B. Si vuelves de noche, confirma la apertura con el personal.')]
    ],
    docs:['osorio','paz']
  }
}

// Small lino-cut ornaments for these two field guides. No external images.
function vignette(japan){
  const layers=['#ffead2','#ffc089','#dd7159','#a83c36','#263d49']
  if(japan)return `<svg class="lane-print" width="172" height="102" viewBox="0 0 172 102" aria-hidden="true">
    <circle cx="92" cy="50" r="44" fill="${layers[2]}"/>
    <path d="M5 86Q40 52 67 67Q92 80 121 63Q144 48 167 72L167 90H5" fill="#ecaf80"/>
    <path d="M5 93Q39 61 74 79T165 69V93H5" fill="${layers[3]}"/>
    <g transform="translate(95 3)" fill="${layers[4]}">
      <path d="M0 0L2 24H-2Z"/>
      ${[0,1,2,3,4].map(i=>`<g transform="translate(0 ${19+i*14}) scale(${.78+i*.06} 1)">
        <path d="M0 0Q-16 13-38 10L-30 14H-18V19H18V14H30L38 10Q16 13 0 0"/>
        <path d="M-14 15H-10V18H-14ZM10 15H14V18H10Z" fill="#ffd1a0"/></g>`).join('')}
    </g><path d="M0 97H172" stroke="${layers[4]}"/><path d="M12 37H55M42 25H71M114 43H154" stroke="#fff4e6" stroke-width="2"/></svg>`
  return `<svg class="lane-print" width="172" height="102" viewBox="0 0 172 102" aria-hidden="true">
    <circle cx="96" cy="49" r="42" fill="#fcb158"/>
    <path d="M0 67Q24 62 37 52Q49 50 58 55Q79 55 96 40L104 41Q112 39 134 50T172 55V70H0Z" fill="#66b09f"/>
    <path d="M0 70L10 65Q23 50 38 47L48 46Q61 37 69 47L82 57Q97 66 109 62L131 59Q150 44 172 62V72H0Z" fill="#126c71"/>
    <path d="M47 22Q51 22 55 26Q57 21 63 21M20 30Q25 30 28 34Q30 29 36 29" stroke="#03495b" stroke-width="2" fill="none"/>
    <g stroke="#03495b" fill="none" stroke-width="3">
    ${[76,83,90,97].map(y=>`<path d="M2 ${y}q10-6 21 0t21 0t21 0t21 0t21 0t21 0t21 0t21 0"/>`).join('')}</g></svg>`
}
function references(keys){
  return `<details class="lane-fold lane-refs">
    <summary>${icon('book-open',15)} ${checked} ${shortDate(streetChecked)}${icon('chevron-down',15)}</summary>
    ${keys.map(id=>{
      const s=streetSources[id]
      return `<a href="${esc(s.href)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}${s.date?' · '+shortDate(s.date):''} ↗</a>`
    }).join('')}
    <small>${guide}</small></details>`
}
function visitForm(host,p,area,item,go){
  const start=nextTuesday(p)
  const options=Array.from({length:12},(_,k)=>visits(p,atDate(serial(start)+k*7),10)).filter(v=>v.length)
  if(!options.length)return
  host.innerHTML=`<details class="lane-fold"><summary>${icon('calendar-days',17)}${tryTwo}${icon('chevron-down',16)}</summary>
    <p>${item.task}</p>
    <div class="lane-slots">
      <label>${dateSelect}<select id="lane-week">${options.map(pair=>`<option value="${pair[0].day}">${shortDate(pair[0].day)} · ${shortDate(pair[1].day)}</option>`).join('')}</select></label>
      <label>${hourLabel}<select id="lane-hour">${Array.from({length:10},(_,i)=>`<option value="${8+i}" ${i===2?'selected':''}>${minuteLabel(480+i*60)}</option>`).join('')}</select></label>
    </div>
    <button class="lane-calendar">${icon('calendar-check-2',17)}${calendar} · .ics</button>
    <small>${calendarHint}</small></details>`
  const pair=()=>visits(p,$('#lane-week',host).value,+$('#lane-hour',host).value)
  $('.lane-calendar',host).onclick=()=>downloadVisits(p,pair(),area+' · '+p.name,item.task)
  $('#lane-trial').onclick=()=>go('place',p.id,false,{scene:'trial',date:pair()[0].day})
}
function transit(host,item,japan){
  host.innerHTML=`<div class="lane-toggle" role="group" aria-label="${item.question}">
    ${item.routes.map(([name],i)=>`<button data-ride="${i}" aria-controls="lane-line">${name}</button>`).join('')}</div>
    <div id="lane-line" aria-live="polite"></div><small>${info}</small>`
  function draw(i){
    $$('[data-ride]',host).forEach((el,k)=>el.ariaPressed=String(i===k))
    const [,names,legs,text]=item.routes[i]
    const line=names.map((name,k)=>`<div>${japan?'':`<b>${legs[k]}</b>`}<span>${name}</span></div>${japan&&legs[k]?`<small>${legs[k]}</small>`:''}`).join('')
    $('#lane-line').innerHTML=`<div class="${japan?'lane-route':'lane-exits'}">${line}</div><p>${text}</p>`
  }
  $$('[data-ride]',host).forEach((el,i)=>el.onclick=()=>draw(i))
  draw(0)
}

export function streetNotes(p,kind,{popup,go}){
  if(!['kyoto','rio-de-janeiro'].includes(p?.id))return
  const japan=p.id==='kyoto'
  const book=japan?kyoto:rio
  const topic=Object.hasOwn(labels,kind)?kind:'home'
  const item=book[topic]
  const intent={home:'tuesday',transit:'transport',culture:'culture'}[topic]
  const follow=topic==='culture'?read:topic==='transit'?compare:testDay
  popup(book.area,`<article class="lane-note ${japan?'lane-japan':'lane-brazil'}">
    <header>
      <div class="lane-stamp">${district} · ${esc(p.name)}</div>
      <h3>${item.title}</h3>${vignette(japan)}
    </header>
    <div class="lane-choice" role="group" aria-label="${district}">
      ${Object.entries(labels).map(([k,label])=>`<button data-leaf="${k}" aria-pressed="${k===topic}">${label}</button>`).join('')}
    </div>
    <div class="lane-copy">
      <p class="lane-lead">${item.lead}</p>
      ${item.text?`<p>${item.text}</p>`:''}
      <div id="lane-tool">${topic==='culture'?`<details class="lane-fold"><summary>${icon('book-open',16)}${item.question}${icon('chevron-down',16)}</summary><p>${item.answer}</p></details>`:''}</div>
      <div class="lane-next">
        <button id="lane-trial">${follow}${icon('arrow-right',17)}</button>
        <button id="lane-ask">${topic==='home'?recollect:ask} ${icon('arrow-up-right',16)}</button>
      </div>
      ${references(item.docs)}
      <footer>${mark(p)}<small>${bookmark}</small></footer>
    </div>
  </article>`)
  const host=$('.lane-note'),tool=$('#lane-tool',host)
  $('#lane-trial',host).onclick=()=>{
    if(topic==='culture')go('reader','',false,{story:p.id})
    else if(topic==='transit')go('compare',p.id)
    else go('place',p.id,false,{scene:'trial'})
  }
  $('#lane-ask',host).onclick=()=>go('community',p.id,false,{topic:intent})
  if(topic==='home')visitForm(tool,p,book.area,item,go)
  if(topic==='transit')transit(tool,item,japan)
  $$('[data-leaf]',host).forEach(b=>b.onclick=()=>{
    if(b.dataset.leaf===topic)return
    streetNotes(p,b.dataset.leaf,{popup,go})
    $('.lane-choice [aria-pressed=true]').focus({preventScroll:true})
  })
  $('footer',host).onclick=e=>{
    if(e.target.closest('.mark'))setTimeout(()=>{if(host.isConnected)$('.mark',host).focus({preventScroll:true})},0)
  }
}
