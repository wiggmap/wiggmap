import {hasArrival} from './arrival-edition.js'
import {showArrival} from './kyoto-arrival.js'
// A city, told simply: the picture you just saw, the scene, a few figures, what
// is hard, and the chapters to open if you want more. Then the next city.
import {$,$$,t,lang,icon,esc,parent,mark,clock,fetchJSON} from './catalog.js'
import {essentials,difficulties,bindEssentials} from './essentials.js'
import {budgetForm,bindBudget} from './budget.js'
import {corrections,editArchive} from './editorial.js'
import {kyotoNotes} from './reading.js'
import {reduce} from './planet.js'
import {readScenes,picture,relief,after,hasScene} from './scenes.js'
import {drift} from './drift.js'
import {rail} from './rail.js'
import {filmOf,still as poster,play,credits} from './films.js'
import {weave,about,shelve,placeCard,tidy} from './threads.js'
import {leftAt} from './feed.js'

const clean=s=>s.replace(/\s+/g,' ').trim().replace(/ ([?!:;»])/g,'\u00a0$1')
// Chapters are the <h2> of the chronicle. The scene before them opens the page.
function chapters(html){
  const box=document.createElement('template')
  box.innerHTML=html
  const parts=[],lead=[]
  for(const h of box.content.querySelectorAll('h2')){
    const body=document.createElement('div')
    for(let n=h.nextSibling;n&&n.nodeName!=='H2';){const k=n.nextSibling;body.append(n);n=k}
    parts.push({title:clean(h.textContent),body})
    h.remove()
  }
  box.content.querySelectorAll('p').forEach(p=>lead.push(p))
  return {lead,parts}
}
const first=node=>{
  const asked=node.querySelector('details>summary')
  if(asked)return clean(asked.textContent)
  const p=[...node.querySelectorAll('p')].find(p=>clean(p.textContent).length>40)
  const text=clean(p?.textContent||''),end=text.search(/[.!?…](?=\s+[^a-z])/)
  return end>30?text.slice(0,end+1):text
}
export function city({stage,p,go,notify,popup,autoArrival,origin,earth}){
  const immersive=hasArrival(p.id)
  const film=filmOf(p.id),near=parent(p).children.filter(k=>k!==p&&hasScene(k.id))
  const next=after(p.id),land=parent(p)
  leftAt(p.id)
  stage.innerHTML=`<article id="dossier" class="city">
    <header class="cy-top"><div class="cy-picture"><img src="${film?poster(p.id):picture(p.id)}" alt="" fetchpriority="high"></div>
      <div class="cy-name"><button class="cy-back" data-nav="home">${icon('arrow-left',18)}${t('Les villes','Cities','Ciudades')}</button>
        <h1>${esc(p.name)}</h1><p><button data-open="${land.id}">${esc(land.name)}</button>, <time data-zone="${esc(p.zone)}">${clock(p.zone)}</time></p>${mark(p)}
        ${film?`<button class="cy-play">${icon('play',18)}${t('Voir le film','Watch the film','Ver el vídeo')}</button>`:''}</div>
      ${film?`<button class="feed-ai" data-credits>${t('Images réelles, sources','Real footage, sources','Imágenes reales, fuentes')}</button><p class="cy-shot" aria-live="polite"></p><button class="cy-close">${icon('x',22)}<span>${t('Fermer','Close','Cerrar')}</span></button>`:`<small class="feed-ai">${t('Illustration IA','AI illustration','Ilustración IA')}</small>`}</header>
    <section class="cy-scene" data-rail="${t('Arriver','Arrive','Llegar')}"><div></div></section>
    ${essentials(p,{next:false})}
    <section class="cy-know" data-rail="${t('Vivre ici','Living here','Vivir aquí')}"><div class="cy-chapters"><h2>${t(`La vie à ${esc(p.name)}`,`Life in ${esc(p.name)}`,`La vida en ${esc(p.name)}`)}</h2><div class="cy-list" aria-busy="true"></div><p class="cy-date"></p></div>
      <aside class="cy-hard">${difficulties(p)}
        <div class="cy-mine">${budgetForm}</div></aside></section>
    ${near.length?`<section class="cy-near" data-rail="${t('Autour','Nearby','Alrededor')}"><h2>${t('Ailleurs, même pays','Elsewhere, same country','Otro lugar, mismo país')}</h2>
      <div class="tr-places">${near.map(k=>placeCard(k,'<i></i>')).join('')}${placeCard(land,t('Tout le pays','The whole country','Todo el país'))}</div>
      <button class="text" data-nav="compare" data-id="${p.id}">${t(`Comparer ${esc(p.name)} avec une autre ville`,`Compare ${esc(p.name)} with another city`,`Comparar ${esc(p.name)} con otra ciudad`)} ${icon('arrow-right',17)}</button></section>`:''}
    <section class="ct-read" data-rail="${t('Lire','Read','Leer')}" hidden><h2>${t(`Des histoires qui passent par ${esc(p.name)}`,`Stories that pass through ${esc(p.name)}`,`Historias que pasan por ${esc(p.name)}`)}</h2><div class="tr-books"></div></section>
    <section class="cy-ask" data-rail="${t('Demander','Ask','Preguntar')}"><h2>${t(`Une question sur ${esc(p.name)} ?`,`A question about ${esc(p.name)}?`,`¿Una pregunta sobre ${esc(p.name)}?`)}</h2>
      <p>${t('Prépare-la pour quelqu’un qui y vit.','Get it ready for someone who lives there.','Prepárala para alguien que vive allí.')}</p>
      <button class="cta" data-nav="community" data-id="${p.id}">${icon('messages-square',19)}${t('Écrire ma question','Write my question','Escribir mi pregunta')}</button>
      <p class="cy-more"><button class="text" data-full>${t('Toutes les données et outils','All data and tools','Todos los datos y herramientas')}</button><button class="text" data-open="${land.id}">${t('Le pays','The country','El país')} : ${esc(land.name)}</button></p></section>
    ${next?`<button class="cy-next" data-open="${next.id}"><img src="${picture(next.id)}" alt="" loading="lazy" decoding="async"><span><small>${t('Ville suivante','Next city','Ciudad siguiente')}</small><b>${esc(next.name)}</b>${esc(parent(next).name)}</span>${icon('arrow-right',30)}</button>`:''}
  </article>`
  tidy(stage)
  const list=$('.cy-list',stage),scene=$('.cy-scene div',stage)
  $('[data-full]',stage).onclick=()=>go('place',p.id,false,{full:1})
  const archive=()=>go('place',p.id,false,{full:1})
  const endFacts=bindEssentials($('.essentials',stage),p,archive)
  const tick=setInterval(()=>$$('time[data-zone]',stage).forEach(n=>n.textContent=clock(n.dataset.zone)),20000)

  const lite=reduce.matches||navigator.connection?.saveData||new URLSearchParams(location.search).has('lite')
  const camera=lite||film?null:drift(),host=$('.cy-picture',stage),top=$('.cy-top',stage)
  let endWatch,video=film&&!lite&&!immersive?play(host,p.id):null
  if(immersive){
    endWatch=showArrival({top,host,popup,go,p,earth,origin,auto:autoArrival&&!lite})
  }else if(film){
    const shot=$('.cy-shot',stage)
    const name=()=>{const now=film.shots.findLast(s=>s[0]<=video.currentTime+.05);if(shot.textContent!==now[1])shot.textContent=now[1]}
    const keys=e=>{if(e.key==='Escape'){e.stopPropagation();quit()}}
    const quit=()=>{top.classList.remove('watch');document.body.classList.remove('watching');removeEventListener('keydown',keys,true);$('.cy-play',stage).focus()}
    $('.cy-play',stage).onclick=()=>{
      video??=play(host,p.id)
      video.ontimeupdate=name;video.currentTime=0;video.play().catch(()=>{});name()
      top.classList.add('watch');document.body.classList.add('watching');addEventListener('keydown',keys,true);$('.cy-close',stage).focus()
    }
    $('.cy-close',stage).onclick=quit
    $('[data-credits]',stage).onclick=()=>popup(t('Images de Kyoto','Pictures of Kyoto','Imágenes de Kioto'),credits(p.id))
    endWatch=()=>{document.body.classList.remove('watching');removeEventListener('keydown',keys,true);video?.pause()}
  }
  const endRail=rail($('.city',stage),top)
  about(p.id).then(list=>{
    const box=$('.ct-read',stage)
    if(!box||!list.length)return box?.remove()
    $('.tr-books',box).innerHTML=shelve(list.slice(0,4),[p.id]);box.hidden=false
  }).catch(()=>{})
  let wait
  if(camera)wait=setTimeout(()=>camera.show(host,picture(p.id),relief(p.id)).catch(()=>{}),650)
  const seen=new IntersectionObserver(([e])=>{if(e.isIntersecting){camera?.wake();video?.play().catch(()=>{})}else{camera?.rest();video?.pause()}})
  seen.observe(host)

  readScenes().then(async all=>{
    const key=all[p.id][0]
    const [html,review,library]=await Promise.all([fetchJSON(`./library/${key}-${lang}.json`),corrections(key),fetchJSON(`./library/${lang}.json`)])
    if(!list.isConnected)return
    const {lead,parts}=chapters(editArchive(key,html))
    scene.replaceChildren(...lead)
    for(const n of $$('.tr-place[data-open]',stage))if(all[n.dataset.open]&&$('i',n))$('i',n).textContent=all[n.dataset.open][1]
    list.replaceChildren(...parts.map(({title,body})=>{
      const row=document.createElement('details'),head=document.createElement('summary')
      head.innerHTML=`<b>${esc(title)}</b><span>${esc(first(body))}</span>${icon('plus',22)}`
      body.className='cy-body';row.append(head,body)
      return row
    }))
    review.annotate(list);tidy(scene);tidy(list)
    const met=new Set([p.id]);weave(scene,[],met);weave(list,[],met)
    // Kyoto: what has changed since the chronicle is said next to the sentence.
    if(key==='kyoto')for(const note of kyotoNotes){
      const line=$$('p,li',list).find(n=>note.pattern.test(n.textContent))
      line?.insertAdjacentHTML('beforeend',` <small class="cy-note">${t('Depuis','Since then','Desde entonces')} : ${esc(note.text)}</small>`)
    }
    if(review.html)list.insertAdjacentHTML('beforeend',review.html)
    list.removeAttribute('aria-busy')
    const date=library[key]?.date
    $('.cy-date',stage).innerHTML=`${date?t('Chronique WiggMap du ','WiggMap chronicle, ','Crónica de WiggMap, ')+esc(new Intl.DateTimeFormat(lang,{dateStyle:'long',timeZone:'UTC'}).format(new Date(date)))+'. ':''}${t('Les prix bougent : vérifie avant de décider.','Prices move: check before you decide.','Los precios cambian: compruébalos antes de decidir.')} <button class="text" data-read="${esc(key)}">${t('Lire en entier','Read it all','Leer entera')}</button>`
  }).catch(e=>{
    console.error(e)
    if(list.isConnected)list.innerHTML=`<a class="pill" href="">${t('Réessayer','Retry','Reintentar')}</a>`
  })

  bindBudget($('.cy-mine',stage),[p],notify)
  return ()=>{clearInterval(tick);clearTimeout(wait);seen.disconnect();camera?.close();endFacts();endRail();endWatch?.()}
}
