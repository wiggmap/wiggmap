// Camera plane in metres. +s is forward at bearing zero, +x is right.
const clip=(v,[lo,hi])=>Math.max(lo,Math.min(hi,v))

// Intersect the walkable union with the line of motion. Only the connected
// interval containing the current eye is reachable, including across a sill.
function slide(start,end,at,axis,zones){
  let lo=start,hi=start
  for(let n=0;n<zones.length;n++){
    const l=lo,h=hi
    for(const z of zones){
      if(at<z[2-axis]||at>z[3-axis]||z[axis]>hi||z[axis+1]<lo)continue
      lo=Math.min(lo,z[axis])
      hi=Math.max(hi,z[axis+1])
    }
    if(lo===l&&hi===h)break
  }
  return clip(end,[lo,hi])
}
export function corridors(bounds,rooms=[]){
  const zones=[[...bounds.x,...bounds.s],...rooms.flatMap(room=>room.bounds)]
  return {...bounds,zones}
}
export function floorRise(x,s,rooms=[]){
  for(const room of rooms){
    if(!room.bounds.some(([a,b,c,d])=>x>=a&&x<=b&&s>=c&&s<=d))continue
    const u=clip(.5+(x-room.threshold)*Math.sign(room.threshold)*1.8,[0,1])
    return room.height*u*u*(3-2*u)
  }
  return 0
}
export function stride(pose,side,forward,meters,bounds,crowd=[]){
  const c=Math.cos(pose.heading),t=Math.sin(pose.heading)
  const k=meters/Math.max(1,Math.hypot(side,forward))
  let x=pose.x+k*(side*c+forward*t)
  let s=pose.s+k*(forward*c-side*t)
  // Slide past shoulders, keeping the lane between the two parties open.
  function avoid(u,v,r){
    const dx=x-u,ds=s-v,d=Math.hypot(dx,ds)
    if(d>=r)return
    const a=dx||pose.x-u||.01
    const b=ds||pose.s-v
    const scale=r/Math.hypot(a,b)
    x=u+a*scale
    s=v+b*scale
  }
  for(let pass=0;pass<2;pass++)for(const a of crowd){
    if(a.kind==='walker'){
      const u=Math.cos(a.heading),v=Math.sin(a.heading)
      for(const z of [-.61,0,.49])avoid(a.x+.66*u+z*v,a.s-.66*v+z*u,.43)
    }
    avoid(a.x,a.s,.59)
  }
  if(!bounds.zones)return {x:clip(x,bounds.x),s:clip(s,bounds.s)}
  const lateral=slide(pose.x,x,pose.s,0,bounds.zones)
  return {x:lateral,s:slide(pose.s,s,lateral,2,bounds.zones)}
}

// Relative displacement from the centre of a stationary thumb pad. Independent
// pointer capture allows looking with another finger, without a pinch gesture.
export function joystick(el,signal,wake){
  let origin
  const pad={x:0,y:0,reset(){
    origin=null
    pad.x=pad.y=0
    el.style.removeProperty('--dx')
    el.style.removeProperty('--dy')
    el.classList.remove('steering')
  }}
  function update(e){
    if(e.pointerId!==origin?.id)return
    const x=e.clientX-origin.x,y=origin.y-e.clientY
    const k=1/Math.max(origin.r,Math.hypot(x,y))
    pad.x=x*k;pad.y=y*k
    if(Math.hypot(pad.x,pad.y)<.085)pad.x=pad.y=0
    el.style.setProperty('--dx',pad.x*origin.r+'px')
    el.style.setProperty('--dy',-pad.y*origin.r+'px')
    wake()
  }
  el.addEventListener('pointerdown',e=>{
    if(e.button||origin)return
    const {left,top,width,height}=el.getBoundingClientRect()
    origin={x:left+width/2,y:top+height/2,r:width*.34,id:e.pointerId}
    el.classList.add('steering')
    el.setPointerCapture(e.pointerId)
    update(e)
  },{signal})
  el.addEventListener('pointermove',update,{signal})
  for(const type of ['pointerup','lostpointercapture','pointercancel'])
    el.addEventListener(type,e=>{if(origin?.id===e.pointerId)pad.reset()},{signal})
  window.addEventListener('blur',pad.reset,{signal})
  signal.addEventListener('abort',pad.reset,{once:true})
  return pad
}
