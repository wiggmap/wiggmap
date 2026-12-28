import {spotlights} from './spotlights.js'
import { $, t, lang, icon, esc, fetchJSON } from './catalog.js'
import { climate, numeric, citation } from './facts.js'

// The cover is an illustration, never evidence for a claim in the guide.
const cinema={
  kyoto:'kyoto-lane', lisbon:'lisbon-horizon', bangkok:'bangkok-night',
  'new-york':'new-york-horizon', 'rio-de-janeiro':'rio-street'
}
export function coverFor(p){
  if(Object.hasOwn(cinema,p.id))return {url:'./media/cinema/'+cinema[p.id]+'.webp',generated:true}
  if(p.id==='paris')return {url:'/assets/hero-france.webp'}
}
const openings={
  kyoto:['kyoto-facade','kyoto-tea','kyoto-housing'],
  lisbon:['lisbon-coffee','lisbon-tram','lisbon-tagus'],
  bangkok:['bangkok-noodles','bangkok-market','bangkok-boat'],
  'new-york':['new-york-deli','new-york-map','new-york-ferry'],
  'rio-de-janeiro':['rio-wall','rio-sunday','rio-metro']
}
export const scout=t('Préparer une visite','Plan a visit','Preparar una visita')
// A question on the cover opens directly onto a sourced observation below.
const position={curious:0,visit:1,move:2}
const prompts={
  kyoto:[
    t('Combien de métiers se cachent derrière une devanture ?','How many crafts can you spot on a shopfront?','¿Cuántos oficios se esconden en una fachada?'),
    t('Que coûte une pause thé avec vue sur le jardin ?','What does tea overlooking a garden cost?','¿Cuánto cuesta tomar el té con vistas al jardín?'),
    t('Tu loues une machiya. Qui répare le toit ?','You rent a machiya. Who fixes the roof?','Alquilas una machiya. ¿Quién arregla el tejado?')],
  lisbon:[
    t('Un expresso dans une ancienne chemiserie ?','An espresso in a former shirt shop?','¿Un café en una antigua camisería?'),
    t('Au retour, où reprendre le tram 28 ?','Where do you catch the 28 tram back?','A la vuelta, ¿dónde se coge el tranvía 28?'),
    t('Et si tu traversais le Tage pour aller travailler ?','What if you crossed the Tagus to get to work?','¿Y si cruzaras el Tajo para ir a trabajar?')],
  bangkok:[
    t('Comment goûter le pad see ew en deux bouchées ?','How would you try pad see ew in two bites?','¿Cómo probar el pad see ew en dos bocados?'),
    t('Ce soir, que commander dans la rue à Yaowarat ?','What would you order tonight on Yaowarat Road?','¿Qué pedirías esta noche en Yaowarat?'),
    t('Quel bateau prendrais-tu pour aller travailler ?','Which boat would you take to work?','¿Qué barco tomarías para ir al trabajo?')],
  'new-york':[
    t('Faire griller son bagel peut-il changer la taxe ?','Can toasting a bagel change the tax?','¿Puede cambiar el impuesto por tostar un bagel?'),
    t('Sur les plans de rue, où est passé le nord ?','Where’s north on a street map?','¿Dónde está el norte en los planos de la calle?'),
    t('Et si ton trajet pour Manhattan se faisait en ferry ?','Would you take the ferry to work in Manhattan?','¿Irías a trabajar a Manhattan en ferri?')],
  'rio-de-janeiro':[
    t('Où se retrouver à Urca en fin de journée ?','Where would you meet friends in Urca at dusk?','¿Dónde quedar con amigos en Urca al atardecer?'),
    t('Le dimanche, comment longer Ipanema à vélo ?','How would you cycle along Ipanema on a Sunday?','¿Cómo recorrer Ipanema en bici un domingo?'),
    t('Quelle sortie de métro pour rentrer chez toi ?','Which subway exit takes you home?','¿Qué salida del metro te lleva a casa?')],
}
export function placeQuestion(p,intent,verse){
  return spotlights[p.id]?.title||prompts[p.id]?.[position[intent]]||verse||''
}

let fieldNotes
export async function localStops(id){
  if(Object.hasOwn(spotlights,id))return [spotlights[id]]
  if(!Object.hasOwn(openings,id))return []
  if(!fieldNotes)fieldNotes=fetchJSON('./references/local-life.json').catch(error=>{
    fieldNotes=null
    throw error
  })
  const notes=(await fieldNotes)[id]||[]
  return notes.filter(n=>n?.title?.[lang]&&n.text?.[lang]&&n.source?.name&&/^https:\/\//.test(n.source.url)&&n.source.consulted)
    .map(n=>({id:n.id,title:n.title[lang],text:n.text[lang],source:n.source}))
}

function climateLead(p){
  const c=climate(p)
  if(!c)return ''
  const month=m=>new Intl.DateTimeFormat(lang,{month:'long',timeZone:'UTC'}).format(Date.UTC(2020,m,1))
  const extremes=[Math.min(...c.months),Math.max(...c.months)]
  if(extremes[0]===extremes[1])return ''
  const title=t('Du mois le plus frais au plus chaud','From coolest to warmest month','Del mes más fresco al más cálido')
  const note=t('Moyennes mensuelles extrêmes','Lowest and highest monthly means','Medias mensuales extremas')
  return `<header><small>${note} · 1991–2020</small><h3>${title}</h3></header>
    <div class="season-pair">${extremes.map(value=>`<span>${month(c.months.indexOf(value))}<strong>${numeric(value)} °C</strong></span>`).join('')}</div>
    <details><summary>NOAA · ${t('Station à','Station','Estación a')} ${numeric(c.distance)} km · ${esc(c.name.replaceAll('_',' '))}</summary>
      ${citation('climate')}</details>`
}

const consulted=t('Consulté le','Accessed','Consultado el')
export async function localGuide(node,p,angle){
  const host=$('.local-guidebook',node)
  if(!p.zone||!host)return
  const notes=await localStops(p.id).catch(()=>[])
  if(!host.isConnected)return
  const chosen=openings[p.id]?.[position[angle]]
  notes.sort((a,b)=>Number(b.id===chosen)-Number(a.id===chosen))
  const copy=({text,source})=>`<p>${esc(text)}</p>
    <footer><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.name)} ${icon('arrow-up-right',14)}</a>
      <small>${consulted} <time datetime="${esc(source.consulted)}">${esc(source.consulted)}</time></small></footer>`
  if(!notes.length){
    host.innerHTML=climateLead(p)
    return
  }
  const [first,...rest]=notes
  host.innerHTML=`<div id="street-note"><h3>${esc(first.title)}</h3>${copy(first)}
    ${rest.map(note=>`<details><summary>${esc(note.title)}</summary>${copy(note)}</details>`).join('')}</div>`
}
