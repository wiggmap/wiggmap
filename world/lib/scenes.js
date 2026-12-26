// The 76 cities that open with a scene from Flo's chronicles, in the order the
// home page shows them, and the pictures that carry them.
import {fetchJSON,lang,db} from './catalog.js'

// Neighbours in this list are far apart on the map: each swipe is a change of air.
const order=`lisbon tokyo mexico-city istanbul bali new-york chania bangkok rio-de-janeiro kyoto marseille cairns
 buenos-aires izmir miami hanoi barcelona melbourne guadalajara funchal kota-kinabalu montreal athens sao-paulo
 munich jakarta austin thessaloniki medellin osaka dubai porto cancun chiang-mai berlin bariloche hoi-an los-angeles
 heraklion fukuoka salvador-de-bahia toronto george-town madrid sydney cartagena nice yogyakarta hamburg florianopolis
 kuala-lumpur valencia vancouver da-nang mendoza abu-dhabi paris phuket cali cologne perth antalya monterrey hua-hin
 faro bogota ho-chi-minh-city lyon cordoba malaga johor-bahru calgary sharjah surabaya ankara ras-al-khaimah`.split(/\s+/)
const doors=12
let texts
export const hasScene=id=>order.includes(id)
export const readScenes=()=>texts??=fetchJSON('./data/scenes-'+lang+'.json').catch(e=>{texts=undefined;throw e})
export const picture=id=>`./media/cities/${id}.webp`
export const relief=id=>`./media/cities/depth/${id}.webp`
// A different city opens the site each day. The rest follows, as a loop.
export function route(day=Math.floor(Date.now()/86400000)){
  const start=day%doors
  return [...order.slice(start),...order.slice(0,start)].filter(id=>db[id])
}
export function after(id){
  const all=order.filter(k=>db[k])
  return db[all[(all.indexOf(id)+1)%all.length]]
}
