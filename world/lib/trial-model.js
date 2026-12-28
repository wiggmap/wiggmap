import {dayFrame,serial,atDate,safeDate} from './rhythm.js'

// Private, in-memory drafts. No browser storage and no values copied into links.
const drafts=new Map()
export const trialUnits=[...new Set(['EUR','USD','CAD','GBP','CHF','JPY',...(Intl.supportedValuesOf?.('currency')||[])])]
export const trialFor=id=>drafts.get(id)
export function beginTrial(id,unit){
  if(!drafts.has(id))drafts.set(id,{unit,hour:1080,outside:45,step:0})
  return drafts.get(id)
}
export const discardTrial=id=>drafts.delete(id)
const cents=v=>v!=null&&v!==''&&Number.isFinite(+v)&&+v>=0&&+v<=99999999.99&&
  Math.abs(Math.round(+v*100)-v*100)<1e-5?Math.round(v*100):null
const whole=(v,max)=>v!=null&&v!==''&&Number.isInteger(+v)&&+v>=0&&+v<=max?+v:null

export function estimateTrial(d){
  const rent=cents(d.rent),deposit=cents(d.deposit),fare=cents(d.fare),basket=cents(d.basket)
  const rides=whole(d.rides,7),journey=whole(d.journey,180)
  const travel=rides===0?0:rides!==null&&fare!==null?Math.round(fare*rides*30/7):null
  const food=basket!==null?Math.round(basket*30/7):null
  const first=rent!==null&&deposit!==null?rent+deposit:null
  const subtotal=[rent,travel,food].includes(null)?null:rent+travel+food
  const weekly=rides===0?0:rides!==null&&journey!==null?journey*2*rides:null
  return {rent,deposit,travel,food,first,subtotal,weekly,journey,rides}
}

// Intersect the actual elapsed commute with the local date. A missing civil
// minute (an offset jump) is unknown. A duplicate means its first occurrence.
export function lightTrial(p,date,d){
  if(!p.zone)return null
  const {journey,rides}=estimateTrial(d)
  if(journey===null&&rides!==0)return null
  const day=serial(date),frame=dayFrame(day,p,p)
  const local=day*1440+d.hour
  const span=frame.spans.find(x=>local>=x.start+x.bias&&local<x.end+x.bias)
  if(!span)return null
  const finish=local-span.bias
  const home=finish+(rides===0?0:journey)
  const sunset=Math.min(frame.last,frame.sun.set)
  const free=Math.max(0,sunset-Math.max(home,frame.sun.rise))
  const fits=home>=frame.sun.rise&&home+d.outside<=sunset
  return {frame,finish,home,free,fits}
}

export function nextWalk(p,date,d){
  if(!lightTrial(p,date,d))return null
  const base=serial(date)
  for(let i=1;i<=365;i++){
    const when=atDate(base+i)
    if(!safeDate(when))break
    if(lightTrial(p,when,d)?.fits)return when
  }
  return null
}
