import {tracks} from './reality-index.js'
export {tracks}

// A city can have multiple *disconnected* networks. A change of neighbourhood
// always uses a new document and an explicit choice, never a direction arrow.
export const realCities=Object.fromEntries(Object.entries(tracks).filter(([id,r])=>id===r.city))
export const isReal=id=>Object.hasOwn(realCities,id)
export const selectTrack=(city,track)=>Object.hasOwn(tracks,track)&&tracks[track].city===city?track:city
export function realityURL(city,lang,track=city){
  const q=new URLSearchParams({city,lang})
  if(track!==city&&selectTrack(city,track)===track)q.set('walk',track)
  return './reality.html?'+q
}
export function realityFlight(city,lang,walk=city){
  const q=new URLSearchParams({view:'globe',id:city,lang,pose:'reality'})
  if(walk!==city&&selectTrack(city,walk)===walk)q.set('walk',walk)
  return './?'+q
}
