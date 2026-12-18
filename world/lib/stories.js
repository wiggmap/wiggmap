import {$, $$, names as n, lang, t, icon, esc, button, parent, db, cities, clock, photo, mark, dayKey, seed, normalize} from './catalog.js'

export const storiesTitle=t('Les Chroniques','Chronicles','Crónicas')
const headline=t('Les Chroniques <em>de Wigg.</em>','The Wigg <em>Chronicles.</em>','Las Crónicas <em>de Wigg.</em>')
const suggestion=t('Cherche un mot dans les récits','Search the opening lines','Busca en las introducciones')
const archive=t('Archives du magazine','Magazine archive','Archivo de la revista')
const prev=t('Récit précédent','Previous story','Relato anterior')
const next=t('Récit suivant','Next story','Relato siguiente')
const today=t('Premières lignes','Opening lines','Primeras líneas')
const terms=[t('Marché','Market','Mercado'),t('Mer','Sea','Mar'),t('Café','Coffee','Café'),t('Nuit','Night','Noche')]
export function stories({stage,current,go}){
  // Order by the offset at a common instant. Keep the chosen city when following
  // a deep link, otherwise open a different lead every UTC day.
  const instant=Date.now()
  const offset=p=>{
    const f=new Intl.DateTimeFormat('en-GB',{timeZone:p.zone,year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
    const v=Object.fromEntries(f.formatToParts(instant).map(x=>[x.type,Number(x.value)]))
    return Date.UTC(v.year,v.month-1,v.day,v.hour,v.minute)-instant
  }
  const order=cities.filter(p=>p.lead).map(p=>[p,offset(p)]).sort((a,b)=>a[1]-b[1]||a[0].lon-b[0].lon).map(([p])=>p)
  let pick=current?.lead?current:current?.children.find(p=>p.lead)||order[seed(dayKey())%order.length]
  stage.innerHTML=`<section class="page-heading spread">
    <div><div class="eyebrow">${today} · ${order.length}</div><h1>${headline}</h1></div>
    <a class="pill" href="/${lang}/indexchronicles.html">${archive} ↗</a>
    </section>
    <section id="story-focus"></section>
    <section class="story-library stack">
      <div class="spread wrap"><label>${suggestion}<input id="word" type="search" maxlength="80"></label>
      <div class="wrap">${terms.map(word=>`<button class="chip" data-word="${word}">${word}</button>`).join('')}<button class="chip" data-word="">${n.all}</button></div></div>
      <h3 id="count" aria-live="polite"></h3><div id="volumes"></div>
    </section>`
  function feature(p){
    pick=p
    const index=order.indexOf(p)
    const url=new URL(location.href)
    url.searchParams.set('id',p.id)
    history.replaceState(history.state,'',url)
    $('#story-focus').innerHTML=`<article class="story-frame">
      <div class="plate">${photo(p)}${mark(p)}
        <div class="stack"><div class="flex">${icon('clock-3',18)} ${clock(p.zone)} · ${esc(parent(p).name)}</div>
          <button data-open="${p.id}" class="country-title">${esc(p.name)} ${icon('arrow-up-right',25)}</button>
          <small>${t('Illustration WiggMap','WiggMap illustration','Ilustración WiggMap')}</small></div></div>
      <div class="leaf stack">
        <div class="spread"><div class="eyebrow">${String(index+1).padStart(2,'0')} / ${order.length}</div>
          <div class="flex">${button('prev-story','chevron-left',prev)}${button('next-story','chevron-right',next)}</div></div>
        <p>${esc(p.lead)}</p>
        <div class="wrap"><a class="cta" href="${esc(p.guide)}">${n.read} ↗</a>
        <button class="pill" id="storymap">${icon('earth',17)}${n.globe}</button></div>
      </div></article>`
    $('[data-action=prev-story]').onclick=()=>step(-1)
    $('[data-action=next-story]').onclick=()=>step(1)
    $('#storymap').onclick=()=>go('place',p.id)
    function step(dir){
      feature(order[(index+dir+order.length)%order.length])
      const key=dir===1?'next':'prev'
      $('[data-action="'+key+'-story"]').focus({preventScroll:true})
    }
  }
  const input=$('#word')
  function display(){
    const term=normalize(input.value)
    const result=order.filter(p=>normalize(p.search+' '+p.lead).includes(term))
    $('#count').textContent=result.length+' · '+n.cities
    $('#volumes').innerHTML=result.map(p=>`<button class="result" data-story="${p.id}">${photo(p)}<span>${esc(p.name)}<small>${clock(p.zone,instant)} · ${esc(parent(p).name)}</small></span>${icon('book-open',17)}</button>`).join('')||`<p>${t('Aucun extrait. Essaie un autre mot.','No excerpts found. Try a different word.','No hay fragmentos. Prueba otra palabra.')}</p>`
    $$('[data-story]').forEach(b=>b.onclick=()=>{
      feature(db[b.dataset.story])
      $('#story-focus').scrollIntoView()
      $('.country-title').focus({preventScroll:true})
    })
  }
  input.oninput=display
  $$('[data-word]').forEach(b=>b.onclick=()=>{input.value=b.dataset.word;display()})
  feature(pick);display()
}
