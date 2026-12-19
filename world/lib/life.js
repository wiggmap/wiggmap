import {plans,casebook} from './casebook.js'
import {$, $$, names as n,t,lang,icon,esc,button,kind,db,places,countries,saved,store,photo,parent} from './catalog.js'
import {latest,signal,mapped,label,ref,citation,money,numeric} from './facts.js'
import {plan as s,profiles,homeTypes,fields,expenses,budget,mobility,homeTrials} from './plan.js'
import {seasonalPlan} from './seasons.js'

const safe=items=>Array.isArray(items)?[...new Set(items.filter(id=>typeof id==='string'&&db[id]))].slice(0,4):[]
export function shortlist(){return safe(store.read('shortlist',[]))}
let selection=[],metric='prices',selected
const start=t('Point de départ','Home base','Origen')
const basis=t('Budget du foyer','Household budget','Presupuesto del hogar')
const trajectory=t('Trajectoires','Trajectories','Trayectorias')
const adjust=t('Adapter','Customize','Ajustar')
const left=t('Épargne mensuelle','Monthly savings','Ahorro mensual')
const indicator=t('Comparer un indicateur','Compare a measure','Comparar un indicador')
const title=t('Revenu disponible','Take-home pay','Ingreso disponible')
const warning=t('Indique le revenu, le loyer et, si nécessaire, les prélèvements. Une dépense vide est exclue du calcul.','Enter income, rent and deductions if applicable. Empty costs are excluded.','Indica ingresos, alquiler y deducciones si procede. Los gastos en blanco quedan fuera del cálculo.')
const method=t('Trois postes peuvent évoluer selon les indices nationaux Eurostat de 2024. Alimentation, transport et loisirs sont multipliés par le rapport destination / origine. Sans indice, le montant de départ reste visible et signalé. Loyer, santé et impôts restent tes hypothèses.','Food, transport and recreation use Eurostat 2024 national price levels, destination divided by origin. Missing indices keep the original amount with a warning. Housing, healthcare and tax are your estimates.','Alimentación, transporte y ocio usan el cociente destino / origen de los índices nacionales Eurostat de 2024. Sin índice se mantiene el importe original con aviso. Alquiler, salud e impuestos son tus estimaciones.')
const same=t('Montants du foyer dans une seule devise. Changer de devise réinterprète les saisies sans conversion.','Household amounts in one currency. Switching currencies relabels your numbers without conversion.','Importes del hogar en una divisa. Cambiar de divisa reinterpreta los valores sin conversión.')
const save=t('Garder les lieux','Save places','Guardar lugares')
const units=t('mois','months','meses')
const price=x=>money(x,s.currency)
const options=(obj,k)=>Object.entries(obj).map(([v,name])=>`<option value="${v}" ${k==v?'selected':''}>${esc(name)}</option>`).join('')
const editKeys=()=>['pay','otherIncome',...(s.gross?['tax']:[]),...expenses,'move','cash','saving']
function input(key,override=false){
  const value=override?s.changes[selected]?.[key]??'':s[key]
  const hint=override?s[key]:''
  return `<label>${fields[key]}<input type="number" step="0.01" min="0" max="${key==='tax'?100:99999999}" inputmode="decimal" autocomplete="off" ${override?'data-edit="'+key+'"':'id="'+key+'" data-cost="'+key+'"'} value="${esc(value)}" placeholder="${hint||'—'}"></label>`
}
function moneyFirst(){
  const keys=['pay','rent','food','travel','health','saving']
  if(s.style==='family')keys.push('care')
  if(s.style==='pair'||s.style==='family')keys.splice(1,0,'otherIncome')
  if(s.style==='retire')keys.splice(1,0,'cash')
  if(s.gross)keys.splice(1,0,'tax')
  return keys
}
export function life({stage,current,search,notify,popup,go}){
  const url=new URL(location.href)
  if(!selection.length||url.searchParams.has('resume')){
    selection=shortlist().length?shortlist():saved.size?safe([...saved]):['lisbon','kyoto','bali']
  }
  const other=db[url.searchParams.get('to')]
  if(current&&other&&current!==other)selection=[current.id,other.id]
  else if(current&&!selection.includes(current.id))selection=safe([current.id,...(current.parent?parent(current).children.map(c=>c.id):[]),...selection]).slice(0,3)
  const season=seasonalPlan(url.searchParams)
  const bases=[...new Set(season?.ids)]
  if(season)selection=[...bases]
  else if(selection.length===1)selection.push(selection[0]==='lisbon'?'kyoto':'lisbon')
  stage.innerHTML=`<section class="page-heading spread">
    <div><div class="eyebrow">WiggLife</div><h1>${t('Vivre où','Where to live','Dónde vivir')}<em>${t(' demain ?',' next?',' mañana?')}</em></h1></div>
    <div class="wrap"><button class="pill" id="casebook">${icon('file-text',17)}${casebook}</button><button class="pill" data-nav="match">${icon('sparkles',18)}WiggMatch</button><button class="cta" id="keep">${icon('bookmark',17)}${save}</button></div></section>
    <div class="life-layout scenarios">
    <aside class="surface stack" id="calculator"></aside>
    <div class="stack life-right">
      <div id="short"></div>
      <section id="between" class="surface stack" hidden></section>
      <section id="bars" class="surface stack"></section>
      <section class="surface stack">
        <div class="spread wrap"><h2>${trajectory}</h2><select aria-label="${trajectory}" id="months">${options(Object.fromEntries([6,12,24,36,60].map(m=>[m,m+' '+units])),s.months)}</select></div>
        <label>${t('Si les dépenses augmentent de','If costs increase by','Si los gastos suben un')} <output id="stress"></output>
        <input type="range" min="0" max="40" step="1" value="${s.shock}" id="shock"></label>
        <div id="forecast" class="stack"></div>
        <small>${t('Réserve initiale moins installation, puis solde mensuel après hausse constante des dépenses. Aucun rendement ni change futur supposé.','Initial savings minus moving costs plus the stressed monthly balance. No investment return or future exchange rate assumed.','Ahorro inicial menos mudanza más el saldo mensual tras la subida fija. Sin rentabilidad ni cambio futuro supuesto.')}</small></section>
      <section class="surface stack" id="options"><h2>${indicator}</h2>
      <select id="measure" aria-label="${indicator}">${options(Object.fromEntries([...mapped,'minimum','food','travel','fun','school','health','electric'].map(k=>[k,signal[k]])),metric)}</select>
      <div id="pairs"></div><details><summary>${n.source}</summary><div id="foot"></div></details><div id="ranking"></div></section>
    </div></div>`
  const between=$('#between')
  const clearFare=()=>{if($('#transfer'))$('#transfer').value=''}
  if(season){
    const months=new Intl.DateTimeFormat(lang,{month:'short',timeZone:'UTC'})
    between.innerHTML=`<div class="spread wrap"><h2>${t('Mon année à','My year at','Mi año a')} ${season.params.temp} °C</h2>
      <button id="back-year" class="text accent">${icon('earth',17)}${t('Retour au parcours','Back to route','Volver a la ruta')}</button></div>
      <div class="base-run">${season.ids.map((id,i)=>`<span class="base-${bases.indexOf(id)}" title="${esc(db[id].name)}">${months.format(Date.UTC(2020,i,1))}<span class="sr-season"> · ${esc(db[id].name)}</span></span>`).join('')}</div>
      <div class="wrap">${bases.map((id,i)=>`<button class="text base-${i}" data-base="${id}">${esc(db[id].name)} · ${season.ids.filter(k=>k===id).length} ${units} ${icon('sliders-horizontal',15)} ${adjust}</button>`).join('')}</div>
      <label>${t('Tous les frais de mobilité sur un an','Total mobility costs this year','Gastos de movilidad de todo el año')} · <span id="fare-unit"></span>
      <input id="transfer" type="number" step=".01" min="0" max="99999999" inputmode="decimal" autocomplete="off"></label>
      <div id="annual-results" class="stack" aria-live="polite"></div>
      <small>${t('Un loyer par mois. Inclus ici les trajets, les installations et tout double loyer. Ce montant temporaire reste hors du dossier exporté. Réserve et installation des scénarios fixes exclues.',
      'One home each month. Include travel, moving costs and any overlapping rent here. This temporary amount is excluded from file exports. Fixed-scenario cash and moving costs are excluded.',
      'Un alquiler al mes. Incluye viajes, mudanzas y alquileres simultáneos aquí. Este importe temporal queda fuera del archivo exportado. No se incluyen la reserva ni la mudanza de los escenarios fijos.')}</small>`
    $('#back-year').onclick=()=>go('seasons',season.params.id,false,season.params)
    $$('[data-base]').forEach(b=>b.onclick=()=>customize(b.dataset.base))
    $('#transfer').oninput=update
  }
  function yearBudget(rows,bad){
    if(!season)return
    between.hidden=!bases.every(id=>selection.includes(id))
    if(between.hidden)return
    const result=$('#annual-results'),fare=$('#transfer')
    $('#fare-unit').textContent=s.currency
    const invalid=bad||(!fare.validity.valid&&fare)
    if(invalid){result.textContent=invalid.validationMessage;return}
    const r=mobility(season.ids,rows,fare.value)
    if(!r){result.innerHTML=`<small>${warning}</small>`;return}
    const line=(label,v)=>`<div class="spread wrap"><span>${label}</span><b class="${v<0?'negative':'accent'}">${money(v,s.currency,2)}</b></div>`
    const annual=t('Solde annuel avec mobilité','Annual balance including mobility','Saldo anual con movilidad')
    const prior=t('Solde hors mobilité','Balance before mobility','Saldo antes de movilidad')
    const cap=t('Mobilité maximale pour atteindre la cible','Mobility budget to hit your target','Movilidad máxima para alcanzar tu meta')
    const gap=t('Manque à gagner avant mobilité','Shortfall before mobility','Déficit antes de movilidad')
    const relative=t('Écart avec un an à','Compared with a year in','Diferencia con un año en')
    const partial=t('Calcul partiel, hors','Partial result excluding','Cálculo parcial sin')
    result.innerHTML=`<small>${t('Dépenses mensuelles','Monthly costs','Gastos mensuales')} +${s.shock} % · ${s.currency}</small>
     ${r.empty.length?`<small class="negative">${partial} ${r.empty.map(k=>fields[k].toLowerCase()).join(', ')}</small>`:''}
     ${r.missing.length?`<small class="negative">${t('Indices absents, base retenue','Missing indices, base used','Faltan índices, se usa la base')} · ${r.missing.map(k=>fields[k]).join(', ')}</small>`:''}
     ${line(r.net===null?prior:annual,r.net??r.before)}
     ${r.delta!==null?line(relative+' '+esc(db[bases[0]].name),r.delta):''}
     ${r.allowance!==null?line(r.allowance<0?gap:cap,r.allowance):''}`
  }
  function sidebar(){
    const keys=moneyFirst()
    $('#calculator').innerHTML=`<div class="spread"><h3>${basis}</h3><select id="currency" aria-label="${n.budget}">${options({USD:'USD',EUR:'EUR',GBP:'GBP',CAD:'CAD',CHF:'CHF',JPY:'JPY'},s.currency)}</select></div>
    <div class="wrap">${Object.entries(profiles).map(([k,v])=>`<button class="chip" data-profile="${k}" aria-pressed="${s.style===k}">${v}</button>`).join('')}</div>
    <button class="text" id="origin">${icon('map-pin',16)}${start} · ${esc(db[s.origin].name)} ${icon('chevron-down',16)}</button>
    <label>${t('Même logement cible','Same housing type','Mismo tipo de vivienda')}<select id="housing">${options(homeTypes,s.housing)}</select></label>
    <label class="flex"><input type="checkbox" id="gross" ${s.gross?'checked':''}>${t('Revenu brut et taux personnel','Gross income and personal rate','Ingreso bruto y tasa personal')}</label>
    <div class="money-grid">${keys.map(k=>input(k)).join('')}</div>
    <details><summary>${t('Autres postes et installation','Other costs and moving','Otros gastos y mudanza')}</summary><div class="money-grid">${editKeys().filter(k=>!keys.includes(k)).map(k=>input(k)).join('')}</div></details>
    <label class="flex"><input type="checkbox" id="indexed" ${s.index?'checked':''}> ${t('Ajuster les prix · Eurostat','Adjust prices · Eurostat','Ajustar precios · Eurostat')}</label>
    <details><summary>${n.source}</summary><p class="small">${method} ${same}</p>${citation('food')}</details>
    <button class="text negative" id="reset-plan">${t('Effacer les montants','Clear amounts','Borrar importes')}</button>`
    $$('[data-profile]').forEach(b=>b.onclick=()=>{s.style=b.dataset.profile;sidebar();update()})
    $('#origin').onclick=()=>search(p=>{s.origin=p.id;sidebar();update()})
    $('#currency').onchange=e=>{s.currency=e.target.value;clearFare();notify(same);update()}
    $('#housing').onchange=e=>{s.housing=e.target.value;s.rent='';for(const val of Object.values(s.changes))delete val.rent;sidebar();update()}
    $('#gross').onchange=e=>{s.gross=e.target.checked;sidebar();update()}
    $('#indexed').onchange=e=>{s.index=e.target.checked;update()}
    $('#reset-plan').onclick=()=>{
      homeTrials.clear()
      for(const k of Object.keys(fields))s[k]=''
      s.changes={};clearFare();sidebar();update()
    }
    $$('[data-cost]').forEach(el=>el.oninput=()=>{s[el.dataset.cost]=el.validity.valid?el.value:'';update()})
  }
  function customize(id){
    selected=id
    popup(db[id].name,`<form class="stack" id="specific">
       <p>${s.currency} · ${homeTypes[s.housing]} · ${t('Un montant saisi ici remplace la base commune. Efface-le pour la rétablir.','Enter an amount to override the shared budget. Clear it to revert.','Introduce un importe para sustituir la base. Bórralo para restaurarla.')}</p>
       <div class="money-grid">${editKeys().map(k=>input(k,true)).join('')}</div>
       <button class="cta">${t('Appliquer','Apply','Aplicar')}</button></form>`)
    $('#specific').onsubmit=e=>{
      e.preventDefault()
      s.changes[id]=Object.fromEntries($$('[data-edit]').filter(el=>el.value!=='').map(el=>[el.dataset.edit,el.value]))
      $('#modal').close();update()
    }
  }
  function overview(){
    $('#short').style.setProperty('--count',Math.min(selection.length+1,4))
    $('#short').innerHTML=selection.map(id=>{
      const p=db[id]
      return `<article class="tile">${photo(p)}<button class="tilelink" data-open="${p.id}"><b>${esc(p.name)}</b><span>${esc(kind(p))}</span></button>
        ${button('drop','x',n.remove,'round mark-remove','data-key="'+id+'"')}
        ${button('swap','arrow-left-right',n.search,'round swap','data-key="'+id+'"')}</article>`
    }).join('')+(selection.length<4?`<button class="add-tile" id="add">${icon('plus',23)}${n.add}</button>`:'')
    $('#keep').disabled=!selection.length
    const pick=id=>search(p=>{
      if(id)selection[selection.indexOf(id)]=p.id
      else selection.push(p.id)
      overview()
    },{pool:places.filter(p=>!selection.includes(p.id))})
    if($('#add'))$('#add').onclick=()=>pick()
    $$('[data-key]').forEach(b=>b.onclick=()=>{
      if(b.dataset.action==='drop'){selection=selection.filter(k=>k!==b.dataset.key);overview()}
      else pick(b.dataset.key)
    })
    update();compare()
  }
  function constraints(r){
    if(r.ceiling==null)return ''
    const label=r.ceiling<0?t('Objectif impossible même sans loyer','Target out of reach even at zero rent','Meta imposible incluso sin alquiler'):
      t('Loyer maximal pour atteindre la cible','Maximum rent to hit your target','Alquiler máximo para cumplir la meta')+' · '+price(Math.floor(r.ceiling))
    const holes=r.empty.filter(k=>k!=='rent')
    return `<div class="lease"><b>${label}</b>
      <small>${t('Après hausse des dépenses','After cost increase','Tras el aumento de gastos')} +${s.shock} % · ${fields.saving} ${price(r.values.saving)}</small>
      ${holes.length?`<small class="negative">${t('Calcul partiel, hors','Partial calculation excluding','Cálculo parcial sin')} ${holes.map(k=>fields[k].toLowerCase()).join(', ')}</small>`:''}</div>`
  }
  function update(){
    const bad=$$('[data-cost]').find(el=>!el.validity.valid)
    if(bad){yearBudget([],bad);$('#bars').textContent=bad.validationMessage;$('#forecast').replaceChildren();return}
    const rows=selection.map(id=>({id,p:db[id],...budget(db[id])}))
    yearBudget(rows)
    $('#bars').innerHTML=`<div class="spread wrap"><h2>${left}</h2><small>${s.currency} · ${homeTypes[s.housing]}</small></div>
      <small>${warning}</small>
      ${rows.map(r=>`<div class="outcome"><div class="spread wrap"><button class="text" data-open="${r.id}">${esc(r.p.name)} ↗</button>
       <strong class="${r.left<0?'negative':'accent'}">${price(r.left)}</strong><button class="chip" data-adjust="${r.id}">${adjust}</button></div>
       <div class="track"><div style="width:${r.ready?Math.min(100,r.total*100/Math.max(1,r.net)):0}%"></div></div>
       <div class="spread wrap"><small>${title} · ${price(r.incomeKnown?r.net:null)}</small><small>${t('Dépenses','Expenses','Gastos')} · ${price(r.total)}</small></div>
       ${constraints(r)}
       ${r.p.zone?`<button class="text accent" data-live="${r.id}" data-origin="${rows.find(other=>other!==r&&other.p.zone)?.id||''}">${icon('sunrise',16)}${n.live} ↗</button>`:''}
       <details><summary>${n.budget} · ${expenses.length-r.empty.length}/${expenses.length}</summary>
       ${[...expenses,...(s.gross?['tax']:[])].map(k=>`<div class="spread wrap"><small>${fields[k]} ${r.ratio[k]?'× '+numeric(r.ratio[k],3):''}</small><b>${r.empty.includes(k)?'—':price(k==='tax'?r.withheld:r.values[k])}</b></div>`).join('')}</details>
       ${r.missing.length?`<small class="negative">${t('Indice absent, base retenue','Missing index, base used','Falta índice, se usa la base')} · ${r.missing.map(k=>fields[k]).join(', ')}</small>`:''}</div>`).join('')}
       ${rows.filter(r=>r.p.zone).length===2?`<button id="shared-time" class="text accent">${icon('clock-3',16)}${t('Vies parallèles','Parallel lives','Vidas paralelas')} →</button>`:''}`
    $$('[data-adjust]').forEach(b=>b.onclick=()=>customize(b.dataset.adjust))
    if($('#shared-time'))$('#shared-time').onclick=()=>{const [a,b]=rows.filter(r=>r.p.zone);go('parallel',a.id,false,{to:b.id})}
    $('#stress').textContent=s.shock+' %'
    const valid=rows.filter(r=>r.ready)
    const domain=[0,...valid.flatMap(r=>[r.end,r.values.cash-r.values.move])]
    const lo=Math.min(...domain),hi=Math.max(...domain),y=v=>144-132*(v-lo)/Math.max(1,hi-lo)
    const colors=['#80efc9','#fac67a','#7fcbff','#ff9b9b']
    $('#forecast').innerHTML=!valid.length?`<small>${warning}</small>`:`<svg viewBox="0 0 400 160" preserveAspectRatio="none" aria-hidden="true"><path d="M0 ${y(0)}H400" stroke="#8599aa" stroke-dasharray="4 5"/>
      ${valid.map((r,i)=>`<path d="M4 ${y(r.values.cash-r.values.move)}L396 ${y(r.end)}" stroke="${colors[i]}" stroke-width="2.5"/><circle cx="396" cy="${y(r.end)}" r="4" fill="${colors[i]}"/>`).join('')}</svg>
      <div class="spread"><small>0</small><small>${s.months} ${units}</small></div>
      ${valid.map((r,i)=>`<div><div class="spread wrap"><b style="color:${colors[i]}">${esc(r.p.name)}</b><strong>${price(r.end)}</strong></div><small>${left} · ${price(r.stress)} · ${t('Écart à la cible','Above/below target','Diferencia con el objetivo')} ${price(r.margin)}</small>
        ${r.gap!=null?`<small class="block">${t('Réserve à ajouter pour ne jamais passer sous zéro','Extra cash needed to stay above zero','Reserva adicional para evitar saldo negativo')} · ${price(r.gap)}</small>`:''}
        ${r.breakEven?`<small class="block">${t('Délai pour reconstituer les frais de départ','Time to recoup moving costs','Plazo para recuperar los gastos de mudanza')} · ${r.breakEven} ${units}</small>`:''}</div>`).join('')}`
  }
  function compare(){
    const ranked=countries.filter(p=>latest(p,metric)!==null).sort((a,b)=>latest(b,metric)-latest(a,metric))
    const countriesShown=[...new Set(selection.map(k=>parent(db[k])))]
    $('#pairs').innerHTML=`<small>${ref(metric)} · ${ranked.length}/${countries.length} · ${n.country}</small>`+countriesShown.map(p=>`<div class="spread wrap"><b>${esc(p.name)}</b><b class="accent">${label(metric,latest(p,metric))}</b></div>`).join('')
    $('#foot').innerHTML=citation(metric)
    $('#ranking').innerHTML=ranked.map((p,i)=>`<div class="rank"><small>${i+1}</small><button data-open="${p.id}">${photo(p)}<span>${esc(p.name)}</span></button>
      <b>${label(metric,latest(p,metric))}</b><button class="round" data-rank="${p.id}" aria-label="${selection.includes(p.id)?n.remove:n.add} · ${esc(p.name)}">${icon(selection.includes(p.id)?'minus':'plus',17)}</button></div>`).join('')
    $$('[data-rank]').forEach(b=>b.onclick=()=>{
      const k=b.dataset.rank
      if(selection.includes(k))selection=selection.filter(i=>i!==k)
      else if(selection.length<4)selection.push(k)
      else return search(p=>{selection[selection.indexOf(p.id)]=k;overview()},{title:t('Remplacer','Replace','Reemplazar'),pool:selection.map(id=>db[id])})
      overview()
    })
  }
  $('#shock').oninput=e=>{s.shock=+e.target.value;update()}
  $('#months').onchange=e=>{s.months=+e.target.value;update()}
  $('#measure').onchange=e=>{metric=e.target.value;compare()}
  $('#casebook').onclick=()=>{
    const bad=$$('[data-cost]').find(el=>!el.validity.valid)
    if(bad){bad.reportValidity();return}
    plans(selection,popup,notify,ids=>{
      selection=ids
      clearFare()
      $('#months').value=s.months
      $('#shock').value=s.shock
      sidebar();overview()
    })
  }
  $('#keep').onclick=()=>notify(store.write('shortlist',selection)?t('Lieux enregistrés sans montants.','Saved places without amounts.','Lugares guardados sin importes.'):t('Stockage indisponible','Storage unavailable','Almacenamiento no disponible'))
  sidebar();overview()
}
