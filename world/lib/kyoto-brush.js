// A small articulated set for the potter's portrait. All measurements are
// local to the fictional 75° plate. The hand, brush and head are textured
// surfaces in camera space. The brush tip leads the pose on the bowl.
export const brushBounds=[777,230,260,350]
const [x0,y0,W,H]=brushBounds, N=W*H
const {sin,cos,sqrt,max,min}=Math
const unit=x=>max(0,min(1,x))
const ease=x=>{x=unit(x);return x*x*(3-2*x)}
const sq=x=>x*x
const rigCache=new WeakMap()

// Occlusion boundaries, including the spaces in the glasses. The back of
// the neck and the sleeve attach to the otherwise stationary garment.
const head=`M821 330 C844 282 873 252 918 248 C967 247 1001 302 1002 354
  L1024 375 L971 455 L954 446 Q933 476 909 450 L904 450 L889 429
  Q880 436 878 422 L876 417 Q872 420 866 417 L843 410 Q840 407 842 403
  L850 387 L845 382 Q846 376 843 369 Q841 367 839 352
  Q809 348 822 329 Z M845 402 L859 400 L855 393 L851 389 Z`
const hand=`M837 488 L859 501 Q866 506 871 524 L889 499 L907 518 L908 550
  L881 555 L879 569 L848 561 L821 555 Q804 544 806 532 Q798 524 806 515
  Q801 504 814 497 Q815 483 832 485 L828 445 Q829 431 834 432
  Q830 440 836 458 Z`
const tip='M834 535 L839 535 L843 569 L838 569 Z'
const rim=x=>551.75+.001195*sq(x-789)
const shaft=(u,v)=>unit(2.45-Math.abs(u-(837.1+.099*(v-540))))

function matte(ctx,d,pad=0){
  ctx.clearRect(0,0,W,H)
  ctx.setTransform(1,0,0,1,-x0,-y0)
  const path=new Path2D(d)
  ctx.fill(path,'evenodd')
  if(pad){
    ctx.lineJoin='round'
    ctx.lineWidth=pad
    ctx.stroke(path)
  }
  ctx.resetTransform()
  return ctx.getImageData(0,0,W,H).data
}

// Build the narrow strip of background hidden by the silhouette. Use
// surrounding wood, clothing and the white vessel, avoiding skin colours.
function backing(base,src,mask,face){
  const edge=new Uint8Array(N)
  for(let i=0;i<N;i++)if(mask[4*i+3]){
    for(let n=-2;n<=2;n++)edge.fill(1,i+n*W-2,i+n*W+3)
  }
  for(let i=0;i<N;i++){
    if(!mask[4*i+3])continue
    let best=i
    for(let r=1;r<16;r++){
      if(!edge[i+r]){best=i+r;break}
      if(!edge[i-r]){best=i-r;break}
      if(!edge[i+r*W]){best=i+r*W;break}
      if(!edge[i-r*W]){best=i-r*W;break}
    }
    const x=i%W+x0,y=Math.floor(i/W)+y0
    if(face){
      // The window uprights must remain straight when the artist nods.
      if(x+.63*(y-375)>1008)best=i
      else if(y>=438&&x>913)best=i+11*W
      else if(x>956&&y<342)while(mask[4*best+3])best++
      else if(x<848&&y>=322&&y<372)best=i+(815-x)
      else if(x<855&&y>=372&&y<389)best=i+(841-x)
      else if(x<879&&y>=389&&y<420)best=i+(424-y)*W
      else if(x<902&&y>=420&&y<435)best=i+(437-y)*W
    }else{
      if(x<870&&y>428&&y<483)best=i-(x-824)
      if(x<870&&y>=483&&y<488)best=i-(x-817)
      if(x<842&&y>=488&&y<553)best=i-(x-(y>=550?807:798))
      if(x>=842&&x<=870&&y>=487&&y<524)best=i+(872-x)
      if(x>=842&&x<=864&&y>=487&&y<494)best=i+(851-x)
      if(x>=842&&x<=870&&y>=524)best=i+(878-x)
      if(x>870)best=i
      if(y>=rim(x)-.5)best=x<845&&x>833?(y<558?i-10+2*W:i+846-x):i
      if(y>=570)best=i
    }
    for(let k=0;k<3;k++)base[i*4+k]=src[best*4+k]
    base[i*4+3]=mask[i*4+3]
  }
}

const focal=496/Math.tan(37.5*Math.PI/180),cx=793,cy=496
function point(x,y,z){return [(x-cx)*z/focal,(y-cy)*z/focal,z]}
function surface(src,mask,face){
  const [x,y,cols,rows,step]=face?[810,242,38,38,6]:[792,424,32,38,4]
  const chart=new Uint8ClampedArray(src)
  for(let i=0;i<N;i++){
    chart[i*4+3]=mask[i*4+3]
    if(face)continue
    const u=i%W+x0,v=y0+Math.floor(i/W),lip=Math.floor(rim(u))
    if(u<812||u>890||v<lip-1||v>lip+10)continue
    // Round the underside of the palm where it emerges from behind the
    // bowl on the upstroke. Keep the handle in front of this layer.
    if(shaft(u,v)<.2){
      const depth=v-lip+1,shade=1-.48*ease(depth/9)
      const sample=4*(i-(depth+2+(depth>>1))*W)
      for(let k=0;k<3;k++)chart[4*i+k]=shade*chart[sample+k]
      chart[4*i+3]=chart[sample+3]*unit(554+.43*(u-820)-v)
    }
  }
  const vertices=[],faces=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=x+i*step,v=y+j*step,index=vertices.length
    // Rounded cranial volume, nose, knuckles and the straight lacquered handle.
    let z,weight
    if(face){
      const h=1-sq((u-914)/106)-sq((v-349)/121)
      z=745-71*sqrt(max(.025,h))-16*Math.exp(-sq((u-885)/20)-sq((v-419)/34))
      weight=ease((1012-u-.63*(v-375))/43)
    }else{
      const wood=708+(568-v)*.085
      const skin=721-25*sqrt(max(0,1-sq((u-835)/39)-sq((v-526)/36)))
      z=wood+(skin-wood)*ease((v-480)/10)*ease((549-v)/14)
      weight=1-ease((u-867)/34)
    }
    const [X,Y,Z]=point(u,v,z)
    vertices.push({u:u-x0,v:v-y0,X,Y,Z,x:0,y:0,weight})
    if(!i||!j)continue
    const a=vertices[index-cols-2],b=vertices[index-cols-1],c=vertices[index-1],d=vertices[index]
    let visible=false
    for(let l=0;l<=step&&!visible;l++)for(let k=0;k<=step;k++){
      if(chart[4*((a.v+l)*W+a.u+k)+3]){visible=true;break}
    }
    if(visible)faces.push([a,b,c],[b,d,c])
  }
  return {vertices,faces,chart}
}

// Roll, pitch and yaw about the atlanto-occipital joint or the brush tip.
// Skin weights taper the motion towards the fixed collar and forearm.
function pose(mesh,pivot,to,roll,pitch,yaw){
  const s=sin(roll),c=cos(roll),a=sin(pitch),b=cos(pitch),k=sin(yaw),l=cos(yaw)
  for(const p of mesh.vertices){
    const x=p.X-pivot[0],y=p.Y-pivot[1],z=p.Z-pivot[2]
    const u=x*c-y*s,v=y*c+x*s,w=z*b+v*a
    const X=u*l+w*k+to[0],Y=v*b-z*a+to[1],Z=w*l-u*k+to[2]
    const scale=focal/(p.Z+(Z-p.Z)*p.weight)
    p.x=cx-x0-.5+(p.X+(X-p.X)*p.weight)*scale
    p.y=cy-y0-.5+(p.Y+(Y-p.Y)*p.weight)*scale
  }
}

// Scan convert only the lit faces into this small transparent layer. The
// underlying plate is never read back during animation.
function draw(mesh,dst,face){
  const src=mesh.chart
  for(const [a,b,c] of mesh.faces){
    const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y
    const det=dx*ey-dy*ex
    if(det<=0)continue
    const x1=Math.ceil(min(a.x,b.x,c.x)),x2=max(a.x,b.x,c.x)
    const y1=Math.ceil(min(a.y,b.y,c.y)),y2=max(a.y,b.y,c.y)
    for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++){
      const left=x-a.x,top=y-a.y
      const i=left*ey-top*ex,j=top*dx-left*dy
      if(i<0||j<0||i+j>det)continue
      const u=a.u-.5+((b.u-a.u)*i+(c.u-a.u)*j)/det
      const v=a.v-.5+((b.v-a.v)*i+(c.v-a.v)*j)/det
      const p=4*((v|0)*W+(u|0)),q=4*(y*W+x)
      const fx=u-(u|0),fy=v-(v|0)
      const tl=(1-fx)*(1-fy),tr=fx*(1-fy),bl=(1-fx)*fy,br=fx*fy
      let alpha=(src[p+3]*tl+src[p+7]*tr+src[p+4*W+3]*bl+src[p+4*W+7]*br)/255
      if(!face&&y+y0>=538){
        const wood=v+y0>540?shaft(u+x0,v+y0):0
        const thumb=unit((881-x-x0)/3+max(0,556-y-y0)/4)
        alpha*=max(wood,unit(rim(x+x0)-y-y0)*thumb)
      }
      if(alpha<.005)continue
      const bg=dst[q+3]/255*(1-alpha),sum=alpha+bg
      for(let k=0;k<3;k++){
        const s=p+k
        const color=src[s]*tl+src[s+4]*tr+src[s+4*W]*bl+src[s+4*W+4]*br
        dst[q+k]=(color*alpha+dst[q+k]*bg)/sum
      }
      dst[q+3]=255*sum
    }
  }
}

// Window catchlight in the near pair of spectacles. Its horizontal position
// follows twice the angle of the turn in the convex glass.
function reflection(mesh,turn,nod){
  const offset=turn*152+nod*81
  for(let y=395;y<=411;y++)for(let x=873;x<=906;x++){
    const u=x-889,v=y-403-.31*u
    const lens=unit((1-sq(u/15)-sq(v/6))*4)
    if(!lens)continue
    const shine=lens*(.015+.092*Math.exp(-sq((u-offset+4)/3)))
    const i=4*((y-y0)*W+x-x0)
    for(let k=0;k<3;k++){
      const base=mesh.glass[i+k]
      mesh.chart[i+k]=base+(238-base)*shine
    }
  }
}

// Small, soft contact shadow on the curved inner edge of the vessel. The
// bristles leave the surface between strokes and the shadow widens.
function contactShadow(out,x,y,h){
  const center=x+.55+h*.65
  for(let j=560;j<571;j++)for(let i=817;i<868;i++){
    const d=sq((i-center)/(3.5+h*.35))+sq((j-y)/(1.65+h*.18))
    if(d>=3.3)continue
    const alpha=.24*Math.exp(-d-.22*h)
    const p=4*((j-y0)*W+i-x0)
    const bg=out[p+3]/255*(1-alpha),sum=alpha+bg
    for(let k=0;k<3;k++)out[p+k]=((36+8*k)*alpha+out[p+k]*bg)/sum
    out[p+3]=255*sum
  }
}

function build(img){
  const canvas=document.createElement('canvas')
  canvas.width=W;canvas.height=H
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(img,x0,y0,W,H,0,0,W,H)
  const frame=ctx.getImageData(0,0,W,H),src=frame.data
  const base=new Uint8ClampedArray(src.length)
  const main=matte(ctx,head),grip=matte(ctx,hand),wood=matte(ctx,tip)
  for(let i=3;i<grip.length;i+=4)grip[i]=max(grip[i],wood[i])
  backing(base,src,matte(ctx,head,7),true)
  backing(base,src,matte(ctx,hand+' '+tip,5),false)
  const face=surface(src,main,true)
  face.glass=src.slice()
  return {face,arm:surface(src,grip,false),base,canvas,ctx,frame}
}

// Each mark starts with a pause for registration followed by a curved pull
// across the inside lip, then a short lift to reposition for the next petal.
// Coordinates here are scene units in the local tangent plane of the vessel.
const marks=[
  [0,-5,1.13,4.7],[-2,5,.82,4.3],[6,2,1.14,8.5],[-8,-14,1.43,4],
  [-11,-7,.93,6],[-5,1,1.47,8.2],[11,7,1.06,5.3],[8,4,1.22,7]
]
const length=marks.reduce((s,m)=>s+m[2],0)
const neck=point(971,383,709),bristle=point(840,568,708)
function stroke(t){
  // Alternate a continuous passage and a pause with the brush suspended.
  const phrase=t%(2*length+1.4)
  const wait=phrase>2*length?phrase-2*length:0
  const rest=wait>0?sq(sin(Math.PI*wait/1.4)):0
  let q=wait?0:phrase%length,i=0
  while(i<marks.length-1&&q>marks[i][2])q-=marks[i++][2]
  const [a,b,d,lift]=marks[i]
  const u=q/d,draw=ease((u-.09)/.51),returning=unit((u-.63)/.37)
  const x=a+(b-a)*draw+(marks[(i+1)%marks.length][0]-b)*ease(returning)
  const h=lift*sq(sin(Math.PI*returning))+8.5*rest
  const z=4*sin(Math.PI*draw)+2.5*sin(2.07*t)
  return {x,h,z,rest}
}

export function brush(ctx,img,t){
  let scene=rigCache.get(img)
  if(!scene){scene=build(img);rigCache.set(img,scene)}
  const {face,arm,base,canvas,frame}=scene
  const {x,h,z,rest}=stroke(t)
  const inhale=sin(t*1.41+.34*sin(t*.71))
  const tilt=.019*sin(t*.87)+.008*inhale+.024*rest
  const turn=-.0025*x+.015*sin(.62*t)
  pose(face,neck,[neck[0],neck[1]-1.12*inhale,neck[2]+2.7*sin(.72*t)],
    tilt,.023*sin(1.05*t),turn)
  const depth=568-.009*x*x-.13*z
  const contact=point(840+x,depth-h,708+z)
  pose(arm,bristle,contact,-.0103*x+.017*sin(4*t),.047*sin(2.61*t),-.034*sin(2.07*t))
  frame.data.set(base)
  contactShadow(frame.data,840+x,depth,h)
  reflection(face,turn,tilt)
  draw(face,frame.data,true)
  draw(arm,frame.data,false)
  scene.ctx.putImageData(frame,0,0)
  ctx.drawImage(canvas,x0,y0)
}
