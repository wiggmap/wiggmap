import {t,esc} from './catalog.js'

const cc='https://creativecommons.org/licenses/by/4.0/'
const commons='https://commons.wikimedia.org/wiki/File:'
const pexels='https://www.pexels.com/license/'
const pex=(title,url,author,date)=>[title,'https://www.pexels.com/video/'+url+'/',author,date,'Pexels',pexels]
const published=t('Publication','Published','Publicación')
// Each cue starts on the same timeline as the film. Last column is the focal
// point for a tall viewport. Keys track a moving subject across a take.
export const reels={
  kyoto:{
    width:44, regional:'2026-11-23', satellite:'2026-12-22',
    subtitle:t('Sous les avant-toits','Under the eaves','Bajo los aleros'),
    teaser:t('Un obi noué dans le dos, un sac rouge. Au bout de la rue, la pagode de Yasaka.','A tied obi, a red bag. At the end of the lane, Yasaka Pagoda.','Un obi anudado, un bolso rojo. Al fondo de la calle, la pagoda Yasaka.'),
    scenes:[
      [4,'Higashiyama',[26,58]],
      [13,t('Pagode de Yasaka','Yasaka Pagoda','Pagoda Yasaka'),[40,36]]
    ],
    question:t('À quoi ressemblerait ton matin à Kyoto ?','What would your morning in Kyoto look like?','¿Cómo sería tu mañana en Kioto?'),
    action:t('Vivre ma journée à Kyoto','Try a day in Kyoto','Vivir un día en Kioto'),
    stamp:published+' · 2025',
    media:[
      pex('Traditional Stroll in Historic Kyoto','traditional-stroll-in-historic-kyoto-31385434','Ali Alcántara','2025-03-30'),
      pex('Traditional Kyoto Scene with Kimono and Pagoda','traditional-kyoto-scene-with-kimono-and-pagoda-31385026','Ali Alcántara','2025-03-31')
    ]
  },
  bangkok:{
    width:50, regional:'2026-11-21', satellite:'2026-11-21',
    chapters:true,
    subtitle:t('Du fleuve aux néons','From river to neon','Del río al neón'),
    teaser:t('Embarque sur un canal. Suis un taxi jaune entre les tours. Au bout de la balade, les braises d’un gril de rue.',
      'Ride the canal. Follow a yellow cab between the towers. End the evening by the embers of a street grill.',
      'Sube a una barca. Sigue un taxi amarillo entre las torres. Termina la noche junto a las brasas de una parrilla callejera.'),
    scenes:[
      [4,'Chao Phraya',[48,50]],
      [8,'Wat Paknam',[56,48]],
      [10.6,t('Sur le canal','On the canal','En el canal'),[84,80,68,46,34]],
      [13.6,t('Entre les tours','Between the towers','Entre las torres'),[9,20,43,66,79]],
      [16.4,t('Chinatown de jour','Chinatown by day','Chinatown de día'),[83,87,74]],
      [19.4,t('Chinatown le soir','Chinatown at dusk','Chinatown de noche'),[82,93,91,76,37]],
      [22.6,t('Derrière le tuk-tuk','Behind the tuk-tuk','Tras el tuk-tuk'),[77,65,56,52]],
      [24.6,t('Au marché du soir','At the night market','Mercado nocturno'),[65,59]],
      [27.6,t('Sur le gril','On the grill','En la parrilla'),[45,51]]
    ],
    question:t('Où ferais-tu ta première halte ?','Where would you stop first?','¿Dónde harías tu primera parada?'),
    action:t('Préparer mon repérage','Plan a scouting trip','Preparar mi visita'),
    stamp:published+' · 2024–2025',
    media:[
      pex("Aerial View of Chao Phraya River in Bangkok","aerial-view-of-chao-phraya-river-in-bangkok-32587781","LayG Traveller","2025-06-17"),
      pex("Aerial View of Bangkok Buddha Statue and Temple","aerial-view-of-bangkok-buddha-statue-and-temple-32150464","LayG Traveller","2025-05-21"),
      pex("Vibrant Canal Boat Tour Through Bangkok","vibrant-canal-boat-tour-through-bangkok-33444178","Ruben Boekeloo","2025-08-14"),
      pex("Bustling Bangkok City Street Traffic","bustling-bangkok-city-street-traffic-34424654","kachKonst channel","2025-10-24"),
      pex("Busy Day in Bangkok's Chinatown Traffic","busy-day-in-bangkok-s-chinatown-traffic-30331948","Frank Furness","2025-01-23"),
      pex("A busy street at night with many cars and people","a-busy-street-at-night-with-many-cars-and-people-19781340","Markus Winkler","2024-01-14"),
      pex("Bustling Bangkok Night Street Food Market","bustling-bangkok-night-street-food-market-29799082","LayG Traveller","2024-12-16"),
      pex("Vibrant Thai Night Market Street Food Scene","vibrant-thai-night-market-street-food-scene-29783823","LayG Traveller","2024-12-15"),
      pex("Street Food Skewers at Bangkok Night Market","street-food-skewers-at-bangkok-night-market-29783822","LayG Traveller","2024-12-15")
    ]
  },
  lisbon:{
    width:24, regional:'2026-11-04', satellite:'2026-11-02',
    subtitle:t('Le virage du 28','Around the bend','La curva del 28'),
    teaser:t('Sur la place, cherche un éclat de jaune. Au détour d’une rue, il prend tout le cadre.','Look for a flash of yellow on the square. Around the bend, it fills the frame.','Busca un destello amarillo en la plaza. A la vuelta de la esquina, llena la pantalla.'),
    scenes:[[4,'Praça do Comércio',[20,20]],[11,t('Tramway 28','Tram 28','Tranvía 28'),[20,20]]],
    question:t('À quel arrêt aimerais-tu habiter ?','Which stop would you like to live near?','¿Cerca de qué parada te gustaría vivir?'),
    action:t('Préparer mon repérage','Plan a scouting trip','Preparar mi visita'),
    stamp:published+' · 2023–2024',
    media:[
      pex('The city square in Lisbon, Portugal','the-city-square-in-lisbon-portugal-16549912','Masood Aslami','2023-04-27'),
      pex('Tram 28 Lisbona','tram-28-lisbona-20065698','Maria Stella Inzone','2024-01-31')
    ]
  }
}
function link(label,url){
  return `<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)} ↗</a>`
}
export function sources(reel){
  return `<div class="vy-notes">
  <p>${t('Images filmées sur place. La descente est animée à partir de vues satellite de différentes dates. Elle ne décrit pas un trajet exact. Musique originale générée par IA pour WiggMap. Les sons du tournage ont été retirés.',
    'Real footage filmed on location. The descent combines satellite imagery from different dates and does not trace an actual route. Original AI-generated music for WiggMap replaces location sound.',
    'Vídeos rodados en la ciudad. El descenso combina imágenes de satélite de distintas fechas y no representa un itinerario exacto. Música original generada con IA para WiggMap en lugar del sonido de rodaje.')}</p>
  ${reel.chapters?'<p>'+t(
    'Ce voyage réunit des lieux et des jours différents. Les deux tuk-tuks bleus se répondent au montage. Les ambiances de rue et d’eau sont des créations sonores générées par IA.',
    'These scenes bring together different places and days. The two blue tuk-tuks are linked by the edit. The water and street sounds are AI-generated.',
    'Este viaje reúne lugares y días distintos. El montaje enlaza dos tuk-tuks azules. Los sonidos de la calle y del agua se han creado con IA.')+'</p>':''}
  <h3>${reel.stamp}</h3>
  ${reel.media.map(([title,url,author,date,license,terms])=>`<p>${link(title,url)}<br>${esc(author)} · ${date} · ${link(license,terms)}</p>`).join('')}
  <p>${reel.media.some(m=>m[4]==='Pexels')?t('Les dates Pexels indiquent la publication. Les dates de tournage de ces plans sont inconnues.','Pexels dates are publication dates. Filming dates for those shots are unknown.','Las fechas de Pexels son de publicación. Se desconoce cuándo se rodaron esas tomas.'):''}
  ${t('Plans recadrés et étalonnés, cadence harmonisée. Les images d’archives ne renseignent pas sur le service actuel des transports.','Cropped and colour-graded shots with a common frame rate. Archive footage does not establish current transit service.','Planos reencuadrados con ajustes de color y cadencia. Las imágenes de archivo no indican el servicio de transporte actual.')}</p>
  <h3>${t('De l’orbite au sol','Orbit to ground','De la órbita al suelo')}</h3>
  <p>${link('NASA · Blue Marble 2002',commons+'Blue_Marble_2002.png')} · MODIS · ${t('projection orthographique','orthographic projection','proyección ortográfica')}. ${link('Solar System Scope','https://www.solarsystemscope.com/textures/')} · ${t('textures et nuages animés','textures and animated clouds','texturas y nubes animadas')}, ${link('GeoNames','https://www.geonames.org/')} · ${link('CC BY 4.0',cc)}.</p>
  <p>${link('NASA EOSDIS GIBS · MODIS/Terra · '+reel.regional,'https://www.earthdata.nasa.gov/data/tools/gibs')} · Corrected Reflectance (True Color) · 320 km.</p>
  <p>${link('Sentinel-2 L2A · '+reel.satellite,'https://registry.opendata.aws/sentinel-2-l2a-cogs/')} · ${reel.width} km. ${link('Contains modified Copernicus Sentinel data 2026','https://dataspace.copernicus.eu/terms-and-conditions')}.</p>
  <p lang="en">We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS).</p>
  </div>`
}
