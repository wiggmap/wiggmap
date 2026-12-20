// Compare declared priority levels in order. Never turn missing data into a yes
// or a no. Within a level, prefer more matches, then fewer confirmed conflicts.
export function compareFits(a,b){
  for(let w=4;w;w--){
    const count=(r,state)=>r.lines.filter(x=>x.w===w&&x.ok===state).length
    const diff=count(b,true)-count(a,true)||count(a,false)-count(b,false)
    if(diff)return diff
  }
  return a.km-b.km||a.p.id.localeCompare(b.p.id)
}

// Counterfactuals never loosen visa, work or call filters. A single known
// compromise can unlock a destination only if *all* its other checks pass.
export function alternatives(rows){
  const groups=new Map()
  for(const row of rows){
    const rest=row.lines.filter(x=>x.ok!==true)
    if(row.lines.length<2||rest.length!==1||rest[0].ok!==false)continue
    const key=rest[0].key
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(row)
  }
  return groups
}

// Hold all measurable criteria fixed. Missing prices never win the
// basket comparison. Distance breaks ties for identical country levels.
export function discoveryPaths(rows){
  const confirmed=rows.filter(row=>row.lines.length&&row.lines.every(x=>x.ok===true))
  if(confirmed.length<2)return []
  const byDistance=confirmed.sort((a,b)=>a.km-b.km)
  const ranked=byDistance.filter(r=>Number.isFinite(r.ratio)&&r.ratio>0)
  const paths=[{key:'near',row:byDistance[0]}]
  if(ranked.length>=2){
    const lower=ranked.reduce((a,b)=>b.ratio<a.ratio?b:a)
    if(lower!==byDistance[0]&&ranked.some(r=>r.ratio>lower.ratio))paths.push({key:'lower',row:lower})
  }
  const far=byDistance.at(-1)
  if(!paths.some(x=>x.row===far))paths.push({key:'far',row:far})
  return paths
}

// Invert the savings path for a job seeker with no offer yet. The initial
// reserve must survive until the first paycheck, independently of its amount.
export function offerFloor(row,months,delay,shock,hasMove){
  if(row.empty.includes('rent')||!row.hasGoal||delay>=months)return null
  const cents=x=>Math.round(x*100)
  const setup=hasMove?cents(row.values.move):0
  const monthly=cents(row.total*(1+shock/100))-cents(row.values.otherIncome)
  const goal=months*cents(row.values.saving)
  const minimum=Math.ceil((setup+months*monthly+goal)/(months-delay))
  return {salary:Math.max(0,minimum)/100,bridge:Math.max(setup,setup+delay*monthly)/100}
}

// Time zero is just after relocation. Delayed main income is forgone, never
// back-paid. Other income is preserved. Work in cents to avoid phantom debt.
export function interruption(row,months,delay,hasMove,hasCash){
  if(!row.ready||!Number.isInteger(months)||months<1||!Number.isInteger(delay)||delay<0||delay>months)return null
  const cents=x=>Math.round(x*100)
  const principal=cents(row.values.pay)-cents(row.withheld)
  const baseline=cents(row.stress)
  const entry=hasMove?cents(row.values.move):0
  const cash=hasCash?cents(row.values.cash):0
  const netAt=(i,d)=>cash-entry+i*baseline-Math.min(i,d)*principal
  const path=Array.from({length:months+1},(_,i)=>netAt(i,delay)/100)
  const worst=Math.min(...path)
  const firstGap=path.findIndex(x=>x<0)
  const gap=cents(Math.max(0,-worst))
  // Minima can only occur at one of the three slope boundaries.
  let safe=-1
  if(hasMove&&hasCash){
    for(let d=0;d<=months;d++){
      if(Math.min(netAt(0,d),netAt(d,d),netAt(months,d))<0)break
      safe=d
    }
  }
  return {path,worst,firstGap,safe:hasMove&&hasCash?safe:null,
    gap:hasMove&&hasCash?gap/100:null,required:hasMove?Math.max(0,cash-cents(worst))/100:null,
    end:path[months],missingPay:delay*principal/100,
    recovered:hasCash&&hasMove?path.findIndex((v,i)=>i>=delay&&cents(v)>=cash):null}
}

// The offer can fall through for several months. Each column represents one
// complete counterfactual, rather than a month on the forecast chart.
export function delayGrid(rows,months,selected){
  if(!Number.isInteger(months)||months<1||months>60||selected<0||selected>months)return null
  const lines=rows.map(({r,sim,omitted})=>{
    if(sim.safe===null)return {r,omitted}
    const cents=x=>Math.round(x*100)
    const pay=cents(r.values.pay)-cents(r.withheld)
    const open=cents(r.values.cash)-cents(r.values.move)
    const flow=cents(r.stress)
    const outcomes=Array.from({length:months+1},(_,delay)=>{
      const nadir=Math.min(open,open+delay*(flow-pay),open+months*flow-delay*pay)
      const gained=months*flow-delay*pay-cents(r.values.move)
      return {gap:Math.max(0,-nadir)/100,gained:gained/100}
    })
    return {r,omitted,outcomes}
  })
  // Preserve like-for-like coverage. A blank budget line is not a zero.
  const comparable=lines.length>=2&&lines.every(l=>l.outcomes&&!l.r.missing.length&&
    l.omitted.join('|')===lines[0].omitted.join('|')&&l.r.values.cash===lines[0].r.values.cash)
  if(!comparable)return {lines,comparable}
  const frontier=Array.from({length:months+1},(_,delay)=>{
    const feasible=lines.filter(l=>!l.outcomes[delay].gap)
    const best=Math.max(...feasible.map(l=>l.outcomes[delay].gained))
    const winners=feasible.filter(l=>l.outcomes[delay].gained===best).map(l=>l.r.id)
    return {winners,delay,gain:feasible.length?best:null}
  })
  const chosen=frontier[selected]
  const change=cell=>cell.winners.join('|')!==chosen.winners.join('|')
  const later=frontier.slice(selected+1).find(change)
  const earlier=frontier.slice(0,selected).reverse().find(change)
  return {lines,comparable,chosen,alternative:later||earlier}
}

// The stressed balance uses the exact same rounding convention as budget().
// Search cents to find the highest entered rent which meets both conditions.
export function rentSwitch(r,months,delay,shock,peerGain=null){
  if(!r.ready||r.values.cash<r.values.move||delay>months)return null
  const cents=x=>Math.round(x*100)
  const cash=cents(r.values.cash),setup=cents(r.values.move)
  const principal=cents(r.values.pay)-cents(r.withheld)
  const costs=cents(r.total)-cents(r.values.rent)
  const feasible=rent=>{
    const flow=cents(r.net-((costs+rent)/100)*(1+shock/100))
    const afterWait=cash-setup+delay*(flow-principal)
    const gain=months*flow-principal*delay-setup
    return afterWait>=0&&cash+gain>=0&&(peerGain===null||gain>=cents(peerGain))
  }
  if(!feasible(0))return null
  let low=0,high=99999999*100
  while(low<high){
    const mid=Math.ceil((low+high)/2)
    if(feasible(mid))low=mid
    else high=mid-1
  }
  return low/100
}
