// The simulation is independent of gaze. Forward is north (+s), x points
// east. Distances are analytic integrals of the individual velocities.
// Looking away, overtaking and resuming cannot add or suppress a whole stride.
import {cycle} from './kyoto-cycle.js'
import {rider,fingers} from './kyoto-rider.js'
import {friend} from './kyoto-friends.js'
const {min,max,abs,sin,cos,hypot,atan2,PI}=Math
const clip=x=>max(0,min(1,x))
const wrap=x=>atan2(sin(x),cos(x))

export function pedestrians(origin,t){
  const u=max(0,t-.32)
  const d=.94*u+.074*(1-cos(.92*u))+.016*(1-cos(2.17*u))
  const a=1.04*t+.036*(1-cos(1.35*t))
  // Headings are tangents of the very same analytic world paths. A
  // visitor may pass on either side without the walkers sliding away.
  const k=clip(d/6),x=.81+.06*sin(d*.65)+.17*k*k*(3-2*k)
  const left=-1.52+.063*sin(a*.6)+.072*sin(a*.36)
  const lead=.19+.11*sin(t*1.3)
  const speed=1.04+.0486*sin(1.35*t)
  const tangent=.0378*cos(a*.6)+.02592*cos(a*.36)
  const width=.735+.033*sin(.8*a)
  return [
    {kind:'walker',x,s:origin+3.45+d,d,heading:Math.atan(.039*cos(d*.65)+.17*k*(1-k)),
      speed:u?.94+.06808*sin(.92*u)+.03472*sin(2.17*u):0},
    {kind:'pack',x:left,s:origin+7.7+a,d:a,heading:Math.atan(tangent)},
    {kind:'coat',x:left+width,s:origin+7.7+a+lead,d:a+lead+.21,
      heading:atan2((tangent+.0264*cos(.8*a))*speed,speed+.143*cos(t*1.3))}
  ]
}
// A stationary visitor can be in the lane. Plan a single passing curve in
// ground coordinates, then finish it even if the viewer looks away. Keep
// the group's spacing and the wrist's attachment to the bicycle.
export function passing(crowd,paths,eye){
  for(const [index,n] of [1,2].entries()){
    const a=crowd[index]
    const x=n===1?a.x:(a.x+crowd[2].x)/2
    let path=paths[index]
    if(!path&&eye){
      const gap=eye.s-a.s,dx=eye.x-x
      const left=n===1?-.61:-1.02,right=n===1?1.27:1.04
      if(gap>1.17&&gap<3.27&&dx>left&&dx<right){
        const toLeft=dx-right-.09,toRight=dx-left+.09
        const canRight=x+toRight<(n===1?1.42:1.59)
        const move=canRight&&(abs(toRight)<abs(toLeft)||x+toLeft< -1.75)?toRight:toLeft
        path=paths[index]={begin:a.s,end:eye.s,move}
      }
    }
    if(!path)continue
    const {begin,end,move}=path
    const leave=a.s>end+.57
    const r=leave?-3.2:end-begin
    const v=clip(leave?1+(a.s-end-.57)/r:(a.s-begin)/r)
    const offset=move*v*v*(3-2*v),slope=6*move*v*(1-v)/r
    for(let i=index;i<index+n;i++){
      const actor=crowd[i]
      actor.x+=offset
      actor.heading=Math.atan(Math.tan(actor.heading)+slope)
    }
  }
  return crowd
}
export function relative(actor,station,shift,lateral=0){
  const x=actor.x-lateral-(shift?sin(shift.h)*shift.d:0)
  const ds=actor.s-station-(shift?cos(shift.h)*shift.d:0)
  return {x,ds,depth:hypot(x,ds),angle:wrap(atan2(-x,-ds)-(actor.heading??0)),yaw:atan2(x,ds)}
}
export function startOfWalk(station,heading){
  // If arriving partway or replaying at the gate, allow space in the
  // composition. Once chosen the origin stays in place for the whole walk.
  return max(0,min(26,station-(cos(heading)<-.4?15.5:0)))
}
function pool(ctx,x,y,radius,h,alpha){
  ctx.save()
  ctx.translate(x,y);ctx.scale(radius,h)
  const g=ctx.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,'rgba(24,16,19,'+alpha+')')
  g.addColorStop(1,'rgba(24,16,19,0)')
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2)
  ctx.restore()
}

// Render in a tangent plane normal to the eye-to-hip vector. The body rigs
// project the depth of each joint relative to this plane, so that a turn
// in place never rotates the person. The horizon is 1.56 m above the road.
export function costume(kind,small,scale=small?208:304){
  const bike=kind==='walker'
  const w=Math.round(scale*(bike?3.04:1.55)),h=Math.round(3.36*scale)
  const ground=Math.round(1.94*scale)
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
  canvas.width=Math.ceil(w/3);canvas.height=Math.ceil(1.35*scale/7)
  const box=[0,0,w,h]
  function paint(ctx,atlas,t,actor,view){
    const {d}=actor,{angle,depth}=view
    ctx.save()
    ctx.translate(.5*w,ground);ctx.scale(scale,scale)
    if(bike){
      const grip=cycle(ctx,t,d,depth,angle,angle<=0)
      rider(ctx,atlas.rider,t,d,depth,angle,grip,pool)
      if(angle>0){
        cycle(ctx,t,d,depth,angle)
        fingers(ctx,atlas.rider,t,d,depth,angle,grip)
      }
    }else friend(ctx,atlas.friends,kind,t,d,depth,angle,pool,atlas.original)
    // Walls and leaves shade the northbound path. This light field lives
    // on the street, not in screen coordinates. Keep the faces readable.
    const shade=clip(.43+.28*cos(actor.s*1.14+actor.x)+.26*sin(actor.s*.56))
    ctx.globalCompositeOperation='source-atop'
    const wash=ctx.createLinearGradient(0,-1.85,0,0)
    wash.addColorStop(0,'rgba(255,195,112,'+(.085*(1-shade))+')')
    wash.addColorStop(.4,'rgba(58,38,53,'+(.105*shade)+')')
    wash.addColorStop(1,'rgba(58,31,20,.14)')
    ctx.fillStyle=wash
    ctx.fillRect(-1.6,-2,3.2,2.4)
    ctx.globalCompositeOperation='destination-over'
    // Low-pass the inverted silhouette more strongly along the stone joints.
    g.clearRect(0,0,canvas.width,canvas.height)
    g.drawImage(ctx.canvas,0,ground-scale*1.35,w,scale*1.35,0,0,canvas.width,canvas.height)
    ctx.save()
    ctx.scale(1,-1)
    for(let i=0;i<canvas.height;i++){
      const v=i/canvas.height
      ctx.globalAlpha=.31*v*v*(.9+.1*sin(i*3.86))
      ctx.drawImage(canvas,0,i,canvas.width,1,-.5*w/scale,-1.35+v*1.35,w/scale,1.35/canvas.height+.001)
    }
    ctx.restore()
    const size=min(1,1.56/depth)
    pool(ctx,0,0,.32,.018+size*.23,.67)
    pool(ctx,-.035,.13*size,.44,.03+size*.5,.34)
    if(bike){
      for(const z of [-.625,.435]){
        const k=depth/max(.35,depth-z*cos(angle)-.66*sin(angle))
        pool(ctx,k*(-.66*cos(angle)+z*sin(angle)),1.56*(k-1),.115*k,.035*k,.77)
      }
    }
    ctx.restore()
  }
  return {box,scale,ground,paint}
}

// Project a local image to the tilted camera. Output is a column-major CSS
// matrix, shared by the GPU compositor and the inverse software sampler.
export function tangentMatrix(w,h,pose,view,figure){
  const {scale,ground,box}=figure
  const focus=.5*h/Math.tan(pose.fov*PI/360)
  const c=cos(view.yaw-pose.heading),s=sin(view.yaw-pose.heading)
  const cp=cos(pose.pitch),sp=sin(pose.pitch)
  function ray(x,y,z){
    const right=c*x+s*z,along=c*z-s*x
    const depth=cp*along+sp*y
    return [w*.5*depth+focus*right,h*.5*depth-focus*(cp*y-sp*along),0,depth]
  }
  return [...ray(1/scale,0,0),...ray(0,-1/scale,0),0,0,1,0,
    ...ray(-.5*box[2]/scale,ground/scale-(pose.y??1.56),view.depth)]
}
