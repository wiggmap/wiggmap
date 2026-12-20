import {compareFits} from './decision.js'

// Geography is a display order within a tier, never a counterfactual gain.
// Neutralize both final tie-breakers when detecting the leading group.
const neutral=r=>({lines:r.lines,km:0,p:{id:''}})
const level=(a,b)=>compareFits(neutral(a),neutral(b))
const line=(r,key)=>r.lines.find(l=>l.key===key)
const tied=rows=>rows.filter(r=>!level(r,rows[0]))

// Only use criteria the visitor is considering and cities that survived every
// mandatory filter. The experiment puts confirmed matches first and preserves
// the visitor's original priority ordering within both resulting groups.
export function pivots(sorted){
  if(sorted.length<2)return []
  const current=tied(sorted)
  return sorted[0].lines.flatMap(({key,ok})=>{
    if(ok!==false||current.some(r=>line(r,key)?.ok!==false))return []
    const yes=[],other=[]
    for(const row of sorted){
      if(line(row,key)?.ok===true)yes.push(row)
      else other.push(row)
    }
    if(!yes.length||level(sorted[0],yes[0])>=0)return []
    const next=tied(yes)
    return [{key,current,next,order:[...yes,...other]}]
  })
}

// Suggest the first *attainable slider value* that exposes a real trade-off
// among the current priorities. Only a station's minimum crossing can change
// climate compatibility as the required winter temperature increases.
export function warmerPivot(sorted,low,high,station){
  if(sorted.length<2||!sorted[0].lines.some(l=>l.key==='climate'))return null
  const minima=sorted.map(r=>{
    const values=station(r.p)?.months
    return values&&Math.max(...values)<=high?Math.min(...values):null
  })
  const boundaries=new Set(minima.filter(v=>v!==null&&v>=low).map(v=>Math.floor(v)+1))
  for(const threshold of [...boundaries].sort((a,b)=>a-b)){
    if(threshold>Math.min(high,22))break
    const adjusted=sorted.map((r,i)=>{
      if(minima[i]===null||minima[i]>=threshold)return r
      return {...r,lines:r.lines.map(l=>l.key==='climate'?{...l,ok:false}:l)}
    }).sort(compareFits)
    if(pivots(adjusted).length)return threshold
  }
  return null
}
