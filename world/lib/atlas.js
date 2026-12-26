// The planet and its place caption share a selection. The distribution
// displays a country-level observation, never a proxy value for a city.
import {$,t,icon,esc,names as n,db,cities,countries,parent,saved,mark,byValue,lang} from './catalog.js'
import {citation,latest,label,signal,ref,missing} from './facts.js'
import {sets,walkable,hasStreet} from './street-places.js'
import {isReal,realityFlight,realCities} from './reality-cities.js'

import {screenings,watch,library} from './voyage-status.js'
import {quiet} from './wind.js'
import {coverFor} from './guide-city.js'
import {hasLiving,livingLabel} from './living-cities.js'
import {reduce} from './planet.js'

const previous=t('Lieu précédent','Previous place','Lugar anterior')
const next=t('Lieu suivant','Next place','Lugar siguiente')
const overview=t('Explorer le monde','Explore the world','Explorar el mundo')
const stop=t('Visite immersive','Immersive visit','Visita inmersiva')
const choose=t('Choisir un pays','Choose a country','Elegir un país')
const access=t('Entrer dans la ville','Enter the city','Entrar en la ciudad')
const allCities=t('Voir les villes','View cities','Ver ciudades')
const territory=t('Carte du pays','Country map','Mapa del país')
const tips={
  bangkok:t('Compose ta journée entre marché, trajet sur le fleuve et soirée en ville.','Shape a day around the market, a river crossing and an evening in town.','Planea tu día entre el mercado, el cruce del río y una noche en la ciudad.'),
  kyoto:t('Des façades en bois de Higashiyama aux rives de la Kamo.','From the timber façades of Higashiyama to the banks of the Kamo.','De las fachadas de madera de Higashiyama a las orillas del Kamo.'),
  'rio-de-janeiro':t('Quitte le sable d’Ipanema pour les rues du quartier.','Step off the sand at Ipanema and into the neighbourhood.','Deja atrás la arena de Ipanema y entra en las calles del barrio.')
}
const marker=(key,symbol,title)=>`<button class="round" data-atlas="${key}" title="${title}" aria-label="${title}">${icon(symbol,18)}</button>`
const frames={...Object.fromEntries(walkable.map(id=>[id,sets[id].cover])),bangkok:'bangkok-street'}
const discoverPlace=t('Découvrir','Discover','Descubrir')
// A sharp picture of the place beside the planet. It opens the place.
function postcard(p){
  const cover=coverFor(p),drawn=!!frames[p.id]||cover?.generated
  const url=frames[p.id]?`media/cinema/${frames[p.id]}.webp`:cover?.url||p.photo
  return `<button class="atlas-photo" data-open="${p.id}" aria-label="${discoverPlace} · ${esc(p.name)}"><img alt="" src="${esc(url)}" decoding="async">
    <small>${drawn?t('Illustration IA','AI illustration','Ilustración IA'):t('Visuel d’archive','Archive image','Imagen de archivo')}</small></button>`
}
const nameSize=p=>Math.max(6, ...p.name.split(/[\s-]/).map(s=>s.length))
const priceKey=['food','travel','fun','prices']
const note=k=>priceKey.includes(k)?t('UE = 100','EU = 100','UE = 100'):k==='wage'?t('Base 2025','2025 base','Base 2025'):t('Pays','Country','País')
const amountLabel=(k,x)=>k==='wage'?label(k,x).replace('USD PPP 2025',t('USD PPA','USD PPP','USD PPA')):label(k,x)
const roster=places=>[...new Set(places)].filter(Boolean)
const rankOrder=(k,a,b)=>latest(a,k)-latest(b,k)||a.name.localeCompare(b.name,lang)
const railHint=t('Parcourir par valeur croissante','Browse in ascending value order','Explorar por valor ascendente')
const notRanked=t('Pas de valeur pour cette période','No value for this period','Sin valor para este periodo')

export function atlas({stage,earth,current,go,search,popup,repin,setLayer,metric,initialMode}){
  const root=document.createElement('section')
  root.id='expedition'
  root.className='atlas'
  root.setAttribute('aria-label',overview)
  stage.append(root)
  const base=roster([...walkable.map(id=>db[id]),db.bangkok,...cities])
  const pins=$('#pins'),select=earth.actions.select
  let place=current||base[0],mode=initialMode||'natural',pool=[],k=metric
  const getPins=()=>{
    if(k||mode!=='natural')return roster([place,...pool])
    return roster([place,...base,...countries])
  }
  function remember(){
    const url=new URL(location.href)
    url.searchParams.set('id',place.id)
    if(k)url.searchParams.set('pose','stat-'+k)
    else if(mode==='photos')url.searchParams.set('pose','photos')
    else url.searchParams.delete('pose')
    history.replaceState(history.state,'',url)
  }
  const jump=(p,focus)=>{
    if(!p)return
    place=p
    render(focus)
    remember()
    earth.fly(place,1,700)
  }
  const selectPlace=p=>{
    mode='natural'
    pool=base
    jump(p)
  }
  const navigate=(type,p=place)=>{
    if(type==='day')go('place',p.id,false,{scene:'living'})
    if(type==='street')go('globe',p.id,false,{pose:'flyin'})
    if(type==='read')go('place',p.id)
    if(type==='map')go('globe',p.id,false,{pose:p.parent?'region':'atlas'})
    if(type==='people')go('community',p.id)
    if(type==='cities')search(selectPlace,{title:p.name,pool:[...p.children].sort((a,b)=>+hasStreet(b.id)-+hasStreet(a.id))})
    if(type==='picker')search(p=>jump(p),{title:choose,pool:countries})
    if(type==='source')popup(signal[k],`<div class="stack">
      <h3>${esc(place.name)} · ${latest(place,k)==null?notRanked:label(k,latest(place,k))}</h3>
      <p>${ref(k)} · ${pool.length} / ${countries.length} ${t('pays renseignés','countries covered','países con datos')}</p>
      ${citation(k)}
      <p>${t('Le bleu correspond aux valeurs les plus basses et le jaune aux plus hautes. Le curseur parcourt les pays du plus petit au plus grand chiffre. Les valeurs égales ont la même couleur. Les pays sans mesure gardent leurs couleurs naturelles.',
      'Blue marks the lowest values and yellow the highest. The slider follows countries in ascending order. Equal values share a colour. Countries without data retain their natural colours.',
      'El azul indica los valores más bajos y el amarillo los más altos. El control recorre los países en orden ascendente. Los valores iguales tienen el mismo color. Los países sin datos conservan los colores naturales.')}</p>
    </div>`)
  }
  const browse=delta=>{
    let i=pool.indexOf(place)
    if(i===-1)i=delta>0?-1:0
    jump(pool[(i+delta+pool.length)%pool.length],delta>0?'next':'prev')
  }
  function visit(){
    const p=place,home=parent(p),possible=hasStreet(p.id)
    const walk=p.children.find(c=>hasStreet(c.id))
    const local=possible?p:walk
    const caption=mode==='photos'?t('Rues photographiées','Street photography','Calles fotografiadas'):possible?stop:p.parent?t('Carnet de ville','City guide','Guía de la ciudad'):n.country
    const alive=hasLiving(p.id)
    const primary=alive?['day',livingLabel,'sunrise',p]:local?['street',possible?access:t('Entrer à','Enter','Entrar en')+' '+esc(local.name),'navigation',local]:
      p.children.length?['cities',allCities+' · '+p.children.length,'map-pin',p]:
      ['read',n.open,'arrow-up-right',p]
    const secondary=alive&&possible?['street',t('La rue','The street','La calle'),'navigation']:primary[0]==='read'?['map',p.parent?t('Relief','Terrain','Relieve'):territory,'mountain-snow']:
      ['read',t('Le guide','Guide','La guía'),'book-open']
    const detail=p.parent?`<button data-atlas="country">${esc(home.name)} ${icon('chevron-up',14)}</button>`:''
    const reality=mode==='photos'&&isReal(p.id)
    return `<div class="atlas-copy" aria-live="polite">
      <div class="atlas-kicker">${detail||`<span>${caption}</span>`}</div>
      <h1><button data-open="${p.id}" style="--letters:${nameSize(p)}">${esc(p.name)}${icon('arrow-up-right',25)}</button></h1>
      ${reality?`<p>${esc(realCities[p.id].area)} · ${realCities[p.id].count} ${t('vues','views','vistas')}</p>`:tips[p.id]?`<p>${tips[p.id]}</p>`:''}
      </div>
      <div class="atlas-cta">
        ${reality?`<a class="cta" data-reality="${p.id}" href="${esc(realityFlight(p.id,lang))}">Reality 360°</a>`:''}
        <button class="${reality?'pill':'cta'}" data-atlas="${primary[0]}" data-dest="${primary[3].id}">${icon(primary[2],17)}${primary[1]}</button>
        ${reality?'':`<button class="pill" data-atlas="${secondary[0]}">${icon(secondary[2],17)}${secondary[1]}</button>`}
      </div>
      <div class="atlas-browse">
        ${marker('prev','chevron-left',previous)}
        ${marker('next','chevron-right',next)}
        ${mark(p)}
        ${isReal(p.id)&&!reality?`<a class="text" data-reality="${p.id}" href="${esc(realityFlight(p.id,lang))}">${icon('eye',16)} ${t('Rues à 360°','360° streets','Calles en 360°')}</a>`:p.children.length&&local?`<button data-atlas="cities" class="text">${allCities} · ${p.children.length}</button>`:`<button data-atlas="people" class="text">${icon('users-round',16)} Connect</button>`}
      </div>`
  }
  function discover(){
    const lo=latest(pool[0],k),hi=latest(pool.at(-1),k)
    return `<div class="atlas-field">
      <div class="spread">
        <button class="atlas-field-title" data-action="layers">${icon('layers',17)}${signal[k]}${icon('chevron-down',16)}</button>
        ${marker('clear','x',overview)}
      </div>
      <div class="atlas-reading" aria-live="polite" aria-atomic="true"></div>
      <div class="atlas-scale">
        <div class="spread"><small>${amountLabel(k,lo)}</small><small>${amountLabel(k,hi)}</small></div>
        <input class="spectrum" type="range" min="0" max="${pool.length-1}" step="1" aria-label="${railHint}">
      </div>
      <div class="spread atlas-attribution">
        <button class="text" data-atlas="source">${ref(k)} ${icon('info',15)}</button>
        <button class="text" data-action="share" aria-label="${n.link}" title="${n.link}">${icon('share-2',16)}</button>
        <button class="text" data-atlas="read">${n.open} ${icon('arrow-up-right',16)}</button>
      </div>
    </div>`
  }
  function read(){
    const i=pool.indexOf(place),amount=latest(place,k),range=$('.spectrum',root)
    const value=amount===null?missing:amountLabel(k,amount)
    $('.atlas-reading',root).innerHTML=`
      <h1><button data-atlas="picker">${esc(place.name)}${icon('search',17)}</button></h1>
      <div><b>${value}</b><small>${note(k)} · ${pool.length} / ${countries.length}</small></div>`
    range.min=i<0?-1:0
    range.value=i
    range.classList.toggle('atlas-missing',i<0)
    range.setAttribute('aria-valuetext',place.name+' · '+value)
  }
  function filmable(id){
    return mode==='natural'&&!k&&screenings.includes(id)
  }
  function filmLabels(){
    const film=$('.mapfoot .film-link',stage)
    if(!film)return
    const here=filmable(place.id)
    film.dataset.id=here?place.id:screenings[0]
    film.innerHTML=icon('play',16)+(here?watch(place.id):library)
    film.dataset.play=here?'yes':'no'
    for(const node of pins.children){
      const on=canTravel(node.dataset.open)
      node.classList.toggle('film-pin',on)
      if(on)node.title=watch(node.dataset.open)
      else node.removeAttribute('title')
    }
  }
  const canTravel=id=>filmable(id)&&!reduce.matches&&!quiet()&&!navigator.connection?.saveData&&!new URLSearchParams(location.search).has('lite')
  function render(focus){
    $('.mapbar [data-action=layers]',stage).classList.toggle('on',!!k||mode!=='natural'||earth.time!==null)
    root.classList.toggle('atlas-data',!!k)
    root.innerHTML=k?discover():postcard(place)+visit()
    if(k){
      read()
      const range=$('.spectrum',root)
      range.oninput=()=>{
        if(Number(range.value)<0)return
        place=pool[Number(range.value)]
        read()
        repin(getPins(),place)
        earth.fly(place,1,0)
      }
      range.onchange=remember
    }
    repin(getPins(),place)
    filmLabels()
    if(focus)$('[data-atlas="'+focus+'"]',root)?.focus({preventScroll:true})
  }
  function change(key,requestedMode,move=true){
    k=key
    mode=requestedMode||'natural'
    if(k){
      place=parent(place)
      pool=countries.filter(c=>Number.isFinite(latest(c,k))).sort((a,b)=>rankOrder(k,a,b))
    }else{
      pool=mode==='photos'?Object.keys(realCities).map(id=>db[id]):
        mode==='saved'?[...saved].map(id=>db[id]):mode==='walk'?walkable.map(id=>db[id]):base
      if(!pool.length){mode='natural';pool=base}
      if(mode!=='natural'&&!pool.includes(place))place=pool.find(c=>c.parent===place.id)||pool[0]
    }
    if(move)jump(place)
    else render()
  }
  const pick=e=>{
    const button=e.target.closest('button[data-open]')
    if(!button)return
    e.stopPropagation()
    const p=db[button.dataset.open]
    if(canTravel(p.id))go('voyage',p.id,false,{via:'globe'},true)
    else if(p===place)navigate('read')
    else jump(p)
  }
  pins.addEventListener('click',pick)
  earth.actions.select=point=>{
    const hit=byValue[point.value]
    if(k&&hit&&hit!==place)jump(hit)
    else select(point)
  }
  root.onclick=e=>{
    if(e.target.closest('.atlas-copy h1 [data-open]')&&canTravel(place.id)){
      e.stopPropagation()
      go('voyage',place.id,false,{via:'globe'},true)
      return
    }
    const street=e.target.closest('a[data-reality]')
    if(street&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey){
      e.preventDefault()
      go('globe',street.dataset.reality,false,{pose:'reality'})
      return
    }
    const {atlas:key,dest,action}=e.target.closest('button')?.dataset||{}
    if(action==='save'&&mode==='saved'){
      // The app handles the bookmark on the document during this click.
      setTimeout(()=>{if(root.isConnected)change('',mode)},0)
    }
    if(!key)return
    if(key==='next'||key==='prev')browse(key==='next'?1:-1)
    else if(key==='clear')setLayer('')
    else if(key==='country')selectPlace(parent(place))
    else navigate(key,db[dest])
  }
  change(k,mode,false)
  const close=()=>{
    earth.actions.select=select
    pins.removeEventListener('click',pick)
    root.remove()
  }
  return {close,change,mode:()=>mode,here:()=>place}
}
