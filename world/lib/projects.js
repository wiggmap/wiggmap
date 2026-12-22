import {$,$$,db,esc,t,icon,saved,names as n} from './catalog.js'
import {readVisit,visits} from './reperage.js'

const criteria={
  walk:t('Quartier','Neighbourhood','Barrio'),
  cost:t('Budget','Budget','Presupuesto'),
  social:t('Rencontres','People','Encuentros')
}
const statuses={
  yes:t('Atout','A plus','A favor'),
  unknown:t('À vérifier','Unsure','Por comprobar'),
  no:t('Frein','Obstacle','En contra'),
  pending:t('À explorer','To explore','Por explorar')
}
const stay=t('Vacances','Holiday','Vacaciones')
const settle=t('Installation','Moving','Mudanza')
const start=t('Nouveau repérage','New scouting trip','Nueva visita')
const first=t('Première ville','First city','Primera ciudad')
const second=t('Deuxième ville','Second city','Segunda ciudad')
const resume=t('Reprendre','Resume','Retomar')
const review=t('Revoir le bilan','Review trip','Ver balance')
const place=id=>esc(db[id].name)
const intention=v=>v.mode==='holiday'?stay:settle
const kept=t('Tes impressions personnelles, conservées sur ce navigateur.','Your own impressions, kept in this browser.','Tus impresiones personales, guardadas en este navegador.')
const open=t('Relire mes notes','Read my notes','Leer mis notas')
const keyList=Object.keys(criteria)

// Only a comparison the visitor has actually made can suggest a follow-up.
// Neither notes nor choices are sent to Connect. The public topic is selected
// only after the visitor asks to prepare a question.
function nextQuestion(notes){
  if(notes.length!==2)return ''
  const [a,b]=notes
  if(a.mode!==b.mode&&a.id!==b.id)return ''
  const differs=k=>a.choices[k]&&b.choices[k]&&a.choices[k]!==b.choices[k]
  const k=[a.priority,b.priority,...keyList].find(differs)
  if(!k)return ''
  const target=a.id===b.id?a:(a.choices[k]==='no'||b.choices[k]==='yes'?a:b)
  const [topic,question]={
    walk:['transport',t('Le trajet te conviendrait-il aussi un mardi soir, les bras chargés de courses ?','Would that route still work on a Tuesday evening carrying groceries?','¿Te serviría ese trayecto un martes por la tarde con las bolsas de la compra?')],
    social:['culture',t('Où retourner chaque semaine pour retrouver les mêmes visages ?','Where could you go each week to see the same faces?','¿Adónde volverías cada semana para ver a las mismas personas?')],
    cost:['budget',t('Quelle dépense facile à oublier pendant un séjour reviendrait chaque mois ?','What expense could go unnoticed on holiday but return every month?','¿Qué gasto pasaría inadvertido en vacaciones y se repetiría cada mes?')]
  }[k]
  return `<aside class="trip-question"><div><b>${criteria[k]} · ${t('Ce qui change','What changes','Lo que cambia')}</b><p>${question}</p></div>
    <button class="text" data-question="${target.id}" data-topic="${topic}">${icon('messages-square',17)}${t('Préparer une question','Prepare a question','Preparar una pregunta')} · ${place(target.id)}</button>
  </aside>`
}

export function projects(root,go){
  const ids=visits()
  const cities=[...new Set([...ids,...[...saved].filter(id=>db[id]?.parent)])]
  const city=cities[0]
  if(!ids.length){
    root.innerHTML=`<div class="blank-trip"><div><h2>${t('Tes villes à essayer','Cities to try','Ciudades por probar')}</h2>
      <p>${t('Teste un quartier, ton budget et les rencontres possibles en trois haltes. Garde ici ce qui te plaît et ce qui te fait hésiter.','Try out a neighbourhood, your budget and ways to meet people in three stops. Keep what you like and what gives you pause.','Explora el barrio, tu presupuesto y cómo conocer gente en tres paradas. Guarda lo que te gusta y lo que te hace dudar.')}</p></div>
      <div class="wrap"><button class="pill" data-nav="reperage" ${city?`data-id="${city}"`:''}>${icon('map-pinned',17)}${city?t('Essayer','Try','Probar')+' '+place(city):start}</button>
       ${cities.length>1?`<button class="text accent" id="pair-kept">${n.compare} · ${place(city)} / ${place(cities[1])} →</button>`:''}</div></div>`
    const pair=$('#pair-kept',root)
    if(pair)pair.onclick=()=>go('compare',city,false,{to:cities[1]})
    return
  }
  // One independent column per trip, even when both refer to the same city.
  const trips=new Map()
  for(const id of ids){
    const recent=readVisit(id)
    trips.set(id,recent)
    const previous=readVisit(id,recent.mode==='holiday'?'move':'holiday')
    if(previous)trips.set(id+'-previous',previous)
  }
  const keys=[...trips.keys()]
  const pair=keys.slice(0,2)
  function pick(i){
    const choices=keys.filter(k=>k!==pair[1-i])
    if(choices.length===1)return `<b>${place(trips.get(pair[i]).id)}</b>`
    return `<select aria-label="${i?second:first}" data-pair="${i}">${choices.map(k=>{
      const v=trips.get(k),both=trips.has(v.id+'-previous')
      return `<option value="${k}" ${pair[i]===k?'selected':''}>${place(v.id)}${both?' · '+intention(v):''}</option>`
    }).join('')}</select>`
  }
  function show(){
    const notes=pair.map(k=>trips.get(k))
    const same=notes.length===2&&notes[0].id===notes[1].id
    const mixed=notes.length===2&&notes[0].mode!==notes[1].mode
    // Keep comparisons descriptive. A holiday assessment never votes for a move.
    const caveat=mixed?t('Un séjour et une installation répondent à des questions différentes.','A holiday and a move answer different questions.','Unas vacaciones y una mudanza responden a preguntas distintas.'):kept
    const line=k=>`<tr><th scope="row">${criteria[k]}</th>${notes.map(v=>{
      const state=v.choices[k]||'pending'
      return `<td><span data-state="${state}">${statuses[state]}</span></td>`
    }).join('')}</tr>`
    root.innerHTML=`<header class="spread wrap"><h2>${t('Mes repérages','My scouting trips','Mis visitas')} · ${trips.size}</h2>
      <button class="text accent" data-nav="reperage">${icon('plus',17)}${start}</button></header>
      <table class="trip-pair"><thead><tr><th scope="col">${t('Mes critères','My criteria','Mis criterios')}</th>${notes.map((v,i)=>`<th scope="col">${pick(i)}<small>${intention(v)} · ${v.done}/${v.total}</small></th>`).join('')}</tr></thead>
        <tbody>${keyList.map(line).join('')}</tbody></table>
      <p class="small">${caveat}</p>
      ${nextQuestion(notes)}
      ${notes.some(v=>Object.values(v.notes).some(Boolean))?`<details><summary>${open}</summary>${notes.map(v=>keyList.filter(k=>v.notes[k]).map(k=>`<p><b>${place(v.id)} · ${intention(v)} · ${criteria[k]}</b> ${esc(v.notes[k])}</p>`).join('')).join('')}</details>`:''}
      <div class="wrap">${notes.map(v=>`<button class="pill" data-nav="reperage" data-id="${v.id}" data-mode="${v.mode}">${v.step===v.total?review:resume} · ${same?intention(v):place(v.id)} ${icon('arrow-up-right',16)}</button>`).join('')}
        ${!mixed&&pair.length===2&&notes[0].mode==='move'?`<button id="weigh-trips" class="cta">${icon('scale',18)}${t('Comparer les budgets','Compare budgets','Comparar presupuestos')}</button>`:''}
      </div>`
    $$('[data-pair]',root).forEach(select=>select.onchange=()=>{
      const i=+select.dataset.pair
      pair[i]=select.value
      show()
      $('[data-pair="'+i+'"]',root).focus()
    })
    const ask=$('[data-question]',root)
    if(ask)ask.onclick=()=>go('community',ask.dataset.question,false,{topic:ask.dataset.topic})
    const weigh=$('#weigh-trips',root)
    if(weigh)weigh.onclick=()=>go('compare',notes[0].id,false,{to:notes[1].id})
  }
  show()
}
