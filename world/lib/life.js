import {comparisons} from './benchmarks.js'
import {plans,casebook} from './casebook.js'
import {$, $$, names as n,t,lang,icon,esc,button,kind,db,places,countries,saved,store,photo,parent,fetchJSON,source} from './catalog.js'
import {latest,signal,mapped,label,ref,citation,money,numeric,climate,release} from './facts.js'
import {plan as s,profiles,homeTypes,fields,expenses,budget,mobility,homeTrials,costRatio} from './plan.js'
import {essentials as bangkokFacts} from './bangkok-facts.js'
import {essentials as kyotoFacts} from './kyoto-facts.js'
import {essentials as rioFacts} from './rio-facts.js'
import {seasonalPlan} from './seasons.js'
import {runwayControls,drawRunway} from './runway.js'
import {clearMatchBudget} from './compass.js'

const safe=items=>Array.isArray(items)?[...new Set(items.filter(id=>typeof id==='string'&&db[id]))].slice(0,4):[]
export function shortlist(){return safe(store.read('shortlist',[]))}
let selection=[],metric='prices',selected
const start=t('Point de départ','Home base','Origen')
const basis=t('Budget du foyer','Household budget','Presupuesto del hogar')
const trajectory=t('Le test du départ','The moving test','La prueba de la mudanza')
const adjust=t('Adapter','Customize','Ajustar')
const left=t('Épargne mensuelle','Monthly savings','Ahorro mensual')
const indicator=t('Comparer un indicateur','Compare a measure','Comparar un indicador')
const title=t('Revenu disponible','Take-home pay','Ingreso disponible')
const warning=t('Saisis ton revenu et ton loyer, puis la réserve et le coût du départ pour repérer les mois à risque.','Enter income and rent, then savings and moving costs to spot risky months.','Indica ingresos y alquiler. Añade tu reserva y el coste de mudanza para detectar meses de riesgo.')
const method=t('Trois postes peuvent évoluer selon les indices nationaux Eurostat de 2024. Alimentation, transport et loisirs sont multipliés par le rapport destination / origine. Sans indice, le montant de départ reste visible et signalé. Loyer, santé et impôts restent tes hypothèses.','Food, transport and recreation use Eurostat 2024 national price levels, destination divided by origin. Missing indices keep the original amount with a warning. Housing, healthcare and tax are your estimates.','Alimentación, transporte y ocio usan el cociente destino / origen de los índices nacionales Eurostat de 2024. Sin índice se mantiene el importe original con aviso. Alquiler, salud e impuestos son tus estimaciones.')
const same=t('Montants du foyer dans une seule devise. Changer de devise réinterprète les saisies sans conversion.','Household amounts in one currency. Switching currencies relabels your numbers without conversion.','Importes del hogar en una divisa. Cambiar de divisa reinterpreta los valores sin conversión.')
const save=t('Garder les lieux','Save places','Guardar lugares')
const units=t('mois','months','meses')
const price=x=>money(x,s.currency,2)
const options=(obj,k)=>Object.entries(obj).map(([v,name])=>`<option value="${v}" ${k==v?'selected':''}>${esc(name)}</option>`).join('')
const editKeys=()=>['pay','otherIncome',...(s.gross?['tax']:[]),...expenses,'move','cash','saving']
function input(key,override=false){
  const value=override?s.changes[selected]?.[key]??'':s[key]
  const hint=override?s[key]:''
  return `<label>${fields[key]}<input type="number" step="0.01" min="0" max="${key==='tax'?100:99999999}" inputmode="decimal" autocomplete="off" ${override?'data-edit="'+key+'"':'id="'+key+'" data-cost="'+key+'"'} value="${esc(value)}" placeholder="${hint||'—'}"></label>`
}
function moneyFirst(){
  const keys=['pay','rent','cash','move','food','travel','saving']
  if(s.style==='family')keys.push('care')
  if(s.style==='pair'||s.style==='family')keys.splice(1,0,'otherIncome')
  if(s.gross)keys.splice(1,0,'tax')
  return keys
}
export function life({stage,current,search,notify,popup,go}){
  s.delay??=0
  const url=new URL(location.href)
  if(!selection.length||url.searchParams.has('resume')){
    selection=shortlist().length?shortlist():saved.size?safe([...saved]):['lisbon','kyoto','rio-de-janeiro']
  }
  const other=db[url.searchParams.get('to')]
  if(current&&other&&current!==other)selection=[current.id,other.id]
  else if(current&&!selection.includes(current.id))selection=safe([current.id,...(current.parent?parent(current).children.map(c=>c.id):[]),...selection]).slice(0,3)
  const season=seasonalPlan(url.searchParams)
  const bases=[...new Set(season?.ids)]
  if(season)selection=[...bases]
  else if(selection.length===1)selection.push(selection[0]==='lisbon'?'kyoto':'lisbon')
  stage.innerHTML=`<section class="page-heading spread decisions-heading">
    <div><h1>${t('Comparer des','Compare','Comparar')} <em>${t('destinations','destinations','destinos')}</em></h1>
      <p class="compare-intro">${t('Choisis les villes ou pays qui t’intéressent et compare les conditions de vie.','Choose the cities or countries you are considering and compare living conditions.','Elige las ciudades o países que te interesan y compara sus condiciones de vida.')}</p></div>
    <div class="wrap"><button class="pill" id="casebook">${icon('file-text',17)}${casebook}</button><button class="pill" data-nav="match">${icon('sparkles',18)}WiggMatch</button><button class="cta" id="keep">${icon('bookmark',17)}${save}</button></div></section>
    <section class="quick-compare surface" aria-labelledby="quick-title">
      <div class="spread wrap"><h2 id="quick-title">${t('L’essentiel côte à côte','The essentials, side by side','Lo esencial, lado a lado')}</h2><button class="pill" id="quick-add">${icon('plus',17)}${t('Ajouter une destination','Add a destination','Añadir un destino')}</button></div>
      <p class="small quick-caution">${t('Les logements et revenus n’ont pas tous la même devise, période, taille ou définition : ce sont des repères documentaires, pas un classement direct.','Homes and incomes do not all share the same currency, period, size or definition: these are documented reference points, not a direct ranking.','Los alojamientos e ingresos no tienen todos la misma moneda, período, tamaño o definición: son referencias documentadas, no una clasificación directa.')}</p>
      <p class="small quick-hint">${t('Fais défiler le tableau pour voir les autres destinations.','Scroll the table to see the other destinations.','Desplaza la tabla para ver los demás destinos.')}</p>
      <div class="quick-scroll" id="quick-summary" tabindex="0" role="region" aria-label="${t('Tableau comparatif','Comparison table','Tabla comparativa')}"></div>
      <div class="quick-foot"><small>${t('Les données nationales ne décrivent pas chaque ville. Les estimations historiques ne sont pas des prix actuels. Aucun budget n’est déduit des chiffres manquants.','Country-level data does not describe each city. Historical estimates are not current prices. Missing data is never used to infer a budget.','Los datos nacionales no describen cada ciudad. Las estimaciones históricas no son precios actuales. No se deduce un presupuesto de los datos ausentes.')}</small></div>
    </section>
    <div class="compare-next wrap"><button class="cta" id="quick-budget">${t('Simuler mon budget','Test my budget','Simular mi presupuesto')} ↓</button><button class="pill" id="quick-detail">${t('Voir les comparaisons détaillées','See detailed comparisons','Ver comparaciones detalladas')} ↓</button></div>
    <h2 class="compare-section-title" id="detail-title" tabindex="-1">${t('Comparaisons détaillées','Detailed comparisons','Comparaciones detalladas')}</h2>
    <section class="bench" aria-label="${t('Les lieux en regard','Side by side','Comparación directa')}">
      <div class="bench-toolbar"><div id="bench-menu"></div><button id="add" class="text">${icon('plus',18)}${n.add}</button></div>
      <div id="glance">
        <div id="bench-heading"></div>
        <div id="short"></div>
        <div class="bench-foot">
          <details id="bench-notes"><summary>${t('Sources et calcul','Sources and method','Fuentes y método')}</summary><div id="bench-how"></div></details>
          <button class="text accent" id="budget-jump">${t('Simuler mon budget','Test my budget','Simular mi presupuesto')} ↓</button>
        </div>
      </div>
    </section>
    <h2 class="compare-section-title">${t('Simuler un départ','Test a move','Simular una mudanza')}</h2>
    <div class="life-layout scenarios">
    <aside class="surface stack" id="calculator" tabindex="-1"></aside>
    <div class="stack life-right">
      <section id="between" class="surface stack" hidden></section>
      <section class="surface stack" id="runway" tabindex="-1">
        <div class="spread wrap"><h2>${trajectory}</h2><select aria-label="${trajectory}" id="months">${options(Object.fromEntries([6,12,24,36,60].map(m=>[m,m+' '+units])),s.months)}</select></div>
        <div class="wrap" id="stress-tests">
        ${[[0,0,t('Mon budget','My budget','Mi presupuesto')],[2,0,t('2 mois sans salaire','2 months off payroll','2 meses sin sueldo')],[0,10,t('Coûts +10 %','Costs +10%','Gastos +10 %')],[2,10,t('Les deux','Both','Ambos')]].map(([d,c,name])=>`<button class="chip" data-stress="${c}" data-wait="${d}">${name}</button>`).join('')}</div>
        <div class="stress-parameters"><label>${t('Dépenses','Expenses','Gastos')} <output id="stress"></output>
        <input type="range" min="0" max="40" step="1" value="${s.shock}" id="shock"></label>
        ${runwayControls()}</section>
      <section id="bars" class="surface stack"></section>
      <section class="surface stack" id="options"><div class="spread wrap"><h2>${indicator}</h2>
      <select id="measure" aria-label="${indicator}">${options(Object.fromEntries([...mapped,'minimum','food','travel','fun','school','health','electric'].map(k=>[k,signal[k]])),metric)}</select>
      </div><div id="pairs"></div><details><summary>${n.source}</summary><div id="foot"></div></details>
      <details id="country-index"><summary>${t('Tous les pays','All countries','Todos los países')}</summary><div id="ranking"></div></details></section>
    </div></div>`
  const between=$('#between')
  const jump=el=>{el.focus({preventScroll:true});el.scrollIntoView({block:'start'})}
  const benchmarks=comparisons(customize,jump)
  $('#quick-budget').onclick=()=>jump($('#calculator'))
  $('#quick-detail').onclick=()=>jump($('#detail-title'))
  const quickRoot=$('#quick-summary')
  const known={bangkok:bangkokFacts,kyoto:kyotoFacts,'rio-de-janeiro':rioFacts}
  const unavailable=t('Non disponible','Unavailable','No disponible')
  const cell=(value,note='',source='')=>value==null?`<span class="quick-missing">${unavailable}</span>`:
    `<strong>${esc(value)}</strong>${note?`<small>${esc(note)}</small>`:''}${source}`
  const sourced=(key,value,note)=>cell(value,note,`<a href="${esc(release.sources[key].href)}" target="_blank" rel="noopener noreferrer">${esc(ref(key))}</a>`)
  const local=(data)=>cell(data.big,data.sub,`<a href="${esc(data.source.href)}" target="_blank" rel="noopener noreferrer">${esc(data.source.name)}</a><small>${esc(data.source.when)}</small>`)
  let cityArchive=null,countryArchive=null
  const oldRent=p=>{
    if(known[p.id]?.rent)return local(known[p.id].rent)
    if(p.review?.rent_studio)return cell(null)
    const archive=(p.parent?cityArchive:countryArchive)?.[p.id]
    // Keep the historical value in its original currency, scope and date.
    // Do not turn old, heterogeneous figures into a current price or rank.
    const old=archive?.fields?.[p.parent?'studio':'rent_studio']
    if(!old?.value)return cell(null)
    return cell(old.value,(old.hint?old.hint+' · ':'')+t('Estimation historique WiggMap, à vérifier','Historical WiggMap estimate, needs checking','Estimación histórica de WiggMap, por verificar')+' · '+(archive.updated||p.updated||t('date non précisée','date not specified','fecha no indicada')))
  }
  const pay=p=>{
    if(known[p.id]?.wage)return local(known[p.id].wage)
    const annual=latest(p,'annual')
    return annual==null?cell(null):sourced('annual',money(annual/12,'EUR'),t('Moyenne nationale brute par mois, temps plein','National gross monthly average, full time','Media nacional bruta mensual, jornada completa'))
  }
  function quickSummary(){
    if(!quickRoot.isConnected)return
    const selectedPlaces=selection.map(id=>db[id])
    $('#quick-add').hidden=selection.length>=4
    if(!selectedPlaces.length){
      quickRoot.innerHTML=`<p>${t('Ajoute deux destinations pour commencer.','Add two destinations to start.','Añade dos destinos para empezar.')}</p>`
      return
    }
    const base=parent(selectedPlaces[0])
    const ratio=p=>{
      if(release.sources.ppp.basis!==release.sources.fx.basis)return cell(null)
      const r=costRatio(base,p)
      if(r===null)return cell(null)
      const gap=Math.round((r-1)*100)
      const value=gap===0?t('Identiques','Same level','Igual nivel'):(gap>0?'+':'−')+Math.abs(gap)+' %'
      return cell(value,t('Niveau national · premier pays : ','Country level · first country: ','Nivel nacional · primer país: ')+base.name,
        `<small>${t('Calcul : PPA ÷ taux de change, rapport au premier pays.','Calculation: PPP ÷ exchange rate, relative to the first country.','Cálculo: PPA ÷ tipo de cambio, respecto al primer país.')}</small><a href="${esc(release.sources.ppp.href)}" target="_blank" rel="noopener noreferrer">${esc(ref('ppp'))} · ${t('PPA','PPP','PPA')}</a><a href="${esc(release.sources.fx.href)}" target="_blank" rel="noopener noreferrer">${esc(ref('fx'))} · ${t('Taux de change','Exchange rate','Tipo de cambio')}</a>`)
    }
    const temperature=p=>{
      const c=climate(p)
      return c?sourced('climate',numeric(Math.min(...c.months),0)+' – '+numeric(Math.max(...c.months),0)+' °C',t('Moyennes mensuelles, jour et nuit','Monthly means, day and night','Medias mensuales, día y noche')):cell(null)
    }
    const metricRow=(k,p)=>{
      const v=latest(p,k)
      return v==null?cell(null):sourced(k,label(k,v),t('Niveau national','Country level','Ámbito nacional'))
    }
    const rows=[
      [t('Loyer mensuel','Monthly rent','Alquiler mensual'),oldRent,'rent'],
      [t('Revenu / salaire mensuel de référence','Monthly income / reference pay','Ingreso / salario mensual de referencia'),pay,''],
      [t('Niveau des prix national','National price level','Nivel nacional de precios'),ratio,''],
      [t('Températures','Temperatures','Temperaturas'),temperature,''],
      [t('Chômage','Unemployment','Desempleo'),p=>metricRow('jobless',p),''],
      [t('Homicides / 100 000','Homicides / 100,000','Homicidios / 100 000'),p=>metricRow('homicide',p),'']
    ]
    quickRoot.innerHTML=`<table class="quick-table" style="--places:${selectedPlaces.length}"><thead><tr><th scope="col">${t('Critères','Criteria','Criterios')}</th>${selectedPlaces.map(p=>`<th scope="col"><div class="quick-place"><button class="text" data-open="${p.id}">${esc(p.name)} ↗</button><small>${esc(kind(p))}</small><div class="quick-actions"><button class="text" data-quick-swap="${p.id}" aria-label="${esc(t('Changer','Change','Cambiar')+' '+p.name)}">${t('Changer','Change','Cambiar')}</button><button class="text" data-quick-remove="${p.id}" aria-label="${esc(t('Retirer','Remove','Quitar')+' '+p.name)}">${icon('x',15)}</button></div></div></th>`).join('')}</tr></thead><tbody>${rows.map(([title,read,type])=>`<tr><th scope="row">${title}</th>${selectedPlaces.map(p=>`<td ${type==='rent'?`data-quick-rent="${p.id}"`:''}>${read(p)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
    $$('[data-quick-swap]',quickRoot).forEach(b=>b.onclick=()=>pick(b.dataset.quickSwap,true))
    $$('[data-quick-remove]',quickRoot).forEach(b=>b.onclick=()=>{
      const index=selection.indexOf(b.dataset.quickRemove)
      selection=selection.filter(id=>id!==b.dataset.quickRemove)
      overview()
      const next=selection[Math.min(index,selection.length-1)]
      const target=next?$$('[data-quick-remove]',quickRoot).find(el=>el.dataset.quickRemove===next):$('#quick-add')
      target?.focus({preventScroll:true})
    })
  }
  // The legacy files are only used for explicitly dated, unverified references.
  // A failure in either archive must not erase the other table or its official data.
  const refreshRent=()=>{if(quickRoot.isConnected)$$('[data-quick-rent]',quickRoot).forEach(el=>{el.innerHTML=oldRent(db[el.dataset.quickRent])})}
  fetchJSON('./lib/cities-'+lang+'.json').then(data=>{cityArchive=data;refreshRent()}).catch(()=>{})
  fetchJSON(source).then(data=>{countryArchive=data;refreshRent()}).catch(()=>{})
  const pick=(id,fromQuick=false)=>search(p=>{
    if(id)selection[selection.indexOf(id)]=p.id
    else selection.push(p.id)
    overview()
    if(fromQuick)$$('[data-quick-swap]',quickRoot).find(el=>el.dataset.quickSwap===p.id)?.focus({preventScroll:true})
  },{pool:places.filter(p=>!selection.includes(p.id))})
  $('#quick-add').onclick=()=>pick(undefined,true)
  $$('[data-stress]').forEach(b=>b.onclick=()=>{
    s.delay=+b.dataset.wait
    s.shock=+b.dataset.stress
    $('#shock').value=s.shock
    update()
  })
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
    <small>${t('Par mois, sauf réserve et installation. Les cases vides sont exclues.','Monthly, except savings on hand and moving costs. Blank fields are excluded.','Al mes, salvo reserva y mudanza. Los campos vacíos se excluyen.')}</small>
    <label class="flex"><input type="checkbox" id="gross" ${s.gross?'checked':''}>${t('Revenu brut et taux personnel','Gross income and personal rate','Ingreso bruto y tasa personal')}</label>
    <div class="money-grid">${keys.map(k=>input(k)).join('')}</div>
    <details><summary>${t('Santé, charges et autres postes','Health, bills and other items','Salud, facturas y otros gastos')}</summary><div class="money-grid">${editKeys().filter(k=>!keys.includes(k)).map(k=>input(k)).join('')}</div></details>
    <details id="household"><summary>${profiles[s.style]} · ${homeTypes[s.housing]}</summary><div class="stack">
    <div class="wrap">${Object.entries(profiles).map(([k,v])=>`<button class="chip" data-profile="${k}" aria-pressed="${s.style===k}">${v}</button>`).join('')}</div>
    <button class="text" id="origin">${icon('map-pin',16)}${start} · ${esc(db[s.origin].name)} ${icon('chevron-down',16)}</button>
    <label>${t('Même logement cible','Same housing type','Mismo tipo de vivienda')}<select id="housing">${options(homeTypes,s.housing)}</select></label>
    <label class="flex"><input type="checkbox" id="indexed" ${s.index?'checked':''}> ${t('Ajuster les prix · Eurostat','Adjust prices · Eurostat','Ajustar precios · Eurostat')}</label>
    <details><summary>${n.source}</summary><p class="small">${method} ${same}</p>${citation('food')}</details></div></details>
    <button class="pill" id="trial-jump">${trajectory} ↓</button>
    <button class="text negative" id="reset-plan">${t('Effacer les montants','Clear amounts','Borrar importes')}</button>`
    $('#trial-jump').onclick=()=>jump($('#runway'))
    const household=()=>{sidebar();$('#household').open=true;update()}
    $$('[data-profile]').forEach(b=>b.onclick=()=>{s.style=b.dataset.profile;household();$('[data-profile="'+s.style+'"]').focus()})
    $('#origin').onclick=()=>search(p=>{s.origin=p.id;household()})
    $('#currency').onchange=e=>{s.currency=e.target.value;clearMatchBudget();clearFare();notify(same);benchmarks(selection);update()}
    $('#housing').onchange=e=>{s.housing=e.target.value;s.rent='';for(const val of Object.values(s.changes))delete val.rent;household();$('#housing').focus()}
    $('#gross').onchange=e=>{s.gross=e.target.checked;sidebar();update()}
    $('#indexed').onchange=e=>{s.index=e.target.checked;update()}
    $('#reset-plan').onclick=()=>{
      homeTrials.clear()
      clearMatchBudget()
      for(const k of Object.keys(fields))s[k]=''
      s.changes={};s.delay=0;s.shock=0;$('#shock').value=0;clearFare();sidebar();benchmarks(selection);update()
    }
    $$('[data-cost]').forEach(el=>el.oninput=()=>{s[el.dataset.cost]=el.validity.valid?el.value:'';update()})
  }
  function customize(id,trial,transit){
    selected=id
    popup(db[id].name,`<form class="stack" id="specific">
       <p>${s.currency} · ${homeTypes[s.housing]} · ${t('Un montant saisi ici remplace la base commune. Efface-le pour la rétablir.','Enter an amount to override the shared budget. Clear it to revert.','Introduce un importe para sustituir la base. Bórralo para restaurarla.')}</p>
       ${trial!==undefined?`<small class="accent">${t('Le loyer proposé est un seuil calculé avec tes hypothèses. Il ne provient pas du marché local.','The proposed rent is a threshold calculated from your assumptions, independent of local market prices.','El alquiler propuesto es un umbral calculado con tus hipótesis, independiente de los precios locales.')} · ${price(+trial)}</small>`:''}
       ${transit?`<small class="accent">${t('Transports proposés','Proposed transport','Transporte propuesto')} · ${transit.count} × ${t('tarif unitaire','single fare','tarifa individual')} · ${price(transit.total)}. ${t('Modifie ou valide ce montant pour ce lieu uniquement.','Edit or confirm this amount for this place only.','Modifica o confirma el importe solo para este lugar.')}</small>`:''}
       <div class="money-grid">${editKeys().map(k=>input(k,true)).join('')}</div>
       <button class="cta">${t('Appliquer','Apply','Aplicar')}</button></form>`)
    if(trial!==undefined)$('[data-edit=rent]').value=trial
    if(transit)$('[data-edit=travel]').value=transit.total
    $('#specific').onsubmit=e=>{
      e.preventDefault()
      s.changes[id]=Object.fromEntries($$('[data-edit]').filter(el=>el.value!=='').map(el=>[el.dataset.edit,el.value]))
      $('#modal').close();benchmarks(selection);update()
    }
  }
  function overview(){
    $('#short').style.setProperty('--count',Math.max(1,selection.length))
    $('#short').innerHTML=selection.map(id=>{
      const p=db[id]
      return `<article class="bench-city"><div class="tile">${photo(p)}<button class="tilelink" data-city-edit="${p.id}" title="${esc(kind(p))}"><b>${esc(p.name)}</b><span>${icon('sliders-horizontal',14)}${adjust}</span></button>
        ${button('drop','x',n.remove+' · '+p.name,'round mark-remove','data-key="'+id+'"')}
        ${button('swap','arrow-left-right',n.search+' · '+p.name,'round swap','data-key="'+id+'"')}</div>
        <div class="bench-figure"></div></article>`
    }).join('')
    $('#add').hidden=selection.length>=4
    benchmarks(selection)
    $('#keep').disabled=!selection.length
    $$('[data-city-edit]').forEach(b=>b.onclick=()=>customize(b.dataset.cityEdit))
    if($('#add'))$('#add').onclick=()=>pick()
    $$('[data-key]').forEach(b=>b.onclick=()=>{
      if(b.dataset.action==='drop'){selection=selection.filter(k=>k!==b.dataset.key);overview()}
      else pick(b.dataset.key)
    })
    quickSummary();update();compare()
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
    $('#stress').textContent='+'+s.shock+' %'
    $('#delay-label').textContent=s.delay+' '+units
    $$('[data-stress]').forEach(b=>b.ariaPressed=String(+b.dataset.wait===s.delay&&+b.dataset.stress===s.shock))
    if(bad){yearBudget([],bad);$('#bars').textContent=bad.validationMessage;$('#forecast').replaceChildren();$('#negotiation').replaceChildren();return}
    const rows=selection.map(id=>({id,p:db[id],...budget(db[id])}))
    yearBudget(rows)
    const filled=rows.some(r=>r.ready||r.ceiling!==null)
    $('#bars').classList.toggle('day-links',!filled)
    const quick=rows.filter(r=>r.p.zone).map(r=>`<button class="text" data-live="${r.id}" data-origin="${rows.find(other=>other!==r&&other.p.zone)?.id||''}">${esc(r.p.name)} ↗</button>`).join('')
    $('#bars').innerHTML=!filled?`<div class="wrap">${quick?`<small>${icon('sunrise',17)}${n.live}</small>${quick}`:`<small>${warning}</small>`}</div>`:`<div class="spread wrap"><h2>${left}</h2><small>${s.currency} · ${homeTypes[s.housing]}</small></div>
      <small>${t('Avant imprévus, sur les postes saisis. Adapte le salaire ou le loyer dans chaque lieu.','Before shocks, based on entered costs. Customize pay or rent in each place.','Antes de imprevistos, según los gastos indicados. Ajusta el sueldo o alquiler en cada lugar.')}</small>
      ${rows.map(r=>`<div class="outcome"><div class="spread wrap"><button class="text" data-open="${r.id}">${esc(r.p.name)} ↗</button>
       <strong class="${r.left<0?'negative':'accent'}">${price(r.left)}</strong>
       ${r.p.zone?`<button class="round" data-live="${r.id}" data-origin="${rows.find(other=>other!==r&&other.p.zone)?.id||''}" title="${n.live}" aria-label="${n.live} · ${esc(r.p.name)}">${icon('sunrise',16)}</button>`:''}
       <button class="chip" data-adjust="${r.id}">${adjust}</button></div>
       ${r.ceiling!==null?constraints(r):''}
       <details><summary>${n.budget} · ${expenses.length-r.empty.length}/${expenses.length}</summary>
       <div class="spread wrap"><small>${title} · ${price(r.incomeKnown?r.net:null)}</small><small>${t('Dépenses','Expenses','Gastos')} · ${price(r.empty.length===expenses.length?null:r.total)}</small></div>
       ${[...expenses,...(s.gross?['tax']:[])].map(k=>`<div class="spread wrap"><small>${fields[k]} ${r.ratio[k]?'× '+numeric(r.ratio[k],3):''}</small><b>${r.empty.includes(k)?'—':price(k==='tax'?r.withheld:r.values[k])}</b></div>`).join('')}</details>
       ${r.missing.length?`<small class="negative">${t('Indice absent, base retenue','Missing index, base used','Falta índice, se usa la base')} · ${r.missing.map(k=>fields[k]).join(', ')}</small>`:''}</div>`).join('')}
       `
    $$('[data-adjust]').forEach(b=>b.onclick=()=>customize(b.dataset.adjust))
    drawRunway(rows,warning,customize)
  }
  function compare(){
    const ranked=countries.filter(p=>latest(p,metric)!==null).sort((a,b)=>latest(b,metric)-latest(a,metric))
    const countriesShown=[...new Set(selection.map(k=>parent(db[k])))]
    $('#pairs').innerHTML=`<small>${ref(metric)} · ${ranked.length}/${countries.length} · ${n.country}</small><div class="wrap">`+countriesShown.map(p=>`<span>${esc(p.name)} · <b class="accent">${label(metric,latest(p,metric))}</b></span>`).join('')+'</div>'
    $('#foot').innerHTML=citation(metric)
    if(!$('#country-index')?.open){$('#ranking')?.replaceChildren();return}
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
  $('#months').onchange=e=>{s.months=+e.target.value;s.delay=Math.min(s.months,s.delay);update()}
  $('#delay').oninput=e=>{s.delay=+e.target.value;update()}
  $('#country-index').ontoggle=e=>{if(e.currentTarget.isConnected)compare()}
  $('#measure').onchange=e=>{metric=e.target.value;$('#country-index').open=true;compare()}
  $('#casebook').onclick=()=>{
    const bad=$$('[data-cost]').find(el=>!el.validity.valid)
    if(bad){bad.reportValidity();return}
    plans(selection,popup,notify,ids=>{
      selection=ids
      clearMatchBudget()
      clearFare()
      $('#months').value=s.months
      $('#shock').value=s.shock
      sidebar();overview()
    })
  }
  $('#keep').onclick=()=>notify(store.write('shortlist',selection)?t('Lieux enregistrés sans montants.','Saved places without amounts.','Lugares guardados sin importes.'):t('Stockage indisponible','Storage unavailable','Almacenamiento no disponible'))
  sidebar();overview()
}
