import {$,$$,lang,t,icon,names as n,esc,fmt,db,photo,fetchJSON,parent} from './catalog.js'
import {atDate,yearFrames,annual,exceedance} from './rhythm.js'
import {climate,numeric,money} from './facts.js'
import {plan,budget,fields,homeTypes,cents,homeTrials as drafts} from './plan.js'
import {ritualName} from './ritual.js'

let daily
const month=(m,format='long')=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',month:format}).format(Date.UTC(2026,m,1))
const missing=t('Série insuffisante','Not enough data','Serie insuficiente')
const freq=(count,n)=>numeric(100*count/n,1)+' %'
const temp=x=>numeric(x,1)+' °C'
const climateTitle=t('Les jours derrière la moyenne','Behind the monthly average','Los días detrás de la media')
export async function dayClimate({host,day,p,home,s,changeDate,go,popup}){
  const layer=document.createElement('section')
  layer.className='year-flow climate-flow'
  host.replaceChildren(layer)
  layer.innerHTML=`<p>NOAA · 1991–2020</p>`
  try{daily??=await fetchJSON('./data/daily.json')}catch{layer.textContent=missing;return}
  if(!layer.isConnected)return
  const m=+atDate(day).slice(5,7)-1
  const y=+atDate(day).slice(0,4)
  const why=t('Observations de station entre 1991 et 2020. Pour chaque série, sélection parmi les cinq stations candidates les plus proches à 40 km au plus, selon le nombre de mois exploitables puis la distance. Un mois exige 24 années avec au moins 90 % des jours renseignés. Les deux séries peuvent provenir de stations différentes. Les fréquences dépendent des jours observés et ne prédisent pas la météo. Les relevés synoptiques peuvent sous-estimer les extrêmes ou les précipitations.',
  'Station records from 1991 to 2020. Each series uses the best monthly coverage, then nearest distance, among up to five eligible stations within 40 km. Each month needs 24 years with at least 90% of days recorded. The two series may use different stations. Observed frequencies are not forecasts. Synoptic reports can underestimate extremes or precipitation.',
  'Observaciones de estación entre 1991 y 2020. Cada serie usa la mejor cobertura mensual y después la menor distancia entre las cinco estaciones candidatas más próximas a 40 km como máximo. Cada mes requiere 24 años con al menos el 90 % de los días. Las series pueden usar estaciones distintas. Las frecuencias observadas no son pronósticos. Los datos sinópticos pueden subestimar los extremos o las precipitaciones.')
  const hot=t('Maximales','Daily highs','Máximas')
  const rain=t('Précipitations ≥ 1 mm','Precipitation ≥ 1 mm','Precipitación ≥ 1 mm')
  const hasData=[p,home].some(c=>daily[c.id]?.TMAX)
  layer.innerHTML=`<div class="eyebrow">NOAA · 1991–2020</div><h2>${climateTitle}<em>.</em></h2>
   <div class="twelve">${Array.from({length:12},(_,i)=>`<button class="chip" data-weather="${i}" aria-pressed="${m===i}">${month(i,'short')}</button>`).join('')}</div>
   <div class="spread wrap"><h3>${month(m)}</h3><button class="text accent" id="weather-notes">${icon('info',17)} ${n.source}</button></div>
   ${hasData?`<label class="heat-limit">${t('Mon seuil de chaleur','My heat threshold','Mi umbral de calor')} <output></output>
      <input id="heat" type="range" min="18" max="42" step="1" value="${s.threshold}"></label>`:''}
   <div class="day-articles" id="climate-pair"></div>
   <small>${why}</small>`
  function side(c){
    const row=daily[c.id]||{}
    const loc=climate(c)
    const display=code=>{
      const st=row[code],r=st?.months[m]
      const max=code==='TMAX'
      const title=max?hot+' ≥ '+temp(s.threshold):rain
      if(!r)return `<div class="sky-freq"><small>${title}</small><b>${missing}</b></div>`
      const count=max?exceedance(r,s.threshold):r.wet
      return `<div class="sky-freq"><div class="spread wrap"><b>${title}</b><strong>${freq(count,r.n)}</strong></div>
      <div class="freq-chart ${max?'hot':'wet'}" aria-hidden="true"><i style="width:${100*count/r.n}%"></i></div>
      <small>${fmt(count)} / ${fmt(r.n)} ${t('jours observés','observed days','días observados')} · ${r.years}/30 ${t('ans','years','años')}</small>
      <details><summary>${esc(st.name)} · ${numeric(st.km)} km</summary><small>${st.id} · ${fmt(r.synoptic)} ${t('relevés synoptiques','synoptic reports','observaciones sinópticas')}</small>
       ${max?`<small>${t('Médiane des maximales','Median daily high','Mediana de las máximas')} · ${temp(r.median)}</small>`:''}</details></div>`
    }
    return `<section class="sky-city stack">
      <div class="flex">${photo(c)}<div><button class="text" data-open="${c.id}"><h3>${esc(c.name)}</h3> ↗</button>
       <small class="block">${t('Moyenne jour et nuit','Day and night average','Media de día y noche')} · ${loc?temp(loc.months[m]):'—'}</small></div></div>
      ${display('TMAX')}${display('PRCP')}
      ${loc?`<button class="text accent" data-follow="${c.id}">${t('Suivre cette température','Follow this temperature','Seguir esta temperatura')} ↗</button>`:''}
     </section>`
  }
  function chart(){
    if(hasData)$('.heat-limit output').textContent=temp(s.threshold)
    $('#climate-pair').innerHTML=side(p)+side(home)
    $$('[data-follow]').forEach(b=>b.onclick=()=>{
      const c=db[b.dataset.follow]
      go('seasons',c.id,false,{temp:Math.max(-5,Math.min(32,Math.round(climate(c).months[m]))),m,start:m})
    })
  }
  if(hasData)$('#heat').oninput=e=>{s.threshold=+e.target.value;chart()}
  $('#weather-notes').onclick=()=>popup(n.source,`<div class="stack"><p>${why}</p>
   <a class="text accent" target="_blank" rel="noopener" href="https://doi.org/10.7289/V5D21VHZ">Menne et al. · NOAA GHCN-Daily v3 ↗</a>
   <a class="text" target="_blank" rel="noopener" href="./data/daily-sources.json">${n.source} · 2026-12-19 ↗</a>
   <small>${t('La température moyenne est calculée séparément sur les relevés mensuels avec 24 années au minimum par mois.','Mean temperatures use a separate monthly series with at least 24 years per month.','Las medias se calculan aparte con una serie mensual de 24 años como mínimo por mes.')}</small>
   <a class="text accent" target="_blank" rel="noopener" href="https://www.ncei.noaa.gov/pub/data/ghcn/v4/">NOAA GHCN-M v4 ↗</a></div>`)
  $$('[data-weather]').forEach(el=>el.onclick=()=>{
    const k=+el.dataset.weather
    const d=Math.min(+atDate(day).slice(-2),new Date(Date.UTC(y,k+1,0)).getUTCDate())
    changeDate(Date.UTC(y,k,d)/86400000)
  })
  chart()
}
export function homeChoice({host,p,home,s,route,year,edit,preview}){
  const c=plan.currency,r=budget(p),key=[p.id,plan.housing,c].join('/')
  const fmtPrice=v=>money(v,c,2)
  const span=m=>numeric(m/60,1)+' h'
  const other=t('Autre logement','Alternative home','Otra vivienda')
  const basis=t('Premier logement','First home','Primera vivienda')
  const note=t('Même type de logement. Renseigne les coûts mensuels, zéro compris. Semaine de travail répétée sur l’année, trajets aller et retour symétriques. Hors déménagement, fiscalité et hausse des prix.',
    'Same home type. Fill in monthly costs, including zeros. The workweek repeats throughout the year with equal travel each way. Moving costs, tax and price changes are excluded.',
    'Mismo tipo de vivienda. Indica los costes mensuales, incluso los ceros. Se repite la semana laboral todo el año con trayectos simétricos. Sin mudanza, impuestos ni subidas de precios.')
  const property=t('Durée d’un trajet','One-way commute','Duración de la ida')
  const input=(k,name,v='')=>`<label>${name}<input type="number" step=".01" min="0" max="9999999" data-bill="${k}" inputmode="decimal" value="${esc(v)}" placeholder="—" autocomplete="off"></label>`
  const saved=drafts.get(key)||{}
  const initial=k=>r.empty.includes(k)?'':r.values[k]
  const alt=saved.minutes??Math.max(0,s.commute-15)
  host.innerHTML=`<section class="year-flow">
    <div class="eyebrow">WiggLife · ${esc(p.name)} · ${year}</div>
    <h2>${t('Que vaut une heure <em>retrouvée ?</em>','What is an hour <em>worth to you?</em>','¿Cuánto vale una hora <em>recuperada?</em>')}</h2>
    <p>${t('Et si tu payais un loyer différent pour habiter plus près du travail ?','What if you paid a different rent to live closer to work?','¿Y si cambiaras de alquiler para vivir más cerca del trabajo?')}</p>
    <div class="spread wrap"><b>${homeTypes[plan.housing]} · ${c}</b>
      <button class="text accent" id="base-budget">${t('Budget du foyer','Household budget','Presupuesto del hogar')} ↗</button></div>
    <div class="day-articles">
     <section class="sky-city stack"><div class="spread wrap"><h3>${basis}</h3>
      ${initial('rent')!==''||initial('travel')!==''?`<button class="text accent" id="rebase">${t('Reprendre WiggLife','Use WiggLife amounts','Usar valores de WiggLife')}</button>`:''}</div>
      <div class="money-grid">${input('rent',fields.rent,saved.rent??initial('rent'))}${input('travel',fields.travel,saved.travel??initial('travel'))}</div>
      <div class="spread wrap"><small>${property} · ${s.commute} min</small><button class="text accent" id="base-commute">${t('Modifier','Edit','Cambiar')} ↗</button></div></section>
     <section class="sky-city stack"><h3>${other}</h3>
      <div class="money-grid">${input('other',fields.rent,saved.other)}${input('fare',fields.travel,saved.fare)}</div>
      <label>${property} · <output id="ride-time"></output><input type="range" min="0" max="150" step="5" value="${alt}" id="alternative"></label>
      <button class="text accent" id="try-commute">${t('Essayer ce trajet dans ma journée','Try this commute in my day','Probar este trayecto en mi día')} ↗</button></section>
    </div>
    <div class="day-tip stack">
      <div id="lease-metrics" class="stack" aria-live="polite"></div>
      <div id="rent-target" class="stack" aria-live="polite"></div>
      ${input('value',t('Une heure gagnée vaut pour moi…','An hour saved is worth…','Para mí una hora vale…')+' · '+c,saved.value)}
      <div class="spread wrap"><small id="rent-limit"></small>
       <button class="text" id="clear-bills">${t('Effacer ce calcul','Clear this calculation','Borrar este cálculo')}</button></div>
    </div>
    <small>${note} ${t('La première colonne reprend les montants disponibles dans WiggLife à l’ouverture. Les essais suivants restent dans cet onglet, séparés du budget.',
    'The first column starts with available WiggLife amounts. Changes stay in this tab, separate from your household budget.',
    'La primera columna parte de los importes disponibles de WiggLife. Los cambios quedan en esta pestaña, separados del presupuesto.')}</small></section>`
  $('#base-budget').onclick=route
  $('#base-commute').onclick=edit
  $('#try-commute').onclick=()=>{
    const v=+$('#alternative').value
    // The alternate address becomes the active one. Swapping the draft keeps
    // the comparison reversible without changing the WiggLife household plan.
    const a=drafts.get(key)
    if(!a)return
    drafts.set(key,{...a,minutes:s.commute,rent:a.other,travel:a.fare,other:a.rent,fare:a.travel})
    preview(v)
  }
  const frames=yearFrames(year,p,home)
  const base=annual(frames,s).total
  const costs=$$('[data-bill]',host)
  let trial,prior
  function update(){
    const el=$('#lease-metrics'),cap=$('#rent-limit')
    const minutes=+$('#alternative').value
    $('#ride-time').textContent=minutes+' min'
    cap.textContent=''
    const target=$('#rent-target')
    target.replaceChildren()
    $('#try-commute').disabled=costs.some(b=>!b.validity.valid)
    if(costs.some(b=>!b.validity.valid)){
      el.textContent=costs.find(b=>!b.validity.valid).validationMessage
      return
    }
    const input=Object.fromEntries(costs.map(b=>[b.dataset.bill,b.value]))
    drafts.set(key,{...input,minutes})
    if(prior!==minutes)trial=annual(frames,{...s,commute:minutes}).total
    prior=minutes
    const found=trial.free-base.free
    const light=trial.light-base.light
    const term=(k,v)=>`<div class="spread wrap"><span>${k}</span><b>${v}</b></div>`
    const atYear=t('sur un an','per year','al año')
    let rows=term(t('Temps de trajet','Commuting','Tiempo de viaje')+' · '+atYear,span(base.ride)+' → '+span(trial.ride))
      +term(t('Temps libre gagné','Free time gained','Tiempo libre ganado'),span(found))
      +term(t('Dont en plein jour','Of which in daylight','De él, con luz'),span(light))
      +term(ritualName()+' · '+t('jours possibles','possible days','días posibles'),base.kept+' → '+trial.kept+' / '+base.requested)
    if(base.conflict||trial.conflict)rows+=term(t('Conflit de sommeil','Sleep conflict','Conflicto de sueño'),span(base.conflict)+' → '+span(trial.conflict))
    const {rent,other,fare,travel,value}=input
    if([rent,other,travel,fare].every(x=>x!=='')){
      const change=cents(+other+(+fare)-(+rent)-(+travel))
      rows+=term(t('Écart de dépenses','Cost difference','Diferencia de gastos')+' · '+atYear,fmtPrice(cents(change*12)))
      if(r.incomeKnown){
        const missing=r.empty.filter(k=>k!=='rent'&&k!=='travel')
        const fixed=cents(r.total-r.values.rent-r.values.travel)
        const rate=1+plan.shock/100
        const left=(rent,travel)=>cents(r.net-(fixed+Number(rent)+Number(travel))*rate)
        const a=left(rent,travel),b=left(other,fare)
        const partial=t('Budget incomplet. Postes absents','Incomplete budget. Missing items','Presupuesto incompleto. Faltan')
        const savings=t('Épargne mensuelle','Monthly savings','Ahorro mensual')
        const margin=t('Marge par rapport à ton objectif','Margin against your goal','Margen respecto a tu meta')
        target.innerHTML=missing.length?`<small class="negative">${partial} · ${missing.map(k=>fields[k]).join(', ')}</small>`:
          term(savings+' · '+t('dépenses','expenses','gastos')+' +'+plan.shock+' %',fmtPrice(a)+' → '+fmtPrice(b))
          +(r.hasGoal?term(margin,fmtPrice(cents(a-r.values.saving))+' → '+fmtPrice(cents(b-r.values.saving))):'')
      }
      if(r.missing.length)target.insertAdjacentHTML('beforeend',`<small class="negative">${t('Indice absent, montant de départ conservé dans WiggLife','Missing index, original amount used in WiggLife','Falta índice, se usa el valor inicial en WiggLife')} · ${r.missing.map(k=>fields[k]).join(', ')}</small>`)
      if(found>0){
        rows+=term(t('Coût net par heure de temps libre gagnée','Net cost per extra free hour','Coste neto por hora libre ganada'),fmtPrice(cents(change*720/found)))
        if(value!==''){
          const limit=Math.floor((+rent+(+travel)-(+fare)+found*(+value)/720)*100+1e-6)/100
          cap.textContent=limit<0?t('Même avec un loyer nul, le trajet coûterait trop cher.','Travel alone would exceed this value.','El transporte por sí solo superaría este valor.'):
            t('Loyer maximal à valeur égale','Break-even rent','Alquiler máximo equivalente')+' · '+fmtPrice(limit)
        }
      }else cap.textContent=t('Ce changement ne dégage pas de temps libre.','This change frees up no additional time.','Este cambio no libera tiempo.')
    }else cap.textContent=t('Complète les quatre coûts mensuels pour chiffrer la différence.','Enter all four monthly costs for a price comparison.','Indica los cuatro costes para comparar.')
    el.innerHTML=rows
  }
  if($('#rebase'))$('#rebase').onclick=()=>{
    for(const k of ['rent','travel'])$('[data-bill="'+k+'"]').value=initial(k)
    update()
  }
  $('#alternative').oninput=update
  costs.forEach(el=>el.oninput=update)
  $('#clear-bills').onclick=()=>{costs.forEach(b=>b.value='');update()}
  update()
}
export function postcard({p,render,stamp,date,url,share,popup,sun}){
  const title=t('Ma carte postale','My postcard','Mi postal')
  const caption=t('Paysage illustré','Illustrated scene','Paisaje ilustrado')
  const label=t('Télécharger en PNG','Download PNG','Descargar PNG')
  popup(title,`<div class="stack"><canvas id="postcard" width="1600" height="1060" role="img" aria-label="${esc(p.name)} · ${stamp}"></canvas>
    <small>${t('Le lien ouvre la ville à cette date et à cette heure. Ton rythme personnel, tes proches et ton budget restent privés.',
      'The link opens this city at the chosen date and time. Your schedule, home city and budget stay private.',
      'El enlace abre la ciudad en el día y la hora elegidos. Tu horario, ciudad de origen y presupuesto siguen siendo privados.')}</small>
    <button class="cta" id="download-card" disabled>${label}</button><button class="pill" id="copy-day">${icon('share-2',17)}${n.link}</button></div>`)
  const card=$('#postcard'),g=card.getContext('2d')
  const link=$('#download-card')
  $('#copy-day').onclick=()=>{$('#modal').close();share(url)}
  g.fillStyle='#061522';g.fillRect(0,0,1600,1060)
  const surface=document.createElement('canvas')
  render(surface)
  g.drawImage(surface,40,40)
  g.fillStyle='#e7fff5'
  g.font='italic 118px Instrument, serif';g.fillText(p.name,42,943,966)
  g.font='34px DM, sans-serif';g.fillText(date+'  ·  '+stamp+'  ·  '+parent(p).name,50,1009,970)
  g.textAlign='right';g.fillStyle='#91edc9';g.font='600 54px DM, sans-serif';g.fillText('WiggMap',1552,906)
  g.fillStyle='#f3f5fd';g.font='30px DM, sans-serif';g.fillText(sun,1552,959)
  g.font='24px DM, sans-serif';g.fillText(caption+' · Mapzen · wiggmap.com',1552,1006,493)
  card.toBlob(blob=>{
    if(!blob||!link.isConnected)return
    link.disabled=false
    link.onclick=()=>{
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob)
      a.download='WiggMap-'+p.id+'.png'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),3000)
    }
  })
}
