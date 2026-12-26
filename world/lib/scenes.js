// The 76 cities that open with a scene from Flo's chronicles, in the order the
// home page shows them, and the pictures that carry them.
import {fetchJSON,lang,db,t} from './catalog.js'

// Neighbours in this list are far apart on the map: each swipe is a change of air.
const order=`lisbon mexico-city japan istanbul bali new-york chania bangkok rio-de-janeiro kyoto marseille cairns
 tokyo buenos-aires izmir miami hanoi barcelona melbourne guadalajara funchal kota-kinabalu montreal athens sao-paulo
 munich jakarta austin thessaloniki medellin osaka dubai porto cancun chiang-mai berlin bariloche hoi-an los-angeles
 heraklion fukuoka salvador-de-bahia toronto george-town madrid sydney cartagena nice yogyakarta hamburg florianopolis
 kuala-lumpur valencia vancouver da-nang mendoza abu-dhabi paris phuket cali cologne perth antalya monterrey hua-hin
 faro bogota ho-chi-minh-city lyon cordoba malaga johor-bahru calgary sharjah surabaya ankara ras-al-khaimah`.split(/\s+/)
const doors=12
// Countries with a page of their own, and the words that open them on the home page.
export const lands={
  japan:t('Le train a 1,4 minute de retard, et neuf millions de logements sont vides. Le Japon règle tout à la seconde et se vide doucement.','The train is 1.4 minutes late, and nine million homes stand empty. Japan runs to the second and is slowly emptying out.','El tren llega 1,4 minutos tarde y nueve millones de viviendas están vacías. Japón lo ajusta todo al segundo y se vacía poco a poco.')
}
export const hasLand=id=>Object.hasOwn(lands,id)
let texts
export const hasScene=id=>order.includes(id)
export const readScenes=()=>texts??=fetchJSON('./data/scenes-'+lang+'.json').then(x=>{for(const id in lands)x[id]=['',lands[id]];return x}).catch(e=>{texts=undefined;throw e})
export const picture=id=>`./media/cities/${id}.webp`
export const relief=id=>`./media/cities/depth/${id}.webp`
// A different city opens the site each day. The rest follows, as a loop.
export function route(day=Math.floor(Date.now()/86400000)){
  const start=day%doors
  return [...order.slice(start),...order.slice(0,start)].filter(id=>db[id])
}
export function after(id){
  const all=order.filter(k=>db[k]?.parent)
  return db[all[(all.indexOf(id)+1)%all.length]]
}
