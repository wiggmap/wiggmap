// The camera marks belong to the illustrated sets. They are never GPS points.
export const sets={
  kyoto:{
    name:'Higashiyama',time:0,back:'kyoto',
    // x, z, heading, pitch, visible anchor, type
    views:[
      [0,1,.038,.115, [0,2,1],'start'],
      [4.95,9.23,1.89,-.155,[3.32,1.48,8],'home'],
      [0,14,-.38,.16,[-2.9,1.42,16],'transit'],
      [0,26,0,.32,[1.22,2.38,29],'culture']
    ]
  },
  'rio-de-janeiro':{
    name:'Ipanema',time:2,back:'rio',
    views:[
      [0,6,-.38,.083,[0,2,6],'start'],
      [-6.6,13,-1.23,.035,[-5,1.32,13],'culture'],
      [.33,18,.86,.18,[2.52,1.7,20],'home'],
      [0,31,-.23,.05,[2,1.63,33],'transit']
    ]
  }
}
export const walkable=Object.keys(sets)
export const hasStreet=id=>Object.hasOwn(sets,id)
export function cameraAt(set,k){
  const [x,z,yaw,pitch]=set.views[k]
  return {x,z,yaw,pitch,y:1.59}
}
export const still=(id,stop,hour)=>'media/doors/'+id+'-'+stop+'-'+hour+'.webp'

// Coordinates in the artwork only, unrelated to device location. Keep a
// regular stop and light in the URL for the non-WebGL viewer.
export function shotLink(base,lang,id,stand,light,position){
  const url=new URL(base)
  url.search=new URLSearchParams({lang,view:'place',id,scene:'street',stand,light})
  url.hash=''
  if(position){
    const {x,z,yaw,pitch}=position
    const angle=Math.atan2(Math.sin(yaw),Math.cos(yaw))
    url.hash='shot='+[x,z,angle,pitch].map(v=>v.toFixed(4)).join(',')
  }
  return url.href
}
export function restoreShot(hash,allowed){
  if(!/^#shot=-?\d{1,2}\.\d{4}(,-?\d{1,2}\.\d{4}){3}$/.test(hash))return null
  const [x,z,yaw,pitch]=hash.slice(6).split(',').map(Number)
  if(!allowed(x,z)||Math.abs(yaw)>3.1416||pitch< -1.17||pitch>1.24)return null
  return {x,z,yaw,pitch,y:1.59}
}
