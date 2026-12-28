// Inverse-project the photographic pose in camera space (metres, +Y down).
// The screen positions are landmarks in detail/start at 1586 × 992.
const F=496/Math.tan(37.5*Math.PI/180)
const bind=(x,y,z)=>[(x-793)*z/F,(y-496)*z/F,z]
const project=([x,y,z])=>[793+x*F/z,496+y*F/z]
const add=(a,b,s=1)=>[a[0]+s*b[0],a[1]+s*b[1],a[2]+s*b[2]]
const sub=(a,b)=>add(a,b,-1)
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const length=a=>Math.hypot(...a)
const unit=a=>{const d=length(a);return a.map(v=>v/d)}
const hips=bind(336,619,3.12),neck=bind(346,548,3.24)
const shoulder=bind(316,560,3.11),elbow=bind(280,547,3.19),wrist=bind(260,514,3.29)
const fingers=bind(251,502,3.31),other=bind(325,511,3.77),farWrist=bind(326,520,3.76)
const cap=bind(180,497,2.88),end=bind(354,512,4.0)
const farShoulder=bind(364,564,3.50),farElbow=bind(341,552,3.65)
// Intersect arm spheres, retaining the resting plane of the elbow.
function armSolver(a,b,c){
  const upper=length(sub(a,b)),lower=length(sub(b,c)),pole=sub(b,a)
  return (shoulder,wrist)=>{
    const axis=sub(wrist,shoulder),d=length(axis),n=unit(axis)
    const u=Math.min(upper,(upper*upper-lower*lower+d*d)/(2*d))
    const v=Math.sqrt(Math.max(0,upper*upper-u*u))
    return add(add(shoulder,n,u),unit(add(pole,n,-dot(n,pole))),v)
  }
}
const nearArm=armSolver(shoulder,elbow,wrist),farArm=armSolver(farShoulder,farElbow,farWrist)
function rig(lift,breath,gaze){
  const pull=[-.11*lift,-lift,.026*lift]
  const tip=add(fingers,pull)
  const W=add(add(wrist,pull),[.13,-.17,0],lift)
  const S=add(shoulder,[-.25*lift,-.47*lift-.002*breath,.019*lift])
  const E=nearArm(S,W)
  const N=add(neck,[-.17*lift,-.33*lift-.003*breath,.01*lift])
  const H=add(N,[.027+gaze*.008,-.099,-.005])
  const R=add(add(farWrist,pull),[.08,-.035,0],lift)
  const T=add(farShoulder,[-.14*lift,-.31*lift-.002*breath,.01*lift])
  const J=farArm(T,R)
  return {tip,W,S,E,N,H,far:add(other,pull),R,T,J,C:add(cap,pull),D:add(end,pull)}
}

// Articulated texture islands attached to this pose. Units on the caller's context
// are source pixels, including when a clipped/projected texture is requested.
export const blindBounds=[167,456,224,174]
const layers=new WeakMap()
const head='M333 528 Q332 519 340 514 L345 512 348 507 Q356 502 364 509 L364 513 Q377 519 369 535 L360 545 362 550 Q345 557 337 552 L329 541 Q324 535 333 528Z'
const shirt='M300 545 Q313 545 332 550 L337 549 Q345 543 360 547 L361 550 Q387 551 375 572 L369 592 Q368 601 370 615 Q372 620 368 620 Q337 623 304 620 Q298 620 300 607 L303 577 299 571Z'
const sleeve='M270 551 Q270 540 283 533 Q291 534 294 540 L310 546 Q320 546 325 550 L324 580 Q313 584 299 574 Q288 570 282 562 Q265 561 270 551Z'
const arm='M254 511 L262 511 Q264 517 274 524 L287 537 Q276 553 273 546 C264 541 260 527 254 511Z'
const hand='M257 515 Q255 513 251 512 L247 505 246 501 241 496 Q241 494 244 495 L247 493 251 494 254 495 Q257 497 259 500 L262 516Z'
const right='M320 518 L321 509 Q319 506 321 505 L325 504 329 506 330 511 330 518 332 521 Q329 523 325 523Z'
const roller='M180 489 L352 506 Q364 512 352 519 L180 505 A8 8 0 0 1 180 489Z'
// Additional occlusion margin where the old silhouette meets the lattice.
const missing='M179 490 L282 500 316 503 348 505 Q372 499 374 530 L367 547 Q382 550 381 567 L370 596 371 619 299 619 299 609 302 578 279 563 Q266 561 268 547 L268 543 Q256 536 253 516 L241 509 180 506 Q164 503 179 490Z'
function canvas(x,y,w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const ctx=c.getContext('2d')
  ctx.translate(-x,-y)
  return [ctx,c]
}
function build(img){
  const layer=(mask,[x,y,w,h],paint)=>{
    const [ctx,c]=canvas(x,y,w,h)
    ctx.clip(new Path2D(mask))
    ctx.drawImage(img,x,y,w,h,x,y,w,h)
    paint?.(ctx)
    return {image:c,x,y}
  }
  // Existing wooden slats continue behind the body. Project the neighbouring
  // grain along each post only into surfaces that become exposed on the lift.
  const pad=layer(missing,blindBounds,ctx=>{
    const [x,y,w,h]=blindBounds
    ctx.fillStyle='#221109'
    ctx.fillRect(x,y,w,h)
    ctx.drawImage(img,172,509,79,21,172,489,79,32)
    ctx.drawImage(img,241,515,8,18,249,488,9,36)
    ctx.drawImage(img,205,512,48,29,256,488,40,59)
    ctx.drawImage(img,205,512,48,29,296,485,41,62)
    ctx.drawImage(img,195,549,73,60,257,547,76,74)
    ctx.drawImage(img,223,516,28,92,333,489,27,118)
    ctx.drawImage(img,358,446,26,56,359,493,29,76)
    ctx.drawImage(img,381,558,15,68,363,557,23,68)
    const shade=ctx.createLinearGradient(235,510,349,535)
    shade.addColorStop(0,'#1b080222')
    shade.addColorStop(1,'#13070077')
    ctx.fillStyle=shade
    ctx.fillRect(x,y,w,h)
  })
  const tube=layer(roller,[171,488,190,33],ctx=>{
    ctx.drawImage(img,211,488,27,23,239,491,27,23)
    ctx.drawImage(img,300,498,17,25,318,500,17,25)
    ctx.drawImage(img,300,498,17,25,341,503,17,25)
  })
  // Tucked cloth continues behind the left cuff and the collar.
  const body=layer(shirt,[298,542,88,84],ctx=>{
    ctx.drawImage(img,319,557,9,20,304,555,9,22)
  })
  return {
    pad,tube,body,
    face:layer(head,[326,501,53,58]),
    cuff:layer(sleeve,[266,531,61,55]),
    lower:layer(arm,[252,509,37,43]),
    near:layer(hand,[239,491,26,27]),
    far:layer(right,[318,502,16,24])
  }
}
const rest=rig(0,0,0)
// A projected bone changes length with foreshortening. Preserve the perceived
// thickness of the sleeve independently of that length.
function draw(ctx,tex,a,b,p,q){
  const [x,y]=project(a),[u,v]=project(b),[X,Y]=project(p),[U,V]=project(q)
  const dx=u-x,dy=v-y,l=Math.hypot(dx,dy),tx=(U-X)/l,ty=(V-Y)/l
  const nx=dx/l,ny=dy/l,s=(a[2]+b[2])/((p[2]+q[2])*Math.hypot(tx,ty))
  ctx.save()
  ctx.translate(X,Y)
  ctx.transform(tx*nx+ty*ny*s,ty*nx-tx*ny*s,tx*ny-ty*nx*s,ty*ny+tx*nx*s,0,0)
  ctx.drawImage(tex.image,tex.x-x,tex.y-y)
  ctx.restore()
}
function cylinder(ctx,tex,C,D,left,right,lift){
  const [x,y]=project(C),[xx,yy]=project(D)
  const angle=Math.atan2(yy-y,xx-x)
  const width=Math.hypot(yy-y,xx-x)
  // Soft occlusion following the cylinder along the grille.
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(angle)
  const shadow=ctx.createLinearGradient(0,4,0,19)
  shadow.addColorStop(0,'#100501cb')
  shadow.addColorStop(1,'#16040000')
  ctx.fillStyle=shadow
  ctx.fillRect(0,5,width,15)
  ctx.restore()
  draw(ctx,tex,cap,end,C,D)
  // A reed passes through the light as the bamboo winds around the cylinder.
  // Project the same angular seam at the near and far ends of the spool.
  const radius=.035,phase=lift/radius
  ctx.save()
  ctx.lineWidth=.85
  for(let i=0;i<5;i++){
    const a=phase+i*1.257,light=Math.cos(a)
    if(light<0)continue
    const h=Math.sin(a)*radius*F
    ctx.strokeStyle='#57220b'
    ctx.globalAlpha=.16*light
    ctx.beginPath()
    ctx.moveTo(x+7,y+h/C[2])
    ctx.lineTo(xx-6,yy+h/D[2])
    ctx.stroke()
  }
  ctx.globalAlpha=1
  for(const anchor of [left,right]){
    const [u,v]=project(anchor)
    const shade=ctx.createRadialGradient(u-4,v+2,1,u-4,v+2,11)
    shade.addColorStop(0,'#2b0d02bd')
    shade.addColorStop(1,'#2b0d0200')
    ctx.fillStyle=shade
    ctx.fillRect(u-15,v-9,22,22)
  }
  ctx.restore()
}
const smooth=x=>x<=0?0:x>=1?1:x*x*x*(10+x*(6*x-15))
function movement(t){
  // He tests the weight, lifts the screen and eases off as it finds its seat.
  // Each adjustment starts where the last one ended. The first is a
  // deliberate lift, then short checks with varying weight and dwell times.
  const k=Math.floor(t/13.8),q=t-k*13.8
  const rest=i=>.003+.013*(1-Math.cos(4.18*i))
  const start=rest(k),finish=rest(k+1),top=.046+.011*Math.cos(k*4.54)
  const hold=top-.010+.004*Math.sin(1.71*k)
  const slack=.005+.017*(1-Math.cos(3.4*k))
  const check=.01+.016*Math.sin(k*2.7+.3)
  const step=(at,span)=>smooth((q-at)/span)
  const delay=.37*Math.sin(k*2.16)
  return start+(top-start)*step(.25,1.26+delay)+(hold-top)*step(1.55+delay,.73)
    +check*(step(2.89+delay,.57)-step(3.49+delay,.62))
    +(slack-hold)*step(5.2+delay*2,1.48)
    +(finish-slack)*step(9.27-3*delay,1.62+delay)
}
export function blind(ctx,img,t){
  let tex=layers.get(img)
  if(!tex){tex=build(img);layers.set(img,tex)}
  const lift=movement(t)
  const breath=Math.sin(1.51*t+.18*Math.sin(t*.61))
  const gaze=.67*Math.sin(.94*t-.65)+.29*Math.sin(2.4*t)+.63*movement(t+.32)/.06
  const {C,D,tip,W,S,E,N,H,far,R,J}=rig(lift,breath,gaze)
  ctx.save()
  ctx.drawImage(tex.pad.image,tex.pad.x,tex.pad.y)
  cylinder(ctx,tex.tube,C,D,tip,far,lift)
  const [rx,ry]=project(R)
  const [jx,jy]=project(J)
  // The farther arm passes under the chin before meeting the far sleeve.
  const light=ctx.createLinearGradient(rx-4,ry+3,rx+4,ry-3)
  light.addColorStop(0,'#7c3d25')
  light.addColorStop(.64,'#bd7956')
  light.addColorStop(.9,'#edb68d')
  light.addColorStop(1,'#ffecdb')
  ctx.save()
  ctx.strokeStyle=light
  ctx.lineWidth=9.1
  ctx.beginPath()
  ctx.moveTo(rx,ry)
  ctx.quadraticCurveTo(rx+4,ry+6,jx,jy)
  ctx.stroke()
  ctx.restore()
  draw(ctx,tex.far,other,farWrist,far,R)
  draw(ctx,tex.face,neck,rest.H,N,H)
  draw(ctx,tex.body,hips,neck,hips,N)
  draw(ctx,tex.lower,elbow,wrist,E,W)
  draw(ctx,tex.cuff,shoulder,elbow,S,E)
  draw(ctx,tex.near,fingers,wrist,tip,W)
  ctx.restore()
}
