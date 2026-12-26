// A city, told simply: the picture you just saw, the scene, a few figures, what
// is hard, and the chapters to open if you want more. Then the next city.
import {$,$$,t,lang,icon,esc,parent,mark,clock,fetchJSON,number,loadLegacy} from './catalog.js'
import {essentials,difficulties,bindEssentials} from './essentials.js'
import {dollar,money} from './facts.js'
import {corrections,editArchive} from './editorial.js'
import {kyotoNotes} from './reading.js'
import {hasLiving} from './living-cities.js'
import {myIncome,tellIncome} from './my-life.js'
import {reduce} from './planet.js'
import {readScenes,picture,relief,after} from './scenes.js'
import {drift} from './drift.js'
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
export function city({stage,p,go,notify}){
  const next=after(p.id),land=parent(p),alive=hasLiving(p.id)
  leftAt(p.id)
  stage.innerHTML=`<article id="dossier" class="city">
    <header class="cy-top"><div class="cy-picture"><img src="${picture(p.id)}" alt="" fetchpriority="high"></div>
      <div class="cy-name"><button class="cy-back" data-nav="home">${icon('arrow-left',18)}${t('Les villes','Cities','Ciudades')}</button>
        <h1>${esc(p.name)}</h1><p>${esc(land.name)}, <time data-zone="${esc(p.zone)}">${clock(p.zone)}</time></p>${mark(p)}</div>
      <small class="feed-ai">${t('Illustration IA','AI illustration','Ilustración IA')}</small></header>
    <section class="cy-scene"><div></div></section>
    ${essentials(p,{next:false})}
    <section class="cy-know"><div class="cy-chapters"><h2>${t(`La vie à ${esc(p.name)}`,`Life in ${esc(p.name)}`,`La vida en ${esc(p.name)}`)}</h2><div class="cy-list" aria-busy="true"></div><p class="cy-date"></p></div>
      <aside class="cy-hard">${difficulties(p)}
        <div class="cy-mine">${alive?`<h3>${t('Une journée ici, avec les vrais prix','A day here, with real prices','Un día aquí, con precios reales')}</h3>
          <p>${t('Tu choisis ton logement, tes repas, tes trajets. À la fin, tu vois ce que le mois te coûte.','You choose your home, meals and trips. At the end you see what the month costs.','Eliges tu casa, tus comidas y tus trayectos. Al final ves cuánto cuesta el mes.')}</p>
          <button class="pill" data-nav="living" data-id="${p.id}">${icon('sunrise',18)}${t('Essayer une journée','Try a day','Probar un día')}</button>`:
        `<h3>${t('Et avec ton budget ?','And on your budget?','¿Y con tu presupuesto?')}</h3>
          <label><span>${t('Ce que tu gagnes par mois, net','What you earn a month, after tax','Lo que ganas al mes, neto')}</span><span class="cy-field"><input type="number" inputmode="numeric" min="0" max="99999" step="50" placeholder="1800"> €</span></label>
          <output aria-live="polite"></output>`}</div></aside></section>
    <section class="cy-ask"><h2>${t(`Une question sur ${esc(p.name)} ?`,`A question about ${esc(p.name)}?`,`¿Una pregunta sobre ${esc(p.name)}?`)}</h2>
      <p>${t('Pose-la à quelqu’un qui y vit.','Ask someone who lives there.','Házsela a alguien que vive allí.')}</p>
      <button class="cta" data-nav="community" data-id="${p.id}">${icon('messages-square',19)}${t('Poser ma question','Ask my question','Hacer mi pregunta')}</button>
      <p class="cy-more"><button class="text" data-full>${t('Toutes les données et outils','All data and tools','Todos los datos y herramientas')}</button><button class="text" data-open="${land.id}">${t('Le pays','The country','El país')} : ${esc(land.name)}</button></p></section>
    ${next?`<button class="cy-next" data-open="${next.id}"><img src="${picture(next.id)}" alt="" loading="lazy" decoding="async"><span><small>${t('Ville suivante','Next city','Ciudad siguiente')}</small><b>${esc(next.name)}</b>${esc(parent(next).name)}</span>${icon('arrow-right',30)}</button>`:''}
  </article>`
  const list=$('.cy-list',stage),scene=$('.cy-scene div',stage)
  $('[data-full]',stage).onclick=()=>go('place',p.id,false,{full:1})
  const archive=()=>go('place',p.id,false,{full:1})
  const endFacts=bindEssentials($('.essentials',stage),p,archive)
  const tick=setInterval(()=>$$('time[data-zone]',stage).forEach(n=>n.textContent=clock(n.dataset.zone)),20000)

  const lite=reduce.matches||navigator.connection?.saveData||new URLSearchParams(location.search).has('lite')
  const camera=lite?null:drift(),host=$('.cy-picture',stage)
  let wait
  if(camera)wait=setTimeout(()=>camera.show(host,picture(p.id),relief(p.id)).catch(()=>{}),650)
  const seen=new IntersectionObserver(([e])=>e.isIntersecting?camera?.wake():camera?.rest())
  seen.observe(host)

  readScenes().then(async all=>{
    const key=all[p.id][0]
    const [html,review,library]=await Promise.all([fetchJSON(`./library/${key}-${lang}.json`),corrections(key),fetchJSON(`./library/${lang}.json`)])
    if(!list.isConnected)return
    const {lead,parts}=chapters(editArchive(key,html))
    scene.replaceChildren(...lead)
    list.replaceChildren(...parts.map(({title,body})=>{
      const row=document.createElement('details'),head=document.createElement('summary')
      head.innerHTML=`<b>${esc(title)}</b><span>${esc(first(body))}</span>${icon('plus',22)}`
      body.className='cy-body';row.append(head,body)
      return row
    }))
    review.annotate(list)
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

  const input=$('.cy-mine input',stage),out=$('.cy-mine output',stage)
  if(input){
    const show=async()=>{
      const mine=+input.value
      if(!input.value||!(mine>0)){out.textContent='';tellIncome(null);return}
      tellIncome({value:mine,currency:'EUR'})
      await loadLegacy()
      if(!out.isConnected||+input.value!==mine)return
      const rent=number(p,'rent')&&Math.round(number(p,'rent')/dollar.rate/10)*10
      if(!rent){out.textContent=t('Pas de loyer fiable pour cette ville. Regarde deux annonces récentes.','No reliable rent for this city. Look at two recent listings.','Sin alquiler fiable para esta ciudad. Mira dos anuncios recientes.');return}
      const left=mine-rent
      out.innerHTML=left>0?`<b>${money(left,'EUR')}</b> ${t(`par mois une fois payé un studio à environ ${money(rent,'EUR')}. Il reste à te nourrir, te déplacer, te soigner.`,`a month once a studio at about ${money(rent,'EUR')} is paid. Food, transport and healthcare still to come.`,`al mes tras pagar un estudio de unos ${money(rent,'EUR')}. Faltan comida, transporte y salud.`)}`
        :`${t(`Un studio coûte environ ${money(rent,'EUR')} : plus que ton revenu. Ici, il faudrait une colocation ou un salaire local.`,`A studio costs about ${money(rent,'EUR')}: more than you earn. Here you would need a shared flat or a local salary.`,`Un estudio cuesta unos ${money(rent,'EUR')}: más de lo que ganas. Aquí harían falta un piso compartido o un sueldo local.`)}`
      out.insertAdjacentHTML('beforeend',`<small>${t('Loyer : ancienne estimation WiggMap, à confirmer avec deux annonces. Ton revenu reste sur cette page.','Rent: older WiggMap estimate, check it against two listings. Your income stays on this page.','Alquiler: estimación antigua de WiggMap, confírmala con dos anuncios. Tu ingreso se queda en esta página.')}</small>`)
    }
    input.oninput=()=>show().catch(()=>notify(t('Calcul indisponible.','Calculation unavailable.','Cálculo no disponible.')))
    if(myIncome()?.currency==='EUR'&&myIncome().value){input.value=myIncome().value;input.oninput()}
  }
  return ()=>{clearInterval(tick);clearTimeout(wait);seen.disconnect();camera?.close();endFacts()}
}
