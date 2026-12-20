import { $, $$, names as n, lang, t, icon, esc, db, countries, fetchJSON, normalize, parent, photo, mark } from './catalog.js'

export const workTitle=t('Travailler ailleurs','Work abroad','Trabajar fuera')
const sectorName=t('Secteur ou mot-clé','Sector or keyword','Sector o palabra clave')
const headline=t('Dans quels pays les guides parlent-ils de ton secteur ?','Which countries mention your industry in their guides?','¿Qué guías mencionan tu sector?')
const notes=t('Trois secteurs cités par guide national. Les mentions sont éditoriales et parfois anciennes. Elles ne renseignent ni les embauches ni le droit au travail.','Three sectors per country guide. Editorial mentions may be dated and do not establish vacancies or work eligibility.','Tres sectores por guía nacional. Las menciones editoriales pueden ser antiguas y no garantizan vacantes ni permiso de trabajo.')
const role=t('Mon métier','My occupation','Mi profesión')
const idea=t('Ce que je veux vérifier','What I want to check','Lo que quiero verificar')
const listTitle=t('Mes pistes','My leads','Mis opciones')
const sign=t('Ajouter à mes pistes','Add to my leads','Añadir a mis opciones')
const discard=t('Retirer de mes pistes','Remove from my leads','Quitar de mis opciones')
const save=t('Exporter mon projet','Export my plan','Exportar mi proyecto')
const keywords=[t('Tourisme','Tourism','Turismo'),t('Finance','Finance','Finanzas'),t('Robotique','Robotics','Robótica'),t('Énergie','Energy','Energía'),'Auto']
const profile={role:'',idea:'',ids:new Set()}
let index,query=''
let requested=''
export function sectorQuery(){const value=requested;requested='';return value}
export const matchesSector=p=>!query||index?.[parent(p).id]?.some(text=>normalize(text).includes(normalize(query)))
const source=p=>'/data/details'+(lang==='en'?'':'-'+lang)+'/'+p.id+'.json'
export async function work({stage,current,go,notify}){
  let selected=parent(current||db.portugal)
  if(current)query=''
  stage.innerHTML=`<section class="page-heading spread">
      <div><div class="eyebrow">WiggMap · ${t('Emploi','Careers','Empleo')}</div><h1>${t('Travailler <em>ailleurs.</em>','Work <em>abroad.</em>','Trabajar <em>fuera.</em>')}</h1></div>
      <p>${headline}</p></section>
    <div class="life-layout jobs">
      <aside class="surface stack" id="calculator"><label>${sectorName}<input type="search" autocomplete="off" maxlength="80" id="sector" value="${esc(query)}" placeholder="${keywords[2]}…"></label>
      <div class="wrap">${keywords.map((k,i)=>`<button class="chip" data-keyword="${i}">${k}</button>`).join('')}<button class="chip" id="all-work">${n.all}</button></div>
      <button class="pill" id="see-work"></button><p class="small">${notes}</p>
      <button class="text accent" id="apply-work">${icon('sparkles',18)}WiggMatch →</button>
      <details class="plan"><summary class="flex">${icon('briefcase-business')}${listTitle} <span id="total"></span>${icon('chevron-down',16)}</summary>
        <div class="stack"><label>${role}<input id="profession" maxlength="120" autocomplete="off" value="${esc(profile.role)}"></label>
        <label>${idea}<textarea id="idea" rows="3" maxlength="600" autocomplete="off">${esc(profile.idea)}</textarea></label>
        <small>${t('Saisie privée en mémoire jusqu’au rechargement. Le fichier contient tes notes et les pays ajoutés.','Private until reload. Your download contains your notes and selected countries.','En memoria hasta recargar. El archivo incluye tus notas y países elegidos.')}</small>
        <div class="wrap" id="leads"></div><button id="export" class="pill">${icon('file-text',17)}${save}</button></div>
      </details></aside>
      <section class="stack life-right"><div id="work-feature"></div>
        <div class="surface stack"><h3 id="work-count" aria-live="polite"></h3><div id="work-list"></div></div>
      </section>
    </div>`
  const list=$('#work-list'),box=$('#sector')
  try{index??=await fetchJSON('./lib/sectors-'+lang+'.json')}
  catch{
    if(list.isConnected)list.innerHTML=`<a href="">${t('Réessayer','Retry','Reintentar')}</a>`
    return
  }
  if(!list.isConnected)return
  function leads(){
    $('#total').textContent=profile.ids.size
    $('#export').disabled=!profile.ids.size
    $('#leads').innerHTML=[...profile.ids].map(id=>`<button class="chip" data-forget="${id}" title="${discard}">${esc(db[id].name)} ${icon('x',14)}</button>`).join('')
    $$('[data-forget]').forEach(b=>b.onclick=()=>{profile.ids.delete(b.dataset.forget);leads();feature()})
  }
  function feature(){
    const node=$('#work-feature')
    if(!selected){node.replaceChildren();return}
    const p=selected
    const has=profile.ids.has(p.id)
    node.innerHTML=`<article class="work-hero">${photo(p)}${mark(p)}
      <div class="stack"><button class="country-title" data-open="${p.id}">${esc(p.name)} ${icon('arrow-up-right',24)}</button>
      <ul>${index[p.id].map(s=>`<li class="${query&&normalize(s).includes(normalize(query))?'accent':''}">${esc(s)}</li>`).join('')}</ul>
      <div class="wrap"><button class="cta" id="add-lead">${icon(has?'minus':'plus',17)}${has?discard:sign}</button><button class="pill" id="work-connect">${icon('handshake',18)} Connect</button></div></div></article>
      <div class="spread wrap under-photo"><a href="${source(p)}" class="text">${icon('info',15)} ${t('Source des secteurs','Sector source','Fuente de los sectores')} ↗</a>
      ${p.children.map(c=>`<button data-open="${c.id}" class="text">${esc(c.name)} · ${esc(c.zone)} ↗</button>`).join('')}</div>`
    $('#add-lead').onclick=()=>{
      if(has)profile.ids.delete(p.id)
      else {profile.ids.add(p.id);notify(listTitle+' · '+p.name)}
      leads();feature()
      if(!has) $('.plan').open=true
    }
    $('#work-connect').onclick=()=>go('connect',p.id,false,{topic:'work'})
  }
  function display(){
    query=box.value.trim()
    const result=countries.filter(matchesSector)
    if(!result.includes(selected))selected=result[0]
    $('#work-count').textContent=result.length+' / '+countries.length+' · '+n.country
    $('#see-work').textContent=$('#work-count').textContent+' ↓'
    $('#see-work').disabled=!result.length
    let limit=12
    list.innerHTML=result.map((p,i)=>{
      const text=index[p.id].find(s=>normalize(s).includes(normalize(query)))
      return `<button class="result" data-work="${p.id}" ${i>=limit?'hidden':''} aria-pressed="${p===selected}">${photo(p)}<span>${esc(p.name)}<small>${esc(text)}</small></span>${icon('arrow-up',16)}</button>`
    }).join('')||`<p>${t('Aucune mention. Essaie un terme plus court.','No mentions. Try a shorter word.','No hay menciones. Prueba un término más corto.')}</p>`
    list.scrollTop=0
    if(result.length>limit){
      const more=document.createElement('button')
      more.className='result more-results'
      const show=()=>more.innerHTML=`${icon('plus',18)}${t('Voir la suite','Show more','Ver más')} · ${limit} / ${result.length}`
      show()
      list.append(more)
      more.onclick=()=>{
        const start=limit
        limit=Math.min(limit+12,result.length)
        for(let i=start;i<limit;i++)list.children[i].hidden=false
        if(limit===result.length)more.remove();else show()
        list.children[start].focus()
      }
    }
    $$('[data-work]').forEach(b=>b.onclick=()=>{
      selected=db[b.dataset.work]
      $$('[data-work]').forEach(el=>el.ariaPressed=String(el===b))
      feature()
      $('#work-feature').scrollIntoView({block:'nearest'})
      $('.country-title').focus({preventScroll:true})
    })
    feature()
  }
  $('#see-work').onclick=()=>$('#work-feature').scrollIntoView()
  $('#apply-work').onclick=()=>{requested=query;go('match')}
  $('#profession').oninput=e=>profile.role=e.target.value
  $('#idea').oninput=e=>profile.idea=e.target.value
  $('#export').onclick=()=>{
    const docs=[workTitle+' · WiggMap',role+' — '+profile.role,idea+' — '+profile.idea,notes]
    for(const id of profile.ids)docs.push(db[id].name+'\n'+index[id].join('\n')+'\nhttps://wiggmap.com'+db[id].guide)
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([docs.join('\n\n')],{type:'text/plain;charset=utf-8'}))
    a.download='wiggmap.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
  }
  box.oninput=display
  $$('[data-keyword]').forEach(b=>b.onclick=()=>{box.value=keywords[Number(b.dataset.keyword)];display()})
  $('#all-work').onclick=()=>{box.value='';display()}
  leads();display()
}
