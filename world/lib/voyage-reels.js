import {t,esc} from './catalog.js'

const cc='https://creativecommons.org/licenses/by/4.0/'
const commons='https://commons.wikimedia.org/wiki/File:'
const pexels='https://www.pexels.com/license/'
const pex=(title,url,author,date)=>[title,'https://www.pexels.com/video/'+url+'/',author,date,'Pexels',pexels]
const published=t('Publication','Published','Publicación')
// Each cue starts on the same timeline as the film. Last column is the focal
// point for a tall viewport. A pair tracks a moving subject across a take.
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
    subtitle:t('Au-dessus des canaux','Above the canals','Sobre los canales'),
    teaser:t('Suis la barque en contrebas. Puis lève les yeux vers le grand Bouddha de Wat Paknam.','Follow the boat below. Now look up at the great Buddha of Wat Paknam.','Sigue la barca. Luego levanta la mirada hacia el gran Buda de Wat Paknam.'),
    scenes:[[4,t('Wat Paknam · Phasi Charoen','Wat Paknam · Phasi Charoen','Wat Paknam · Phasi Charoen'),[63,30]]],
    question:t('Et si tu te déplaçais au fil de l’eau ?','What if you got around by boat?','¿Y si te movieras en barco?'),
    action:t('Préparer mon repérage','Plan a scouting trip','Preparar mi visita'),
    stamp:published+' · 2025',
    media:[pex('Aerial View of Bangkok Buddha Statue and Temple','aerial-view-of-bangkok-buddha-statue-and-temple-32150464','LayG Traveller','2025-05-21')]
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
