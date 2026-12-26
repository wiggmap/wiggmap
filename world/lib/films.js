import {hasArrival} from './arrival-edition.js'
// Films that may be shown in public. Each source has a licence that allows it,
// checked in project-brain/documents-visuels.md. The montage of a CC BY-SA
// source is shared under the same licence.
import {t,esc} from './catalog.js'
const by=['CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'],sa=['CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/']
const commons='https://commons.wikimedia.org/wiki/File:'
export const films={
  kyoto:{
    // [second, place, kind, author, date, licence, file on Wikimedia Commons]
    shots:[
      [0,'Yasaka, Higashiyama','photo','Basile Morin','2019',sa,'Yasaka-dori_early_morning_with_street_lanterns_and_the_Tower_of_Yasaka_(Hokan-ji_Temple),_Kyoto,_Japan.jpg'],
      [3.5,'Gion','photo','Basile Morin','2019',sa,'Wooden_and_bamboo_facades_of_dwellings_with_sudare_in_a_cobbled_street_of_Gion,_perspective_effect_with_vanishing_point,_Kyoto,_Japan.jpg'],
      [6.5,'Fushimi Inari','film','Nesnad','2015',sa,'Fushimi_Inari-taisha_Senbon_torii_-_one_section_-_2015-12-29.webm'],
      [10,'Nishiki','film','Nesnad','2022',by,'Nishiki_Market_2022_Dec_30.webm'],
      [13.2,t('La rivière Kamo','The Kamo river','El río Kamo'),'film','Nesnad','2022',sa,'Kamogawa_-_scenes_-_2022_01_02.ogg'],
      [16.8,'Togetsu-kyō, Arashiyama','photo','Basile Morin','2019',sa,'Togetsu-kyō_bridge_at_golden_hour,_Kyoto,_Japan.jpg']
    ]
  }
}
export const filmOf=id=>Object.hasOwn(films,id)?films[id]:null
const tall=()=>innerHeight>innerWidth
export const still=id=>`./media/films/${id}-${hasArrival(id)?'arrival-':''}${tall()?'tall':'wide'}.webp`
export const source=(id,shape=tall()?'tall':'wide')=>`./media/films/${id}-${shape}.mp4`
export const credits=id=>`<p>${t('Trois plans filmés et trois photos mises en mouvement, tous pris à Kyoto. Les plans ont été recadrés, stabilisés et harmonisés par WiggMap. Le montage est partagé sous licence CC BY-SA 4.0.','Three filmed shots and three photographs set in motion, all taken in Kyoto. WiggMap cropped, stabilised and graded them. The montage is shared under CC BY-SA 4.0.','Tres planos filmados y tres fotografías puestas en movimiento, todos tomados en Kioto. WiggMap los recortó, estabilizó y armonizó. El montaje se comparte con licencia CC BY-SA 4.0.')}</p>
  <ul class="film-credits">${films[id].shots.map(([,place,kind,author,date,[name,url],file])=>`<li><b>${esc(place)}</b> ${kind==='film'?t('filmé par','filmed by','vídeo de'):t('photographié par','photographed by','foto de')} ${esc(author)}, ${date}. <a href="${esc(commons+encodeURI(file))}" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>, <a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a></li>`).join('')}</ul>`
// Plays muted as soon as it can, in place of the still. Returns null when the
// visitor asked for less motion or less data: the still stays.
export function play(host,id,shape){
  // The card is a still from the walk. The descent is reserved for entry.
  if(hasArrival(id)){
    const img=host.querySelector('img')
    if(img)img.src=still(id)
    return null
  }
  const v=document.createElement('video')
  Object.assign(v,{muted:true,loop:true,playsInline:true,autoplay:true,preload:'auto',disablePictureInPicture:true})
  v.className='film';v.setAttribute('aria-hidden','true');v.tabIndex=-1
  v.src=source(id,shape)
  v.addEventListener('playing',()=>v.classList.add('on'),{once:true})
  host.append(v);v.play().catch(()=>{})
  return v
}
