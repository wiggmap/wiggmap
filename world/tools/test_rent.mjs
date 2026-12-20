// Standalone finance invariants. No browser, data release or cost-of-living
// estimates. Check both sides of each tipping point, one cent apart.
import assert from 'node:assert/strict'
import {delayGrid,interruption,rentSwitch} from '../lib/decision.js'

let total=0
for(const months of [6,12,24,36,60])
for(const shock of [0,3,7,10,40])
for(const wait of [0,1,2,6])
for(const secondary of [0,600])
for(const cash of [600,1100,5000,35000])
for(const target of [null,300]){
  const cents=x=>Math.round(x*100)/100
  const row=rent=>({
    ready:true,missing:[],id:'A',values:{cash,move:1100,pay:3500,rent},
    total:cents(rent+685.85),withheld:800,net:2700+secondary,
    stress:cents(2700+secondary-cents(rent+685.85)*(1+shock/100))
  })
  const simulate=rent=>interruption(row(rent),months,wait,true,true)
  const possible=rent=>{
    const sim=simulate(rent)
    return sim.worst>=0&&(target===null||sim.end>=cash+target)
  }
  const cap=rentSwitch(row(900.30),months,wait,shock,target)
  if(cap===null)assert.equal(possible(0),false)
  else{
    assert.equal(possible(cap),true)
    assert.equal(possible(cap+.01),false)
  }
  const sim=simulate(900.30)
  const grid=delayGrid([{r:row(900.30),sim,omitted:[]}],months,wait)
  assert.equal(grid.lines[0].outcomes[wait].gap,sim.gap)
  assert.equal(grid.lines[0].outcomes[wait].gained,cents(sim.end-cash))
  total++
}
console.log(total,'rent and reserve thresholds verified')
