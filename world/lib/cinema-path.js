// All poses are in the same local metre grid as the renderer. A doorway
// connects convex walkable strips. Routes must visit the opening before
// changing streets, even if a visitor interrupts a previous approach.
const half=Math.PI/2
const dist=(a,b)=>Math.hypot(a.x-b.x,a.s-b.s)
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>x*x*(3-2*x)
export function shopEye(set){
  if(!set.store)return null
  const [x,s,heading]=set.rooms[0].target
  return {x,s,heading,pitch:-.054}
}
export function pathTo(set,start,i,inside=false,exit=false){
  const doorway=set.store,street=set.route[i]
  const points=[]
  const lead=(point,passage=false)=>{
    const from=points.at(-1)?.to||start
    const to={pitch:-.02,...point}
    const length=dist(from,to),yaw=turn(from.heading,to.heading)
    if(length<.0001&&Math.abs(yaw)<.001&&Math.abs(from.pitch-to.pitch)<.001)return
    const crossing=passage&&length>.02
    // Cross the threshold at walking speed, only accelerate for long blocks.
    const duration=Math.max(.31,Math.abs(yaw)*.25,crossing?length*.475:Math.min(7,.47+length*.183))
    const pivot=passage&&Math.abs(yaw)>.42&&length>.1?Math.abs(yaw)*.235:0
    points.push({from,to,yaw,duration,pivot,elapsed:0})
  }
  if(doorway){
    const outside={x:0,s:doorway.s,heading:half}
    const inLane=start.x<set.bounds.x[0]
    if(inLane&&!inside){
      // The room widens behind the vestibule. From its two flanks, turn
      // into the opening before walking through the narrower passage.
      const [ , ,low,high]=set.rooms[0].bounds[0]
      if(start.s<low||start.s>high)lead({x:start.x,s:doorway.s,heading:half},true)
      lead(outside,true)
    }
    if(exit){
      if(!inLane)lead(outside,true)
      // Start looking down the street as we clear the shopfront. Facing
      // straight across the alley would strand the visitor against a wall.
      const last=points.at(-1)
      if(last&&last.duration>=1.15){
        last.out=half
        last.to.heading=0
      }else lead({...outside,heading:0})
      return points
    }
    if(inside){
      if(!inLane&&Math.abs(start.s-doorway.s)>.25)lead({...outside,heading:-half})
      lead(shopEye(set),true)
      return points
    }
  }
  lead(street)
  return points
}

export function advance(pose,points,seconds,reduced){
  let leg=points[0]
  if(!leg)return false
  if(reduced){
    Object.assign(pose,points.at(-1).to)
    points.length=0
    return false
  }
  leg.elapsed+=Math.min(.085,seconds)
  const {from,to,pivot,duration,elapsed,yaw}=leg
  const blend=smooth(clamp((elapsed-pivot)/duration))
  const pan=smooth(clamp(elapsed/(pivot||duration)))
  pose.x=from.x+(to.x-from.x)*blend
  pose.s=from.s+(to.s-from.s)*blend
  const align=leg.out?smooth(clamp((elapsed-pivot-duration*.62)/(.38*duration))):0
  pose.heading=from.heading+yaw*pan-(leg.out||0)*align
  pose.pitch=from.pitch+(to.pitch-from.pitch)*pan
  if(elapsed>=duration+pivot)points.shift()
  return !!points.length
}

// Anchor a sign to the doorway using the same view as the GLSL camera.
// Return a direction at the edge when the sign is behind the visitor.
export function direction(pose,store,w,h,slope=0){
  const dx=store.x-pose.x,ds=store.s-pose.s
  const c=Math.cos(pose.heading),t=Math.sin(pose.heading)
  const vertical=.61+ds*slope
  const depth=dx*t+ds*c,right=dx*c-ds*t
  const u=Math.sin(pose.pitch),v=Math.cos(pose.pitch)
  const z=depth*v+vertical*u,offset=vertical*v-depth*u
  const k=.5*h/Math.tan(pose.fov*Math.PI/360)
  const side=Math.atan2(right,depth)
  return {x:z>.35?w*.5+k*right/z:(side<0?-1:w+1),y:z>.35?h*.5-k*offset/z:h*.47,
    side,distance:Math.hypot(dx,ds)}
}
