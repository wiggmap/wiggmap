// A country, told in one page: what surprises, how people live, how to settle,
// what things cost, its cities, and the chronicles that speak of it.
import {$,$$,t,esc,icon,db,parent,field,mark,loadLegacy} from './catalog.js'
import {essentials,bindEssentials} from './essentials.js'
import {dollar,money,climate,numeric} from './facts.js'
import {plan} from './plan.js'
import {reduce} from './planet.js'
import {drift} from './drift.js'
import {rail} from './rail.js'
import {picture,relief,readScenes} from './scenes.js'
import {book,shelve,allBooks,tidy} from './threads.js'
import {budgetForm,bindBudget,studio} from './budget.js'
import {filmOf,play} from './films.js'
import {leftAt} from './feed.js'
import {japan} from './countries/japan.js'

const told={japan}
const cite=list=>list?.length?`<small class="ct-src">${list.map(s=>`<a href="${esc(s.href)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a>, ${esc(s.when)}`).join('. ')}</small>`:''
// Only plain dollar amounts. A range or a note is not a price.
const usd=text=>{const m=/^~?\$?\s?(\d+(?:[.,]\d+)?)(?:\s?\$)?(?:\s?\/\s?\S+)?$/.exec(String(text||'').replace(/(\d),(\d{3})/,'$1$2'));return m?+m[1].replace(',','.'):null}
const basket=[
  ['coffee',t('Un café','A coffee','Un café')],['beer',t('Une bière au bar','A beer at the bar','Una cerveza en el bar')],['dish',t('Un repas au restaurant','A restaurant meal','Una comida en restaurante')],
  ['mobile',t('Un forfait mobile','A phone plan','Una tarifa móvil')],['electricity',t('L’électricité du mois','Electricity for a month','La luz del mes')],['rent_studio',t('Un studio, par mois','A studio, per month','Un estudio, al mes')]
]
export function country({stage,p,go,notify}){
  const c=told[p.id],home=parent(db[plan.origin]||db.paris),towns=c.cities.map(id=>db[id])
  leftAt(p.id)
  stage.innerHTML=`<article id="dossier" class="city country">
    <header class="cy-top"><div class="cy-picture"><img src="${picture(p.id)}" alt="" fetchpriority="high"></div>
      <div class="cy-name"><button class="cy-back" data-nav="home">${icon('arrow-left',18)}${t('Explorer','Explore','Explorar')}</button>
        <h1>${esc(p.name)}</h1><p>${t(`${towns.length} villes à découvrir`,`${towns.length} cities to discover`,`${towns.length} ciudades por descubrir`)}</p>${mark(p)}</div>
      <small class="feed-ai">${t('Illustration','Illustration','Ilustración')}</small></header>
    <section class="cy-scene"><div>${c.opening.map(x=>`<p>${x}</p>`).join('')}</div></section>
    ${essentials(p,{next:false})}
    <section class="ct-facts" data-rail="${t('Découvrir','Discover','Descubrir')}"><h2>${t(`Ce que tu ne savais peut-être pas du ${esc(p.name)}`,`What you may not know about ${esc(p.name)}`,`Lo que quizá no sabías de ${esc(p.name)}`)}</h2>
      ${c.facts.map(f=>`<div class="ct-fact"><b${f.big.length>9?' class="long"':''}>${f.big}</b><p>${f.text}${cite(f.from)}</p></div>`).join('')}</section>
    <section class="ct-towns" data-rail="${t('Les villes','Cities','Ciudades')}"><h2>${t('Choisis ta porte d’entrée','Choose your way in','Elige tu puerta de entrada')}</h2>
      <div>${towns.map(town=>`<button class="ct-town" data-open="${town.id}" data-town="${town.id}"><img src="${picture(town.id)}" alt="" loading="lazy" decoding="async"><span><b>${esc(town.name)}</b><i></i><small></small></span></button>`).join('')}</div></section>
    <section class="ct-life" data-rail="${t('Vivre là-bas','Daily life','Vivir allí')}"><h2>${t('Le quotidien, sans carte postale','Everyday life, without the postcard','El día a día, sin postal')}</h2>
      <div>${c.living.map(([h,text,from])=>`<div><h3>${h}</h3><p>${text}</p>${cite(from)}</div>`).join('')}</div></section>
    <section class="ct-settle" data-rail="${t('S’installer','Move there','Instalarse')}"><h2>${t('Et si tu voulais y rester ?','What if you wanted to stay?','¿Y si quisieras quedarte?')}</h2>
      <div class="ct-split"><div class="ct-ways">${c.settle.ways.map(([h,text,from])=>`<div><h3>${h}</h3><p>${text}</p>${cite(from)}</div>`).join('')}</div>
        <div class="ct-changes"><h3>${t('Ce qui a changé en 2026','What changed in 2026','Lo que cambió en 2026')}</h3><p>${t('Un vieux guide te dirait encore l’inverse.','An older guide would still tell you the opposite.','Una guía antigua aún te diría lo contrario.')}</p>
          <dl>${c.settle.changes.map(([when,text,from])=>`<div><dt>${when}</dt><dd>${text}${cite([from])}</dd></div>`).join('')}</dl></div></div>
      <div class="ct-fit"><div><h3>${t('Fait pour toi si…','It suits you if…','Es para ti si…')}</h3><p>${c.yes}</p></div><div><h3>${t('Difficile si…','Hard if…','Difícil si…')}</h3><p>${c.no}</p></div></div></section>
    <section class="ct-prices" data-rail="${t('Les prix','Prices','Precios')}"><h2>${t('Dans ton panier','In your basket','En tu cesta')}</h2><div class="ct-basket" aria-busy="true"></div><div class="cy-mine ct-budget">${budgetForm}</div></section>
    <section class="ct-read" data-rail="${t('Lire','Read','Leer')}"><h2>${t('À lire sur le','Read about','Para leer sobre')} ${esc(p.name)}</h2><div class="tr-books" aria-busy="true"></div>${allBooks}</section>
    <section class="cy-ask"><h2>${t('Une question ?','A question?','¿Una pregunta?')}</h2>
      <p>${t('Prépare-la pour quelqu’un qui y vit.','Get it ready for someone who lives there.','Prepárala para alguien que vive allí.')}</p>
      <button class="cta" data-nav="community" data-id="${p.id}">${icon('messages-square',19)}${t('Écrire ma question','Write my question','Escribir mi pregunta')}</button>
      <p class="cy-more"><button class="text" data-full>${t('Toutes les données et la carte','All data and the map','Todos los datos y el mapa')}</button><button class="text" data-nav="compare">${t('Comparer avec un autre pays','Compare with another country','Comparar con otro país')}</button></p>
      <p class="cy-date">${c.checked}</p></section>
    <button class="cy-next" data-open="${towns[0].id}"><img src="${picture(towns[0].id)}" alt="" loading="lazy" decoding="async"><span><small>${t('Continuer vers','Go on to','Seguir hacia')}</small><b>${esc(towns[0].name)}</b>${esc(p.name)}</span>${icon('arrow-right',30)}</button>
  </article>`
  tidy(stage);bindBudget($('.ct-budget',stage),towns,notify)
  const full=()=>go('place',p.id,false,{full:1})
  $('[data-full]',stage).onclick=full
  const endFacts=bindEssentials($('.essentials',stage),p,full)
  const endRail=rail($('.country',stage),$('.cy-top',stage))
  readScenes().then(all=>{for(const n of $$('[data-town]',stage))$('i',n).textContent=all[n.dataset.town][1]}).catch(()=>{})
  Promise.all(c.read.map(book)).then(list=>{const n=$('.tr-books',stage);if(!n)return;n.innerHTML=shelve(list.filter(Boolean),[p.id],true);n.removeAttribute('aria-busy')}).catch(()=>$('.ct-read',stage)?.remove())
  // Prices come from the older WiggMap tables: read them once, near the screen.
  const box=$('.ct-basket',stage),near=new IntersectionObserver(seen=>{
    if(!seen.some(e=>e.isIntersecting))return
    near.disconnect()
    loadLegacy().then(()=>{
      if(!box.isConnected)return
      const euro=x=>x/dollar.rate,show=x=>money(x,'EUR',x<10?1:0)
      const rows=basket.map(([k,label])=>[label,usd(field(p,k)?.value),usd(field(home,k)?.value)]).filter(([,a,b])=>a&&b)
      box.innerHTML=(home===p?'':`<div class="ct-legend"><b>${esc(p.name)}</b><span>${esc(home.name)}</span></div>`)+rows.map(([label,a,b])=>`<div class="ct-price"><h3>${label}</h3>
        <p><i style="--w:${Math.round(a/Math.max(a,b)*100)}%"></i><b>${show(euro(a))}</b></p>${home===p?'':`<p class="home"><i style="--w:${Math.round(b/Math.max(a,b)*100)}%"></i><b>${show(euro(b))}</b></p>`}</div>`).join('')+
        `<p class="ct-note">${t('Ordres de grandeur de WiggMap, printemps 2026, convertis en euros. Moyennes nationales : Tokyo est plus cher.','WiggMap ballpark figures, spring 2026, converted to euros. National averages: Tokyo costs more.','Órdenes de magnitud de WiggMap, primavera de 2026, en euros. Medias nacionales: Tokio es más caro.')}</p>`
      box.removeAttribute('aria-busy')
      for(const n of $$('[data-town]',stage)){
        const town=db[n.dataset.town],rent=studio(town),temps=climate(town)?.months
        $('small',n).textContent=[rent&&t('Studio ≈ ','Studio ≈ ','Estudio ≈ ')+money((rent.low+rent.high)/2,'EUR'),temps&&`${numeric(Math.min(...temps),0)} – ${numeric(Math.max(...temps),0)} °C`].filter(Boolean).join('   ')
      }
    }).catch(()=>{if(box.isConnected)$('.ct-prices',stage).remove()})
  },{rootMargin:'900px'})
  near.observe($('.ct-towns',stage));near.observe(box)
  const still=reduce.matches||navigator.connection?.saveData||new URLSearchParams(location.search).has('lite'),camera=still?null:drift(),host=$('.cy-picture',stage)
  const wait=camera&&setTimeout(()=>camera.show(host,picture(p.id),relief(p.id)).catch(()=>{}),650)
  const seen=new IntersectionObserver(([e])=>e.isIntersecting?camera?.wake():camera?.rest());seen.observe(host)
  // A city we have filmed moves inside its own card, only while it is on screen.
  const reel=new IntersectionObserver(list=>{for(const e of list){
    const id=e.target.dataset.town;let v=$('video',e.target)
    if(e.isIntersecting){if(v)v.play().catch(()=>{});else play(e.target,id,'tall')}else v?.pause()
  }},{threshold:.35})
  if(!still)for(const n of $$('[data-town]',stage))if(filmOf(n.dataset.town))reel.observe(n)
  return ()=>{reel.disconnect();clearTimeout(wait);near.disconnect();seen.disconnect();camera?.close();endFacts();endRail()}
}
