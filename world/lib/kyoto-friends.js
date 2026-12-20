// Front and oblique views of the two men from the north plate. The same
// 1.28 m stride and stance intervals as kyoto-pack.js and kyoto-coat.js.
// The local frame is centred on the pavement, in metres below a 1.56 m eye.
import {blink} from './kyoto-gaze.js'
const {abs,sin,cos,min,max,hypot,sqrt,PI}=Math
const TAU=2*PI
const clip=x=>min(1,max(0,x))
const smooth=x=>{const s=clip(x);return s*s*(3-2*s)}

// The atlas contains two rows of four 344 × 1024 source camera strips.
// The dark jacket has a separate left profile so its strap and messenger
// stay on the same anatomical shoulder as the camera passes the men.
const camera=[
  [168,339,164,338,515,
   'M304 175 L310 141 Q298 130 299 117 Q286 105 291 87 Q277 42 323 21 Q352 5 381 32 Q401 47 393 86 Q399 96 385 114 Q376 130 373 140 L378 173 L340 203Z',
   'M307 152 Q342 224 376 152 L384 164 Q458 186 444 222 Q420 283 433 364 L439 524 Q384 535 339 517 Q293 532 244 523 L253 402 L258 314 Q240 255 229 206 Q231 192 299 171Z'],
  [600,773,160,770,516,
   'M741 156 L748 138 Q718 107 716 77 Q713 30 756 21 Q782 8 814 34 Q838 49 828 81 L837 101 L829 105 Q833 147 803 149 L810 187 L792 180Z',
   'M740 149 L800 182 L805 164 Q861 184 863 222 L847 263 L879 515 Q853 535 825 499 Q789 535 682 516 L681 444 L694 264 Q670 203 707 185Z'],
  [1030,1207,155,1211,516,
   'M1170 154 L1177 139 Q1142 119 1141 81 Q1135 27 1193 19 Q1243 13 1269 57 L1262 84 L1273 104 L1265 111 Q1268 157 1235 146 L1235 183Z',
   'M1174 146 Q1220 153 1243 188 Q1268 241 1269 339 L1292 511 L1284 526 L1148 518 L1136 349 Q1135 207 1174 146Z'],
  [126,295,162,291,518,
   'M270 187 L265 148 Q239 147 241 109 L234 99 L242 80 Q224 47 270 24 Q325 0 349 47 Q365 75 330 138 L329 154Z',
   'M260 170 L272 192 L326 146 Q336 163 364 194 L357 301 L375 515 L328 526 L201 524 L217 371 Q204 228 226 210Z'],
  [150,315,166,316,499,
   'M280 172 L284 144 Q274 135 272 116 Q261 110 262 90 Q242 49 284 24 Q316 2 349 25 Q384 50 367 89 Q372 108 358 116 L346 139 L349 170 L316 193Z',
   'M280 150 Q316 214 349 151 L365 175 L411 197 Q398 301 403 375 L417 494 Q354 515 219 498 L228 378 Q227 299 206 205 L267 174Z'],
  [580,773,159,774,498,
   'M740 153 L746 137 Q698 77 719 47 Q744 6 794 19 Q836 23 838 72 L831 85 L836 104 Q837 145 805 147 L808 180 L751 170Z',
   'M738 152 Q761 164 805 179 L815 180 Q854 194 863 246 Q843 345 858 495 Q753 511 687 495 Q702 252 675 221 Q679 197 738 152Z'],
  [1030,1231,157,1231,493,
   'M1197 155 L1204 140 Q1163 108 1168 64 Q1175 14 1234 15 Q1298 16 1301 65 L1296 84 L1309 104 L1302 109 Q1305 155 1271 148 L1271 174Z',
   'M1199 148 L1273 175 Q1307 231 1308 360 L1320 447 L1312 495 Q1214 507 1161 500 L1174 430 L1167 274 Q1160 206 1199 148Z'],
  [594,762,156,763,516,
   'M728 177 L728 149 Q697 148 701 109 L692 104 L702 86 Q683 55 720 31 Q772 2 805 33 Q847 74 797 137 L798 149Z',
   'M722 185 L797 145 Q836 201 835 276 L830 369 L852 515 Q766 533 687 521 Q671 419 701 286Z']
]
const panels={
  coat:[
    ['arm',0,230,221,214,356,'M204 292 Q215 202 231 198 Q251 202 251 294 L242 376 Q220 395 195 376Z'],
    ['cuff',0,214,356,208,503,'M196 349 Q217 340 243 354 L224 498 L192 511 Q184 490 196 349Z'],
    ['hand',0,208,503,218,573,'M194 507 L222 501 Q237 518 232 565 L228 561 Q234 590 212 580 Q188 572 194 507Z'],
    ['thigh',0,295,520,282,728,'M247 510 L343 510 Q340 602 315 730 L253 742Z'],
    ['calf',0,282,722,280,923,'M255 711 Q288 700 315 722 L306 916 L260 928 Q232 837 255 711Z'],
    ['toe',0,277,928,262,992,'M233 973 Q247 965 263 926 Q280 911 303 928 L308 965 L287 991 L232 988Z'],
    ['sole',2,1134,986,1290,986,'M1131 960 L1144 948 Q1182 954 1201 926 Q1268 969 1288 966 Q1302 994 1267 993 L1133 991Z'],
    ['strap',0,302,342,274,398,'M293 338 L310 347 L281 402 L264 394Z'],
    ['pouch',2,1150,405,1150,536,'M1094 499 L1131 394 Q1191 400 1210 453 Q1226 565 1166 549Z']
  ],
  pack:[
    ['arm',4,215,226,194,365,'M205 208 Q223 217 217 367 Q200 387 164 378 Q183 214 205 208Z'],
    ['cuff',4,194,365,186,516,'M166 353 L214 350 L203 514 L173 521 Q152 414 166 353Z'],
    ['hand',4,186,516,199,590,'M175 521 L201 514 Q221 535 217 576 L211 572 L216 595 Q167 580 175 521Z'],
    ['thigh',4,265,509,257,733,'M220 497 L320 497 L287 748 L224 741Z'],
    ['calf',4,257,731,252,930,'M225 721 Q266 733 287 721 L279 930 L229 931 Q207 832 225 721Z'],
    ['toe',4,256,934,236,995,'M207 976 Q227 962 233 931 Q257 920 277 939 L282 977 L262 998 L209 996Z'],
    ['sole',6,1166,994,1323,994,'M1164 965 Q1207 957 1232 937 Q1274 970 1322 969 L1325 994 Q1240 1004 1164 996Z'],
    ['pouch',6,1158,246,1164,474,'M1159 253 L1140 224 L1149 219 L1168 242 L1185 423 Q1200 500 1103 487 Q1067 477 1065 400 Q1063 373 1082 369 Q1100 264 1159 253Z']
  ]
}
const loaded=new WeakMap()
function texture(img,id,col,shape){
  if(!loaded.has(img))loaded.set(img,new Map())
  const cache=loaded.get(img)
  if(cache.has(id))return cache.get(id)
  const n=shape.match(/\d+/g).map(Number)
  const X=n.filter((_,i)=>!(i%2)),Y=n.filter((_,i)=>i%2)
  const x=min(...X)-1,y=min(...Y)-1,w=max(...X)-x+1,h=max(...Y)-y+1
  const sheet=document.createElement('canvas'),s=sheet.getContext('2d')
  sheet.width=w;sheet.height=h
  s.translate(-x,-y)
  s.clip(new Path2D(shape))
  s.drawImage(img,x+col%4*344-camera[col][0],y+(col>3?1024:0),w,h,x,y,w,h)
  // The sleeve occludes part of the garment in the reference. Reveal
  // material from its other view as the elbow swings away from the torso.
  if(id.startsWith('body')){
    const fill=(x,y,w,h,view,from,top,width,height)=>{
      s.drawImage(img,view%4*344+from-camera[view][0],(view>3?1024:0)+top,width,height,x,y,w,h)
    }
    if(col===1)fill(676,405,54,127,1,754,405,42,127)
    if(col===2)fill(1135,364,128,165,0,357,337,74,178)
    if(col===3)fill(318,398,72,131,3,278,396,47,126)
    if(col===7)fill(713,328,102,202,0,360,330,71,184)
    if(col===6){
      s.clip(new Path2D('M1156 279 Q1213 344 1266 273 L1290 510 L1150 510Z'))
      fill(1150,265,142,244,4,236,262,144,244)
    }
    if(col===5)fill(681,348,54,164,5,747,342,46,164)
  }
  const region={sheet,x,y}
  cache.set(id,region)
  return region
}
function draw(c,patch,ax,ay,bx,by,a,b,width,lid=0,eyes=null){
  const u=bx-ax,v=by-ay,dx=b.x-a.x,dy=b.y-a.y
  const n=u*u+v*v
  const w=(a.s+b.s)*.5*width/(sqrt(n)*max(.0001,hypot(dx,dy)))
  c.save()
  c.transform(dx*u/n+dy*v*w,dy*u/n-dx*v*w,dx*v/n-dy*u*w,dy*v/n+dx*u*w,a.x,a.y)
  c.translate(-ax,-ay)
  c.drawImage(patch.sheet,patch.x,patch.y)
  if(lid>0)for(const x of eyes)blink(c,x,81,10,lid)
  c.restore()
}

// Support phase advances on a fixed patch of pavement. The two legs use
// their original stance durations, offsets and knee lengths even when a
// camera overtakes them. Positive lateral is the wearer's right.
function joints(pack,d,side,hip){
  const u=((d/1.28+(pack?.07:.24)+(side>0?.5:0))%1+1)%1
  const support=pack?.62:.61,p=clip((u-support)/(1-support))
  const z=1.28*((pack?.31:.274)-u+smooth(p))
  const lift=.085*sin(PI*p)**2
  const roll=pack?.88*smooth((u-.4)/.255)*(1-smooth((u-.70)/.25))-.086*(1-smooth(u/.075)+smooth((u-.92)/.08)):
      1.19*sin(PI*clip((u-.46)/.51))**2
  const x=side*(pack?.064+.019*sin(PI*p)**2:.073+.01*sin(PI*p)**2)
  const pivot=pack?(roll>0?.145:-.134):.174
  function foot(h,at){
    return [x,lift+h*cos(roll)-(at-pivot)*sin(roll),z+pivot+(at-pivot)*cos(roll)+h*sin(roll)]
  }
  const ankle=pack?foot(.09,-.058):foot(.083,-.002)
  const dx=ankle[0]-hip[0],dy=ankle[1]-hip[1],dz=ankle[2]-hip[2]
  const r=hypot(dy,dz),length=pack?.449:.416
  const bend=sqrt(max(0,length**2-((pack?dx*dx:0)+r*r)*.25))/r
  const knee=[hip[0]+dx*.5+(pack?0:side*.012),hip[1]+dy*.5+dz*bend,hip[2]+dz*.5-dy*bend]
  return {side,hip,knee,ankle,foot,u}
}

// Wrap the projected toe box, heel and welt at oblique angles. The toe and
// heel can overlap in projection when looking down toward the planted foot.
function envelope(c,pts,color){
  pts.sort((a,b)=>a.x-b.x)
  const hull=[]
  for(let turn=0;turn<2;turn++){
    const minCount=hull.length+2
    for(const a of pts){
      while(hull.length>=minCount){
        const b=hull[hull.length-1],d=hull[hull.length-2]
        if((b.x-d.x)*(a.y-d.y)>(b.y-d.y)*(a.x-d.x))break
        hull.pop()
      }
      hull.push(a)
    }
    hull.pop();pts.reverse()
  }
  c.beginPath()
  for(const a of hull)c.lineTo(a.x,a.y)
  c.closePath()
  c.fillStyle=color;c.fill()
}

export function friend(ctx,atlas,kind,t,d,depth,angle,shadow){
  const pack=kind==='pack'
  const turn=abs(angle),dir=angle<0?-1:1,profile=turn>1.17,oblique=turn>.49
  const foreshorten=smooth((turn-.17)/.84)
  const label=pack?(profile?6:oblique?5:4):(profile?(dir>0?2:7):oblique?(dir>0?1:3):0)
  const cosine=cos(angle),sine=sin(angle)
  const dist=max(1.05,depth)
  const p=(x,y,z=0)=>{
    const toward=z*cosine+x*sine
    const s=dist/max(dist*.64,dist-toward)
    return {x:(z*sine-x*cosine)*s,y:(1.56-y)*s-1.56,s,toward}
  }
  const phase=TAU*(d/1.28+(pack?.07:.24))
  const base=pack?.899-.018*cos(phase*2-.5):.852-.016*cos(phase*2-.32)
  const sway=pack?-.024*sin(phase-.23):-.026*sin(phase-.31)
  const lean=sway+.012*sin(phase+.42)
  const roll=.012*cos(phase+.38)
  const legs=[-1,1].map(side=>joints(pack,d,side,[sway+side*(pack?.084:.078),base,
    side*(pack?-.024*cos(phase):-.038*cos(phase-.35))]))
  const unit=1/585
  function material(name,a,b,width=1){
    const [,col,ax,ay,bx,by,shape]=panels[kind].find(part=>part[0]===name)
    draw(ctx,texture(atlas,kind+name,col,shape),ax,ay,bx,by,a,b,width*unit)
  }
  function disk(point,radius,color){
    ctx.fillStyle=color
    ctx.beginPath();ctx.arc(point.x,point.y,radius*point.s,0,TAU);ctx.fill()
  }
  function line(a,b,width,color){
    ctx.lineCap='round';ctx.lineWidth=width*(a.s+b.s)*.5
    ctx.strokeStyle=color
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()
  }
  function shoe(l){
    const far=pack?-.127:-.065,tip=pack?.143:.177
    function point(u,h,z){
      const [x,y,t]=l.foot(h,far+(tip-far)*z)
      return p(x+u+(z-.33)*l.side*.011,y,t)
    }
    const heel=point(0,0,0),toe=point(0,0,1)
    if(abs(toe.x-heel.x)>.159){
      // A lateral view exposes the length of the leather shoe. Rotate
      // around the toe as the heel lifts off the ground.
      ctx.save()
      ctx.scale(dir,1)
      material('sole',{...heel,x:heel.x*dir},{...toe,x:toe.x*dir},1.06)
      ctx.restore()
      return
    }
    const base=[],welt=[],upper=[]
    for(const [x,z] of [[-.042,.1],[-.052,.74],[-.033,.96],[0,1],[.033,.96],[.052,.74],[.042,.1],[0,0]]){
      base.push(point(x,.002,z))
      welt.push(point(x,.022,z))
      upper.push(point(x*.89,.116-.076*z,z))
    }
    const a=point(-.052,.07,.29),b=point(.052,.09,.29)
    const leather=ctx.createLinearGradient(a.x,a.y,b.x,b.y)
    leather.addColorStop(0,'#2d201d');leather.addColorStop(.64,'#79503b');leather.addColorStop(1,'#362420')
    envelope(ctx,base.concat(welt),'#dec5a4')
    envelope(ctx,upper.concat(welt),leather)
    const face=point(0,.1,.26),edge=point(0,.012,.98)
    const flip=oblique?-dir:l.side
    if(edge.y>face.y+.032){
      ctx.save()
      ctx.scale(flip,1)
      const drift=.016*face.s
      material('toe',{...face,x:face.x*flip+drift},{...edge,x:edge.x*flip},.82)
      ctx.restore()
    }
  }
  function leg(l){
    const a=p(...l.hip),b=p(...l.knee),c=p(...l.ankle)
    shoe(l)
    const trouser=pack?'#1f1d21':'#24222a'
    line(b,c,.076,trouser)
    disk(b,.05,trouser)
    material('calf',b,c,1.04)
    material('thigh',a,b)
  }
  function arm(l){
    const side=l.side
    const swing=-cos(TAU*(l.u-.052))
    const width=pack?.175:.168
    const shoulder=p(lean+side*(width+(.119-width)*foreshorten),base+(pack?.455:.477)+roll*side,.022+swing*.01)
    const elbow=p(lean+side*(.214-.023*foreshorten),base+.222+.023*swing*swing,.032+.123*swing)
    const wrist=p(lean+side*.225,base-.009+.05*(swing+.28)**2,.077+.226*swing)
    const hand=p(lean+side*.227,base-.13+.05*(swing+.28)**2,.105+.25*swing)
    const fabric=pack?'#b9a499':'#222330'
    line(shoulder,elbow,.075,fabric)
    disk(elbow,.042,fabric)
    material('hand',wrist,hand,1.06)
    material('cuff',elbow,wrist,1.1)
    material('arm',shoulder,elbow,pack?1:1.02)
  }
  const hip=p(sway,base-.02),neck=p(lean,base+(pack?.55:.578),.039)
  const glance=sin((pack?.71:.46)*t+(pack?.4:-.65))**10
  const head=p(lean+.006*sin(t*.71)+(pack?.013:-.012)*glance,
    base+(pack?.797:.823)-.007*glance,.051+.008*sin(t*1.1)+.01*glance)
  const body=camera[label]
  function upper(){
    const mirror=pack&&oblique&&dir<0
    const sign=mirror?-1:1
    ctx.save()
    ctx.scale(sign,1)
    const [_,nx,ny,bx,by,face,back]=body
    const a={...neck,x:neck.x*sign}
    const cycle=t%(pack?13.71:15.23)
    const blinkAt=pack?[2.67,7.01,12.35]:[1.42,6.12,10.05,14.01]
    const gap=min(...blinkAt.map(at=>abs(cycle-at)))
    const lid=oblique?0:smooth((.105-gap)*14)
    draw(ctx,texture(atlas,'head'+label,label,face),nx,ny,nx,16,a,{...head,x:head.x*sign},unit,lid,pack?[299,337]:[326,361])
    const ratio=profile?1.055:oblique?1+.16*(1-turn):1
    draw(ctx,texture(atlas,'body'+label,label,back),nx,ny,bx,by,a,{...hip,x:hip.x*sign},unit*ratio)
    ctx.restore()
  }
  ctx.save()
  const sorted=legs.slice().sort((a,b)=>p(...a.knee).toward-p(...b.knee).toward)
  // The heel lifts before the toe. Keep the dark contact patch tied to
  // the supporting end of the shoe as the observer walks past.
  if(shadow)for(const l of legs){
    for(const z of [-.07,.006,.084,.144]){
      const [x,y,t]=l.foot(0,z),q=p(x,0,t)
      const weight=.78*clip(1-y/.095)
      if(weight>0)shadow(ctx,q.x,q.y,.09*q.s,(.018+.046/dist)*q.s,weight)
    }
  }
  disk(p(sway,base),.112,'#27242a')
  for(const l of sorted)leg(l)
  if(oblique)arm(legs.find(l=>l.side!==dir))
  if(pack&&turn>.12){
    ctx.save()
    ctx.globalAlpha*=smooth((turn-.12)/.28)
    ctx.scale(dir,1)
    const a=p(lean,base+.405,-.132),b=p(sway+.009*sin(phase-.54),base+.009*sin(2*phase-.73),-.132)
    material('pouch',{...a,x:a.x*dir},{...b,x:b.x*dir},.62+.38*abs(sine))
    ctx.restore()
  }
  upper()
  if(!pack&&angle>-.49){
    ctx.save()
    ctx.globalAlpha*=smooth((angle+.49)/.29)
    const a=p(sway+.164,base+.185,-.036)
    const b=p(sway+.164+.012*sin(phase-.5),base-.026+.012*sin(phase*2-.91),-.065)
    const buckle=p(lean+.053,base+.247,.096)
    material('strap',buckle,{...a,x:a.x+.028*a.s,y:a.y+.03*a.s},.88)
    material('pouch',a,b,.46+.54*abs(sine))
    ctx.restore()
  }
  for(const l of legs)if(!oblique||l.side===dir)arm(l)
  ctx.restore()
}
