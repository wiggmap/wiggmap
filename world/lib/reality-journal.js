import {store,t,lang,esc,icon} from './catalog.js'
import {tracks,realityURL} from './reality-cities.js'

const key='reality-frames'
export function frames(){
  const data=store.read(key,[])
  return Array.isArray(data)?data.filter(v=>v&&Object.hasOwn(tracks,v.track)&&
    Number.isInteger(v.at)&&v.at>=0&&v.at<tracks[v.track].count&&
    [v.yaw,v.pitch,v.fov].every(Number.isFinite)):[]
}
export const hasFrame=(track,at)=>frames().some(v=>v.track===track&&v.at===at)
export function toggleFrame(track,at,pose){
  const old=frames(),items=old.filter(v=>v.track!==track||v.at!==at)
  if(items.length===old.length){
    const {yaw,pitch,fov}=pose
    items.unshift({track,at,yaw,pitch,fov})
  }
  return store.write(key,items)
}
export function frameURL({track,at,yaw,pitch,fov}){
  return realityURL(tracks[track].city,lang,track)+'&'+new URLSearchParams({at,yaw:yaw.toFixed(2),pitch:pitch.toFixed(2),fov:fov.toFixed(1)})
}
export function photoJournal(){
  const list=frames()
  if(!list.length)return ''
  return '<div class="stack"><h3>Reality · '+t('Mes points de vue','My viewpoints','Mis vistas')+'</h3><div class="wrap">'+
    list.map(v=>{
      const track=tracks[v.track]
      return '<a class="pill" href="'+esc(frameURL(v))+'">'+icon('bookmark-check',17)+esc(track[lang]+' · '+track.area+' · '+(v.at+1))+'</a>'
    }).join('')+'</div></div>'
}
