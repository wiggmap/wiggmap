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
export const skipLabel=t('Aller dans la rue','Go to street','Ir a la calle')
const flightLabel=t('Du ciel à la rue','From sky to street','Del cielo a la calle')
const walkLabel=t('Visiter','Explore','Visitar')

// A separate route lets the visitor skip the descent entirely. The country
// and 80 km views offer only their own city. The globe offers both.
export function streetEntry(container,p,popup,go,global=false){
  const local=supported(p)?p:ids.map(id=>db[id]).find(city=>city.parent===p?.id)
  if(!global&&!local)return
  const button=document.createElement('button')
  button.className='pill street-entry'
  button.title=flightLabel
  button.setAttribute('aria-label',walkLabel+' · '+flightLabel)
  button.innerHTML=icon('navigation',17)+`<b>${walkLabel}</b>`
  container.append(button)
  button.onclick=()=>{
    const choices=global?ids.map(id=>db[id]).sort((a,b)=>a===local?-1:b===local?1:0):[local]
    popup(flightLabel,`<div class="stack landing-choice">
      <p>${t('Descends depuis l’espace ou commence dans la rue. Les scènes illustrées par IA et les archives sont signalées séparément.',
      'Descend from space or start in the street. AI illustrations and archival material are labelled separately.',
      'Desciende desde el espacio o empieza en la calle. Las ilustraciones de IA y los archivos se identifican por separado.')}</p>
      ${global?photoFlights():''}
      ${choices.map(city=>`<section class="street-choice">
        <img alt="" src="media/cinema/${sets[city.id].cover}.webp">
        <div><small>${esc(parent(city).name)}</small><h3>${esc(city.name)}</h3></div>
        <div class="flex">
          <button class="pill" data-flyin="${city.id}">${icon('play',16)}${t('Descente','Fly in','Descenso')}</button>
          <button class="cta" data-walk="${city.id}">${walkLabel}${icon('arrow-right',16)}</button>
        </div></section>`).join('')}
    </div>`)
    $('.landing-choice').onclick=e=>{
      const target=e.target.closest('button')?.dataset
      if(!target)return
      if(ids.includes(target.walk))walk(go,db[target.walk])
      if(ids.includes(target.flyin))go('globe',target.flyin,false,{pose:'flyin'},true)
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
    history.replaceState({...history.state,landed:current.id},'',location.href)
    walk(go,current)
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
