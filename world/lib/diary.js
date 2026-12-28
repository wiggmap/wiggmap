import {db,store} from './catalog.js'
import {safeDate,defaults,rituals} from './rhythm.js'

export const rhythm={...defaults}
export const memory={home:'paris',city:'kyoto',date:null,at:null}
const ranges={from:[0,1425,15],end:[15,1440,15],duration:[15,180,15],week:[1,127,1],
 wake:[240,660,15],bed:[1200,1560,15],start:[0,1425,15],length:[60,720,30],days:[0,127,1],
 commute:[0,150,5],homeRide:[0,150,5],contact:[0,1425,15],until:[15,1440,15],threshold:[18,42,1]}
export function checkRhythm(s){
  if(!s||!['local','home'].includes(s.anchor)||s.contact>=s.until)return false
  if(!['light','talk','free'].includes(s.need)||!(Object.hasOwn(rituals,s.ritual)||s.ritual==='custom')||s.end-s.from<s.duration)return false
  return Object.entries(ranges).every(([k,[a,b,step]])=>Number.isInteger(s[k])&&s[k]>=a&&s[k]<=b&&s[k]%step===0)
}
export function journalDays(){
  const raw=store.read('diary',[])
  if(!Array.isArray(raw))return []
  return raw.slice(0,6).filter(d=>d&&typeof d.city==='string'&&typeof d.home==='string'&&db[d.city]?.zone&&
    db[d.home]?.zone&&d.city!==d.home&&safeDate(d.date)&&Number.isInteger(d.at)&&d.at>=0&&d.at<=299&&checkRhythm(d.s))
}
export function saveDay(entry){
  const old=journalDays().filter(d=>d.city!==entry.city||d.date!==entry.date)
  if(old.length===6)return 'full'
  return store.write('diary',[entry,...old])?'ok':'fail'
}
export function restoreDay(d){
  for(const key of Object.keys(defaults))rhythm[key]=d.s[key]
  for(const key of ['city','home','date','at'])memory[key]=d[key]
}
export function forget(i){
  return store.write('diary',journalDays().filter((_,j)=>i!==j))
}
