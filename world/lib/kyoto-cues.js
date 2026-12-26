import {t,esc} from './catalog.js'

const commons='https://commons.wikimedia.org/wiki/File:'
const cc='https://creativecommons.org/licenses/by/'
const platform='Treinstel_30204F_naar_Kashiharajing%C5%AB-mae_als_de_exprestrein_nr._4119_komt_op_spoor_1_te_station_Kintetsu-Tambabashi_binnen,_-zondag_15_november_2020_ca._11%EF%BC%9A45.webm'
const map=t('Carte animée','Animated map','Mapa animado'),photo=t('Photographie aérienne','Aerial photograph','Fotografía aérea')
const market=t('Marché de Nishiki','Nishiki Market','Mercado de Nishiki')
const train=t('À bord du train Eizan','Aboard the Eizan train','En el tren Eizan')
export const chapter=[
  [0,t('Kyoto','Kyoto','Kioto'),map],
  [4,'Arashiyama',photo],
  [6.2,'Kintetsu-Tambabashi',t('Le quai','The platform','El andén')],
  [10,train,t('Dans la ville','Across town','Por la ciudad')],
  [13.4,market,t('Sous la verrière','Under the arcade','Bajo la cubierta')],
  [16.6,'Higashiyama',t('Vers la pagode de Yasaka','Towards Yasaka Pagoda','Hacia la pagoda Yasaka')]
]
const material=[
  [map,'NASA Blue Marble · NASA GIBS MODIS','2002 · 23/11/2026',commons+'Blue_Marble_2002.png','NASA','https://www.earthdata.nasa.gov/eosdis/science-system-description/eosdis-components/gibs'],
  ['Sentinel-2','Contains modified Copernicus Sentinel data 2026','22/12/2026','https://registry.opendata.aws/sentinel-2-l2a-cogs/','Copernicus','https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice'],
  [photo+' · Arashiyama','Bob Tan','02/06/2023',commons+'Aerial_panorama_of_Arashiyama_(%E5%B5%90%E5%B1%B1).jpg','CC BY 4.0',cc+'4.0/'],
  [chapter[2][1],'リリー 鉄道・旅行 / lily Train & Travel','15/11/2020',commons+platform,'CC BY 3.0',cc+'3.0/'],
  [train,'Nesnad','01/01/2022',commons+'Eiden_Main_Line_train_2022_1_1.webm','CC BY 4.0',cc+'4.0/'],
  [market,'Nesnad','30/12/2022',commons+'Nishiki_Market_2022_Dec_30.webm','CC BY 4.0',cc+'4.0/'],
  ['Higashiyama','Ali Alcántara',t('publié le 30/03/2025','published 30 Mar 2025','publicado el 30/03/2025'),'https://www.pexels.com/video/traditional-stroll-in-historic-kyoto-31385434/','Pexels','https://www.pexels.com/license/']
]
export const credits=()=>`<p>${t('Une carte, une photo aérienne animée puis quatre prises de vues réelles. Deux lignes de train, des lieux et des dates différents. Le montage ne retrace pas un trajet continu.','An animated map and aerial photograph lead to four filmed scenes. Two rail lines, different places and dates. The edit does not trace a continuous route.','Un mapa y una foto aérea animados dan paso a cuatro escenas filmadas. Son dos líneas de tren, lugares y fechas distintos. El montaje no representa un trayecto continuo.')}</p>
  <ul class="film-credits">${material.map(([label,author,date,url,license,terms])=>`<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a> · ${esc(author)}, ${date} · <a target="_blank" rel="noopener noreferrer" href="${esc(terms)}">${license}</a></li>`).join('')}</ul>
  <p>${t('Recadrage, stabilisation, mise en mouvement de la photo, étalonnage et montage par WiggMap. Musique et bruitages créés pour le film. Aucun son enregistré sur place.','Cropping, stabilisation, photo animation, grading and edit by WiggMap. Music and effects created for this film. No location sound.','Recorte, estabilización, animación de la foto, color y montaje de WiggMap. Música y efectos creados para la película. Sin sonido directo.')}</p>
  <p>We acknowledge the use of imagery provided by services from NASA’s Global Imagery Browse Services (GIBS), part of NASA’s Earth Science Data and Information System (ESDIS).</p>`
