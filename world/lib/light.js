import {palettes} from './palettes.js'
// The light over a place right now, from the sun's position there.
import {sunlight,elevation} from './rhythm.js'
export function lightAt(p,now=Date.now()){
  const minute=now/60000,sun=sunlight(Math.floor(now/86400000),p)
  const high=elevation(sun,minute),rising=elevation(sun,minute+4)>high
  return high>12?'day':high<-7?'night':rising?'dawn':'dusk'
}
// Every place brings its own colours, read from its cover picture.
export function dress(p){
  const root=document.documentElement,own=palettes[p?.id]
  root.toggleAttribute('data-place',!!own)
  if(own)['--h','--c','--h2'].forEach((k,i)=>root.style.setProperty(k,own[i]))
  if(p?.lat!=null)root.dataset.sky=lightAt(p);else delete root.dataset.sky
}
