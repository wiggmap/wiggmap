import {portraitHead} from './cinema-head.js'
import {clothBuffer,drawCloth} from './cinema-cloth.js'
import {step,stridePhase} from './kyoto-stride.js'

// All limbs, clothing, accessories and feet share the same 3D frame and
// depth pass. Metres from the hips on the pavement, -Y up, +Z forwards.
// Anatomical right is on the left of the front illustration.
const {sin,cos,hypot,sqrt,min,max,abs,asin,PI}=Math
const TAU=2*PI
const cut=x=>max(0,min(1,x))
const smooth=x=>x*x*(3-2*x)
const poses=new WeakMap()
const row=992

// Unwrap one linen shirt around the shoulders. The placket and strap
// have fixed longitudes. The side seams join the front and back materials.
function linen(atlas){
  const c=document.createElement('canvas'),s=c.getContext('2d',{willReadFrequently:true})
  const h=224
  c.width=432;c.height=h
  s.drawImage(atlas,242,155,216,h,0,0,216,h)
  s.drawImage(atlas,1126,row+155,216,h,216,0,216,h)
  const src=s.getImageData(0,0,432,h).data
  const out=new Uint8ClampedArray(368*h*4)
  for(let i=0;i<368;i++){
    const a=TAU*(i-184)/366,x=sin(a),z=cos(a)
    const rear=smooth(cut(.5-z*2.7))
    for(let j=0;j<h;j++){
      const v=j/(h-1),shoulder=smooth(cut(v/.155))
      const half=42+shoulder*(48-24*v)
      const y=14+v*194+2*x*x
      // Do not bake the existing bag strap into the flank. The free
      // lower part hangs from the moving shoulder in satchel().
      const u=(108+x*(x<0?min(half,55+9*v):min(half,72)))|0
      const r=(322-x*min(half*.95,58-6*v))|0
      const p=4*((y|0)*432+u),q=4*((y|0)*432+r)
      const mix=src[p+3]<120?1:src[q+3]<120?0:rear
      for(let k=0;k<3;k++){
        const color=src[p+k]*(1-mix)+src[q+k]*mix
        out[4*(j*368+i)+k]=color||src[4*((y|0)*432+108)+k]
      }
    }
  }
  return {rgba:out,w:368,h,wrap:true}
}
// Bake each garment in body coordinates once. The skirt folds and belt
// buckle never change longitude as the observer passes around her.
function materials(atlas){
  if(poses.has(atlas))return poses.get(atlas)
  const c=document.createElement('canvas'),s=c.getContext('2d',{willReadFrequently:true})
  c.width=368;c.height=501
  function strip(x,y,w,h){
    s.clearRect(0,0,w,h)
    s.drawImage(atlas,x,y,w,h,0,0,w,h)
    const data=s.getImageData(0,0,w,h).data
    return (u,v)=>{
      const i=4*(w*max(0,min(h-1,(v-y+.5)|0))+max(0,min(w-1,(u-x+.5)|0)))
      return data[i+3]<120?0:(data[i]<<16)|(data[i+1]<<8)|data[i+2]
    }
  }
  function map(w,h,paint,wrap=false){
    const rgba=new Uint8ClampedArray(4*w*h)
    for(let i=0;i<w;i++){
      const u=i/(wrap?w:w-1),x=sin(TAU*u),z=cos(TAU*u)
      for(let j=0;j<h;j++){
        const key=4*(j*w+i),p=paint(u,j/(h-1),x,z)
        rgba[key]=p>>16;rgba[key+1]=(p>>8)&255;rgba[key+2]=p&255
      }
    }
    return {w,h,rgba,wrap}
  }
  const navy=strip(155,364,368,501)
  const skirt=map(456,354,(u,v,x,z)=>{
    const y=370+468*v
    // The hem is wider than the shoulders. Avoid the hand over it.
    if(v<.042)return navy(z>=0?352+54*x:314+10*x,y)||0x231e21
    const l=297-43*sqrt(v),r=405+65*v
    // Keep an even texel density around the sides; the original straight
    // view of the skirt contributes each panel in alternating directions.
    const a=(4*u+.52)%2
    const f=a<1?a:2-a
    const sample=navy(l+(r-l)*f,y)
    return (sample>>16)<55&&sample?sample:navy(340+34*x,y)
  },true)
  const limb=strip(236,191+row,167,420)
  const sleeve=map(96,190,(u,v,x,z)=>{
    const y=204+v*193
    return limb(335-14*v+x*(20+4*sin(v*PI)),row+y+3*x)||0xcfbfae
  },true)
  const skin=map(48,108,(u,v,x,z)=>limb(321-28*v+11*x,row+406+99*v)||0xc99372,true)
  const hand=map(72,88,(u,v,x,z)=>{
    const sample=limb(291-11*v+13*x,row+500+63*v)
    return (sample>>16)<123?0xc68a6e:sample
  },true)
  const palm=strip(55,355,72,54)
  const grip=map(88,52,(u,v,x,z)=>palm(82+18*x,369+23*v)||0x9d694d,true)
  const foot=strip(680,854,161,136)
  const calf=map(68,102,(u,v,x,z)=>foot(725+20*x,858+83*v)||0xb98164,true)
  const shoe=map(98,136,(u,v,x,z)=>{
    const length=703+121*v
    const y=971+5*z+2*v
    return foot(length,y)||0x221b18
  },true)
  const sole=map(12,4,()=>0x191312)
  const leather=strip(1280,row+290,125,236)
  const bag=map(108,158,(u,v,x,z)=>{
    const width=4+20*sin(PI*v*.85)
    const q=leather(1318+47*v+width*(.63*z+.55*x),row+330+164*v)
    return (q>>16)>70?q:0x956e4b
  },true)
  const strap=map(32,24,(u,v,x,z)=>leather(1312+5*x,row+294+14*v)||0x8e5736,true)
  const tex={linen:linen(atlas),skirt,sleeve,skin,hand,grip,calf,shoe,sole,bag,strap,
    body:clothBuffer(350,740),palm:clothBuffer(140,140)}
  atlas.wardrobe?.weave(tex)
  poses.set(atlas,tex)
  return tex
}

const plus=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]]
const unit=a=>{const k=1/max(.00001,hypot(...a));return [k*a[0],k*a[1],k*a[2]]}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const forward=[0,0,1],up=[0,-1,0]
const circles=new Map()
function arc(n){
  if(circles.has(n))return circles.get(n)
  const samples=[]
  for(let i=0;i<=n;i++){
    const u=i/n,a=u*TAU
    samples.push({a,u,x:sin(a),z:cos(a)})
  }
  circles.set(n,samples)
  return samples
}

function camera(depth,angle,scale){
  const ca=cos(angle),sa=sin(angle)
  const parts=[]
  function point(x,y,z=0,u,v,light){
    const toward=ca*z-sa*x,s=depth/max(.31,depth-toward)
    return {x:(x*ca+z*sa)*s,y:(y+1.56)*s-1.56,s,toward,u,v,light}
  }
  function shell(texture,sides,seal=false){
    const vertices=[]
    parts.push({vertices,sides,texture,cap:seal,bottomCap:seal,reverse:true})
    return vertices
  }
  // Loft a tapered volume along the two end joints. Its radial basis is
  // fixed to the limb, so a change in bearing cannot flip a cuff or palm.
  function limb(texture,a,b,sections,guide=forward,n=10){
    const path=plus(b,a,-1)
    const axis=unit(path),xAxis=unit(cross(axis,guide)),zAxis=cross(xAxis,axis)
    const vertices=shell(texture,n,true)
    for(const [f,w,h=w,v=f,gain=1] of sections){
      const o=plus(a,path,f)
      for(const {u,x,z} of arc(n)){
        const nx=x*xAxis[0]+z*zAxis[0],ny=x*xAxis[1]+z*zAxis[1],nz=x*xAxis[2]+z*zAxis[2]
        const light=gain*(.794+.065*nx-.127*ny+.062*nz+.237*(nz*ca-nx*sa))
        vertices.push(point(o[0]+x*w*xAxis[0]+z*h*zAxis[0],o[1]+x*w*xAxis[1]+z*h*zAxis[1],
          o[2]+x*w*xAxis[2]+z*h*zAxis[2],u,v,light))
      }
    }
  }
  return {point,shell,limb,parts,depth,detail:scale>235,ca,sa}
}

// Each ring is tied to a longitude on the body. The leading knee opens
// the folds. A delayed displacement propagates down to the free edge.
function outfit(cam,tex,pose,left,right){
  const {sway,lean,bob,phase}=pose
  const {point,shell,detail,ca,sa}=cam
  const n=detail?44:36
  const vertices=shell(tex.linen,n,true)
  for(const v of [0,.03,.075,.13,.166,.22,.33,.46,.58,.7,.84,.93,1]){
    const shoulder=smooth(cut(v/.158)),bust=sin(PI*v)
    const w=.055+shoulder*(.106-.051*v),z=.041+shoulder*(.041+.024*bust)
    const cx=lean+(sway-lean)*v,cz=.019*bust-.013*v
    const twist=.066*cos(phase-.73)*(1-v)
    for(const {x:side,z:front,a,u} of arc(n)){
      const fold=.0022*sin(12*a+2*v+cos(phase)*v)*v
      const y=-1.338+.348*v+bob+.011*side*side*shoulder-.006*side*cos(phase)*shoulder
      const light=.952+.042*front+.054*side+16*fold+.055*(ca*front-sa*side)-.09*side**6*bust
      vertices.push(point(cx+(w+fold)*side+z*twist*front,y,cz+(z+fold)*front-w*twist*side,u+.5,v,light))
    }
  }
  const pleats=shell(tex.skirt,n,true)
  for(const v of [0,.046,.09,.16,.23,.31,.4,.5,.61,.7,.8,.9,.96,1]){
    const h=v*v,opening=smooth(v),k=sin(PI*v)
    const w=.118+(cam.cut?.flare??.084)*v+.031*sin(PI*sqrt(v))
    const z=.102+.077*v+.037*k+abs(left.z-right.z)*.364*opening
    const cx=sway*(1-.5*v)+.019*sin(phase-1.6*v)*h
    const cz=-.014+.055*v+(left.z+right.z)*.31*v
    for(const {x:side,z:front,a,u} of arc(n)){
      const fold=18*a+1.5*v+.63*v*sin(phase-v)
      const l=smooth(cut(.5+2*side))
      const pressure=max(0,front*(l*left.z+(1-l)*right.z))*k
      const perturb=.009*v*cos(fold)+.009*h*sin(2*phase-4*a)+.027*pressure
      const raise=(.007*sin(fold)+.012*sin(phase-2*a)+.022*sin(phase-v)*side+.21*(l*left.lift+(1-l)*right.lift))*h
      const y=-1.028+(cam.cut?.length??.709)*v+bob*(1-.36*v)-raise
      const light=1.06+.21*sin(fold)+.03*front+.072*sin(phase-1.2*v+a)+.39*pressure
      pleats.push(point(cx+(w+perturb)*side,y,cz+(z+perturb)*front,u,v,light))
    }
  }
}

// A shoe rolls around its planted toe. Use the same transform for the
// instep, ankle joint and contacts on the road, including the swing phase.
function leg(ctx,cam,tex,foot,shadow){
  const {x,z,lift,heel}=foot
  const roll=asin(heel/.211),c=cos(roll),s=sin(roll)
  const local=(u,h,d)=>[x+u,-lift-h*c+(d-.131)*s,z+.131+(d-.131)*c+h*s]
  const ankle=local(0,.068,-.035)
  const knee=[x*1.35,-.445-lift*.39,z*.47+.05+lift*.94]
  cam.limb(tex.calf,knee,ankle,[[-.08,.043,.043,0,.49],[.21,.052,.052,.21,.56],[.36,.051,.051,.36,.78],[.69,.035],[.86,.029],[1,.03],[1.09,.025]])
  // Three transverse bands run from the counter to the rounded toe.
  const stations=[[-.081,.01,.056],[-.072,.03,.067],[-.046,.034,.07],[-.012,.035,.065],
    [.034,.039,.058],[.084,.044,.052],[.115,.04,.045],[.132,.025,.039],[.14,.005,.033]]
  const n=cam.detail?14:10
  const shoes=cam.shell(tex.shoe,n,true)
  const sole=cam.shell(tex.sole,n,true)
  const instep=cam.shell(tex.skin,n,true)
  for(const [d,w,h] of stations){
    const v=(d+.081)/.221
    const radius=d<-.065||d>.09?.0001:.026+.008*v
    for(const {u,x:side,z:edge} of arc(n)){
      const light=1.11+.19*side+.15*edge+.23*max(0,side**6)
      const point=(r,y)=>local(side*r,y,d)
      shoes.push(cam.point(...point(w,.016+(1+edge)*.5*(h-.016)),u,v,light))
      sole.push(cam.point(...point(w*1.015,.012+.011*edge),u,v,.89))
      instep.push(cam.point(...point(radius,h+(radius<.001?-.022:-.004+.019*edge)),u,v,.87-.19*side+.112*edge))
    }
  }
  if(shadow)for(const d of [-.072,0,.053,.106]){
    const q=cam.point(...local(0,0,d))
    const opacity=.8*cut(1-abs(q.y+1.56-1.56*q.s)/(.08*q.s))
    if(opacity>0)shadow(ctx,q.x,q.y,.079*q.s,(.016+.048/cam.depth)*q.s,opacity)
  }
}

function armature(t,d,depth,angle,grip){
  const phase=stridePhase(d)
  const sway=.016*cos(phase-1.94)
  const bob=.012*cos(2*phase-.66)+.0016*sin(t*2.9)
  const lean=sway+.012*sin(phase-.6)
  const shoulder=[lean-.134,-1.25+bob-.006*cos(phase),.006]
  // Invert the pinhole projection at the actual depth of the moving grip.
  const ca=cos(angle),sa=sin(angle),near=grip?.[2]??(.145*ca+.415*sa)
  const inv=max(.31,depth-near)/depth
  const target=grip?[grip[0]*inv*ca-near*sa,(grip[1]+1.56)*inv-1.56,grip[0]*inv*sa+near*ca]:[-.415,-1.07,.145]
  const [x,y,z]=plus(target,shoulder,-1)
  const radius=hypot(x,y,z),u=x/radius,v=y/radius,w=z/radius
  // A pedestrian hooks a bent wrist over the strap at chest height.
  // The straight-reaching grip is preserved for the bicycle.
  const strap=grip?.[3]==='strap'
  const reach=strap?.263:.315
  const forward=(.244**2-reach**2+radius*radius)/(2*radius)
  const bend=sqrt(max(0,.244**2-forward**2))
  const pole=strap?[-.32,1,-.12]:[-.64,.92,-.65]
  const dot=pole[0]*u+pole[1]*v+pole[2]*w
  const a=pole[0]-u*dot,b=pole[1]-v*dot,c=pole[2]-w*dot
  const k=bend/hypot(a,b,c)
  const elbow=[shoulder[0]+u*forward+a*k,shoulder[1]+v*forward+b*k,shoulder[2]+w*forward+c*k]
  const wrist=target.map((v,i)=>v*.805+elbow[i]*.195)
  return {phase,sway,bob,lean,elbow,shoulder,wrist,target}
}
function grasp(cam,tex,{wrist,target}){
  const knuckles=plus(target,[.003,-.017,.012])
  const fingers=plus(target,[.002,.014,.025])
  cam.limb(tex.hand,wrist,knuckles,[[-.28,.018],[0,.021],[.39,.026],[.91,.029],[1.12,.024]],up,10)
  cam.limb(tex.grip,knuckles,fingers,[[-.23,.024,.014,0],[.03,.037,.018,.08],[.37,.036,.017,.42],[.83,.034,.014,.85],[1,.03,.011,1]])
  cam.limb(tex.skin,plus(knuckles,[.014,.004,-.026]),plus(target,[.03,.017,-.011]),[
    [-.16,.007],[.27,.011],[.73,.01],[1,.007]
  ],forward,6)
}
function sleeve(cam,tex,a,b,wrist,guide){
  const n=cam.detail?14:10
  cam.limb(tex.sleeve,a,b,cam.cut?.cuff?[
    [-.174,.014,.021,.12],[-.133,.03,.044,.14],[-.03,.051,.054,.17],
    [.14,.054,.062,.22],[.44,.05,.058,.47],[.72,.046,.054,.63],
    [.83,.048,.052,.68],[.97,.048,.05,.7],[1.08,.041,.045,.71]
  ]:[
    [-.174,.014,.021,.12],[-.133,.03,.044,.14],[-.03,.051,.054,.17],
    [.14,.054,.062,.22],[.44,.05,.058,.47],[.72,.046,.054,.71],
    [.76,.054,.055,.78],[.82,.047,.05,.84],[.86,.052,.054,.9],[.955,.05,.053,.98],[.98,.039,.047,1,.76]
  ],forward,n)
  cam.limb(tex.skin,b,wrist,[[-.16,.026,.025,0,.62],[-.08,.033,.031,0,.84],[0,.037,.037,0,.94],[.26,.036],[.58,.029],[.8,.023],[1.04,.019]],guide,n)
  if(cam.cut?.cuff)cam.limb(tex.sleeve,b,wrist,cam.cut.cuff,guide,n)
}
function shoulders(cam,tex,pose,left){
  const {shoulder,elbow,wrist,lean,bob}=pose
  sleeve(cam,tex,shoulder,elbow,wrist,up)
  const swing=-cos(TAU*(left.u-.03))
  const top=[lean+.132,-1.261+bob,.022*swing]
  const joint=plus(top,unit([.032,.22,-.052+.072*swing]),.241)
  const end=plus(joint,unit([.014,.204,.074+.092*swing]),.222)
  sleeve(cam,tex,top,joint,end,forward)
  // The left palm follows the wrist, thumb on the forward edge. Slightly
  // curled fingertips hang at different heights through the relaxed swing.
  const part=unit([.004,.145,.024+.047*swing])
  const tip=plus(end,part,.075)
  cam.limb(tex.hand,end,tip,[[-.17,.017,.021,0],[.02,.019,.024,.08],[.68,.016,.034,.43],
    [.95,.017,.035,.61],[1.04,.012,.03,.72]],forward,10)
  const back=unit(cross([1,0,0],part))
  for(let i=0;i<4;i++){
    const root=plus(tip,back,(i-1.5)*.016)
    const point=plus(plus(root,part,[.037,.048,.053,.046][i]),[-.013,0,.004])
    cam.limb(tex.hand,root,point,[[-.26,.008,.008,.57],[.12,.0085,.0085,.65],
      [.62,.0078,.0078,.85],[.94,.006,.006,.97],[1,.003,.003,1]],forward,6)
  }
  cam.limb(tex.skin,plus(plus(end,part,.029),back,.017),plus(tip,[-.011,.003,.041]),
    [[-.12,.009],[.23,.012],[.84,.009],[1,.006]],forward,6)
  grasp(cam,tex,pose)
}

function satchel(cam,tex,pose){
  const {lean,bob,phase}=pose
  const latch=[lean-.184,-1.05+bob*1.12,-.065+.024*cos(phase-.5)]
  const bottom=[lean-.193,-.806+(cam.cut?.bagLift??0)+bob*1.36,-.068+.042*cos(phase-1.05)]
  cam.limb(tex.bag,latch,bottom,[[0,.013,.012],[.07,.017,.024],[.27,.035,.072],[.63,.045,.103],
    [.84,.047,.096],[.94,.035,.07],[1,.018,.04]],forward,14)
  for(const sign of [-1,1]){
    const line=[[lean-.105,-1.307+bob,0],[lean-.107,-1.293+bob,.049*sign],
      [lean-.111,-1.261+bob,.082*sign],[lean-.117,-1.216+bob,.087*sign+.007],
      [lean-.134,-1.16+bob,.079*sign+.005],[lean-.161,-1.1+bob,.058*sign-.014],latch]
    // The strap is one curved band rather than disconnected segments.
    const strap=cam.shell(tex.strap,6)
    for(let i=0;i<line.length;i++){
      const path=unit(plus(line[min(line.length-1,i+1)],line[max(0,i-1)],-1))
      const face=unit(cross([1,0,0],path)),side=cross(path,face)
      for(const {u,x,z} of arc(6)){
        const p=plus(plus(line[i],side,x*.0095),face,z*.0036)
        strap.push(cam.point(...p,u,i/(line.length-1),.92+.19*x))
      }
    }
  }
}

export function rider(ctx,atlas,t,d,depth,angle,grip,shadow){
  const pose=armature(t,d,depth,angle,grip),tex=materials(atlas)
  const {lean,bob}=pose
  const {a,b}=ctx.getTransform(),px=min(hypot(a,b),max(108,920/depth))
  const cam=camera(depth,angle,px)
  cam.cut=atlas.wardrobe
  const left=step(d,-1),right=step(d,1)
  left.x=-left.x;right.x=-right.x
  ctx.save()
  leg(ctx,cam,tex,left,shadow)
  leg(ctx,cam,tex,right,shadow)
  outfit(cam,tex,pose,left,right)
  satchel(cam,tex,pose)
  shoulders(cam,tex,pose,left)
  const q=cam.point(lean,-1.332+bob)
  cam.limb(tex.skin,[lean,-1.38+bob,0],[lean,-1.321+bob,0],
    [[0,.042,.042,0,.8],[.63,.042,.042,.6,.87],[1,.048,.045,1,.96]],forward,14)
  drawCloth(ctx,tex.body,cam.parts,px)
  const top=cam.point(lean+.009*sin(.96*t),-1.576+bob+.003*cos(2*t+.2),.016+.004*cos(2.4*t))
  const glance=smooth(cut((sin(.77*t+1.04)-.64)/.36))
  portraitHead(ctx,'walker',atlas,angle+.125*glance+.037*sin(.81*t),t,q,top)
  ctx.restore()
}

export function fingers(ctx,atlas,t,d,depth,angle,grip){
  const pose=armature(t,d,depth,angle,grip),tex=materials(atlas)
  const {a,b}=ctx.getTransform(),px=min(hypot(a,b),max(108,920/depth))
  const cam=camera(depth,angle,px)
  grasp(cam,tex,pose)
  drawCloth(ctx,tex.palm,cam.parts,px)
}
