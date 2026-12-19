import {$,t,lang,esc,icon,names as n,button,db,dayKey} from './catalog.js'
import {serial,safeDate,sunlight,elevation,minuteLabel} from './rhythm.js'
import {storyArc,routeNames,crossingsTitle,two} from './crossings.js'
import {coordinates} from './vista.js'

const title=t('Au même instant, <em>ailleurs.</em>','One moment, <em>three skies.</em>','En el mismo instante, <em>en otro lugar.</em>')
const axis=t('Heure commune en UTC','Shared time in UTC','Hora común en UTC')
const note=t('Hauteur du soleil','Sun elevation','Altura del sol')
const nights=t('Nuit','Night','Noche')
const dawn=t('Aube','Dawn','Alba')
const dusk=t('Crépuscule','Dusk','Crepúsculo')
const noon=t('Jour','Day','Día')
const now=t('Maintenant','Now','Ahora')
const dateLabel=new Intl.DateTimeFormat(lang,{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'})
const legend=t('Chaque courbe suit la hauteur estimée du centre du Soleil en degrés, de minuit à minuit UTC. La ligne horizontale représente l’horizon. L’heure est la même pour les trois lieux.',
  'Each curve follows the estimated elevation of the centre of the sun in degrees, from midnight to midnight UTC. The line across marks the horizon. All three places show the same instant.',
  'Cada curva representa la altura estimada del centro del Sol en grados, de medianoche a medianoche UTC. La línea horizontal marca el horizonte. Se muestra el mismo instante en los tres lugares.')
const desc=t('Le crépuscule civil se termine à −6°. Le calcul ignore les nuages et le relief. Les illustrations changent de teinte pour faire sentir la lumière, elles ne sont pas prises en direct.',
  'Civil twilight ends at −6°. The model ignores clouds and terrain. These are colour-graded illustrations, not live views.',
  'El crepúsculo civil termina a −6°. El cálculo ignora las nubes y el relieve. Las ilustraciones cambian de tono con la luz y no son vistas en directo.')
const choose=t('Déplace l’heure et découvre les trois escales du jour.','Move through time to explore today’s three stops.','Cambia la hora y descubre las tres escalas del día.')
const clamp=n=>Math.min(1,Math.max(0,n))
export function horizons({stage,go,share,popup}){
  const url=new URL(location.href)
  const linked=url.hash==='#horizons'
  const edition=linked&&safeDate(url.searchParams.get('edition'))?url.searchParams.get('edition'):dayKey()
  const day=serial(edition),label=dateLabel.format(day*86400000)
  const path=storyArc('daily',edition)
  const places=path.ids.map(k=>db[k])
  const midnight=day*1440
  const current=()=>Math.floor(Date.now()/60000)%1440
  const at=url.searchParams.get('at')
  const minute=linked&&/^\d{1,4}$/.test(at)&&+at<1440?+at:current()
  const isToday=edition===dayKey()
  const suns=places.map(p=>sunlight(day,p))
  const y=degrees=>90-degrees
  const arc=sun=>Array.from({length:145},(_,i)=>(i?'L':'M')+i*3+' '+y(elevation(sun,midnight+i*10)).toFixed(2)).join('')
  const node=document.createElement('section')
  node.id='horizons'
  node.innerHTML=`<div class="spread wrap"><div><div class="eyebrow">${isToday?routeNames.daily:crossingsTitle} · ${label}</div><h2>${title}</h2></div>
    <div class="flex">${button('sky-about','info',note)}${button('sky-link','share-2',n.link)}
    <button class="pill" data-nav="crossings">${crossingsTitle} ${icon('arrow-up-right',16)}</button></div></div>
    <div class="meridians">${places.map((p,i)=>`<button class="meridian${p.name.length>=17?' lengthy':''}" data-stop="${i}">
      <span class="firmament" aria-hidden="true"></span>
      <span class="sky-code">${two(i+1)} &nbsp; / &nbsp; ${p.iso}</span>
      <strong>${esc(p.name)}</strong>
      <svg viewBox="0 0 432 180" aria-hidden="true" preserveAspectRatio="none">
        <path d="M0 90H432" stroke="white" opacity=".66" stroke-dasharray="2 6" vector-effect="non-scaling-stroke"/>
        <path d="${arc(suns[i])}" stroke="currentColor" fill="none" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
      </svg><i class="sun-disc" aria-hidden="true"></i>
      <span class="horizon-base"><span></span>${icon('arrow-up-right',20)}</span>
    </button>`).join('')}</div>
    <div class="timeline"><output for="instant"></output>
      <input type="range" min="0" max="1439" id="instant" aria-label="${axis}" value="${minute}">
      <button class="chip" id="instant-now">${icon('clock-3',15)}${now}</button></div>
    <p>${isToday?choose:label+' · UTC'}</p>`
  stage.append(node)
  const input=$('#instant',node),out=$('output',node)
  const layers=places.map((p,i)=>{
    const el=$('[data-stop="'+i+'"]',node)
    el.onclick=()=>go('place',p.id,false,{...path.params,date:edition})
    return {el,caption:$('.horizon-base span',el),sky:$('.firmament',el)}
  })
  const load=new IntersectionObserver(entries=>{
    if(!entries.some(entry=>entry.isIntersecting))return
    load.disconnect()
    layers.forEach(({sky},i)=>{
      const img=new Image()
      img.alt='';img.decoding='async';img.src=places[i].photo
      sky.append(img)
    })
  })
  load.observe($('.meridians',node))
  function update(){
    const t=+input.value
    out.textContent=minuteLabel(t)+' UTC'
    input.setAttribute('aria-valuetext',out.textContent)
    layers.forEach(({el,caption},i)=>{
      const sun=suns[i],angle=elevation(sun,midnight+t)
      const up=elevation(sun,midnight+t-1)<angle
      const part=angle>0?noon:angle>=-6?(up?dawn:dusk):nights
      caption.textContent=part+'   ·   '+(Math.round(angle)>0?'+':'')+Math.round(angle)+'°'
      el.style.setProperty('--hour',(100*t/1440).toFixed(2)+'%')
      el.style.setProperty('--elev',(100*y(angle)/180).toFixed(2)+'%')
      el.style.setProperty('--glow',(.29+.71*clamp((angle+10)/24)).toFixed(2))
      el.style.setProperty('--dusk',(.53*(1-clamp(Math.abs(angle)/11))).toFixed(2))
      el.classList.toggle('nocturne',angle<0)
    })
  }
  input.oninput=update
  update()
  $('#instant-now',node).onclick=()=>{
    if(edition!==dayKey()){
      go('home','',true,{},true);$('#horizons').scrollIntoView();return
    }
    input.value=current();update()
  }
  $('[data-action=sky-link]',node).onclick=()=>{
    const link=new URL(location.pathname,location.origin)
    link.search=new URLSearchParams({lang,edition,at:input.value})
    link.hash='horizons'
    share(link.href)
  }
  $('[data-action=sky-about]',node).onclick=()=>popup(note,`<div class="stack"><p>${legend}</p>
    ${places.map(p=>`<div class="spread wrap"><b>${esc(p.name)}</b><small>${coordinates(p.lat,p.lon)}</small></div>`).join('')}
    <p>${desc}</p><a class="accent" href="https://gml.noaa.gov/grad/solcalc/solareqns.PDF" target="_blank" rel="noopener">NOAA · General Solar Position Calculations ↗</a></div>`)
  if(linked)requestAnimationFrame(()=>{if(node.isConnected)node.scrollIntoView()})
  return ()=>load.disconnect()
}
