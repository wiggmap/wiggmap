import {$,$$,t,esc} from './catalog.js'
import {money} from './facts.js'
import {plan,fields,int} from './plan.js'
import {interruption,offerFloor} from './decision.js'

const months=t('mois','months','meses')
const price=x=>money(x,plan.currency,2)
const colors=['#80efc9','#fac67a','#7fcbff','#ff9b9b']
const labels={
  missing:t('Calcul partiel, hors','Partial result excluding','Cálculo parcial sin'),
  extra:t('À ajouter au départ pour éviter le découvert','Extra savings to avoid overdraft','Ahorro adicional para evitar descubiertos'),
  need:t('Réserve minimale au départ','Minimum initial savings','Reserva inicial mínima'),
  onset:t('Premier découvert','First overdraft','Primer descubierto'),
  worst:t('Point bas','Lowest balance','Saldo mínimo'),
  initial:t('Installation','Move-in','Mudanza'),
  delay:t('Premiers mois sans revenu principal','First months without main income','Primeros meses sin ingreso principal'),
  floor:t('Délai maximal sans découvert','Longest delay without overdraft','Espera máxima sin descubierto'),
  unsafe:t('Déficit même sans délai','Shortfall even without a delay','Déficit incluso sin espera'),
  after:t('Solde mensuel à plein revenu','Monthly balance with full income','Saldo mensual con todos los ingresos'),
  against:t('Écart à la cible','Above/below target','Diferencia con el objetivo'),
  recovered:t('Réserve reconstituée','Savings restored','Reserva recuperada'),
  method:t('Réserve de départ moins installation. Au début, seul le revenu secondaire net entre. Le principal net reprend sans rattrapage. La hausse des dépenses s’applique une seule fois dès le premier mois. Aucun change, rendement ni intérêt anticipé. Les mois sans revenu ne concernent que ce graphique et ses résultats.',
    'Starting savings minus moving costs. Only additional net income arrives during the delay. Main net income resumes without back pay. Costs rise once from month one. No future currency changes, returns or interest assumed. The delay applies only to this chart and its results.',
    'Reserva inicial menos mudanza. Durante la espera solo cuentan otros ingresos netos. El ingreso principal neto vuelve sin pagos retroactivos. Los gastos suben una vez desde el primer mes. Sin cambios de divisa, rendimientos ni intereses futuros. La espera solo afecta a este gráfico y sus resultados.')
}
export function runwayControls(){
  return `<label>${labels.delay} · <output id="delay-label"></output><input type="range" min="0" max="${plan.months}" value="${plan.delay}" id="delay"></label>
    <div id="forecast" class="stack"></div><div id="negotiation"></div><small>${labels.method}</small>`
}

function offerTable(rows,n,d){
  const title=t('Quel salaire négocier ?','What salary should I ask for?','¿Qué salario negociar?')
  const how=t('Entre le loyer et l’épargne mensuelle visée, même si tu n’as pas encore d’offre.','Enter rent and target monthly savings, even without a job offer.','Indica el alquiler y el ahorro mensual deseado, incluso sin oferta.')
  const method=t('Pour finir avec ta réserve de départ augmentée de ton épargne cible, on répartit les dépenses après hausse et l’installation, moins les autres revenus, sur les mois payés. L’avance couvre le temps avant le premier salaire.',
   'To keep your original savings and add your target, spread your stressed costs and moving expenses minus other income over the paid months. The upfront amount covers the wait for the first salary.',
   'Para acabar con la reserva inicial más el ahorro objetivo, se reparten gastos con subida y mudanza, menos otros ingresos, entre los meses pagados. El adelanto cubre la espera hasta el primer sueldo.')
  const list=rows.map(r=>{
    const moving=int(plan.changes[r.id]?.move)||int(plan.move)
    const result=offerFloor(r,n,d,plan.shock,moving)
    const holes=[...r.empty,...(moving?[]:['move'])]
    if(!result)return ''
    return `<div><div class="spread wrap"><b>${esc(r.p.name)}</b><strong>${price(result.salary)}</strong></div>
      <small>${t('Avance minimale','Minimum upfront','Adelanto mínimo')} · ${price(result.bridge)}</small>
      ${holes.length?`<small class="negative block">${labels.missing} ${holes.map(k=>fields[k].toLowerCase()).join(', ')}</small>`:''}
      ${r.missing.length?`<small class="negative block">${t('Indices absents, base retenue','Missing indices, base used','Faltan índices, se usa la base')} · ${r.missing.map(k=>fields[k]).join(', ')}</small>`:''}</div>`
  }).join('')
  return `<h3>${title}</h3>${list?`<small>${t('Revenu principal net minimal par mois payé','Minimum main take-home pay per paid month','Ingreso principal neto mínimo por mes pagado')} · ${n-d}/${n}</small>${list}<small>${method}</small>`:`<small>${n===d?t('Aucun mois payé sur cet horizon.','No paid months in this period.','No hay meses pagados en este periodo.'):how}</small>`}`
}

export function drawRunway(rows,warning){
  const n=plan.months,d=plan.delay
  $('#delay').max=n
  $('#delay').value=d
  $('#delay-label').textContent=d
  $('#negotiation').innerHTML=offerTable(rows,n,d)
  const flights=rows.filter(r=>r.ready).map(r=>{
    const present=k=>int(plan.changes[r.id]?.[k])||int(plan[k])
    const omitted=[...r.empty,...['move','cash'].filter(k=>!present(k))]
    const sim=interruption(r,n,d,present('move'),present('cash'))
    return {r,sim,omitted}
  })
  const forecast=$('#forecast')
  if(!flights.length){
    forecast.innerHTML=`<small>${warning}</small>`
    return
  }
  const domain=[0,...flights.flatMap(f=>f.sim.path)]
  const lo=Math.min(...domain),hi=Math.max(...domain)
  const x=i=>6+408*i/n
  const y=v=>144-132*(v-lo)/Math.max(1,hi-lo)
  const m=i=>i?'M'+i:labels.initial
  const annotation=t('Survole ou fais glisser pour lire le solde de chaque mois.','Hover or drag to check each month’s balance.','Pasa el cursor o desliza para ver el saldo de cada mes.')
  const missing=rows.filter(r=>!r.ready)
  const detail=(label,value)=>`<div class="spread wrap"><small>${label}</small><b>${value}</b></div>`
  forecast.innerHTML=`
    ${missing.length?`<small>${t('À compléter','Incomplete','Falta completar')} · ${missing.map(r=>esc(r.p.name)).join(', ')}</small>`:''}
    <div class="spread"><small>${annotation}</small><b id="read-month"></b></div>
    <div class="savings-plot">
      <svg viewBox="0 0 420 156" preserveAspectRatio="none" aria-hidden="true">
        ${lo<0?`<rect y="${y(0)}" width="420" height="${156-y(0)}" fill="#ff85661a"/>`:''}
        ${d?`<rect x="6" y="0" width="${x(d)-6}" height="156" fill="#eab77917"/><path d="M${x(d)} 0V156" stroke="#fac67a" stroke-dasharray="3 4"/>`:''}
        <path d="M0 ${y(0)}H420" stroke="#849bb3" stroke-dasharray="4 5"/>
        ${flights.map(({sim},i)=>`<polyline points="${sim.path.map((v,j)=>x(j)+','+y(v)).join(' ')}" fill="none" stroke="${colors[i]}" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`).join('')}
        <path d="M0 0V156" id="read-line" stroke="#e9f4ffc0"/>
        ${flights.map((_,i)=>`<circle class="read-dot" r="4" fill="${colors[i]}" stroke="#08121b"/>`).join('')}
      </svg>
      <input type="range" step="1" min="0" max="${n}" id="read-time" value="${n}" aria-label="${t('Lire le solde du mois','Show monthly balance','Mostrar saldo mensual')}">
    </div>
    <div class="spread"><small>${labels.initial}</small>${d?`<small class="delay-key">${t('Attente','Delay','Espera')} · ${d} ${months}</small>`:''}<small>${m(n)}</small></div>
    <div class="runway-rows">
    ${flights.map(({r,sim,omitted},i)=>`<article>
       <div class="spread wrap"><b style="color:${colors[i]}">${esc(r.p.name)}</b><strong class="read-balance"></strong></div>
       ${omitted.length?`<small class="negative">${labels.missing} ${omitted.map(k=>fields[k].toLowerCase()).join(', ')}</small>`:''}
       ${r.missing.length?`<small class="negative">${t('Indices absents, base retenue','Missing indices, base used','Faltan índices, se usa la base')} · ${r.missing.map(k=>fields[k]).join(', ')}</small>`:''}
       ${sim.required!==null?detail(labels.need,price(sim.required)):''}
       ${sim.safe!==null?detail(labels.floor,sim.safe<0?labels.unsafe:(sim.safe===n?'≥ ':'')+sim.safe+' '+months):''}
       ${sim.gap>0?detail(labels.extra,price(sim.gap)):''}
       ${sim.firstGap>=0&&sim.safe!==null?detail(labels.onset,m(sim.firstGap)):''}
       ${detail(labels.worst,price(sim.worst)+' · '+m(sim.path.indexOf(sim.worst)))}
       ${detail(labels.after,price(r.stress))}
       ${r.hasGoal?detail(labels.against,price(r.margin)):''}
       ${sim.recovered>0?detail(labels.recovered,m(sim.recovered)):''}
     </article>`).join('')}</div>`
  const slider=$('#read-time')
  const line=$('#read-line'),dots=$$('.read-dot',forecast),balances=$$('.read-balance',forecast)
  const read=i=>{
    const values=flights.map(({sim},index)=>{
      const value=sim.path[i]
      dots[index].setAttribute('cx',x(i))
      dots[index].setAttribute('cy',y(value))
      balances[index].textContent=price(value)
      return flights[index].r.p.name+' '+price(value)
    })
    $('#read-month').textContent=m(i)
    line.setAttribute('transform','translate('+x(i)+' 0)')
    slider.setAttribute('aria-valuetext',m(i)+' · '+values.join(', '))
    slider.value=i
  }
  slider.oninput=()=>read(+slider.value)
  slider.onpointermove=e=>{
    if(e.pointerType!=='mouse'||e.buttons)return
    const box=slider.getBoundingClientRect()
    read(Math.min(n,Math.max(0,Math.round(n*(e.clientX-box.left)/box.width))))
  }
  read(n)
}
