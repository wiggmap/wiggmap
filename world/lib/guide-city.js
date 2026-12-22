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
const tours=['paris','lyon']
const angles={
  curious:t('Par curiosité','Just curious','Por curiosidad'),
  visit:t('En vacances','On holiday','De vacaciones'),
  move:t('Pour m’installer','Moving here','Para instalarme')
}
export const scout=t('Séjour de repérage','Scouting trip','Viaje de exploración')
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
  paris:[
    t('Où entendrais-tu jouer sous les arcades ?','Where might you hear music under the arches?','¿Dónde podrías oír música bajo los soportales?'),
    t('Une pause au square, place des Vosges ?','A break in the garden at Place des Vosges?','¿Un descanso en el jardín de la plaza de los Vosgos?'),
    t('Trois stations ou un long retour en RER ?','Three stops or a long ride home on the RER?','¿Tres paradas o un largo regreso en RER?')],
  lyon:[
    t('Quel roi a pris la place d’un autre ?','Which king took another’s place?','¿Qué rey ocupó el lugar de otro?'),
    t('Où s’arrêter à l’ombre près des Terreaux ?','Where could you find shade near Place des Terreaux?','¿Dónde descansar a la sombra cerca de Les Terreaux?'),
    t('Un aller-retour en métro avec un seul ticket ?','A round trip on a single metro ticket?','¿Ida y vuelta en metro con un solo billete?')]
}
export function placeQuestion(p,intent,verse){
  return prompts[p.id]?.[position[intent]]||{
    curious:verse||t('Qu’est-ce qui te ferait rester un jour de plus ?','What would make you stay one more day?','¿Qué te haría quedarte un día más?'),
    visit:t('Où poser tes valises pour tout faire à pied ?','Where could you stay and walk everywhere?','¿Dónde alojarte para ir a pie a todas partes?'),
    move:t('À quoi ressemblerait un mardi ordinaire ici ?','What would an ordinary Tuesday look like here?','¿Cómo sería aquí un martes cualquiera?')
  }[intent]
}

let fieldNotes
async function stories(id){
  if(tours.includes(id)){
    const notes=await fetchJSON('./references/tracks/'+id+'.json')
    return ['culture','daily','transit'].map(kind=>{
      const note=notes.find(x=>x.kind===kind)
      return note&&{...note,source:{name:note.source,url:note.url,consulted:note.checked}}
    })
  }
  if(!Object.hasOwn(openings,id))return []
  if(!fieldNotes)fieldNotes=fetchJSON('./references/local-life.json').catch(error=>{
    fieldNotes=null
    throw error
  })
  const notes=(await fieldNotes)[id]
  return openings[id].map(key=>notes.find(note=>note.id===key))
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
export async function localGuide(node,p,angle,onAngle){
  const host=$('.local-guidebook',node)
  if(!p.zone||!host)return
  const fallback=()=>{host.innerHTML=climateLead(p)}
  let notes
  try{notes=await stories(p.id)}catch{fallback();return}
  if(!host.isConnected)return
  // A local note is optional. Only publish excerpts with an attributable source.
  if(notes.length!==3||!notes.every(n=>n?.title?.[lang]&&n.text?.[lang]&&n.source?.name&&/^https:\/\//.test(n.source.url)&&n.source.consulted)){
    fallback()
    return
  }
  host.innerHTML=`<div class="guide-angles">${Object.entries(angles).map(([key,title])=>
    `<button data-angle="${key}" aria-controls="street-note">${title}</button>`).join('')}</div>
    <div id="street-note" aria-live="polite" aria-atomic="true"></div>`
  const controls=Array.from(host.querySelectorAll('[data-angle]'))
  const read=angle=>{
    const {source,title,text}=notes[position[angle]]
    controls.forEach(b=>b.ariaPressed=String(b.dataset.angle===angle))
    $('#street-note',host).innerHTML=`<h3>${esc(title[lang])}</h3><p>${esc(text[lang])}</p>
      <footer><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.name)} ${icon('arrow-up-right',14)}</a>
      <small>${consulted} <time datetime="${esc(source.consulted)}">${esc(source.consulted)}</time></small></footer>`
  }
  controls.forEach(b=>b.onclick=()=>{
    read(b.dataset.angle)
    onAngle(b.dataset.angle)
  })
  read(angle)
}
