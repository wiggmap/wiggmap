import {rentReference} from './essentials.js'
import {$,$$,t,esc,icon,names as n} from './catalog.js'
import {money} from './facts.js'
import {plan,budget,spending,int} from './plan.js'
import {simulate} from './arrival.js'
import {trialFor,estimateTrial,trialUnits} from './trial-model.js'

// Drafts last only for this open document. Never persist financial data.
const drafts=new Map()
export const arrivalTitle=t('Budget d’installation','Moving budget','Presupuesto inicial')
const first=t('Jour du premier revenu','First payday','Día del primer cobro')
const start=t('Réserve au départ','Starting cash','Reserva inicial')
const keys={
  cash:start,
  move:t('Installation et voyage','Moving and travel','Mudanza y viaje'),
  deposit:t('Dépôt de garantie','Security deposit','Fianza'),
  rent:t('Loyer sur 30 jours','Rent for 30 days','Alquiler por 30 días'),
  living:t('Dépenses hors loyer sur 30 jours','Other living costs for 30 days','Gastos sin alquiler en 30 días'),
  income:t('Revenu net tous les 30 jours','Net pay every 30 days','Ingresos netos cada 30 días')
}
const repay=t('Le dépôt reste immobilisé.','The deposit stays locked up.','La fianza queda inmovilizada.')
const label=t('Jour','Day','Día')
const missing=t('Indique les six montants, même si certains valent zéro.','Enter all six amounts, including zeroes.','Completa los seis importes, incluso los ceros.')
const invalid=t('Utilise des montants de 0 à 99 999 999,99 avec deux décimales au maximum.',
  'Use amounts from 0 to 99,999,999.99 with at most two decimal places.',
  'Usa importes de 0 a 99.999.999,99 con dos decimales como máximo.')
const copied=t('Budget de base, hors hausse simulée. Vérifie que le dépôt est bien séparé des frais de départ. Le revenu inclut les autres revenus nets renseignés. Les autres frais sont repris uniquement si toutes les dépenses sont connues et les indices demandés disponibles.',
  'Base budget before simulated price increases. Check that the deposit is separate from moving costs. Income includes any other net income entered. Other costs are only copied if spending is complete and any requested indices are available.',
  'Presupuesto base sin las subidas simuladas. Comprueba que la fianza esté separada de la mudanza. Los ingresos incluyen otros importes netos indicados. Solo se copian los otros gastos si están completos y hay índices para los ajustes solicitados.')
const details=t('Règles de calcul','How it works','Cómo se calcula')
const rules=t('Les frais de départ et la caution sont déduits le jour 1. Le loyer est versé les jours 1 et 31. Les autres dépenses sont réparties sur chaque période de 30 jours. Chaque jour, tout est payé avant de recevoir les revenus. Les variations de prix, de change, les intérêts et les délais bancaires sont exclus.',
 'Moving expenses and deposit are taken on day 1. Rent falls due on days 1 and 31. Other costs are spread across each 30-day period. Each day all costs are paid before income arrives. Price and exchange rate changes, interest and bank delays are excluded.',
 'Los gastos de instalación y la fianza se pagan el día 1. El alquiler se paga los días 1 y 31. Los demás gastos se reparten en periodos de 30 días. Cada día se paga todo antes de cobrar. Se excluyen cambios de precios o divisas, intereses y plazos bancarios.')
const intro=t('Combien prévoir avant le premier salaire ?','How much will you need before payday?','¿Cuánto necesitas antes del primer sueldo?')
const setup=t('Commence par le loyer et les dépenses courantes. Si tu es payé le 31ᵉ jour, deux loyers seront déjà passés dans cette simulation.',
  'Start with rent and living expenses. If payday is day 31, this simulation counts two rent payments before you get paid.',
  'Empieza por el alquiler y los gastos habituales. Si cobras el día 31, la simulación ya cuenta dos alquileres.')
const reset=t('Effacer les montants','Clear amounts','Borrar importes')
const take=t('Reprendre mon budget WiggLife','Use my WiggLife budget','Usar mi presupuesto WiggLife')
const safe=t('Réserve suffisante pour ces hypothèses.','The reserve covers this scenario.','La reserva cubre este escenario.')
const need=t('Réserve minimale','Minimum reserve','Reserva mínima')
const finish=t('Solde au jour 60','Balance on day 60','Saldo al día 60')
const trough=t('Point le plus bas','Lowest balance','Saldo mínimo')
const after=t('Solde du soir','Closing balance','Saldo al cierre')
const prior=t('Avant encaissement','Before pay arrives','Antes de cobrar')
const paid=t('Entrée','In','Entrada')
const cost=t('Sortie','Out','Salida')
const zero=t('Ligne zéro','Zero balance','Saldo cero')
const prompt=t('Préparer mes questions sur le bail','Prepare questions about the lease','Preparar preguntas sobre el contrato')
const notes=t('Tes propres hypothèses dans une seule devise. Elles restent en mémoire jusqu’au rechargement. Changer de devise conserve les chiffres sans conversion.',
 'Use your own figures in one currency. They stay in memory until reload. Switching currency does not convert your entries.',
 'Tus hipótesis en una sola divisa. Se guardan en memoria hasta recargar. Cambiar la divisa conserva los importes sin convertirlos.')
const summary=t('Ajouter la caution et les frais de départ','Add deposit and moving costs','Añadir fianza y gastos de mudanza')
const timeline=t('Vérifier mon solde sur 60 jours','Check my balance over 60 days','Ver mi saldo durante 60 días')
const until=t('À avancer avant la première paie','Due before payday','Total antes del primer cobro')
export function subtotal({rent,living,move,deposit,first}){
  if(![rent,living].every(v=>Number.isSafeInteger(v)&&v>=0)||!Number.isInteger(first)||first<1||first>60)return null
  return rent*(first>30?2:1)+Math.round(first*living/30)+(move??0)+(deposit??0)
}
const empty=()=>({unit:plan.currency,first:30})
export function moveIn(node,p,go){
  let draft=drafts.get(p.id)||empty()
  const b=budget(p)
  const visit=trialFor(p.id)
  const useLease=visit&&estimateTrial(visit).first!==null
  const reuse=t('Remplacer le loyer et le dépôt par ma journée d’essai','Use trial day rent and deposit instead','Sustituir el alquiler y la fianza por los del día de prueba')
  const mismatch=t('Choisis la même devise pour reprendre le bail.','Match currencies to copy the lease.','Selecciona la misma moneda para copiar el alquiler.')
  const supplied=k=>int(plan.changes[p.id]?.[k])||int(plan[k])
  const canCopyCosts=!b.missing.length&&spending.every(supplied)
  const carries=['cash','move','rent'].some(supplied)||b.incomeKnown||canCopyCosts
  const form=(...fields)=>`<div class="arrival-fields">${fields.map(k=>`<label>${keys[k]}<input type="number" step=".01" min="0" max="99999999.99" inputmode="decimal" autocomplete="off" placeholder="—" data-arrival="${k}"></label>`).join('')}</div>`
  const rent=rentReference(p)
  node.innerHTML=`<section class="arrival">
    <div class="eyebrow">${arrivalTitle} · ${esc(p.name)}</div>
    <h3>${intro}</h3><p>${setup}</p>
    ${rent?`<div class="arrival-ref"><b>${esc(p.name)} · ${esc(rent.big)}</b><p>${esc(rent.sub)}</p><a target="_blank" rel="noopener noreferrer" href="${esc(rent.source.href)}">${esc(rent.source.name)} ↗</a> · ${esc(rent.source.when)}</div>`:''}
    <div class="spread wrap"><select id="arrival-unit" aria-label="${n.budget}">${trialUnits.map(k=>`<option>${k}</option>`).join('')}</select>
    ${carries?`<button id="arrival-fill" class="text">${icon('arrow-down',15)}${take}</button>`:''}
    <button id="arrival-reset" class="text">${reset}</button></div>
    ${useLease?`<button id="trial-lease" class="text">${icon('key-round',15)}${reuse} · ${visit.unit}</button>
      <p id="lease-mismatch" class="small" hidden>${mismatch}</p>`:''}
    <p id="arrival-hint" class="small" hidden>${copied}</p>
    ${form('rent','living')}
    <details id="extras"><summary>${summary}</summary>${form('move','deposit')}</details>
    <div id="pay-window"><label for="arrival-first">${first}<output></output></label>
    <input type="range" min="1" max="60" id="arrival-first"></div>
    <div id="advance" role="status"></div>
    <p class="small">${notes}</p>
    <details id="full-plan"><summary>${timeline}</summary>${form('cash','income')}
    <div id="arrival-msg" role="status"></div>
    <div id="bank" hidden>
      <div id="balances"></div>
      <div class="bank-chart"><svg viewBox="0 0 600 156" preserveAspectRatio="none" aria-hidden="true"></svg>
      <input type="range" min="1" max="60" value="1" aria-label="${label}" id="arrival-probe"></div>
      <div class="spread ends"><span>${label} 1</span><span>${zero} · · ·</span><span>${label} 60</span></div>
      <div id="payday"></div>
    </div>
    </details>
    <details><summary>${details}</summary><p>${rules} ${repay}</p></details>
    <button class="text" id="ask-rent">${icon('users-round',16)}${prompt}</button>
  </section>`
  const currency=$('#arrival-unit'),firstDay=$('#arrival-first')
  const rows=$$('[data-arrival]',node)
  const probe=$('#arrival-probe'),bank=$('#bank'),msg=$('#arrival-msg')
  const amount=v=>money(v/100,draft.unit,2)
  function read(){
    drafts.set(p.id,draft)
    draft.unit=currency.value
    if(useLease){
      $('#trial-lease').disabled=visit.unit!==draft.unit
      $('#lease-mismatch').hidden=visit.unit===draft.unit
    }
    draft.first=+firstDay.value
    $('#pay-window output').textContent=label+' '+draft.first
    const values={}
    for(const input of rows){
      const k=input.dataset.arrival
      draft[k]=input.value
      values[k]=input.validity.valid&&input.value!==''?Math.round(input.valueAsNumber*100):null
    }
    const quick=$('#advance',node)
    const result=subtotal({...values,first:draft.first})
    const absent=['move','deposit'].filter(k=>values[k]===null).map(k=>keys[k].toLowerCase())
    const excluded=absent.length?t('Hors ','Excludes ','Sin ')+absent.join(', '):''
    const rents=draft.first>30?t('2 loyers','2 rents','2 alquileres'):t('1 loyer','1 rent','1 alquiler')
    const invalidQuick=rows.some(i=>!['cash','income'].includes(i.dataset.arrival)&&!i.validity.valid)
    if(invalidQuick)quick.textContent=invalid
    else if(result==null)quick.textContent=t('Renseigne le loyer et les dépenses courantes pour voir le total.','Enter rent and living expenses to see the total.','Indica el alquiler y los gastos habituales para ver el total.')
    else quick.innerHTML=`<span>${until}</span><b>${amount(result)}</b><small>${rents} · ${label} ${draft.first}${excluded?' · '+esc(excluded):''}</small>`
    const model=simulate({...values,first:draft.first})
    bank.hidden=!model
    if(!model){msg.textContent=rows.some(i=>!i.validity.valid)?invalid:missing;return}
    const {minimum,shortDay,lowDay,balance,needed,days}=model
    msg.innerHTML=shortDay?`<span class="negative">${t('Premier manque','First shortfall','Primer déficit')} · ${label} ${shortDay}. ${t('À prévoir en plus','Extra cash needed','Reserva adicional')} · ${amount(-minimum)}</span>`:safe
    $('#balances').innerHTML=[[need,needed],[finish,balance]].map(([k,v])=>`<div><small>${k}</small><b>${amount(v)}</b></div>`).join('')
    const high=Math.max(...days.map(d=>d.balance),values.cash,0)
    const low=Math.min(minimum,0)
    const x=i=>i*600/59
    const y=v=>9+(high-v)*138/(high-low||1)
    const line=days.map((d,i)=>'L'+x(i)+' '+y(d.beforePay)+' V'+y(d.balance)).join('')
    const path='M0 '+y(values.cash)+line
    const trace=$('.bank-chart svg')
    trace.innerHTML=`<path d="${path}L600 156H0Z" fill="#ffc53a38"/>
      <path d="M0 ${y(0)}H600" stroke="#fff9" stroke-dasharray="4 6"/>
      <path d="${path}" fill="none" stroke="currentColor" stroke-width="2.2" vector-effect="non-scaling-stroke"/>
      <path d="M${x((lowDay||1)-1)} ${y(minimum)}h.01" stroke="${minimum<0?'#a53620':'#2a1b30'}" stroke-linecap="round" stroke-width="8" vector-effect="non-scaling-stroke"/>
      <path id="payline" stroke="#a35c00" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`
    const focus=()=>{
      const i=+probe.value-1
      const d=days[i]
      const text=label+' '+d.day+' · '+after+' '+amount(d.balance)
      $('#payline').setAttribute('d','M'+x(i)+' 0V156')
      $('#payday').innerHTML=`<b>${text}</b><small>${cost} ${amount(d.out)} · ${paid} ${amount(d.pay)}</small>
        <small>${prior} ${amount(d.beforePay)}</small><small>${trough} · ${label} ${lowDay||1} · ${amount(minimum)}</small>`
      probe.setAttribute('aria-valuetext',text)
    }
    probe.oninput=focus
    probe.value=lowDay||1
    focus()
  }
  function fill(){
    $('#arrival-hint').hidden=!draft.imported
    currency.value=draft.unit
    firstDay.value=draft.first
    if(int(draft.move)||int(draft.deposit))$('#extras').open=true
    if(int(draft.cash)||int(draft.income))$('#full-plan').open=true
    for(const r of rows)r.value=draft[r.dataset.arrival]??''
    read()
  }
  if(useLease)$('#trial-lease').onclick=()=>{
    draft.rent=visit.rent
    draft.deposit=visit.deposit
    fill()
  }
  $('#arrival-reset').onclick=()=>{draft=empty();fill()}
  if(carries)$('#arrival-fill').onclick=()=>{
    draft={...empty(),imported:true}
    for(const k of ['cash','rent','move'])if(supplied(k))draft[k]=b.values[k]
    if(b.incomeKnown)draft.income=b.net
    if(canCopyCosts)draft.living=(b.total-b.values.rent).toFixed(2)
    fill()
  }
  $('#ask-rent').onclick=()=>go('community',p.id,false,{topic:'housing'})
  for(const ctl of [...rows,currency,firstDay])ctl.oninput=read
  fill()
}
