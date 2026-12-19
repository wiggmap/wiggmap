// All instants are UTC minutes since 1970. Local dates count civil days.
// Intersect the actual offset intervals with a date instead of assuming 24 h.
const hour=60,day=1440,rad=Math.PI/180
export const stride=5
// Windows belong to the destination civil day. Keep these plain values
// serialisable for the calendar worker and local journal.
export const rituals=Object.freeze({
  walk:{ritual:'walk',from:960,end:1260,duration:45,week:31,need:'light'},
  run:{ritual:'run',from:360,end:540,duration:45,week:31,need:'light'},
  school:{ritual:'school',from:960,end:1020,duration:60,week:31,need:'free'},
  family:{ritual:'family',from:480,end:1320,duration:30,week:64,need:'talk'},
  art:{ritual:'art',from:1140,end:1320,duration:90,week:127,need:'free'}
})
export const defaults=Object.freeze({
  ...rituals.walk,
  wake:420,bed:1380,start:540,length:480,days:31,anchor:'local',
  commute:30,homeRide:30,contact:1080,until:1320,threshold:30
})
export const minuteLabel=m=>[Math.floor((m%(24*60)+1440)%1440/60),(m%60+60)%60].map(n=>String(n).padStart(2,'0')).join(':')
export const atDate=n=>new Date(n*86400000).toISOString().slice(0,10)
export const serial=iso=>Date.parse(iso+'T00:00:00Z')/86400000
export function safeDate(s){
  if(typeof s!=='string'||!/^20(?:2\d|3\d)-\d\d-\d\d$/.test(s))return false
  const n=serial(s)
  return Number.isInteger(n)&&atDate(n)===s
}
export const weekday=n=>((n+3)%7+7)%7 // Monday 0
const bounds=new Map()
function offsets(zone){
  if(bounds.has(zone))return bounds.get(zone)
  const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:zone,calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit',hourCycle:'h23',hour:'2-digit',minute:'2-digit'})
  const values=new Map()
  const at=t=>{
    if(values.has(t))return values.get(t)
    const v={}
    for(const {type,value} of fmt.formatToParts(t*60000))if(type!=='literal')v[type]=+value
    const off=Date.UTC(v.year,v.month-1,v.day,v.hour,v.minute)/60000-t
    if(values.size>5600)values.clear()
    values.set(t,off)
    return off
  }
  if(bounds.size>=10)bounds.delete(bounds.keys().next().value)
  bounds.set(zone,at)
  return at
}
export const localMinute=(time,zone)=>time+offsets(zone)(time)
export function segments(n,zone,reference){
  const local=offsets(zone),home=offsets(reference)
  const left=n*day
  let a=left-18*hour
  const result=[]
  // Modern IANA transitions in this catalogue have at most one jump per
  // zone in six hours. Find jumps to the exact minute, including at midnight.
  while(a<left+42*hour){
    const bias=local(a),there=home(a)
    const same=t=>bias===local(t)&&there===home(t)
    let b=(Math.floor(a/360)+1)*360
    if(!same(b)){
      let lo=a
      while(b-lo>1){
        const mid=Math.floor((b+lo)/2)
        if(same(mid))lo=mid
        else b=mid
      }
    }
    const start=Math.max(a,left-bias),end=Math.min(b,left+day-bias)
    if(end>start){
      const last=result.at(-1)
      if(last&&last.bias===bias&&last.there===there&&last.end===start)last.end=end
      else result.push({start,end,bias,there})
    }
    a=b
  }
  return result
}

// NOAA fractional-year approximation. Apparent sunrise/sunset at -0.833°,
// ignoring terrain, refraction variations and buildings.
export function sunlight(n,p){
  const year=new Date(n*86400000).getUTCFullYear()
  const jan=Date.UTC(year,0,1)/86400000
  const f=2*Math.PI*(n-jan)/(Date.UTC(year+1,0,1)/86400000-jan)
  const {sin,cos,acos,PI}=Math
  const eq=229.18*(.000075+.001868*cos(f)-.032077*sin(f)-.014615*cos(2*f)-.040849*sin(2*f))
  const dec=.006918-.399912*cos(f)+.070257*sin(f)-.006758*cos(2*f)+.000907*sin(2*f)-.002697*cos(3*f)+.00148*sin(3*f)
  const midday=n*day+720-4*p.lon-eq
  const base=sin(rad*p.lat)*sin(dec),power=cos(rad*p.lat)*cos(dec)
  const half=acos(Math.max(-1,Math.min(1,(sin(-.833*rad)-base)/power)))*720/PI
  return {rise:Math.round(midday-half),set:Math.round(midday+half),midday,base,power}
}
export const elevation=(sun,t)=>Math.asin(Math.max(-1,Math.min(1,sun.base+sun.power*Math.cos(Math.PI*(t-sun.midday)/720))))/rad
const active=(clock,l,r)=>l<r?clock>=l&&clock<r:clock>=l||clock<r
export function dayFrame(n,p,home){
  const spans=segments(n,p.zone,home.zone),sun=sunlight(n,p)
  const first=spans[0].start,last=spans.at(-1).end
  // Use the nearest solar day if a territory keeps the civil date of
  // the other side of the date line.
  const shift=Math.round(((first+last)/2-sun.midday)/day)*day
  for(const key of ['rise','set','midday'])sun[key]+=shift
  return {n,spans,sun,first,last}
}
export function measure(frame,s,detail=false){
  const {sun,spans}=frame
  const slots=detail?[]:null
  const requested=!!(s.week&1<<weekday(frame.n))
  let window=0,available=0,ritualStart=null,buffered=0,safeWindow=false
  let light=0,common=0,conflict=0,free=0,ride=0,work=0,run=0,runStart=0,longest=0,link=0,linkStart=0,overlap=0
  for(const {start,end,bias,there} of spans){
    for(let t=start;t<end;t+=stride){
      const lt=t+bias,ht=t+there
      const clock=lt%day,home=ht%day
      const awake=active(clock,s.wake,s.bed%1440)
      const duty=s.anchor==='home'?ht:lt
      const shift=Math.floor((duty+s.commute-s.start)/day)
      const since=duty-shift*day-s.start
      const busy=(s.days&(1<<weekday(shift)))&&since>=-s.commute&&since<s.length+s.commute
      const travel=!!busy&&(since<0||since>=s.length)
      const open=awake&&!busy,lit=t+stride/2>=sun.rise&&t+stride/2<sun.set
      const talk=open&&active(home,s.contact,s.until)
      const fits=requested&&open&&clock>=s.from&&clock<s.end&&
        (s.need==='free'||(s.need==='talk'?talk:lit))
      if(fits){
        window+=stride
        if(window>available)available=window
        if(window===s.duration&&ritualStart===null)ritualStart=t+stride-window
      }else window=0
      // Sensitivity check only. No extra daylight is assumed around dawn or dusk.
      if(s.need==='light'&&fits&&t>=sun.rise+15&&t+stride<=sun.set-15){
        buffered+=stride
        if(buffered>=s.duration)safeWindow=true
      }else buffered=0
      if(open)free+=stride
      if(busy&&!awake)conflict+=stride
      if(travel)ride+=stride
      else if(busy)work+=stride
      if(talk){
        common+=stride
        link+=stride
        if(link>overlap){linkStart=t+stride-link;overlap=link}
      }else link=0
      if(lit&&open){
        light+=stride
        run+=stride
        if(run>longest){runStart=t+stride-run;longest=run}
      }else run=0
      if(slots)slots.push({t,clock,home,homeDay:Math.floor(ht/day)-frame.n,bias,lit,talk,
        state:travel?'ride':busy?'work':!awake?'sleep':'free',clash:!!busy&&!awake})
    }
  }
  return {n:frame.n,free,light,ride,work,conflict,common,overlap,linkStart,longest,runStart,
    requested,available,ritualStart,safeWindow,slots}
}
export function yearFrames(y,p,home){
  const start=Date.UTC(y,0,1)/86400000
  const len=Date.UTC(y+1,0,1)/86400000-start
  return Array.from({length:len},(_,i)=>dayFrame(start+i,p,home))
}
export function annual(frames,s){
  const total={free:0,light:0,common:0,conflict:0,ride:0,work:0,callDays:0,walkDays:0,clashDays:0,requested:0,kept:0,buffered:0}
  const days=frames.map(f=>{
    const d=measure(f,s)
    for(const k of ['free','light','common','conflict','ride','work'])total[k]+=d[k]
    if(d.overlap>=30)total.callDays++
    if(d.longest>=60)total.walkDays++
    if(d.conflict)total.clashDays++
    if(d.requested)total.requested++
    if(d.ritualStart!==null)total.kept++
    if(d.safeWindow)total.buffered++
    return d
  })
  return {total,days}
}
export function optimize(frames,s,base){
  let best=base,chosen=s.start
  let protectedTotal=base,protectedStart=s.start
  for(const change of [-30,30,-60,60,-90,90,-120,120]){
    const start=s.start+change
    if(start<0||start>=day)continue
    const next=annual(frames,{...s,start}).total
    if(next.callDays<base.callDays||next.conflict>base.conflict||next.clashDays>base.clashDays)continue
    if(next.light>best.light){best=next;chosen=start}
    if(next.kept>protectedTotal.kept||next.kept===protectedTotal.kept&&next.light>protectedTotal.light){
      protectedTotal=next;protectedStart=start
    }
  }
  return {start:chosen,total:best,ritual:{start:protectedStart,total:protectedTotal}}
}
export function exceedance(record,threshold){
  if(!record||!Number.isInteger(threshold)||threshold<18||threshold>42)return null
  return record.bins.slice(threshold-17).reduce((a,b)=>a+b,0)
}
