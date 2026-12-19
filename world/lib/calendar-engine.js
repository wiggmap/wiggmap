import {annual,yearFrames,optimize} from './rhythm.js'
const frames=new Map()
function load(year,p,home){
  const key=[year,p.zone,p.lat,p.lon,home.zone].join('/')
  if(!frames.has(key)){
    if(frames.size>5)frames.delete(frames.keys().next().value)
    frames.set(key,yearFrames(year,p,home))
  }
  return frames.get(key)
}
export function analyse({year,p,home,s}){
  const here=load(year,p,home)
  const away=annual(here,s)
  const base=annual(load(year,home,home),{...s,commute:s.homeRide})
  const better=s.days?optimize(here,s,away.total):null
  return {away,base,better}
}
export function compareDays({year,p,home,s}){
  return annual(load(year,p,home),s).total
}
