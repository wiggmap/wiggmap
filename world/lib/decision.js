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
