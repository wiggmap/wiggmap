// One slot per browser. The history contains a scene name, never a budget,
// a personal sentence, or the user's choices. A price is not a timeline event:
// amounts can be changed without duplicating an expense.
import {store,t,lang,esc,icon} from './catalog.js'
import {receipts} from './kyoto-receipts.js'
import {readKyotoMatch} from './match-kyoto.js'

const slot='kyoto-day-1'
const teas=['matcha','sencha','hojicha','skip']
let cache
export const yen=amount=>new Intl.NumberFormat(lang,{maximumFractionDigits:0}).format(amount)+' ¥'
export function todaysPlan(){
  const v=cache===undefined?store.read(slot,null):cache
  if(!v||!['home','walk','tea','transport','result'].includes(v.phase))return null
  const cap=Number.isInteger(v.cap)&&v.cap>=0&&v.cap<=99999999?v.cap:1200
  const tea=teas.includes(v.tea)?v.tea:null
  const transport=['bus','foot'].includes(v.transport)?v.transport:null
  const phase=v.phase==='result'&&(!tea||!transport)||v.phase==='transport'&&!tea?'walk':v.phase
  const ward=['higashiyama','sakyo','kita','kyoto'].includes(v.ward)?v.ward:'higashiyama'
  const size=[0,1,2].includes(v.size)?v.size:1
  const draft=teas.includes(v.draft)?v.draft:tea||'matcha'
  const startCap=Number.isInteger(v.startCap)&&v.startCap>0&&v.startCap<=99999999?v.startCap:null
  return {phase,tea,transport,ward,size,draft,cap,startCap,personal:v.personal===true,late:v.late===true,
    at:typeof v.at==='string'&&/^[a-z0-9]{1,14}$/.test(v.at)?v.at:'lantern',
    look:Number.isFinite(v.look)&&Math.abs(v.look)<=360?v.look:null}
}
export function keepDay(day){
  cache={...day}
  return store.write(slot,cache)
}
export function forgetDay(){
  cache=null
  try{localStorage.removeItem('wm:world:'+slot);return true}catch{return false}
}
export function todayLabel(){
  const d=todaysPlan()
  return !d?t('Vivre ma journée','Try my day','Vivir mi día'):d.phase==='result'?
    t('Revoir mon bilan','My day in review','Ver mi balance'):t('Reprendre ma journée','Continue my day','Seguir con mi día')
}
export function todayLink(){
  if(!todaysPlan())return ''
  return `<button data-today class="ky-resume">${icon('sunrise',17)}Kyoto · ${todayLabel()}${icon('arrow-right',16)}</button>`
}
export function kyotoFit(){
  const profile=readKyotoMatch()
  if(!profile||profile.blocked)return ''
  const known=profile.criteria.find(c=>c.ok)
  const doubt=profile.criteria.find(c=>c.ok===false)||profile.criteria.find(c=>c.ok===null)
  const total=receipts.matcha.value+receipts.bus.value
  const cash=profile.dayYen? t('Matcha et bus','Matcha and bus','Matcha y autobús')+' · '+yen(total)+' / '+yen(profile.dayYen):''
  const fallback=t('Le loyer et la durée du trajet depuis ton futur logement','Rent and travel time from your future home','El alquiler y el trayecto desde tu futura casa')
  const doubtText=doubt?.key==='net'?t('Teste un appel vidéo depuis le logement avant de signer.','Test a video call from the apartment before signing.','Prueba una videollamada desde el piso antes de firmar.'):
    doubt?[doubt.label,doubt.ok===false?doubt.detail:''].filter(Boolean).join(' · '):fallback
  const docs=[known,doubt].filter(Boolean).map(c=>`<p><b>${esc(c.key==='net'?t('Usage national d’Internet','National internet use','Uso nacional de internet'):c.label)}</b> · ${esc(c.detail)}<br>${esc(c.source)}</p>`).join('')
  const prices=cash?[receipts.matcha,receipts.bus].map(x=>`<p>${esc(x.scope)} ${yen(x.value)} · <a target="_blank" rel="noopener noreferrer" href="${esc(x.href)}">${esc(x.source)} ↗</a> · ${t('consulté le','accessed','consulta')} ${x.checked}</p>`).join(''):''
  const context={
    explore:t('En exploration','Exploring','De visita'),work:t('Pour travailler','For work','Para trabajar'),
    remote:t('En télétravail','Working remotely','Teletrabajo'),retire:t('Pour la retraite','Retirement','Jubilación'),study:t('Pour étudier','For study','Para estudiar')
  }[profile.goal]
  const line=(glyph,title,content)=>`<div>${icon(glyph,17)}<span><b>${title}</b> · ${esc(content)}</span></div>`
  return `<div class="ky-fit">
    ${line('compass',context,cash||(known?[known.label,known.detail].filter(Boolean).join(' · '):t('Teste un trajet du matin','Try the morning commute','Prueba el trayecto de la mañana')))}
    ${line('search',doubt?.ok===false?t('Frein','Obstacle','Obstáculo'):t('À vérifier','Check','Por comprobar'),doubtText)}
    ${docs||prices?`<details><summary>${t('Repères et sources','Evidence and sources','Datos y fuentes')}</summary>${prices}${docs}</details>`:''}
  </div>`
}
