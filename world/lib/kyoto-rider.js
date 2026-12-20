import {blink} from './kyoto-gaze.js'
// The pedestrian from the opening view, seen from the other side. Metres,
// camera at eye level, anatomical right on the left of the front illustration.
// The same longitudinal displacement drives the step on both sides of a cut.
import {step,stridePhase} from './kyoto-stride.js'

const {sin,cos,hypot,sqrt,min,max,abs,atan2,PI,ceil,floor}=Math
const TAU=2*PI
const cut=x=>max(0,min(1,x))
const smooth=x=>x*x*(3-2*x)
const poses=new WeakMap()
const row=992

// Six calibrated views, split into the pieces attached to individual joints.
// The second row is the profile from the other side, three-quarter rear, rear.
const pieces={
  face:[0,'M271 0 H430 V149 L383 155 L399 167 L350 225 L300 167 L315 147 L278 147Z'],
  cheek:[0,'M1235 0 H1420 V158 L1354 157 L1358 171 L1330 199 L1290 175 L1280 165 L1236 164Z'],
  profile:[0,'M656 0 H828 V158 L768 153 L768 182 L725 174 L693 171 L656 174Z'],
  side:[row,'M218 0 H414 V170 L351 168 L323 171 L288 185 L275 155 L218 155Z'],
  glance:[row,'M680 0 H855 V169 L796 172 L794 181 L765 171 L736 176 L728 156 L680 156Z'],
  back:[row,'M1148 0 H1317 V168 L1270 168 L1268 186 L1204 186 L1204 169 L1148 168Z'],
  front:[0,'M290 150 L315 145 Q348 168 385 147 L421 163 Q455 170 453 214 L427 328 L410 373 286 372 Q268 360 259 300 Q238 197 249 182 L282 162Z'],
  blouse:[row,'M214 265 L266 187 L277 162 293 177 332 168 369 168 377 225 369 317 356 370 269 372 248 344 225 320Z'],
  rear:[row,'M1178 186 L1200 160 Q1235 164 1273 161 Q1320 188 1324 208 L1320 247 1302 352 1296 375 1171 375 1160 337 1142 200Z'],
  sleeve:[0,'M130 303 L183 248 Q221 184 247 178 L261 188 L250 294 L207 358 Q198 362 187 357 Q197 328 167 313 L132 334Z'],
  cuff:[row,'M1318 206 Q1342 195 1360 235 L1437 304 Q1418 359 1384 363 L1329 309 L1312 264Z'],
  fore:[0,'M150 306 Q186 309 199 351 L109 400 L89 369Z'],
  reach:[row,'M1387 356 L1415 318 L1479 370 L1481 397 L1446 385Z'],
  hold:[row,'M1460 358 L1524 354 L1524 412 L1472 414 L1450 388Z'],
  fist:[0,'M43 351 L104 359 L117 354 L122 391 L118 418 L40 415Z'],
  left:[row,'M306 212 Q337 179 362 202 Q393 243 357 366 Q360 395 348 415 Q330 394 290 398 L299 352 297 301 Q294 238 306 212Z'],
  hand:[row,'M301 394 Q321 387 342 407 Q326 464 307 501 Q307 520 306 541 L301 574 Q299 586 294 580 Q289 586 285 582 Q281 593 276 591 Q270 596 267 585 Q259 595 259 572 Q255 565 260 545 Q258 534 271 515 L278 490 Q295 449 301 394Z'],
  strap:[0,'M274 178 L285 183 261 338 247 338Z'],
  tote:[row,'M1310 322 L1323 319 L1403 444 L1390 514 L1340 515 Q1294 433 1300 390 L1306 349Z'],
  calf:[0,'M689 856 L747 856 L753 933 L742 949 L701 946Z'],
  shoe:[0,'M680 933 L710 941 L763 946 L844 959 L843 991 L681 991Z'],
  flat:[0,'M290 952 Q309 965 342 953 L344 989 L284 989Z'],
  ankle:[row,'M1174 872 L1230 873 L1234 953 L1180 957Z'],
  heel:[row,'M1179 955 Q1208 942 1234 947 L1236 991 L1172 991Z']
}
function setup(atlas){
  if(poses.has(atlas))return poses.get(atlas)
  const cloth={}
  for(const [key,[y0,path]] of Object.entries(pieces)){
    const nums=path.match(/\d+/g).map(Number),xs=nums.filter((_,i)=>!(i%2)),ys=nums.filter((_,i)=>i%2)
    const x=min(...xs),y=min(...ys),w=max(...xs)-x,h=max(...ys)-y
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    const s=c.getContext('2d')
    s.translate(-x,-y);s.clip(new Path2D(path))
    s.drawImage(atlas,x,y+y0,w,h,x,y,w,h)
    // Blouse panel underneath the rolled sleeve in the left profile.
    if(key==='blouse'){
      const patch=document.createElement('canvas'),mat=patch.getContext('2d')
      patch.width=100;patch.height=173
      mat.drawImage(atlas,357,215,66,156,0,0,100,173)
      mat.globalCompositeOperation='destination-in'
      for(const [x,y] of [[22,0],[0,62]]){
        const edge=mat.createLinearGradient(0,0,x,y)
        edge.addColorStop(0,'transparent');edge.addColorStop(1,'#000')
        mat.fillStyle=edge;mat.fillRect(0,0,100,173)
      }
      s.drawImage(patch,272,205)
    }
    cloth[key]={c,x,y,key}
  }
  const b=document.createElement('canvas'),s=b.getContext('2d',{willReadFrequently:true})
  b.width=368;b.height=501
  s.drawImage(atlas,155,364,368,501,0,0,368,501)
  cloth.fabric=s.getImageData(0,0,368,501).data
  cloth.c=b;cloth.ctx=s
  poses.set(atlas,cloth)
  return cloth
}
// The lids close over the eyes. Timings are independent of footfalls.
const eyes={
  face:[[328,85,11],[366,85,11]],cheek:[[1345,84,10],[1376,85,6]],
  side:[[263,83,7]],profile:[[798,86,7]]
}
function bone(ctx,tile,x0,y0,x1,y1,p,q,thickness=1,lids=0){
  const u=x1-x0,v=y1-y0,dx=q[0]-p[0],dy=q[1]-p[1]
  const fore=hypot(dx,dy)/hypot(u,v)
  if(fore<.000025)return
  ctx.save()
  ctx.translate(p[0],p[1])
  ctx.rotate(atan2(dy,dx))
  ctx.scale(fore,thickness*(p[2]+q[2])/(2*616))
  ctx.rotate(-atan2(v,u))
  ctx.drawImage(tile.c,tile.x-x0,tile.y-y0)
  if(lids>0)for(const [x,y,r] of eyes[tile.key])blink(ctx,x-x0,y-y0,r,lids)
  ctx.restore()
}
function space(depth,angle){
  const c=cos(angle),s=sin(angle)
  return (x,y,z=0)=>{
    const near=c*z-s*x,k=depth/max(.31,depth-near)
    return [(x*c+z*s)*k,(y+1.56)*k-1.56,k,near]
  }
}

function leg(ctx,tex,point,l,angle){
  const {x,z,lift,heel}=l
  const p=point(x,-lift-heel-.065,z-.034)
  const knee=point(x*1.35,-.445-lift*.39,z*.47+.05+lift*.94)
  const a=point(x,-lift-heel-.025,z-.079),b=point(x,-lift-.019,z+.125)
  const front=cos(angle)>=0
  const u=point(x,-lift-heel-.043,z-.024)
  const v=point(x,-lift-heel-.002,z-.024)
  const s=sin(angle)
  if(!front&&abs(s)<=.47){
    // Roll through the sole while the heel lifts but the toe still bears load.
    const tip=point(x,-lift-.023,z+.098)
    ctx.lineWidth=.050*u[2];ctx.lineCap='round'
    ctx.strokeStyle='#251919'
    ctx.beginPath();ctx.moveTo(u[0],u[1]+.014*u[2]);ctx.lineTo(tip[0],tip[1]);ctx.stroke()
  }
  // The calf extends under the skirt and meets the open heel of the flat.
  const sh=ctx.createLinearGradient(p[0]-.045*p[2],p[1],p[0]+.045*p[2],p[1])
  sh.addColorStop(0,'#935f46');sh.addColorStop(.7,'#e5ad87');sh.addColorStop(1,'#b07557')
  ctx.strokeStyle=sh
  ctx.lineWidth=.057*p[2];ctx.lineCap='round'
  ctx.beginPath();ctx.moveTo(knee[0],knee[1]);ctx.lineTo(u[0],u[1]);ctx.stroke()
  const calf=point(x*1.1,-.26-lift*.4,z*.68+.042)
  if(!front&&abs(s)<.62){
    bone(ctx,tex.ankle,1207,873,1212,953,calf,u,x>0?1:-1)
  }else bone(ctx,tex.calf,717,855,727,945,calf,u,.91)
  if(abs(s)>(front ? .38 : .47)){
    bone(ctx,tex.shoe,695,964,834,973,a,b,s>0?1:-1)
  }else if(front)bone(ctx,tex.flat,317,954,317,985,u,v,1.08)
  else {
    bone(ctx,tex.heel,1211,949,1211,988,[u[0],u[1]-.017*u[2],u[2]],v,x>0?1:-1)
  }
}

// Sample pleated cloth on a hanging set of elliptical rings. The calves
// separate the hem along the stride and the free folds trail the pelvis.
// The camera-facing tangents change as the visitor overtakes the bicycle.
function skirt(ctx,tex,point,left,right,depth,angle,phase,sway,bob){
  const sa=sin(angle),ca=cos(angle)
  const n=20,m=16,mesh=[]
  let x0=1,y0=1,x1=-1,y1=-2
  for(let j=0;j<=m;j++){
    const v=j?(.046+(j-1)*.954/(m-1)):0,h=v*v,opening=smooth(v),k=sin(PI*v)
    const w=.117+.086*v+.031*sin(PI*sqrt(v))
    const z=.096+.056*v+.022*k+abs(left.z-right.z)*.32*opening
    const cx=sway*(1-.5*v)+.019*sin(phase-1.6*v)*h
    const cz=-.014-.018*v+(left.z+right.z)*.31*v
    const ox=(-sa*depth-cx)/w,oz=(ca*depth-cz)/z
    const normal=atan2(ox,oz),limit=Math.acos(cut(1/hypot(ox,oz)))
    const edge=302-69*sqrt(v),end=408+71*v
    const row=[]
    for(let i=0;i<=n;i++){
      const u=i/n,a=normal+(2*u-1)*limit,side=sin(a)
      const fold=18*a+1.5*v+.63*v*sin(phase-v)
      const calf=side>0?left:right
      const pressure=max(0,cos(a)*calf.z)*sin(PI*v)
      const perturb=.009*v*cos(fold)+.009*h*sin(2*phase-4*a)+.027*pressure
      const raise=(.007*sin(fold)+.012*sin(phase-2*a)+.022*sin(phase-v)*side+.21*calf.lift)*h
      const up=-1.027+.708*v+bob*(1-.36*v)-raise
      const [x,y]=point(cx+(w+perturb)*side,up,cz+(z+perturb)*cos(a))
      x0=min(x0,x);y0=min(y0,y);x1=max(x1,x);y1=max(y1,y)
      const q=.5-.5*cos(u*PI)
      const textureX=edge+(end-edge)*q
      const textureY=370+v*468
      const light=1.03+.16*sin(fold)+.083*cos(a+.4)+.084*sin(phase-1.2*v+a)+.43*pressure
      row.push({x,y,u:textureX-155,v:textureY-364,light})
    }
    mesh.push(row)
  }
  const {a,b}=ctx.getTransform()
  const scale=min(362,max(128,hypot(a,b)),362/(x1-x0),496/(y1-y0))
  const width=ceil(scale*(x1-x0))+2,height=ceil(scale*(y1-y0))+2
  const {ctx:s,c,fabric:src}=tex
  let data=tex.screen
  if(!data){
    data=tex.screen=s.createImageData(c.width,c.height)
  }
  const out=data.data
  out.fill(0)
  for(const row of mesh)for(const p of row){
    p.x=(p.x-x0)*scale+1;p.y=(p.y-y0)*scale+1
  }
  function triangle(a,b,d){
    const ux=b.x-a.x,uy=b.y-a.y,vx=d.x-a.x,vy=d.y-a.y
    const det=ux*vy-uy*vx
    if(abs(det)<.001)return
    const lo=floor(min(a.x,b.x,d.x)),hi=ceil(max(a.x,b.x,d.x))
    const top=floor(min(a.y,b.y,d.y)),bottom=ceil(max(a.y,b.y,d.y))
    for(let y=top;y<bottom;y++)for(let x=lo;x<hi;x++){
      const p=((x-a.x)*vy-(y-a.y)*vx)/det,q=((y-a.y)*ux-(x-a.x)*uy)/det
      if(p<-.002||q<-.002||p+q>1.002)continue
      const v=a.v+(b.v-a.v)*p+(d.v-a.v)*q
      let u=a.u+(b.u-a.u)*p+(d.u-a.u)*q
      if(v<24&&ca<.22)u=145+.27*(u-139)
      const light=a.light+p*(b.light-a.light)+q*(d.light-a.light)
      const i=u|0,j=v|0,du=u-i,dv=v-j
      let k=1472*y+x*4,l=1472*j+i*4
      for(let m=0;m<3;m++,k++,l++){
        const a=src[l]+(src[l+4]-src[l])*du
        const b=src[l+1472]+(src[l+1476]-src[l+1472])*du
        out[k]=light*(a+(b-a)*dv)
      }
      out[k]=255
    }
  }
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const a=mesh[j][i],b=mesh[j][i+1],d=mesh[j+1][i],e=mesh[j+1][i+1]
    triangle(a,b,d);triangle(d,b,e)
  }
  // One-pixel coverage on oblique hems and the waistline, without
  // supersampling the whole cloth or reading back the display canvas.
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
    const i=1472*y+x*4+3
    if(!out[i])continue
    const n=(!out[i-1472])+(!out[i+1472])+(!out[i-4])+(!out[i+4])
    if(n)out[i]=n===1?222:145
  }
  s.putImageData(data,0,0,0,0,width+2,height+2)
  ctx.drawImage(c,0,0,width,height,x0-1/scale,y0-1/scale,width/scale,height/scale)
}

function armature(t,d,depth,angle,grip){
  const point=space(depth,angle),phase=stridePhase(d)
  const sway=.016*cos(phase-1.94)
  const bob=.012*cos(2*phase-.66)+.0016*sin(t*2.9)
  const lean=sway+.012*sin(phase-.6)
  const shoulder=[lean-.139,-1.255+bob-.006*cos(phase),.006]
  const target=[-.415,-1.07,.145]
  const [x,y,z]=target.map((v,i)=>v-shoulder[i])
  const radius=hypot(x,y,z),u=x/radius,v=y/radius,w=z/radius
  const forward=(.244**2-.315**2+radius*radius)/(2*radius)
  const bend=sqrt(max(0,.244**2-forward**2))
  const pole=[-.64,.92,-.65],dot=pole[0]*u+pole[1]*v+pole[2]*w
  const a=pole[0]-u*dot,b=pole[1]-v*dot,c=pole[2]-w*dot
  const k=bend/hypot(a,b,c)
  const e=[shoulder[0]+u*forward+a*k,shoulder[1]+v*forward+b*k,shoulder[2]+w*forward+c*k]
  const E=point(...e),P=point(...shoulder),G=point(...target)
  // The sleeve rounds the shoulder. Its visible seam moves inward
  // on the hidden side of the torso before disappearing behind the chest.
  if(angle<0){
    const side=smooth(cut(min((-angle-.60)/.36,(1.72+angle)/.39)))
    P[0]+=.033*side
    P[1]+=.019*side
  }
  if(grip){G[0]=grip[0];G[1]=grip[1]}
  const W=point(...target.map((v,i)=>v*.81+e[i]*.19))
  return {point,phase,sway,bob,lean,E,P,G,W}
}
function grasp(ctx,tex,{E,P,W,G},angle,onlyHand=false){
  const sign=angle>1.17?-1:1
  if(!onlyHand){
    if(cos(angle)<-.05){
      // Three-quarter rear occludes the further palm with the upper arm.
      grasp(ctx,tex,{E,P,W,G},angle,true)
    }
    ctx.lineWidth=.047*P[2];ctx.lineCap='round';ctx.strokeStyle='#c9a992'
    ctx.beginPath();ctx.moveTo(P[0],P[1]);ctx.lineTo(E[0],E[1]);ctx.stroke()
    ctx.strokeStyle='#ce9877';ctx.lineWidth=.044*(E[2]+W[2])/2
    ctx.beginPath();ctx.moveTo(E[0],E[1]);ctx.lineTo(W[0],W[1]);ctx.lineTo(G[0],G[1]);ctx.stroke()
    if(cos(angle)<-.05)bone(ctx,tex.reach,1415,340,1469,381,E,W,angle>0?-1:1)
    else bone(ctx,tex.fore,174,331,108,377,E,W,sign)
    if(cos(angle)<-.05)bone(ctx,tex.cuff,1331,226,1401,339,P,E,angle>0?-1:1)
    else bone(ctx,tex.sleeve,249,203,175,333,P,E,sign)
  }
  if(!onlyHand&&cos(angle)<-.05)return
  const x=G[0]-W[0],y=G[1]-W[1]
  const norm=hypot(x,y)
  const U=[G[0]-.045*G[2],G[1]-.015*G[2],G[2]]
  if(norm>.0002){
    U[0]=G[0]-.045*G[2]*x/norm
    U[1]=G[1]-.045*G[2]*y/norm
  }
  if(cos(angle)<-.05)bone(ctx,tex.hold,1469,381,1496,389,U,G,angle>0?-1:1)
  else bone(ctx,tex.fist,118,372,89,384,U,G,sign)
}
function loose(ctx,tex,point,left,lean,bob){
  const forward=-cos(TAU*(left.u-.03))
  const P=point(lean+.135,-1.265+bob,.025*forward)
  const E=point(lean+.164,-1.024+bob-.021*forward**2,-.032+.094*forward)
  const W=point(lean+.169,-.76+bob-.079*(forward+.17)**2,.084+.164*forward)
  ctx.strokeStyle='#cab6a0';ctx.lineWidth=.061*P[2];ctx.lineCap='round'
  ctx.beginPath();ctx.moveTo(P[0],P[1]);ctx.lineTo(E[0],E[1]);ctx.stroke()
  bone(ctx,tex.hand,320,399,280,579,E,W,.96)
  bone(ctx,tex.left,333,225,323,393,P,E)
}
function bag(ctx,tex,point,lean,bob,phase){
  const top=point(lean-.119,-1.290+bob,0)
  const latch=point(lean-.179,-1.05+bob*1.12,-.065+.024*cos(phase-.5))
  const bottom=point(lean-.179,-.806+bob*1.36,-.068+.042*cos(phase-1.05))
  ctx.strokeStyle='#66381d';ctx.lineWidth=.012*latch[2];ctx.lineCap='round'
  ctx.beginPath();ctx.moveTo(top[0],top[1]);ctx.lineTo(latch[0],latch[1]);ctx.stroke()
  bone(ctx,tex.strap,278,181,253,334,top,latch)
  bone(ctx,tex.tote,1318,330,1355,497,latch,bottom,.88)
}
function portrait(ctx,tex,pose,angle,t){
  const {point,lean,bob,sway}=pose
  const q=point(lean,-1.332+bob)
  const p=point(sway,-.956+bob)
  p[1]+=.010*(1-abs(cos(angle)))
  const a=abs(angle)
  ctx.strokeStyle='#d2bdaf'
  ctx.lineWidth=.050;ctx.lineCap='round'
  const u=point(lean-.115,-1.250+bob),v=point(lean+.110,-1.256+bob)
  ctx.beginPath();ctx.moveTo(u[0],u[1]);ctx.lineTo(q[0],q[1]+.045);ctx.lineTo(v[0],v[1]);ctx.stroke()
  ctx.strokeStyle='#ab7555';ctx.lineWidth=.071
  ctx.beginPath();ctx.moveTo(q[0],q[1]-.02);ctx.lineTo(q[0],q[1]+.012);ctx.stroke()
  ctx.strokeStyle='#1f181a';ctx.lineWidth=.058
  ctx.beginPath();ctx.moveTo(p[0]-.062,p[1]);ctx.lineTo(p[0]+.062,p[1]);ctx.stroke()
  // The garment rotates at the shoulders before the gaze settles.
  const taper=1-.15*sin(a)
  if(a<.97)bone(ctx,tex.front,351,168,351,388,q,p,taper)
  else if(a<2.18)bone(ctx,tex.blouse,314,172,300,378,q,p,(angle<0?1:-1)*(1+.12*abs(cos(a))))
  else bone(ctx,tex.rear,1232,170,1232,386,q,p,1-.10*sin(a))
  const top=point(lean+.009*sin(.96*t),-1.576+bob+.003*cos(2*t+.2),.016+.004*cos(2.4*t))
  const cycle=t%11.67
  const gap=min(abs(cycle-2.27),abs(cycle-6.72),abs(cycle-10.14))
  const lids=smooth(cut((.10-gap)*16))
  if(a<.44)bone(ctx,tex.face,351,166,351,9,q,top,1,lids)
  else if(a<1.145)bone(ctx,tex.cheek,1320,168,1320,10,q,top,angle>0?1:-1,lids)
  else if(a<2.18){
    if(angle<0)bone(ctx,tex.side,321,168,321,8,q,top,1,lids)
    else bone(ctx,tex.profile,739,171,739,13,q,top,1,lids)
  }else if(a<2.78)bone(ctx,tex.glance,765,173,765,7,q,top,angle<0?1:-1)
  else bone(ctx,tex.back,1232,171,1232,10,q,top,.96)
}
export function rider(ctx,atlas,t,d,depth,angle,grip,shadow){
  const pose=armature(t,d,depth,angle,grip),tex=setup(atlas)
  const {point,sway,bob,lean,phase}=pose
  // Rear and front rigs have opposite x axes.
  const left=step(d,-1),right=step(d,1)
  left.x=-left.x;right.x=-right.x
  const near=sin(angle)>.21
  ctx.save()
  const feet=[left,right].sort((a,b)=>point(a.x,0,a.z)[3]-point(b.x,0,b.z)[3])
  if(shadow)for(const foot of feet){
    for(const z of [-.072,0,.053,.106]){
      const [x,y,k]=point(foot.x,0,foot.z+z)
      const opacity=.8*cut(1-(foot.lift+foot.heel*cut((.105-z)/.175))/.08)
      if(opacity>0)shadow(ctx,x,y,.079*k,(.016+.048/depth)*k,opacity)
    }
  }
  for(const foot of feet)leg(ctx,tex,point,foot,angle)
  if(near)loose(ctx,tex,point,left,lean,bob)
  else {
    bag(ctx,tex,point,lean,bob,phase)
    grasp(ctx,tex,pose,angle)
  }
  portrait(ctx,tex,pose,angle,t)
  skirt(ctx,tex,point,left,right,depth,angle,phase,sway,bob)
  if(near){
    bag(ctx,tex,point,lean,bob,phase)
    grasp(ctx,tex,pose,angle)
  }else loose(ctx,tex,point,left,lean,bob)
  ctx.restore()
}
export function fingers(ctx,atlas,t,d,depth,angle,grip){
  const pose=armature(t,d,depth,angle,grip)
  grasp(ctx,setup(atlas),pose,angle,true)
}
