// The home page: one city per screen, a few words, one door. Swipe to change
// city, tap to go in. Nothing else asks for attention.
import {$,$$,t,icon,esc,db,parent,mark,clock} from './catalog.js'
import {palettes} from './palettes.js'
import {reduce} from './planet.js'
import {readScenes,route,picture,relief} from './scenes.js'
import {drift} from './drift.js'
import {filmOf,still as poster,play} from './films.js'

let last
// The city the visitor will find again when coming back from a page.
export const leftAt=id=>{last=id}
const still=()=>reduce.matches||navigator.connection?.saveData||new URLSearchParams(location.search).has('lite')
export const enterLabel=t('Entrer','Go in','Entrar')

const front=id=>filmOf(id)?poster(id):picture(id)

export function feed({stage,go,notify}){
  const ids=route()
  stage.innerHTML=`<section class="feed" tabindex="0" aria-label="${t('Les villes, une par écran','Cities, one per screen','Las ciudades, una por pantalla')}">${ids.map((id,i)=>{
    const p=db[id],[h,c,h2]=palettes[id]||palettes[p.parent]||[15,.075,85]
    return `<article class="fc" data-city="${id}" style="--h:${h};--c:${c};--h2:${h2}">
      <div class="fc-picture">${i?'':`<img src="${front(id)}" alt="" fetchpriority="high">`}</div>
      <div class="fc-text">
        ${i?'':`<h1>${t('Une planète. Mille vies.','One planet. A thousand lives.','Un planeta. Mil vidas.')}<br>${t('Laquelle est la tienne ?','Which one is yours?','¿Cuál es la tuya?')}</h1>`}
        <h2>${esc(p.name)}</h2>
        <p class="fc-where">${p.zone?`<button data-open="${p.parent}">${esc(parent(p).name)}</button>, <time data-zone="${esc(p.zone)}">${clock(p.zone)}</time>`:t('Le pays entier','The whole country','El país entero')}</p>
        <p class="fc-scene"></p>
        <div class="fc-act"><button class="cta" data-open="${id}" aria-label="${enterLabel} : ${esc(p.name)}">${enterLabel} ${icon('arrow-right',19)}</button>${mark(p)}</div>
      </div>
    </article>`}).join('')}</section>
    <div class="feed-turn"><button data-step="-1" aria-label="${t('Ville précédente','Previous city','Ciudad anterior')}">${icon('chevron-up',22)}</button>
      <button data-step="1" aria-label="${t('Ville suivante','Next city','Ciudad siguiente')}">${icon('chevron-down',22)}</button></div>
    <p class="feed-hint">${icon('chevron-up',18)}${t('Glisse pour changer de ville','Swipe to change city','Desliza para cambiar de ciudad')}</p>
    <small class="feed-ai">${t('Illustration IA','AI illustration','Ilustración IA')}</small>`
  const box=$('.feed',stage),cards=$$('.fc',box),hint=$('.feed-hint',stage),label=$('.feed-ai',stage)
  let at=-1,film,camera,texts,wait,closed=false
  const move=still()?null:()=>camera===undefined?camera=drift():camera
  const paint=i=>{
    const card=cards[i]
    if(!card)return
    const id=card.dataset.city
    if(!$('img',card)){const img=new Image();img.alt='';img.decoding='async';img.src=front(id);$('.fc-picture',card).append(img)}
    if(texts&&!card.dataset.said){card.dataset.said='1';$('.fc-scene',card).textContent=texts[id][1]}
  }
  function arrive(i){
    if(i===at||!cards[i])return
    const first=at<0
    cards[at]?.classList.remove('here')
    at=i;cards[i].classList.add('here')
    last=ids[i];paint(i);paint(i+1);paint(i-1)
    box.dataset.first=String(i===0)
    $('[data-step="-1"]',stage).disabled=i===0
    $('[data-step="1"]',stage).disabled=i===cards.length-1
    if(!first)hint.classList.add('gone')
    // The camera waits until the swipe is over: scrolling stays free.
    clearTimeout(wait);film?.remove();film=null
    label.textContent=filmOf(ids[i])?t('Images réelles','Real footage','Imágenes reales'):t('Illustration IA','AI illustration','Ilustración IA')
    if(move&&filmOf(ids[i])){camera?.rest();wait=setTimeout(()=>{film=play($('.fc-picture',cards[i]),ids[i])},first?500:320)}
    else if(move)wait=setTimeout(()=>move()?.show($('.fc-picture',cards[i]),picture(ids[i]),relief(ids[i])).then(()=>paint(i+2)).catch(()=>{}),first?500:320)
  }
  const settle=()=>arrive(Math.round(box.scrollTop/(box.clientHeight||1)))
  box.addEventListener('scroll',settle,{passive:true})
  const step=n=>{
    const i=Math.min(cards.length-1,Math.max(0,at+n))
    cards[i].scrollIntoView({behavior:reduce.matches?'auto':'smooth',block:'start'})
  }
  $$('[data-step]',stage).forEach(b=>b.onclick=()=>step(+b.dataset.step))
  const keys=e=>{
    if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return
    const n={ArrowDown:1,PageDown:1,ArrowRight:1,ArrowUp:-1,PageUp:-1,ArrowLeft:-1}[e.key]||(e.key===' '&&e.target===box?1:0)
    if(n){e.preventDefault();step(n)}
  }
  addEventListener('keydown',keys)
  // The whole picture is the door. The button says so, and works with a keyboard.
  box.addEventListener('click',e=>{
    if(e.target.closest('button,a')||getSelection()?.toString())return
    const card=e.target.closest('.fc')
    if(card)go('place',card.dataset.city)
  })
  const tick=setInterval(()=>$$('time[data-zone]',box).forEach(n=>n.textContent=clock(n.dataset.zone)),20000)
  const resized=()=>{const i=Math.max(0,at);box.scrollTop=i*box.clientHeight}
  addEventListener('resize',resized)
  const back=ids.indexOf(last)
  if(back>0)box.scrollTop=back*box.clientHeight
  settle()
  readScenes().then(x=>{if(closed)return;texts=x;for(const i of [at,at+1,at-1])paint(i)}).catch(()=>notify(t('Texte indisponible. Recharge la page.','Text unavailable. Reload the page.','Texto no disponible. Recarga la página.')))
  return ()=>{closed=true;clearInterval(tick);clearTimeout(wait);removeEventListener('keydown',keys);removeEventListener('resize',resized);camera?.close()}
}
