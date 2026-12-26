// The light over a place right now, from the sun's position there.
import {sunlight,elevation} from './rhythm.js'
export function lightAt(p,now=Date.now()){
  const minute=now/60000,sun=sunlight(Math.floor(now/86400000),p)
  const high=elevation(sun,minute),rising=elevation(sun,minute+4)>high
  return high>12?'day':high<-7?'night':rising?'dawn':'dusk'
}
// Without a place, the page follows the visitor's own part of the world.
export function dress(p){
  const lon=-new Date().getTimezoneOffset()/4
  document.documentElement.dataset.sky=lightAt(p?.lat==null?{lat:45,lon}:p)
}
