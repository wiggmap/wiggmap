import {$, $$, names as n, lang, t, icon, esc, button, parent, db, cities, clock, photo, mark, dayKey, seed, normalize} from './catalog.js'

export const storiesTitle=t('Les Chroniques','Chronicles','Crónicas')
const headline=t('Les Chroniques <em>de Wigg.</em>','The Wigg <em>Chronicles.</em>','Las Crónicas <em>de Wigg.</em>')
const suggestion=t('Cherche un mot dans les récits','Search the opening lines','Busca en las introducciones')
const archive=t('Archives du magazine','Magazine archive','Archivo de la revista')
const prev=t('Récit précédent','Previous story','Relato anterior')
const next=t('Récit suivant','Next story','Relato siguiente')
const today=t('Premières lignes','Opening lines','Primeras líneas')
const terms=[t('Marché','Market','Mercado'),t('Mer','Sea','Mar'),t('Café','Coffee','Café'),t('Nuit','Night','Noche')]
const moments=[t('Nuit','Night','Madrugada'),t('Matin','Morning','Mañana'),t('Après-midi','Afternoon','Tarde'),t('Soir','Evening','Noche')]
const hours=t('Une heure, une ville','Around the clock','Una hora, una ciudad')
const timeTip=t('Choisis une heure locale pour changer de ville.','Pick a local time to visit another city.','Elige la hora local para cambiar de ciudad.')
export function stories({stage,current,go}){
  // Order by the offset at a common instant. Keep the chosen city when following
  // a deep link, otherwise open a different lead every UTC day.
  const instant=Date.now()
  const offset=p=>{
    const f=new Intl.DateTimeFormat('en-GB',{timeZone:p.zone,year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
    const v=Object.fromEntries(f.formatToParts(instant).map(x=>[x.type,Number(x.value)]))
    return Date.UTC(v.year,v.month-1,v.day,v.hour,v.minute)-instant
  }
  const zones=cities.filter(p=>p.lead).map(p=>[p,offset(p)]).sort((a,b)=>a[1]-b[1]||a[0].lon-b[0].lon)
  const order=zones.map(([p])=>p)
  const bucket=new Map(zones.map(([p,delta])=>[p,Math.floor(new Date(instant+delta).getUTCHours()/6)]))
  const groups=moments.map((_,i)=>order.filter(p=>bucket.get(p)===i))
  let pick=current?.lead?current:current?.children.find(p=>p.lead)||order[seed(dayKey())%order.length]
  stage.innerHTML=`<section class="page-heading spread">
    <div><div class="eyebrow">${today} · ${order.length}</div><h1>${headline}</h1></div>
    <button class="pill" data-nav="archive">${archive} ↗</button>
    </section>
    <section id="story-focus" aria-label="${today}"></section>
    <section class="hour-trail" aria-label="${hours}">
      <header><h2>${hours}<em>.</em></h2><p>${timeTip}</p></header>
      <div id="trail-options"></div>
    </section>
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
      <div class="plate">${photo(p,'',true)}${mark(p)}
        <div class="stack"><div class="flex">${icon('clock-3',18)} ${clock(p.zone,instant)} · ${esc(parent(p).name)}</div>
          <button data-open="${p.id}" class="country-title">${esc(p.name)} ${icon('arrow-up-right',25)}</button>
          <small>${t('Illustration WiggMap','WiggMap illustration','Ilustración WiggMap')}</small></div></div>
      <div class="leaf stack">
        <div class="spread"><div class="eyebrow">${String(index+1).padStart(2,'0')} / ${order.length}</div>
          <div class="flex">${button('prev-story','chevron-left',prev)}${button('next-story','chevron-right',next)}</div></div>
        <p>${esc(p.lead)}</p>
        <div class="wrap"><button class="cta" data-read="${p.id}">${n.read} ↗</button>
        <button class="pill" id="storymap">${icon('earth',17)}${n.globe}</button></div>
      </div></article>`
    $('[data-action=prev-story]').onclick=()=>step(-1)
    $('[data-action=next-story]').onclick=()=>step(1)
    $('#storymap').onclick=()=>go('globe',p.id)
    $('#trail-options').innerHTML=groups.map((list,i)=>{
      if(!list.length)return ''
      const start=bucket.get(p)===i?list.indexOf(p)+1:seed(p.id+dayKey())%list.length
      const destination=list[start%list.length]
      if(destination===p)return ''
      return `<button data-visit="${destination.id}">
        ${photo(destination)}<small>${moments[i]} · ${clock(destination.zone,instant)}</small>
        <span>${esc(destination.name)} ${icon('arrow-up-right',17)}</span>
      </button>`
    }).join('')
    $$('[data-visit]').forEach(el=>el.onclick=()=>{
      feature(db[el.dataset.visit])
      $('#story-focus').scrollIntoView()
      $('.country-title').focus({preventScroll:true})
    })
    function step(dir){
      feature(order[(index+dir+order.length)%order.length])
      const key=dir===1?'next':'prev'
      $('[data-action="'+key+'-story"]').focus({preventScroll:true})
    }
  }
  const input=$('#word')
  function display(){
    const term=normalize(input.value)
    $$('[data-word]').forEach(b=>b.ariaPressed=String(term===normalize(b.dataset.word)))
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
