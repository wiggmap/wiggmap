import {$,db,parent,esc,t,icon,lang} from './catalog.js'
import {realCities,realityFlight,realityURL} from './reality-cities.js'

export function photoFlights(){
  return `<section><h3>Reality · ${t('Rues photographiées','Street photography','Calles fotografiadas')}</h3>
    <div class="flex" style="flex-wrap:wrap">${Object.entries(realCities).map(([id,name])=>
      `<a href="${esc(realityFlight(id,lang))}" class="pill" data-reality="${id}">${icon('navigation',15)} ${esc(name[lang])}</a>`).join('')}</div>
    </section><h3>${t('Cinéma · Décors illustrés','Cinema · Illustrated scenes','Cine · Escenarios ilustrados')}</h3>`
}

import {sets,walkable as ids,hasStreet} from './street-places.js'
export const supported=p=>hasStreet(p?.id)
export const walk=(go,p)=>go('place',p.id,false,{scene:'street'},true)
export const canFly=p=>!!(p?.parent&&p.zone)
export const skipLabel=t('Voir la fiche de la ville','Open the city guide','Ver la ficha de la ciudad')
const flightLabel=t('Survoler depuis le globe','Fly in from the globe','Sobrevolar desde el globo')
const walkLabel=t('Survoler','Fly in','Sobrevolar')

// The geographic flight is separate from the illustrated walks and uses
// the existing terrain grid. It leads directly to the destination guide.
export function streetEntry(container,p,popup,go,global=false){
  const local=canFly(p)?[p]:(p?.children||[]).filter(canFly)
  if(!global&&!local.length)return
  const choices=local.length?local:ids.map(id=>db[id]).filter(canFly)
  if(!choices.length)return
  const button=document.createElement('button')
  button.className='pill street-entry'
  button.title=flightLabel
  button.setAttribute('aria-label',flightLabel)
  button.innerHTML=icon('navigation',17)+`<b>${walkLabel}</b>`
  container.append(button)
  const fly=city=>go('globe',city.id,false,{pose:'flyin'},true)
  button.onclick=()=>{
    if(choices.length===1){fly(choices[0]);return}
    popup(flightLabel,`<div class="stack landing-choice"><p>${t('Choisis une ville. La descente utilise les cartes et reliefs de WiggMap, puis ouvre sa fiche.','Choose a city. The flight uses WiggMap maps and terrain, then opens its guide.','Elige una ciudad. El descenso utiliza los mapas y relieves de WiggMap y luego abre su ficha.')}</p>
      ${choices.map(city=>`<button class="pill" data-flyin="${city.id}">${icon('map-pin',17)} ${esc(city.name)} ${icon('arrow-right',16)}</button>`).join('')}</div>`)
    $('.landing-choice').onclick=e=>{
      const id=e.target.closest('button')?.dataset.flyin
      const choice=choices.find(city=>city.id===id)
      if(choice)fly(choice)
    }
  }
}

export function approach({stage,current,earth,go,reality=false}){
  cancelAnimationFrame(earth.frame)
  const system=$('#system'),old=earth.actions.draw
  const {layer,borders,time}=earth
  earth.layer=false
  earth.borders=false
  earth.time=null
  earth.actions.draw=()=>{}
  system.inert=true
  stage.innerHTML=`<section id="flyin" aria-label="${flightLabel}">
    <div class="fly-nav">
      <button class="pill" data-air="return">${icon('arrow-left',17)}${t('Globe','Globe','Globo')}</button>
      <button class="cta" data-air="skip">${skipLabel}${icon('arrow-right',17)}</button>
    </div>
    <div class="fly-title"><span class="eyebrow">${reality?'WiggMap Reality':flightLabel}</span><h1>${esc(current.name)}</h1></div>
  </section>`
  const scene=$('#flyin')
  let dispose,ended=false
  const enter=()=>{
    if(ended)return
    if(reality){location.replace(realityURL(current.id,lang,new URL(location.href).searchParams.get('walk')));return}
    go('place',current.id,true,{},true)
  }
  $('[data-air=skip]',scene).onclick=enter
  $('[data-air=return]',scene).onclick=()=>go('globe',current.id,true)
  import('./flyin.js').then(async({flyin})=>{
    if(ended)return
    dispose=await flyin({scene,current,earth,enter,reality})
    if(ended)dispose?.()
  }).catch(()=>{
    if(ended)return
    $('.eyebrow',scene).textContent=t('Descente indisponible','Fly-in unavailable','Descenso no disponible')
  })
  return ()=>{
    ended=true
    dispose?.()
    system.inert=false
    Object.assign(earth,{layer,borders,time})
    earth.actions.draw=old
    earth.host.style.removeProperty('--atlas-fade')
  }
}
