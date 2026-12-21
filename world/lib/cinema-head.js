// Orthographic local camera. The actor supplies the perspective at the base
// of the neck and at the crown. Every head has one static, textured surface
// in local coordinates. Gaze rotates the complete mesh about the neck.
import {blink} from './kyoto-gaze.js'
const {abs,min,max,sin,cos,sqrt,PI,hypot,exp,atan2,ceil}=Math
const TAU=2*PI
function ramp(a,b,x){
  const u=max(0,min(1,(x-a)/(b-a)))
  return u*u*(3-2*u)
}
const cache=new WeakMap()
// A close-up can cover several hundred screen pixels. Hand the compositor
// the original projected face before it is downsampled onto the body canvas.
const closeups=new WeakMap()
export const portraitDetail=ctx=>closeups.get(ctx)
const width=194,rows=186,segments=136
// Horizontal measurements in the front-view source coordinates:
// height, half breadth, occiput, cheek plane, ridge, radius of ridge.
const models={
  walker:{
    cx:347,sx:748,cy:0,crown:12,nape:166,sideY:1,
    eyes:[[328,85,11],[366,85,11]],beat:11.67,times:[2.27,6.72,10.14],
    profile:[
      [12,3,11,8],[15,17,22,18],[21,29,39,32],[30,40,52,43],
      [43,48,61,51],[57,53,65,56],[68,54,66,58,1],[76,54,65,55,2],
      [84,53,64,53,5],[89,51,63,54,6],[97,47,59,56,9],
      [103,44,55,56,12,8],[107,42,52,55,14,9],[110,41,49,55,10,9],
      [113,40,47,55,4,8],[118,38,43,56,2,12],[123,35,37,57,1,16],
      [127,33,32,55],[131,30,26,54],[136,25,11,56],[141,20,-11,56],
      [146,13,-30,53],[149,6,-41,49],[150,1,-44,45]
    ]
  },
  coat:{
    cx:174,sx:872,cy:0,crown:16,nape:164,sideY:1,
    eyes:[[157,81,10],[193,81,10]],beat:15.23,times:[1.42,6.12,10.05,14.01],
    profile:[
      [16,3,2,7],[20,18,24,19],[27,31,43,34],[35,43,57,44],
      [48,50,68,51],[62,52,72,54],[73,50,74,49],[80,48,73,44,3],
      [85,46,71,44,5],[93,43,68,45,9],[100,42,64,45,13,9],
      [104,41,59,45,14,10],[108,40,56,45,11,10],[111,39,51,46,3],
      [118,38,47,50,1,11],[124,36,45,50],[129,33,40,48],
      [136,27,25,49],[142,20,-4,49],[146,14,-23,48],[149,5,-36,43]
    ]
  },
  pack:{
    cx:165,sx:901,cy:1024,crown:12,nape:166,sideY:0,
    eyes:[[149,81,10],[186,81,10]],beat:13.71,times:[2.67,7.01,12.35],
    profile:[
      [12,4,12,8],[15,23,26,24],[23,37,45,39],[35,49,61,49],
      [47,56,70,56],[57,59,76,61],[68,59,78,59],[74,57,78,52],
      [82,52,77,49,4],[89,47,74,49,6],[98,43,70,51,11,8],
      [103,42,66,51,14,9],[107,41,62,51,12,10],[110,41,59,51,6,9],
      [114,41,55,52,2],[121,39,50,55,1],[127,36,46,51],
      [133,31,40,51],[138,26,16,53],[144,19,-6,53],
      [148,12,-24,49],[150,6,-37,44]
    ]
  }
}
function pixels(img,x,y,w,h,eyes){
  const c=document.createElement('canvas'),s=c.getContext('2d',{willReadFrequently:true})
  c.width=w;c.height=h
  s.drawImage(img,x,y,w,h,0,0,w,h)
  if(eyes)for(const [ex,ey,r] of eyes)blink(s,ex-x,ey,r,1)
  // The channels are only packed while baking the material. Negative is
  // reserved for a missing sample, never a pixel in the displayed frame.
  const data=s.getImageData(0,0,w,h).data
  return (X,Y)=>{
    const i=4*(w*max(0,min(h-1,(Y+.5)|0))+max(0,min(w-1,(X-x+.5)|0)))
    return data[i+3]<64?-1:(data[i]<<16)|(data[i+1]<<8)|data[i+2]
  }
}
function mix(a,b,u){
  if(a<0)return b
  if(b<0||u<=0)return a
  if(u>=1)return b
  const v=1-u
  return (((a>>16)*v+(b>>16)*u)<<16)|
    ((((a>>8)&255)*v+((b>>8)&255)*u)<<8)|(((a&255)*v+(b&255)*u)|0)
}
const circle=new Map()
function ringMesh(count){
  if(circle.has(count))return circle.get(count)
  const data=new Float32Array(count*2)
  for(let i=0;i<count;i++){
    const a=TAU*i/count
    data[i*2]=sin(a);data[i*2+1]=cos(a)
  }
  circle.set(count,data)
  return data
}
function build(img,kind){
  const model=models[kind],{cx,sx,cy,eyes,profile}=model
  const walker=kind==='walker'
  const front=pixels(img,cx-68,cy,136,rows)
  const closed=pixels(img,cx-68,cy,136,rows,eyes)
  const side=pixels(img,sx-90,cy,180,rows)
  const back=walker?pixels(img,1150,992,175,rows):null
  const mesh=[]
  // Rings of equal valence form strips for the skull, neck, pinnae and bun.
  // A cut parallel to the eye line intersects each strip at its ring edges.
  let ring,i
  function section(y,n){
    const data=new Float32Array((n+1)*8)
    mesh.push({y,data})
    ring=data
    i=0
    return ringMesh(n)
  }
  function vertex(x,z,rgb,alt=rgb){
    if(rgb<0)rgb=0x291e1a
    if(alt<0)alt=rgb
    ring[i++]=x;ring[i++]=z
    ring[i++]=rgb>>16;ring[i++]=(rgb>>8)&255;ring[i++]=rgb&255
    ring[i++]=alt>>16;ring[i++]=(alt>>8)&255;ring[i++]=alt&255
    if(i===ring.length-8)ring.set(ring.subarray(0,8),i)
  }
  const nape=walker?169:180
  for(let y=100;y<=nape;y++){
    const v=(y-100)/(nape-100)
    const w=(walker?27:30)+3*(v-.7)**2+3*ramp(144,172,y)
    const shape=section(y,48)
    for(let n=0;n<shape.length;n+=2){
      const s=shape[n],c=shape[n+1]
      const x=w*s,z=(walker?29:32)*c-1-6*v
      const rgb=front(cx+.68*x,152+9*ramp(136,170,y))
      const neck=side(sx+z*.55+5,walker?138+18*v:136+9*v)
      const nape=walker?back(1235+.8*x,165):side(sx+13+.38*x,141)
      const skin=mix(mix(rgb,neck,ramp(.96,.35,c)),nape,ramp(-.26,-.97,c))
      const ao=.67+.33*ramp(132,158,y)
      vertex(x,z,mix(0x26130a,skin,ao))
    }
  }
  for(let y=profile[0][0];y<=profile[profile.length-1][0];y++){
    const r=profile.findIndex(p=>p[0]>=y)
    const a=profile[max(0,r-1)],b=profile[r],v=(y-a[0])/max(.01,b[0]-a[0])
    const interp=(i,f=0)=>(1-v)*(a[i]??f)+v*(b[i]??f)
    const w=interp(1),occ=interp(2),face=interp(3),tip=interp(4),radius=interp(5,7)
    const axis=max(-occ+.12,.49*(face-occ)-7)
    const eye=ramp(68,79,y)*ramp(96,87,y)
    const shape=section(y,segments)
    for(let n=0;n<shape.length;n+=2){
      const s=shape[n],c=shape[n+1]
      const x=w*s
      let z=c<0?axis+c*(occ+axis):axis+(face-axis)*Math.pow(c,.78)
      if(c>0&&tip)z+=tip*exp(-(x*x)/(radius*radius))-2.1*eye*exp(-((abs(x)-18)**2)/110)
      const fx=cx+x
      const sy=y+model.sideY
      const contact=side(sx+min(z,32),sy)
      const underside=ramp(124,147,y)*ramp(.89,-.59,c)
      const uv=ramp(.67,.23,c)
      const edge=contact>=0?contact:side(sx+min(z,20),min(131,sy))
      let rgb=front(fx,y)
      const lid=eye>0&&uv<1?closed(fx,y):-1
      rgb=mix(rgb,edge,uv)
      if(c<0&&y<143){
        const rear=walker?back(1235+1.055*x,y):side(sx+min(-24,z*.66+x*.28),max(24,min(127,sy)))
        rgb=mix(rgb,rear,ramp(-.14,-.88,c))
      }
      if(underside>0||(rgb<0&&y>111)){
        const chin=front(cx+x*.75,152)
        rgb=mix(rgb,chin,underside)
      }
      vertex(x,z,rgb,lid>=0?mix(lid,edge,uv):rgb)
    }
  }
  // Pinnae emerge from the temples. The ears are fitted to the same
  // profile image as the sideburns; only the outer rim shows head-on.
  for(let y=86;y<=112;y++){
    const r=sqrt(1-((y-99)/13.5)**2)
    for(const dir of [-1,1]){
      const shape=section(y,24)
      for(let n=0;n<shape.length;n+=2){
        const s=shape[n],c=shape[n+1]
        const x=dir*((walker?42:44)-.22*(y-99))+(walker?4.7:5.7)*r*s
        const z=10*r*c-.14*(y-99)+2
        const color=side(sx+z,y+model.sideY)
        const rim=front(cx+x,y)
        vertex(x,z,mix(color,rim,ramp(.04,.89,c)))
      }
    }
  }
  if(walker)for(let y=110;y<=165;y++){
    const r=sqrt(1-((y-137.5)/28)**2)
    const shape=section(y,64)
    for(let n=0;n<shape.length;n+=2){
      const s=shape[n],c=shape[n+1]
      const x=26*r*s,z=-51+20*r*c
      vertex(x,z,mix(back(1235+x,y),side(sx+z,y+1),ramp(.04,.84,c)))
    }
  }
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=rows
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  return {model,mesh,canvas,ctx,buf:ctx.createImageData(width,rows),depth:new Float32Array(width*rows)}
}
function edge(out,i){
  return 114+(out[(i-width)*4+3]?59:0)+(out[(i+width)*4+3]?59:0)
}
function drawHead(head,angle,lid){
  const {mesh,ctx,canvas,buf,depth,model}=head
  const s=sin(angle),c=cos(angle),out=buf.data
  out.fill(0);depth.fill(-Infinity)
  for(const {y,data:p} of mesh){
    let x0=width/2+c*p[0]+s*p[1],z0=c*p[1]-s*p[0]
    for(let i=8;i<p.length;i+=8){
      const x1=width/2+c*p[i]+s*p[i+1],z1=c*p[i+1]-s*p[i]
      if(x1>x0){
        const inv=1/(x1-x0)
        for(let x=ceil(x0);x<x1;x++){
          const u=(x-x0)*inv,z=z0+u*(z1-z0),j=y*width+x
          if(z>depth[j]){
            depth[j]=z
            for(let k=0;k<3;k++){
              const a=p[i+k-6],b=p[i+k+2],channel=a+(b-a)*u
              out[j*4+k]=lid>0?channel*(1-lid)+lid*((1-u)*p[i+k-3]+u*p[i+k+5]):channel
            }
            out[j*4+3]=model===models.walker&&y>157?255*ramp(170,157,y):255
          }
        }
      }
      x0=x1;z0=z1
    }
  }
  // Cover subpixel silhouette edges on either side of the crown.
  for(let y=model.crown;y<151;y++){
    const start=width*y
    let l=start,r=l+width-1
    while(l<r&&!out[l*4+3])l++
    while(r>l&&!out[r*4+3])r--
    if(r>l){
      out[l*4+3]=edge(out,l)
      out[r*4+3]=edge(out,r)
    }
  }
  ctx.putImageData(buf,0,0)
  return canvas
}
export function portraitHead(ctx,kind,img,angle,t,neck,top){
  if(!cache.has(img))cache.set(img,{})
  const pool=cache.get(img)
  const head=pool[kind]??=build(img,kind)
  const {beat,times,crown,nape}=head.model
  const lid=ramp(.106,.04,min(...times.map(v=>abs(t%beat-v))))
  const canvas=drawHead(head,angle,lid)
  const x=neck.x??neck[0],y=neck.y??neck[1]
  const u=(top.x??top[0])-x,v=(top.y??top[1])-y
  const k=hypot(u,v)/(nape-crown)
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(atan2(u,-v))
  ctx.scale(k,k)
  ctx.translate(-width/2,-nape)
  closeups.set(ctx,{canvas,inverse:ctx.getTransform().inverse()})
  ctx.drawImage(canvas,0,0)
  ctx.restore()
}
