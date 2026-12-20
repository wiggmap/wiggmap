import {t,db,parent} from './catalog.js'
import {latest} from './facts.js'

// Sensitive figures live in memory. An explicit local file export is available in casebook.js.
// Housing trials are separate from the plan so a casebook cannot export them.
export const homeTrials=new Map()
export const plan={origin:'paris',currency:'EUR',style:'single',housing:'one',pay:'',otherIncome:'',rent:'',food:'',travel:'',fun:'',health:'',care:'',bills:'',other:'',saving:'',move:'',cash:'',tax:'',gross:false,index:false,shock:0,months:12,changes:{}}
export const profiles={single:t('Solo','Solo','Solo'),pair:t('À deux','Couple','En pareja'),family:t('Famille','Family','Familia'),retire:t('Retraite','Retirement','Jubilación')}
export const homeTypes={room:t('Chambre','Room','Habitación'),one:t('Logement · 1 chambre','1-bedroom home','Casa de 1 dormitorio'),two:t('Logement · 2 chambres','2-bedroom home','Casa de 2 dormitorios'),large:t('Logement · 3 chambres et plus','3+ bedroom home','Casa de 3 dormitorios o más')}
export const fields={
 pay:t('Revenu principal','Main income','Ingreso principal'),
 otherIncome:t('Autres revenus nets','Other net income','Otros ingresos netos'),
 tax:t('Prélèvements effectifs, %','Effective deductions, %','Deducciones efectivas, %'),
 rent:t('Loyer prévu','Expected rent','Alquiler previsto'),
 food:t('Alimentation','Food','Alimentación'),
 travel:t('Transports','Transport','Transporte'),
 health:t('Santé et assurance','Health and insurance','Salud y seguro'),
 fun:t('Loisirs','Leisure','Ocio'),
 bills:t('Charges et abonnements','Bills and subscriptions','Suministros y cuotas'),
 care:t('École et garde','School and childcare','Escuela y cuidado'),
 other:t('Autres dépenses','Other expenses','Otros gastos'),
 move:t('Installation · une fois','One-time moving costs','Mudanza · pago único'),
 cash:t('Réserve au départ','Initial savings','Ahorros iniciales'),
 saving:t('Épargne mensuelle visée','Target monthly savings','Objetivo de ahorro mensual')
}
export const expenses=['rent','food','travel','health','fun','bills','care','other']
export const spending=['food','travel','health','fun','bills','care','other']
export const int=n=>n!==''&&n!=null&&Number.isFinite(+n)&&+n>=0
export const cents=x=>Math.round(x*100)/100
export function priceLevel(p){
  const numerator=latest(p,'ppp'),denominator=latest(p,'fx')
  return numerator>0&&denominator>0?numerator/denominator:null
}
export function costRatio(origin,dest){
  const a=priceLevel(origin),b=priceLevel(dest)
  if(parent(origin)===parent(dest))return 1
  return a&&b?b/a:null
}
export function budget(p,s=plan){
  const origin=db[s.origin],values={},ratio={},missing=[],override=s.changes[p.id]||{}
  for(const key of Object.keys(fields)){
    const value=int(override[key])?override[key]:s[key]
    values[key]=int(value)?+value:0
    if(s.index&&['food','travel','fun'].includes(key)&&values[key]&&!int(override[key])&&parent(origin)!==parent(p)){
      const here=latest(origin,key),there=latest(p,key)
      if(here>0&&there>0){
        ratio[key]=there/here
        values[key]=cents(values[key]*ratio[key])
      }else missing.push(key)
    }
  }
  const supplied=key=>int(override[key])||int(s[key])
  const incomeKnown=supplied('pay')&&(!s.gross||supplied('tax'))
  const ready=incomeKnown&&supplied('rent')
  const withheld=s.gross?cents(values.pay*values.tax/100):0
  const net=cents(values.pay-withheld+values.otherIncome)
  const total=cents(expenses.reduce((n,k)=>n+values[k],0))
  const left=ready?cents(net-total):null
  const stress=ready?cents(net-total*(1+s.shock/100)):null
  const forecastReady=ready&&supplied('cash')&&supplied('move')
  const end=forecastReady?cents(values.cash-values.move+stress*s.months):null
  const margin=ready?cents(stress-values.saving):null
  // Invert the stress scenario. Round a rent ceiling downward so that a displayed
  // ceiling never overstates affordability. A blank non-rent line remains a caveat.
  const ceiling=incomeKnown&&supplied('saving')?Math.floor((100*(net-values.saving)/(100+s.shock)-total+values.rent)*100+1e-7)/100:null
  const gap=forecastReady?cents(Math.max(0,values.move-values.cash,values.move-values.cash-stress*s.months)):null
  const breakEven=ready&&supplied('move')&&values.move>0&&stress>0?Math.ceil(Math.round(values.move*100)/Math.round(stress*100)):null
  return {values,net,total,left,stress,end,margin,withheld,missing,ratio,ready,forecastReady,incomeKnown,ceiling,gap,breakEven,hasGoal:supplied('saving'),empty:expenses.filter(k=>!supplied(k))}
}
// A seasonal plan occupies one home at a time. Compare the same 12 months
// to staying in January's city, independent of the static forecast horizon.
export function mobility(ids,rows,overhead){
  const stops=ids.map(id=>rows.find(r=>r.id===id))
  if(ids.length!==12||stops.some(r=>!r?.ready))return null
  const sum=f=>cents(stops.reduce((a,r)=>a+f(r),0))
  const before=sum(r=>r.stress),cost=int(overhead)?+overhead:null
  const base=cents(12*stops[0].stress)
  const target=stops.every(r=>r.margin!==null&&r.hasGoal)?sum(r=>r.values.saving):null
  const net=cost===null?null:cents(before-cost)
  return {before,base,net,delta:net===null?null:cents(net-base),
    allowance:target===null?null:cents(before-target),
    empty:[...new Set(stops.flatMap(r=>r.empty))],missing:[...new Set(stops.flatMap(r=>r.missing))]}
}
