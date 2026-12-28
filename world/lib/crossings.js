import {$,$$,t,esc,icon,dayKey,seed,db,countries,photo,parent,names as n} from './catalog.js'
import {safeDate} from './rhythm.js'

export const crossingsTitle=t('Traversées','Crossings','Travesías')
export const reliefTitle=t('Relief 3D','3D terrain','Relieve 3D')
export const routeNames={
  sun:t('Les heures du soleil','The hours of the sun','Las horas del sol'),
  ice:t('Le bruit de la glace','The sound of ice','El sonido del hielo'),
  coast:t('Les villes du large','Where cities meet the sea','Ciudades frente al mar'),
  peaks:t('Au-dessus des nuages','Above the clouds','Por encima de las nubes'),
  islands:t('La vie insulaire','Island life','La vida en las islas'),
  daily:t('La traversée du jour','Today’s crossing','La travesía de hoy')
}
const routes={
  sun:['japan','brazil','iceland'],
  ice:['norway','canada','argentina','new-zealand'],
  coast:['lisbon','rio-de-janeiro','istanbul','sydney'],
  peaks:['morocco','nepal','switzerland','peru'],
  islands:['indonesia','greece','philippines','sri-lanka']
}
const notes={
  sun:t('Changer de latitude. Voir les jours s’étirer.','Change latitude and watch the days stretch.','Cambiar de latitud y ver cómo se alargan los días.'),
  ice:t('Quatre paysages à lire dans les plis du relief.','Read four landscapes in the folds of the land.','Cuatro paisajes en los pliegues del relieve.'),
  coast:t('Quatre façons de finir sa journée au bord de l’eau.','Four ways to end a day by the water.','Cuatro formas de acabar el día junto al agua.'),
  peaks:t('Suivre une ligne de crête, d’un continent à l’autre.','Trace a ridge from one continent to the next.','Seguir una cresta de un continente a otro.'),
  islands:t('Et si l’horizon était une ligne d’eau ?','What if your horizon was made of water?','¿Y si el horizonte fuera una línea de agua?'),
  daily:t('Trois escales tirées au sort chaque jour, en temps universel.','Three new stops drawn every day at midnight UTC.','Tres escalas elegidas al azar cada día a medianoche UTC.')
}
export const scenes={
  japan:t('Le jour se lève derrière le papier de la fenêtre.','Day breaks behind the paper of a window.','Amanece tras el papel de la ventana.'),
  brazil:t('La ville descend des collines, puis entre dans la mer.','The city slips down the hills and into the sea.','La ciudad baja de las colinas y entra en el mar.'),
  iceland:t('En juin, combien de temps reste-t-il à la nuit ?','In June, how much time is left for night?','En junio, ¿cuánto tiempo le queda a la noche?'),
  norway:t('La mer remonte entre les montagnes.','The sea reaches deep into the mountains.','El mar se adentra entre las montañas.'),
  canada:t('Au bord du lac, les montagnes ont un reflet.','At the water’s edge, the mountains have a twin.','Al borde del lago, las montañas tienen un reflejo.'),
  argentina:t('Sur le sentier, le vent marche à tes côtés.','On the trail, the wind walks beside you.','En el sendero, el viento camina a tu lado.'),
  'new-zealand':t('De l’autre côté du monde, le printemps en septembre.','Half a world away, spring arrives in September.','Al otro lado del mundo, la primavera en septiembre.'),
  lisbon:t('Dernier tram, première étoile sur le Tage.','Last tram, first star over the Tagus.','Último tranvía, primera estrella sobre el Tajo.'),
  'rio-de-janeiro':t('Après le travail, il reste du sable entre les doigts de pied.','After work, there is still sand between your toes.','Al salir del trabajo, aún queda arena entre los dedos.'),
  istanbul:t('Et si ton trajet quotidien traversait le Bosphore ?','What if your commute crossed the Bosphorus?','¿Y si cruzaras el Bósforo de camino al trabajo?'),
  sydney:t('Commencer la journée dans l’eau salée.','Start the day in salt water.','Empezar el día en agua salada.'),
  morocco:t('Sur les toits, la dernière lumière de l’Atlas.','On the rooftops, the last light of the Atlas.','Sobre las azoteas, la última luz del Atlas.'),
  nepal:t('Le jour touche les sommets avant les fenêtres.','Daylight touches the peaks before the windows.','La luz toca las cumbres antes que las ventanas.'),
  switzerland:t('Le train s’enfonce dans la montagne. La lumière revient.','A train disappears into the mountain. Light returns.','El tren se adentra en la montaña. Vuelve la luz.'),
  peru:t('En montant, les voix de la vallée s’éloignent.','On the way up, voices fade in the valley.','Al subir, se alejan las voces del valle.'),
  indonesia:t('Entre deux îles, laisser la journée ralentir.','Between islands, let the day slow down.','Entre dos islas, dejar que el día se ralentice.'),
  greece:t('Dans le sillage du bateau, une île s’efface.','In the wake of a boat, an island fades.','En la estela del barco se borra una isla.'),
  philippines:t('Choisir son île, choisir son rythme.','Choose an island, choose a pace.','Elegir tu isla, elegir tu ritmo.'),
  'sri-lanka':t('Une ligne de train entre collines et océan.','A railway between hills and ocean.','Una vía de tren entre colinas y océano.'),
  kyoto:t('La première rue du matin, à bicyclette.','The first street of the morning, by bicycle.','La primera calle de la mañana, en bicicleta.'),
  tokyo:t('Le dernier train et les lumières qui restent.','The last train and the lights left on.','El último tren y las luces que siguen encendidas.'),
  france:t('Au coin d’une rue, une terrasse ouvre ses portes.','On a street corner, a café terrace opens.','En una esquina abre una terraza.'),
  portugal:t('La dernière colline avant l’Atlantique.','The last hill before the Atlantic.','La última colina antes del Atlántico.')
}
export const storyArc=(trip,date=dayKey())=>{
  if(trip==='daily'){
    if(!/^20\d\d-\d\d-\d\d$/.test(date)||isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)date=dayKey()
    const ranked=countries.map(p=>p.id).sort((a,b)=>seed(date+'/'+a)-seed(date+'/'+b)||(a<b?-1:1))
    // Keep three distinct solar times. The approved atlas has no countries
    // in some ocean sectors, so snap to the nearest populated sector.
    const ids=[ranked[0]]
    for(let i=1;i<3;i++){
      const bearing=db[ids[0]].lon+i*120
      const gap=k=>Math.abs((db[k].lon-bearing+900)%360-180)
      const candidates=ranked.filter(k=>!ids.includes(k))
      ids.push(candidates.find(k=>gap(k)<=27)||candidates.sort((a,b)=>gap(a)-gap(b))[0])
    }
    return {trip,date,ids,params:{trip,edition:date}}
  }
  if(Object.hasOwn(routes,trip))return {trip,ids:routes[trip],params:{trip}}
  return null
}
export function activeTrip(p){
  const q=new URLSearchParams(location.search)
  const route=storyArc(q.get('trip'),q.get('edition')||dayKey())
  return route?.ids.includes(p?.id)?route:null
}
export function withDay(params={}){
  const date=new URLSearchParams(location.search).get('date')
  return safeDate(date)?{...params,date}:params
}
export function withScene(params={}){
  const at=new URLSearchParams(location.search).get('at')
  if(/^\d{1,3}$/.test(at)&&Number(at)<300)return withDay({...params,at})
  return withDay(params)
}
export function sequence(p){
  const current=activeTrip(p)
  if(current)return current
  const trip=Object.keys(routes).find(key=>routes[key].includes(p.id))
  if(trip)return storyArc(trip)
  // Offer a deterministic escape when no route covers this place.
  const list=countries.filter(c=>c!==parent(p)).map(c=>c.id)
  return {ids:[p.id,...list.sort((a,b)=>seed(p.id+a)-seed(p.id+b)).slice(0,2)],params:{}}
}
export const two=x=>String(x).padStart(2,'0')
const stop=t('escales','stops','escalas')
export const nextStop=t('Prochaine escale','Next stop','Siguiente escala')
export const finish=t('Fin de la traversée','End of the crossing','Fin de la travesía')
export function crossings({stage,go}){
  document.title=crossingsTitle+' · WiggMap'
  stage.innerHTML=`<section class="cross-room">
    <div class="spread wrap"><div><div class="eyebrow">WiggMap · ${crossingsTitle}</div>
    <h1>${t('Laisse-toi <em>porter.</em>','Follow <em>your curiosity.</em>','Déjate <em>llevar.</em>')}</h1></div>
    <button class="pill" data-action="random">${icon('shuffle',16)}${n.surprise}</button></div>
    <div class="reels">${['sun','ice','coast','peaks','islands','daily'].map((trip,i)=>{
      const {ids}=storyArc(trip)
      const names=ids.map(id=>esc(db[id].name))
      const face=db[ids[0]]
      return `<button class="reel" data-reel="${trip}">${photo(face)}
        <span class="reel-tag"><span>${two(i+1)} / 06</span><span>${ids.length} ${stop}</span></span>
        <span class="reel-caption"><strong>${routeNames[trip]}</strong><span>${notes[trip]}</span>
        <small>${names.join(' · ')}</small></span><i>${icon('arrow-up-right',21)}</i></button>`
    }).join('')}</div></section>`
  $$('[data-reel]').forEach(b=>b.onclick=()=>{
    const r=storyArc(b.dataset.reel)
    go('place',r.ids[0],false,r.params)
  })
}
