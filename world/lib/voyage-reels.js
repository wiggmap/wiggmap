import {t,esc} from './catalog.js'

const cc='https://creativecommons.org/licenses/by/4.0/'
const commons='https://commons.wikimedia.org/wiki/File:'
const pexels='https://www.pexels.com/license/'
const pex=(title,url,author,date)=>[title,'https://www.pexels.com/video/'+url+'/',author,date,'Pexels',pexels]
const published=t('Publication','Published','Publicación')
export const reels={
  kyoto:{
    width:44, regional:'2026-11-23', satellite:'2026-12-22',
    subtitle:t('La neige et le rail','Snow on the line','La nieve y el raíl'),
    teaser:t('Entre les arbres enneigés, une cabine approche. Un instant plus tard, les maisons défilent à ta fenêtre.','A cabin approaches above the treetops. Seconds later, houses slip past your window.','Una cabina se acerca sobre las copas de los árboles. Segundos después, las casas pasan ante tu ventana.'),
    scenes:[
      [0,t('Téléphérique d’Eizan','Eizan ropeway','Teleférico de Eizan')],
      [13.3,t('À bord du train Eizan','Aboard the Eizan train','En el tren de Eizan')]
    ],
    question:t('Et si c’était ton trajet du matin ?','What if this were your morning commute?','¿Y si fuera tu trayecto de cada mañana?'),
    action:t('Vivre ma journée à Kyoto','Try a day in Kyoto','Vivir un día en Kioto'),
    stamp:t('1ᵉʳ janvier 2022','1 January 2022','1 de enero de 2022'),
    media:[
      ['Eizan ropeway 2022 1 1',commons+'Eizan_ropeway_2022_1_1.webm','Nesnad','2022-01-01','CC BY 4.0',cc],
      ['Eiden Main Line train 2022 1 1',commons+'Eiden_Main_Line_train_2022_1_1.webm','Nesnad','2022-01-01','CC BY 4.0',cc]
    ]
  },
  bangkok:{
    width:50, regional:'2026-11-21', satellite:'2026-11-21',
    subtitle:t('Dans le courant','Into the flow','A contracorriente'),
    teaser:t('Suis la ligne des voitures entre les tours. Au passage piéton, c’est à toi de traverser.','Follow the line of cars between the towers. At the crossing, it’s your turn.','Sigue la fila de coches entre las torres. En el paso de peatones, te toca cruzar.'),
    scenes:[
      [0,t('Entre les tours','Between the towers','Entre las torres')],
      [5.9,t('Au-dessus du boulevard','Above the boulevard','Sobre la avenida')],
      [10,t('Au passage piéton','At the crossing','En el paso de peatones')]
    ],
    question:t('Quel trajet accepterais-tu de faire tous les jours ?','Which commute could you live with?','¿Qué trayecto harías todos los días?'),
    action:t('Préparer mon repérage','Plan a scouting trip','Preparar mi visita'),
    stamp:published+' · 2024–2026',
    media:[
      pex('Aerial Drone View of Bangkok Cityscape','aerial-drone-view-of-bangkok-cityscape-29553755','LayG Traveller','2024-11-27'),
      pex('Bustling Bangkok Shopping District Aerial View','bustling-bangkok-shopping-district-aerial-view-29927314','LayG Traveller','2024-12-26'),
      pex('Morning Walk Through Bustling City Streets','morning-walk-through-bustling-city-streets-35608286','David Tumpal','2026-01-12')
    ]
  },
  lisbon:{
    width:24, regional:'2026-11-04', satellite:'2026-11-02',
    subtitle:t('À flanc de ville','Along the hillside','Cuesta arriba'),
    teaser:t('Les toits s’effacent. Dans la pente, les rails se rejoignent et une caisse jaune monte vers toi.','The rooftops recede. The tracks meet on a slope and a yellow carriage climbs towards you.','Los tejados se alejan. En la cuesta, los raíles se juntan y un coche amarillo sube hacia ti.'),
    scenes:[
      [0,t('Sur les toits','Above the rooftops','Sobre los tejados')],
      [4.34,t('Dans la pente','On the slope','En la cuesta')],
      [8.64,t('À bord du funiculaire de Bica','Aboard the Bica funicular','En el funicular de Bica')]
    ],
    question:t('En haut ou en bas de la rue, où poser tes valises ?','Up the hill or down by the water?','¿Vivirías arriba o al pie de la cuesta?'),
    action:t('Préparer mon repérage','Plan a scouting trip','Preparar mi visita'),
    stamp:t('Archives','Archive','Archivo')+' · 2016, 2024, 2025',
    media:[
      pex('A city with red roofs and white buildings','a-city-with-red-roofs-and-white-buildings-27404881','Musko io','2024-07-26'),
      pex('Charming Lisbon Tram Ascends Historic Street','charming-lisbon-tram-ascends-historic-street-32018396','Alina Chernii','2025-05-13'),
      ['Lisbon Bica Funicular - Lissabon Seilbahn - Lisszaboni felvonó - Lisboa Carris',commons+'Lisbon_Bica_Funicular_-_Lissabon_Seilbahn_-_Lisszaboni_felvon%C3%B3_-_Lisboa_Carris.webm','jazzcool','2016-03-25','CC BY 3.0','https://creativecommons.org/licenses/by/3.0/']
    ]
  }
}
function link(label,url){
  return `<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)} ↗</a>`
}
export function sources(reel){
  return `<div class="vy-notes">
  <p>${t('Des prises de vue réelles, reliées par des ellipses. La descente est animée à partir de vues satellite de différentes dates. Elle ne décrit pas un trajet exact. Le tracé, les raccords et le son sont des créations pour WiggMap.',
    'Real footage edited across places and times. The descent combines satellite imagery from different dates and does not trace an actual route. The path, transitions and sound were composed for WiggMap.',
    'Imágenes reales unidas por elipsis. El descenso combina imágenes de satélite de distintas fechas y no representa un itinerario exacto. El recorrido, las transiciones y el sonido son creaciones para WiggMap.')}</p>
  <h3>${reel.stamp}</h3>
  ${reel.media.map(([title,url,author,date,license,terms])=>`<p>${link(title,url)}<br>${esc(author)} · ${date} · ${link(license,terms)}</p>`).join('')}
  <p>${reel.media.some(m=>m[4]==='Pexels')?t('Les dates Pexels indiquent la publication. Les dates de tournage de ces plans sont inconnues.','Pexels dates are publication dates. Filming dates for those shots are unknown.','Las fechas de Pexels son de publicación. Se desconoce cuándo se rodaron esas tomas.'):''}
  ${t('Extraits recadrés et étalonnés, avec des ajustements de vitesse ou de stabilisation, sans son original. Les images d’archives ne renseignent pas sur le service actuel des transports.','Cropped, colour-graded excerpts with speed or stabilisation adjustments, without source audio. Archive footage does not establish current transit service.','Recortes con ajustes de color, velocidad o estabilización, sin sonido original. Las imágenes de archivo no indican el servicio de transporte actual.')}</p>
  <h3>${t('De l’orbite au sol','Orbit to ground','De la órbita al suelo')}</h3>
  <p>${link('NASA · Blue Marble 2002',commons+'Blue_Marble_2002.png')} · MODIS · ${t('projection orthographique','orthographic projection','proyección ortográfica')}. ${link('Solar System Scope','https://www.solarsystemscope.com/textures/')} · ${t('textures et nuages animés','textures and animated clouds','texturas y nubes animadas')}, ${link('GeoNames','https://www.geonames.org/')} · ${link('CC BY 4.0',cc)}.</p>
  <p>${link('NASA EOSDIS GIBS · MODIS/Terra · '+reel.regional,'https://www.earthdata.nasa.gov/data/tools/gibs')} · Corrected Reflectance (True Color) · 320 km.</p>
  <p>${link('Sentinel-2 L2A · '+reel.satellite,'https://registry.opendata.aws/sentinel-2-l2a-cogs/')} · ${reel.width} km. ${link('Contains modified Copernicus Sentinel data 2026','https://dataspace.copernicus.eu/terms-and-conditions')}.</p>
  <p lang="en">We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS).</p>
  </div>`
}
