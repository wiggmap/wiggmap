// City dispatches are written as text. No raw HTML, remotely loaded embeds,
// invented witnesses, or ambient data fetched from the visitor's device.
import {t,esc,lang} from './catalog.js'
import {streetSources} from './street-sources.js'
import {editionIds,cover,editionDate} from './edition-leads.js'

const stories={
  'rio-de-janeiro':[
    {
      ask:t('Quel repère vois-tu ?','What do you see?','¿Qué referencia ves?'),
      choices:[
        ['A · Praça General Osório',t(
          'Tu es du côté de la place. Sur le chemin qui y mène, repère les cinq panneaux de couleurs signés Alice Klesck. La première exposition de la journée commence sous terre.',
          'You are on the square side. Look for five colourful panels by Alice Klesck along the passage to the square. Your first exhibition of the day starts underground.',
          'Sales hacia la plaza. Fíjate en los cinco paneles de colores de Alice Klesck en el pasillo que lleva a ella. Tu primera exposición del día empieza bajo tierra.')],
        ['E · Lagoa',t(
          'Lagoa. Voilà pourquoi la place manque au rendez-vous. MetrôRio signale des ascenseurs à cet accès et en mezzanine. Si tu en as besoin, mets-toi d’accord sur un point de rencontre de ce côté-ci et vérifie leur fonctionnement avant de partir.',
          'Lagoa. That explains the missing square. MetrôRio lists lifts here and on the mezzanine. If you need one, arrange to meet on this side and check that the lifts are operating before you leave.',
          'Lagoa. Eso explica por qué no ves la plaza. MetrôRio indica ascensores en este acceso y en el entresuelo. Si los necesitas, queda en este lado y comprueba antes de salir que funcionan.')]
      ],
      refs:['osorio']
    },{
      heading:t('Des toiles pour régler une ardoise','Paintings to pay a bar tab','Cuadros para saldar una cuenta'),
      text:t(
        'Pourquoi des tableaux à la sortie du métro ? Riotur raconte qu’à la fin des années 1960, des artistes ont commencé à vendre des toiles sur la place pour payer ce qu’ils devaient aux bars du quartier. Cette histoire de dettes est la version de l’office de tourisme. On lui doit une jolie question. Combien de consommations valait un paysage ?',
        'Why paintings outside a metro station? In Riotur’s telling, artists began selling canvases on the square in the late 1960s to settle their tabs at neighbourhood bars. The story of the debts comes from the city’s tourism office. It leaves one lovely question unanswered. How many drinks was a landscape worth?',
        '¿Por qué hay cuadros a la salida del metro? Según cuenta Riotur, a finales de los años sesenta unos artistas comenzaron a vender sus cuadros en la plaza para pagar lo que debían en los bares del barrio. La historia de las deudas viene de la oficina de turismo y deja una bonita pregunta en el aire. ¿Cuántas copas valía un paisaje?'),
      after:t(
        'La Feira Hippie a rendez-vous le dimanche sur la place. Le même jour, le front de mer d’Ipanema cède des voies aux promeneurs. Avant de louer ici, reviens un jour ouvré à l’heure où tu devras quitter la maison. Tu auras visité deux fois la même rue et essayé deux quartiers.',
        'The Feira Hippie takes over the square on Sundays. On that same day, lanes along Ipanema’s waterfront open up for recreation. Before renting here, come back on a weekday at the time you would leave home. Walk one street twice and you get to try out two neighbourhoods.',
        'La Feira Hippie se celebra los domingos en la plaza. Ese mismo día, en la costa de Ipanema se reservan carriles para el ocio. Antes de alquilar aquí, vuelve un día laborable a la hora en que saldrías de casa. Habrás recorrido dos veces la misma calle y probado dos barrios.'),
      refs:['riofood','ip']
    },{
      heading:t('Et si tu travaillais à Barra ?','What if your job were in Barra?','¿Y si trabajaras en Barra?'),
      text:t(
        'Le métro atteint Jardim Oceânico, à Barra da Tijuca. L’accès C mène à la correspondance avec le BRT. Demande à quelle adresse exacte se trouve ton futur bureau. Si tu dois encore prendre un bus, c’est son dernier départ que tu voudras connaître le soir.',
        'The metro reaches Jardim Oceânico in Barra da Tijuca. Exit C connects to the BRT. Ask for the exact address of your prospective office. If you still need a bus, its last departure could decide when you have to leave work.',
        'El metro llega a Jardim Oceânico, en Barra da Tijuca. El acceso C conecta con el BRT. Pide la dirección exacta de tu futura oficina. Si también necesitas el autobús, te convendrá saber a qué hora pasa el último de vuelta.'),
      refs:['jardim']
    }
  ],
  kyoto:[
    {
      ask:t('Quel mot ajoutes-tu au message ?','Which word do you add?','¿Qué palabra añades al mensaje?'),
      choices:[
        ['Yasaka-jinja',t(
          'Le sanctuaire. Si quelqu’un te répond avec une photo de la pagode, vous vous êtes donné deux rendez-vous différents.',
          'The shrine. If your friend replies with a picture of the pagoda, you’ve picked two different meeting places.',
          'El santuario. Si te responden con una foto de la pagoda, habéis elegido dos puntos de encuentro distintos.')],
        ['Yasaka-no-tō',t(
          'La pagode de Hōkan-ji, entre le sanctuaire Yasaka et le temple Kiyomizu-dera. Pour situer ses 46 mètres de haut sur un plan, cherche aussi le nom du temple.',
          'The pagoda of Hōkan-ji, between Yasaka Shrine and Kiyomizu-dera Temple. To find the 46-metre tower on a map, try the temple’s name too.',
          'La pagoda de Hōkan-ji, entre el santuario Yasaka y el templo Kiyomizu-dera. Para encontrar sus 46 metros de altura en el mapa, busca también el nombre del templo.')]
      ],
      refs:['hokan']
    },{
      heading:t('Le nom sous les pieds','A name beneath your feet','Un nombre bajo los pies'),
      text:t(
        'Sur la voie pavée de Nene-no-Michi, on marche sur une adresse qui tient de la biographie. Nene, épouse de Toyotomi Hideyoshi, a passé les dernières années de sa vie ici. Le guide de Kyoto donne même son autre nom, Kitanomandokoro. Si la rue est encombrée, il propose de décaler la promenade d’une rue vers l’est, sur Shimogawa-dori.',
        'On the paving stones of Nene-no-Michi you are walking down an address that doubles as a biography. Nene, wife of Toyotomi Hideyoshi, spent her last years here. The Kyoto guide gives her other name too, Kitanomandokoro. When the street fills up, the guide suggests moving one street east to Shimogawa-dori.',
        'En el empedrado de Nene-no-Michi caminas sobre una dirección que también es una biografía. Nene, esposa de Toyotomi Hideyoshi, pasó aquí sus últimos años. La guía de Kioto recoge su otro nombre, Kitanomandokoro. Si hay mucha gente, propone ir una calle más al este, a Shimogawa-dori.'),
      refs:['kcrowd']
    },{
      heading:t('Une autre adresse de Kyoto','Another Kyoto address','Otra dirección de Kioto'),
      text:t(
        'Que mettrais-tu sur une carte postale de la ville au travail ? En 1983, Koichi Tanaka entre chez Shimadzu. Dans son autobiographie, il raconte une erreur de laboratoire en février 1985. Il vient d’utiliser une préparation à la glycérine et à la poudre de cobalt. Il devrait la jeter, s’en désole et cherche plutôt comment la faire sécher. Le mot qu’il choisit pour raconter cette hésitation tient sur la carte. « Mottai-nai ! » Quel gâchis !',
        'What belongs on a postcard of Kyoto at work? Koichi Tanaka joined Shimadzu in 1983. In his autobiography he recalls a laboratory mistake in February 1985. He had used a mixture of glycerin and cobalt powder. The idea of throwing it away bothered him, so he tried to dry it out. His words for that moment of hesitation would fit neatly on the postcard. “Mottai-nai!” What a waste!',
        '¿Qué pondrías en una postal del Kioto que trabaja? Koichi Tanaka entró en Shimadzu en 1983. En su autobiografía cuenta un error de laboratorio de febrero de 1985. Acababa de usar una mezcla de glicerina y polvo de cobalto. Le daba tanta pena tirarla que intentó secarla. La expresión que elige para contar esa vacilación cabe en la postal. «¡Mottai-nai!» ¡Qué desperdicio!'),
      refs:['shim-bio']
    },{
      heading:t('Redescendre à la gare','Back down to the station','De vuelta a la estación'),
      text:t(
        'Pour refaire ce trajet dans l’autre sens depuis la gare de Kyoto, la ville suggère la ligne JR Nara jusqu’à Tofukuji puis le train Keihan jusqu’à Kiyomizu-Gojo. Il reste environ 25 minutes à pied vers le temple, selon le guide. À essayer avec les chaussures de tous les jours.',
        'To make the trip uphill from Kyoto Station, the city suggests the JR Nara Line to Tofukuji and a Keihan train to Kiyomizu-Gojo. The guide estimates about 25 minutes on foot from there to the temple. Try it in the shoes you usually wear.',
        'Para subir desde la estación de Kioto, la ciudad propone la línea JR Nara hasta Tofukuji y un tren Keihan hasta Kiyomizu-Gojo. Según la guía, desde allí quedan unos 25 minutos a pie hasta el templo. Haz la prueba con tu calzado de diario.'),
      after:t(
        'Si un vieux guide te conseille le forfait bus à ¥700, barre la ligne. Ce titre a expiré le 31 mars 2024. Vérifie séparément le tarif de chaque compagnie ferroviaire.',
        'Cross out the ¥700 bus pass if you spot it in an old guide. It expired on 31 March 2024. Check each railway company’s fare separately.',
        'Si una guía antigua te recomienda el pase de autobús de ¥700, táchalo. Caducó el 31 de marzo de 2024. Consulta por separado la tarifa de cada compañía ferroviaria.'),
      refs:['transit','kyoto-passjp']
    }
  ],
  bangkok:[
    {
      ask:t('Un jour de semaine de Nonthaburi à Sathorn. Quel bateau prends-tu ?','A weekday from Nonthaburi to Sathorn. Which boat do you take?','Un día entre semana de Nonthaburi a Sathorn. ¿En qué barco subes?'),
      choices:[
        [t('Jaune','Yellow','Amarillo'),t(
          'L’opérateur affiche 23 bahts pour ce trajet. Si tu fais aussi le retour avec le même service, compte 46 bahts pour les deux traversées.',
          'The operator lists 23 baht for this trip. Take the same service back and your two rides add up to 46 baht.',
          'La compañía indica 23 bahts para el trayecto. Si vuelves en el mismo servicio, son 46 bahts en total.')],
        [t('Rouge','Red','Rojo'),t(
          'L’opérateur affiche 32 bahts, soit 64 bahts pour un aller et un retour au même tarif. Les terminus coïncident. Vérifie les arrêts intermédiaires et le sens de circulation à ton heure de départ.',
          'The operator lists 32 baht, or 64 for two rides at the same fare. The endpoints match. Check intermediate stops and the direction of travel at your departure time.',
          'La compañía indica 32 bahts, o 64 por dos viajes a esa tarifa. Las terminales coinciden. Comprueba las paradas intermedias y el sentido de circulación a la hora de salir.')]
      ],
      refs:['boats']
    },{
      heading:t('Le bateau qu’on reprend','The boat you take again','El barco al que vuelves'),
      text:t(
        'Un trajet à Bangkok peut se raconter à partir d’une femme. En 1971, Khunying Supatra Singholaka a créé la compagnie Chao Phraya Express Boat. Dans sa présentation, la compagnie raconte aussi l’arrivée en 2020 de quatre catamarans climatisés entre Nonthaburi et Sathorn. Entre ces deux dates, presque un demi-siècle. Demain, quand tu ouvriras le plan de la ville, suis le cours de l’eau comme tu suivrais une ligne de métro.',
        'Start a Bangkok commute with a woman’s name. Khunying Supatra Singholaka founded Chao Phraya Express Boat in 1971. The company also describes the introduction of four air-conditioned catamarans between Nonthaburi and Sathorn in 2020. Almost half a century separates those dates. Tomorrow, open a map of Bangkok and follow the river as you would a metro line.',
        'El viaje al trabajo en Bangkok puede empezar con el nombre de una mujer. Khunying Supatra Singholaka fundó Chao Phraya Express Boat en 1971. La naviera también cuenta que en 2020 puso en servicio cuatro catamaranes climatizados entre Nonthaburi y Sathorn. Casi medio siglo separa esas fechas. Mañana abre un plano de Bangkok y sigue el río como seguirías una línea de metro.'),
      refs:['boat']
    },{
      heading:t('Le prix de tes allers-retours','What your round trips add up to','Lo que suman tus idas y vueltas'),
      text:t(
        'Choisis un nombre de jours. L’exercice suppose deux billets par jour sur une même ligne, sans correspondance ni réduction. Tarifs en bahts thaïlandais affichés sur la grille du 23 novembre 2026 pour les jours de semaine. Vérifie le service dans chaque sens avant de choisir un logement.',
        'Pick a number of days. This example assumes two fares per day on one line, without connections or discounts. Prices are in Thai baht from the operator’s weekday listings on the schedule dated 23 November 2026. Check service in each direction before choosing a home.',
        'Elige cuántos días viajarías. El ejemplo supone dos billetes diarios en una misma línea, sin transbordos ni descuentos. Precios en bahts tailandeses según la tabla de días laborables del 23 de noviembre de 2026. Comprueba el servicio en ambos sentidos antes de elegir vivienda.'),
      budget:true,
      refs:['boats']
    }
  ]
}

// Snapshot metadata used by world/tools/check_editions.py. Prices are scoped
// to this exercise only. Do not silently roll them into citywide averages.
export const boatSources={
  boat:{
    label:'Chao Phraya Express Boat · About',
    href:'https://www.chaophrayaexpressboat.com/?lang=en',
    sha256:'4844b9c05a3eb11ec91cfe14016e1982734a8869863632900720898c6026da45',
    passages:['1971 by Khunying Supatra Singholaka','Launching in 2020, the 4 new air-conditioned catamaran boats']
  },
  boats:{
    label:'Chao Phraya Express Boat · Passenger Boat',
    href:'https://www.chaophrayaexpressboat.com/chaophrayaexpressboat?lang=en',
    date:'2026-11-23',
    sha256:'9ac018734d22aac7b89ae35f59a0cfcb5995beb456e45b33d84af54bbdcb32f1',
    passages:['From 23 November 2026 onwards','YELLOW LINENonthaburi-Sathorn Monday-Friday Fare: 23.- Flat rate','RED LINENonthaburi-Sathorn Monday-Friday Fare: 32.- Flat rate']
  }
}

const yellow=23,red=32
function twoFares(days){
  return `<b>${days} ${t('jours','days','días')} · ${days*2} ${t('billets','tickets','billetes')}</b>
    <span>${t('Jaune','Yellow','Amarillo')} · ${days*2} × ${yellow} = ${days*2*yellow} THB</span>
    <span>${t('Rouge','Red','Rojo')} · ${days*2} × ${red} = ${days*2*red} THB</span>
    <strong>${t('Écart','Difference','Diferencia')} · ${days*2*(red-yellow)} THB</strong>`
}
function budget(){
  return `<aside class="river">
    <label for="river-days">${t('Jours de trajet · exemple','Travel days · example','Días de viaje · ejemplo')}</label>
    <input type="range" min="1" max="23" value="10" id="river-days">
    <output for="river-days" id="river-total">${twoFares(10)}</output></aside>`
}
export function bindEdition(chapter){
  const days=chapter.querySelector('#river-days')
  if(days)days.oninput=()=>{chapter.querySelector('#river-total').innerHTML=twoFares(Number(days.value))}
}
const cache=new Map()
function render(key,sources,patterns){
  const meta=cover(key,lang)
  const scenes={kyoto:'kyoto-lane',bangkok:'bangkok-river','rio-de-janeiro':'rio-beach'}
  meta.photo='./media/cinema/'+scenes[key]+'.webp'
  const paragraph=text=>text?'<p>'+esc(text)+'</p>':''
  const html=`<p class="dispatch-lede">${esc(meta.lead)}</p>`+stories[key].map(item=>{
    const route=item.choices?`<section class="fork"><h2>${esc(item.ask)}</h2>${item.choices.map(([label,explanation])=>
      `<details name="way"><summary>${esc(label)}</summary>${paragraph(explanation)}</details>`).join('')}</section>`:''
    const text=item.heading?`<h2>${esc(item.heading)}</h2>${paragraph(item.text)}${paragraph(item.after)}`:''
    const links=item.refs.map(ref=>{
      const doc=streetSources[ref]||boatSources[ref]||sources.docs[ref]
      return `<a href="${esc(doc.href)}" rel="noopener noreferrer" target="_blank">${esc(doc.label||doc.title)}${doc.date?' · '+doc.date:''} ↗</a>`
    }).join('')
    return route+text+(item.budget?budget():'')+`<footer class="dispatch-links">${links}</footer>`
  }).join('')
  // Match exactly the strings indexed by the reading lens, excluding the
  // changing output of the budget exercise. Never reuse the archive's counts.
  const node=document.createElement('template')
  node.innerHTML=html
  const walker=document.createTreeWalker(node.content,NodeFilter.SHOW_TEXT)
  const parts=[]
  while(walker.nextNode()){
    const n=walker.currentNode
    if(!n.parentElement.closest('output'))parts.push(n.data)
  }
  const words=parts.join(' ').trim().split(/\s+/).length
  const hits=Object.values(patterns).map(p=>{
    const re=new RegExp(p,'giu')
    return parts.reduce((s,x)=>s+(x.match(re)?.length||0),0)
  })
  return {meta:{...meta,words},html,hits}
}
export function prepareEditions(library,reading,sources){
  const updated={...library},hits={...reading.hits}
  for(const key of editionIds){
    if(!cache.has(key))cache.set(key,render(key,sources,reading.patterns))
    const entry=cache.get(key)
    updated[key]={...library[key],...entry.meta}
    hits[key]=entry.hits
  }
  return {library:updated,reading:{...reading,hits}}
}
export const editionHTML=key=>cache.get(key)?.html
export const sourceDate=t('Situations imaginées. Sources sous chaque passage, consultées le','Imagined situations. Sources below each passage, checked on','Situaciones imaginadas. Fuentes bajo cada pasaje, consultadas el')+' '+editionDate+'.'
