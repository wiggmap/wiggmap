// The simulation is independent of the camera. Forward is north (+s), x
// points east. Distances are analytic integrals of the individual velocities.
// Looking away, overtaking and resuming cannot add or suppress a whole stride.
import {coat} from './kyoto-coat.js'
import {pack} from './kyoto-pack.js'
import {cycle} from './kyoto-cycle.js'
import {rider,fingers} from './kyoto-rider.js'
import {friend} from './kyoto-friends.js'
const {min,max,sin,cos,abs,hypot,atan2,PI}=Math
const clip=x=>max(0,min(1,x))
const F=646.4

export function pedestrians(origin,t){
  const u=max(0,t-.32)
  const d=.94*u+.074*(1-cos(.92*u))+.016*(1-cos(2.17*u))
  const a=1.04*t+.036*(1-cos(1.35*t))
  const x=.81+.06*sin(d*.65)+.17*clip(d/6)
  const left=-1.52+.063*sin(a*.6)
  const lead=.19+.11*sin(t*1.3)
  return [
    {kind:'walker',x,s:origin+3.45+d,d,speed:u?.94+.068*sin(.92*u)+.035*sin(2.17*u):0},
    {kind:'pack',x:left,s:origin+7.7+a,d:a},
    {kind:'coat',x:left+.72,s:origin+7.7+a+lead,d:a+lead+.21}
  ]
}
export function relative(actor,station,shift,lateral=0){
  const x=actor.x-lateral-(shift?sin(shift.h)*shift.d:0)
  const ds=actor.s-station-(shift?cos(shift.h)*shift.d:0)
  return {x,ds,depth:hypot(x,ds),angle:atan2(-x,-ds),yaw:atan2(x,ds)}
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
export function costume(kind,small){
  const bike=kind==='walker'
  const scale=small?208:304
  const w=Math.round(scale*(bike?3.04:1.55)),h=Math.round(3.36*scale)
  const ground=Math.round(1.94*scale)
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
  canvas.width=Math.ceil(w/3);canvas.height=Math.ceil(1.35*scale/7)
  const box=[0,0,w,h]
  function paint(ctx,atlas,t,actor,view){
    const {d}=actor,{angle,depth}=view
    const rear=!bike&&abs(angle)>2.24
    ctx.save()
    ctx.translate(.5*w,ground);ctx.scale(scale,scale)
    if(rear){
      ctx.save()
      ctx.translate(0,-1.56)
      ctx.scale(depth/F,depth/F)
      const back=kind==='coat'?coat:pack
      back(ctx,atlas.original,t,d,depth,0,0,0,angle)
      ctx.restore()
    }else if(bike){
      const grip=cycle(ctx,t,d,depth,angle,angle<=0)
      rider(ctx,atlas.rider,t,d,depth,angle,grip,pool)
      if(angle>0){
        cycle(ctx,t,d,depth,angle)
        fingers(ctx,atlas.rider,t,d,depth,angle,grip)
      }
    }else friend(ctx,atlas.friends,kind,t,d,depth,angle,pool)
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
    ...ray(-.5*box[2]/scale,ground/scale-1.56,view.depth)]
}
