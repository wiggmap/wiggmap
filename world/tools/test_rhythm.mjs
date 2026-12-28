import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {safeDate,serial,atDate,dayFrame,measure,defaults,annual,yearFrames,optimize,exceedance,weekday,rituals} from '../lib/rhythm.js'
import {analyse} from '../lib/calendar-engine.js'

const geo=JSON.parse(readFileSync('world/lib/locations.json'))
const weather=JSON.parse(readFileSync('world/data/daily.json'))
const {kyoto,paris,lisbon,sydney}=geo
const year=2028
assert(safeDate('2028-02-29'))
for(const d of ['2026-02-29','2025-02-38','2039-13-01','1991-04-04','2028/01/01'])assert(!safeDate(d))
assert.equal(weekday(serial('2027-01-03')),6)
const all=Object.values(geo).filter(p=>p.zone)
if(process.argv.includes('--report')){
  const report=[]
  for(const [id,p] of Object.entries(geo)){
    if(!p.zone)continue
    for(let i=0;i<12;i++){
      const n=Date.UTC(year,i,15)/86400000
      const {sun,first,last}=dayFrame(n,p,paris)
      report.push({id,date:atDate(n),rise:sun.rise,set:sun.set,first,last})
    }
  }
  await new Promise(resolve=>process.stdout.write(JSON.stringify(report),resolve))
  process.exit()
}
assert.equal(all.length,77)
for(const [date,p,length] of [['2027-03-28',paris,23],['2027-10-31',lisbon,25],['2027-04-04',sydney,25],['2027-10-03',sydney,23],['2027-03-28',kyoto,24]]){
  const frame=dayFrame(serial(date),p,paris)
  const data=measure(frame,defaults,true)
  assert.equal(frame.last-frame.first,length*60)
  assert.equal(data.slots.length,length*12)
  for(const [city,field] of [[p,'clock'],[paris,'home']]){
    const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:city.zone,hourCycle:'h23',hour:'2-digit',minute:'2-digit'})
    for(const slot of data.slots){
      const [h,m]=fmt.format(slot.t*60000).split(':').map(Number)
      assert.equal(slot[field],h*60+m)
    }
  }
  assert.equal(data.work,0)
}
const frames=yearFrames(year,kyoto,paris)
assert.equal(frames.length,366)
const f=dayFrame(serial('2027-06-15'),kyoto,paris)
const r=measure(f,defaults,true),shift=measure(f,{...defaults,anchor:'home'},true)
assert.equal(r.work,480)
assert.equal(r.ride,60)
assert.equal(r.free,420)
assert.equal(r.conflict,0)
assert.equal(shift.conflict,90)
const night=measure(f,{...defaults,start:1320,days:2},true)
assert.equal(night.work,120)
assert.equal(night.conflict,60)
const late=measure(f,{...defaults,bed:1470},true)
assert.equal(late.slots[5].state,'free')
assert.equal(late.slots[6].state,'sleep')
assert.equal(late.free-r.free,90)
const {away,base,better}=analyse({year:2027,home:paris,p:kyoto,s:defaults})
assert.deepEqual([away.total.kept,base.total.kept,away.total.requested],[121,183,261])
assert.deepEqual([away.total.buffered,base.total.buffered,better.ritual.total.buffered],[95,175,217])
assert.deepEqual([better.start,better.total.kept,better.ritual.start,better.ritual.total.kept],[660,0,450,261])
assert.equal(Math.round((better.total.light-away.total.light)/60),340)
assert.equal(Math.round((better.ritual.total.light-away.total.light)/60),-39)
for(const p of all){
  const d=dayFrame(serial('2027-09-10'),p,kyoto)
  const res=measure(d,defaults,true)
  assert(d.first<d.sun.rise&&d.sun.rise<d.sun.set&&d.sun.set<d.last)
  for(const [name,fn] of Object.entries({light:x=>x.lit&&x.state==='free',common:x=>x.talk,conflict:x=>x.clash})){
    assert.equal(res[name],res.slots.filter(fn).length*5)
  }
  for(const [key,yes] of [['longest',x=>x.lit&&x.state==='free'],['overlap',x=>x.talk]]){
    const bits=res.slots.map(x=>+yes(x)).join('')
    assert.equal(res[key],Math.max(...bits.split('0').map(s=>s.length))*5)
  }
  // Independent sliding windows over elapsed instants. Check every
  // preset on a weekday and a Sunday for each destination.
  for(const date of ['2027-02-01','2027-10-31'])for(const spec of Object.values(rituals)){
    const n=serial(date)
    const result=measure(dayFrame(n,p,paris),{...defaults,...spec},true)
    const length=spec.duration/5
    const fits=x=>x.clock>=spec.from&&x.clock<spec.end&&x.state==='free'&&
      (spec.need==='free'||(spec.need==='light'&&x.lit)||(spec.need==='talk'&&x.talk))
    const expected=spec.week&(1<<weekday(n))?result.slots.find((v,i,rows)=>
      i+length<=rows.length&&rows.slice(i,i+length).every(fits))?.t??null:null
    assert.equal(result.ritualStart,expected)
    if(result.safeWindow)assert(result.ritualStart!==null&&spec.need==='light')
  }
}
for(const anchor of ['local','home']){
  const s={...defaults,anchor}
  const a=annual(frames,s)
  const b=optimize(frames,s,a.total)
  assert(b.total.light>=a.total.light&&b.total.callDays>=a.total.callDays&&b.total.conflict<=a.total.conflict)
  const verify=Array.from({length:9},(_,i)=>annual(frames,{...s,start:s.start+(i-4)*30}).total)
    .filter(x=>x.conflict<=a.total.conflict&&x.clashDays<=a.total.clashDays&&x.callDays>=a.total.callDays)
  assert.equal(b.total.light,Math.max(...verify.map(x=>x.light)))
  assert.equal(b.ritual.total.kept,Math.max(...verify.map(x=>x.kept)))
}
for(const row of Object.values(weather))for(const m of row.TMAX?.months||[]){
  if(!m)continue
  let prev=m.n
  for(let t=18;t<=42;t++){
    const hot=exceedance(m,t)
    assert(hot>=0&&hot<=prev)
    prev=hot
  }
  assert.equal(exceedance(m,42),m.bins.at(-1))
}
console.log('OK · local dates, DST, overnight duty, schedules, 77 cities, 770 ritual windows, heat thresholds')
