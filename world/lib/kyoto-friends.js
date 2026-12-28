// Both men use one skeleton rotating about the hips. Metres above ground,
// eye height 1.56 m. The 1.28 m stride and stance intervals match the
// north plate on every bearing, including when walking backwards past them.
import {portraitHead} from './cinema-head.js'
import {clothBuffer,drawCloth} from './cinema-cloth.js'
const {abs,sin,cos,min,max,hypot,sqrt,PI}=Math
const TAU=2*PI
const clip=x=>min(1,max(0,x))
const smooth=x=>{const s=clip(x);return s*s*(3-2*s)}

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
  const c=cos(roll),s=sin(roll)
  function foot(h,at){
    return [x,lift+h*c-(at-pivot)*s,z+pivot+(at-pivot)*c+h*s]
  }
  const ankle=pack?foot(.09,-.058):foot(.083,-.002)
  const dx=ankle[0]-hip[0],dy=ankle[1]-hip[1],dz=ankle[2]-hip[2]
  const r=hypot(dy,dz),length=pack?.449:.416
  const bend=sqrt(max(0,length**2-((pack?dx*dx:0)+r*r)*.25))/r
  const knee=[hip[0]+dx*.5+(pack?0:side*.012),hip[1]+dy*.5+dz*bend,hip[2]+dz*.5-dy*bend]
  return {side,hip,knee,ankle,foot,u}
}

// Fabric and skin colours come from the front and right-side strips of
// friends.webp. Move the sample centre with the contour of the cloth in the
// source. All rows use the same angular seam, under the arm or inside a leg.
function swatches(pack,front){
  function wrap(w,h,sample,navy=false){
    const rgba=new Uint8ClampedArray(w*h*4)
    for(let i=0;i<w;i++){
      const a=i/w*TAU,x=sin(a),z=cos(a)
      for(let j=0;j<h;j++){
        const v=j/(h-1),k=4*(i+w*j)
        const [u,y,s,t,weight]=sample(x,z,v)
        const f=4*((u|0)+688*((y-148)|0))
        const b=4*((s|0)+688*((t-148)|0))
        // Never sample the transparent margin between adjacent clothes,
        // particularly around the fingertips, cuff and toe at a grazing angle.
        const mix=front[b+3]<205?0:front[f+3]<205?1:weight
        for(let l=0;l<3;l++)rgba[k+l]=front[f+l]+mix*(front[b+l]-front[f+l])
        // Keep the rear sleeve in the same open shade as the navy back.
        if(navy&&z<0){
          rgba[k]+=7*z
          rgba[k+2]-=5*z
        }
      }
    }
    return {rgba,w,h,wrap:true}
  }
  const sleeve=wrap(112,242,(x,z,v)=>{
    const y=206+(pack?310:299)*v
    const centre=pack?55-19*v-9*sin(PI*v):68-27*v-7*sin(PI*v)
    const side=pack?542+44*v-12*sin(PI*v):517+39*v-12*sin(PI*v)
    const half=(pack?23:20)-8*smooth((v-.82)/.12)
    return [centre-x*13,y,side+half*z,y+(pack?1:7)*v,smooth((x+.07)/.8)]
  },!pack)
  const hand=wrap(72,74,(x,z,v)=>{
    const centre=pack?40:43
    const half=1-.54*smooth((v-.73)/.27)
    const fx=centre+v*3-x*12*half,fy=(pack?518:507)+62*v
    const sx=(pack?592:565)+3*v+19*z*half,sy=(pack?527:520)+53*v
    return [fx,fy,sx,sy,smooth((x+.4)/1.01)]
  })
  const trouser=wrap(148,264,(x,z,v)=>{
    const y=509+v*(pack?421:416)
    const centre=(pack?115:128)-(pack?14:19)*smooth(v/.56)
    const side=(pack?539:523)-(pack?32:42)*smooth(v/.9)
    const width=31-12*smooth(v/.64)
    return [centre-width*x,y,side+width*z,max(565,y),smooth((abs(x)-.54)/.45)*smooth(v/.25)]
  })
  const boot=wrap(156,72,(x,z,v)=>{
    // The tongue is visible from above, the leather quarters from the side.
    const u=(pack?105:113)+x*23-13*z
    const y=(pack?928:922)+45*smooth(v/.73)+5*z
    const s=(pack?557:523)+z*(pack?70:72)
    const t=(pack?964:954)+10*z+17*v
    return [u,y,s,t,1-smooth((z+.55)/.76)*smooth((.77-v)/.24)]
  })
  // The backpack harness is its own ribbon. Reusing the buckle here keeps
  // it in place instead of baking a dark shape into an armpit.
  const harness=pack&&wrap(32,192,(x,z,v)=>{
    const centre=240+16*smooth(v/.54)-4*smooth((v-.67)/.33)
    const half=8-5*smooth((v-.52)/.13)
    const y=192+132*v
    return [centre+half*x,y,centre+half*x,y,0]
  })
  return {sleeve,hand,trouser,boot,harness}
}

// Orthogonal sections of a continuous articulated sleeve, trousers and
// hand. Each frame transports the ring around the joint bisector. The
// flexor side gathers as the limb bends while the outer seam lengthens.
const sleeveShape=[
  [-.146,.014],[-.117,.035],[-.05,.048],[.11,.054],[.32,.052],
  [.72,.045],[.91,.045],[1,.046],[1.09,.043],[1.27,.043],
  [1.57,.039],[1.81,.038],[1.92,.037],[2,.035]
]
const trouserShape=[
  [-.06,.044],[0,.062],[.18,.078],[.55,.069],[.86,.057],[.96,.057],
  [1,.058],[1.08,.055],[1.31,.055],[1.52,.053],[1.84,.045],[1.95,.046],[2.04,.043]
]
const handShape=[[-.16,.025],[0,.026],[.39,.031],[.64,.027],[.82,.024],[.95,.017],[1,.009]]

const circles=new Map()
function circle(sides){
  if(!circles.has(sides)){
    const loop=[]
    for(let i=0;i<=sides;i++){
      const a=TAU*i/sides
      loop.push({u:i/sides,x:sin(a),z:cos(a),seam:sin(5*a)})
    }
    circles.set(sides,loop)
  }
  return circles.get(sides)
}

function limb(parts,point,sides,texture,shape,side,a,b,c){
  const fingers=!c,leg=shape===trouserShape
  const vertices=[],loop=circle(sides)
  const target=c||b
  const first=Math.atan2(b[2]-a[2],a[1]-b[1])
  const last=fingers?first:Math.atan2(c[2]-b[2],b[1]-c[1])
  const flex=min(1,abs(last-first))
  for(const [k,r] of shape){
    const hi=min(k,1),lo=max(0,k-1)
    const x=a[0]+(b[0]-a[0])*hi+(target[0]-b[0])*lo
    const y=a[1]+(b[1]-a[1])*hi+(target[1]-b[1])*lo
    const z=a[2]+(b[2]-a[2])*hi+(target[2]-b[2])*lo
    const angle=(first+(last-first)*smooth((k-.67)/.66))*(leg?smooth(k/.54):1)
    const st=sin(angle),ct=cos(angle)
    const gather=flex*smooth(1-abs(k-1)*3)
    const fold=cos((k-1)*27)*gather
    const v=fingers?clip(k):clip((k+.1)/2.1)
    const back=leg?-1:1
    const curl=fingers?.018*side*smooth((k-.53)/.48):0
    const thickness=fingers?1.44:leg?.89+.24*smooth(k/.52):1.13
    for(const q of loop){
      const creased=fold*max(0,q.z*back)
      const radius=r*(1+.051*creased+(fingers?0:.026*q.seam))
      const dx=q.x*radius*(fingers?.84:1)-curl
      const dz=q.z*radius*thickness
      const u=side>0?q.u:1-q.u
      const light=.97+.093*q.x+.047*q.z+.15*creased+.022*q.seam
      vertices.push(point(x+dx,y+st*dz,z+ct*dz,u,v,light))
    }
  }
  parts.push({vertices,texture,sides,cap:true,bottomCap:true})
}

// Boot rings are attached to the same rolling contact used by the shadow.
// The sole and the upper therefore never change graphics as the camera
// crosses the old front / profile boundary.
const shoeShape=[
  // longitudinal centre, half-length, half-width, height, texture row
  [.255,.189,.033,.116,0],[.30,.3,.042,.095,.15],
  [.445,.428,.048,.077,.30],[.495,.489,.05,.058,.54],
  [.5,.498,.051,.035,.83],[.5,.5,.051,.023,.99]
]
function footwear(parts,point,sides,textures,pack,l){
  const toe=pack?.143:.177,heel=pack?-.127:-.065
  const loop=circle(sides)
  const vertices=[]
  function ring(centre,half,width,height,v){
    for(const q of loop){
      const u=centre+half*q.z
      const lateral=q.x*width*(1+.38*q.z*q.z)+l.side*(u-.3)*.016
      const h=height-.015*smooth((u-.38)/.46)*smooth((height-.022)/.036)
      const [x,y,z]=l.foot(h,heel+(toe-heel)*u)
      vertices.push(point(x+lateral,y,z,q.u,v,.96+.124*q.x+.053*q.z))
    }
  }
  for(const row of shoeShape)ring(...row)
  parts.push({vertices,texture:textures.boot,sides,cap:true})
  const start=vertices.length
  ring(.5,.501,.052,.023,0)
  ring(.5,.501,.052,.006,.56)
  ring(.5,.498,.05,.002,1)
  parts.push({vertices:vertices.splice(start),sides,texture:rubber,bottomCap:true})
}
const rubber={w:2,h:4,rgba:new Uint8Array([
  153,125,94,255,153,125,94,255,224,201,170,255,224,201,170,255,
  192,164,132,255,192,164,132,255,53,39,30,255,53,39,30,255
])}

// Wrap both references around one body. The atlas supplies the front and
// sides of the cloth, figures.webp supplies the back of each coat and bag.
// Unwrap once, never read pixels from the displayed canvas. The shoulder
// harness is fixed to the torso, the load below it can swing independently.
const suits=new WeakMap()
function suit(kind,img,plate){
  let pair=suits.get(img)
  if(!pair)suits.set(img,pair={})
  if(pair[kind]&&pair[kind].plate===plate)return pair[kind]
  const pack=kind==='pack'
  const c=document.createElement('canvas'),s=c.getContext('2d',{willReadFrequently:true})
  c.width=688;c.height=865
  const y=pack?1024:0
  // The original plate has much less resolution. Interpolate its cloth
  // before projection, especially on the diagonal strap and stitching.
  if(plate)s.drawImage(plate,446,520,180,128,0,0,540,384)
  const back=s.getImageData(0,0,540,384).data
  s.clearRect(0,0,688,865)
  s.drawImage(img,0,148+y,344,865,0,0,344,865)
  s.drawImage(img,688,148+y,344,865,344,0,344,865)
  const front=s.getImageData(0,0,688,865).data
  function map(bag,w,h){
    const rgba=new Uint8ClampedArray(w*h*4)
    const ring=Array.from({length:w},(_,i)=>{
      const a=i/w*TAU,x=sin(a),z=cos(a)
      // Blend fabric only near the side seam. In particular there can be
      // no second buckle, pocket or strap superimposed on the first one.
      const rear=!bag?smooth((.18-z)/.41):pack?smooth((-z-.45)/.43):smooth((-x-.58)/.35)
      return {x,z,rear:plate?rear:0}
    })
    for(let j=0;j<h;j++){
      const v=j/(h-1),shoulder=smooth(v/.19)
      const width=shoulder*(1-.116*sin(PI*v))+(1-shoulder)*.34
      const backWeight=1-smooth((v-.085)/.052)
      const round=.69+.31*smooth(v/.24)
      for(let i=0;i<w;i++){
        const {x,z,rear}=ring[i],k=4*(i+w*j)
        let fx,fy,bx,by,mix=rear
        if(!bag){
          fx=(pack?166:172)-x*(pack?100:94)*width
          fy=(pack?159:163)+v*(pack?340:352)
          bx=(pack?482:582)+x*width*(pack?31:27)
          by=(pack?524:527)+v*(pack?115:112)
          // Replace material concealed by the bags. Repainting them into
          // the cloth would leave a duplicate behind on each backswing.
          if(pack){
            mix*=backWeight
            fx=166-64*x*width
          }else{
            if(v>.504&&x>-.22)bx=565+.3*(bx-582)
            if(v>.725&&x>.68)fx=116+19*(1-x)
          }
        }else if(pack){
          fx=344+92+42*z*round
          fy=264+214*v
          bx=477+24.5*x*round
          by=550+75*v
        }else{
          fx=344+126+36*x-14*v
          fy=417+104*v+11*x
          bx=592+7*v+10*x
          by=596+9*x+29*v
        }
        const f=4*((fx|0)+688*((fy-148)|0))
        const b=4*((3*(bx-446)|0)+540*(3*(by-520)|0))
        // Continue the harness over the shoulder around to the satchel.
        let band=2
        if(!bag&&!pack){
          if(z<0&&v>.477&&v<.75)band=(x+.082-(v-.49)*2.65)/.095
          if(z>=0&&v>.711&&v<.847)band=(x-.733-(v-.711)*3.17)/.109
        }
        for(let l=0;l<3;l++){
          const albedo=front[f+l]*(1-mix)+back[b+l]*mix
          rgba[k+l]=abs(band)<1?front[4*(688*183+153+Math.round(band*9))+l]*.9:albedo
        }
      }
    }
    return {rgba,w,h}
  }
  return pair[kind]={plate,pool:[],buffer:clothBuffer(328,822),body:map(false,416,256),bag:map(true,208,156),
    ...swatches(pack,front)}
}

// The shoulders counter-rotate relative to the hips. The harness stays
// anchored at the collar while each load reacts to the previous footfall.
function jacket(parts,cloth,pack,point,base,sway,lean,roll,phase,n){
  let vertices=[]
  function vertex(x,y,z,u,v,light){vertices.push(point(x,y,z,u,v,light))}
  const levels=n>=16?[0,.055,.12,.19,.3,.45,.6,.77,.91,.98,1]:[0,.085,.15,.37,.69,.94,1]
  const ring=circle(n)
  const h=pack?.567:.595
  const swing=sin(phase-.58)
  for(const v of levels){
    const shoulders=smooth(v/.153),a=1-v
    const width=.055+shoulders*((pack?.134:.128)-.019*sin(PI*v))
    // Let the lower jacket hang over the moving thigh. A narrow, rigid
    // waist previously allowed the fabric of a lifted leg to emerge above it.
    const thick=.043+.079*shoulders-.016*v+.04*smooth((v-.74)/.26)
    const twist=.115*cos(phase-.49)*(1-1.6*v)
    const ct=cos(twist),st=sin(twist)
    for(const {u,x,z} of ring){
      const b=u*TAU
      const wave=sin(13*b+3*v+cos(phase+b)*v)
      const w=width+.003*wave*v
      const y=base+h-v*(h+.034)+x*roll*a-.013*x*x*shoulders+.003*wave*v*v
      const push=.023*cos(phase-.22)*x*smooth((v-.82)/.18)
      vertex(lean*a+sway*v+ct*w*x+st*thick*z,y,.039*a+ct*thick*z-st*w*x-push,u,v,
        .98+.059*z+.055*x+.043*v*wave-.11*x*x*sin(v*PI))
    }
  }
  parts.push({vertices,texture:cloth.body,sides:n})
  // Continue the trousers between the hips, beneath the moving hem.
  vertices=[]
  const seat=circle(10)
  for(const [dy,w,d,v] of [[.013,.129,.072,.07],[-.07,.113,.079,.13],[-.105,.056,.046,.16]]){
    for(const {u,x,z} of seat)vertex(sway+w*x,base+dy,d*z-.012,u,v,.78+.07*z)
  }
  parts.push({vertices,texture:cloth.trouser,sides:10,bottomCap:true})
  vertices=[]
  const bounce=.011*sin(phase*2-.85)
  for(const v of levels){
    const round=.68+.32*smooth(v/.19)-.18*smooth((v-.91)/.09)
    const width=(pack?.145:.124)*round
    const thick=(pack?.082:.057)*round
    const x=pack?lean+(sway-lean+.014*swing)*v:sway+.115+.046*v+.009*swing*v
    const z=pack?-.104-.082*v-.009*swing*v:-.112+.075*v+.019*cos(phase-1.3)*v
    const y=base+(pack?.457:.241)-v*(pack?.415:.242)+bounce*v
    for(const {u,x:bx,z:bz} of ring){
      const dx=width*bx,dz=thick*bz
      vertex(x+(pack?dx:dx*.52-dz*.854),y+roll*bx*.54-(pack?0:.044*bx),
        z+(pack?dz:dx*.854+dz*.52),u,v,.94+.08*bx+.12*(.5-v))
    }
  }
  parts.push({vertices,texture:cloth.bag,sides:n,cap:true,bottomCap:true})
  if(pack)for(const side of [-1,1]){
    // Fit the padded strap over the shoulder and lead the narrow webbing
    // under the moving arm. Only its tail follows the backpack bounce.
    vertices=[]
    for(const [x,y,z,half,v,tilt] of straps){
      for(const r of [-1,0,1]){
        const dr=half*r
        const bend=side*.013*cos(phase-.49)
        const pull=smooth((v-.7)/.3)
        vertex(lean+(sway-lean)*pull+side*(x+dr*cos(tilt)),
          base+y+roll*side*(1-pull)+bounce*pull-.002*abs(r)-.45*dr*smooth(1-abs(v-.28)/.24),
          z+dr*sin(tilt)-bend*(1-pull),.5-.211*r,v,.98+.11*(r===0)+.032*side)
      }
    }
    parts.push({vertices,texture:cloth.harness,sides:2,doubleSided:true})
  }
}

const straps=[
  [.085,.401,-.146,.024,0,.32],[.108,.477,-.086,.026,.13,.33],
  [.122,.506,-.037,.026,.21,.23],[.124,.526,.011,.026,.27,.12],
  [.122,.526,.076,.027,.33,-.21],[.119,.494,.124,.026,.39,-.47],
  [.119,.431,.141,.025,.46,-.57],[.125,.36,.127,.023,.55,-.58],
  [.137,.294,.108,.019,.62,-.69],[.151,.227,.092,.012,.71,-.86],
  [.179,.16,.03,.012,.79,-1.23],[.18,.11,-.041,.012,.86,-1.96],
  [.128,.077,-.166,.013,1,-2.61]
]

export function friend(ctx,atlas,kind,t,d,depth,angle,shadow,plate){
  const pack=kind==='pack'
  const cosine=cos(angle),sine=sin(angle)
  const dist=max(.58,depth)
  // Recycle projected vertices between frames. Each actor has its own pool
  // because the draw call can hold several thousand vertices concurrently.
  const cloth=suit(kind,atlas,plate)
  let used=0
  const p=(x,y,z=0,u,v,light)=>{
    const toward=z*cosine+x*sine
    const s=dist/max(dist*.54,dist-toward)
    const q=cloth.pool[used]??(cloth.pool[used]={})
    used++
    q.x=(z*sine-x*cosine)*s;q.y=(1.56-y)*s-1.56
    q.s=s;q.toward=toward;q.u=u;q.v=v;q.light=light
    return q
  }
  const phase=TAU*(d/1.28+(pack?.07:.24))
  const base=pack?.899-.018*cos(phase*2-.5):.852-.016*cos(phase*2-.32)
  const sway=pack?-.024*sin(phase-.23):-.026*sin(phase-.31)
  const lean=sway+.012*sin(phase+.42)+.003*sin(1.47*t)
  const roll=.012*cos(phase+.38)
  const legs=[-1,1].map(side=>joints(pack,d,side,[sway+side*(pack?.084:.078),base,
    side*(pack?-.024*cos(phase):-.038*cos(phase-.35))]))
  const m=ctx.getTransform(),px=min(hypot(m.a,m.b),max(89,800/dist))
  const n=px>220?20:px>149?16:12,sides=n/2
  const parts=[]
  function arm(l){
    const side=l.side
    // Swing about a fixed shoulder. The forearm follows slightly later.
    // The messenger constrains his right arm. While talking, the free
    // hand opens out toward the other walker, independently of the step.
    const bag=!pack&&side>0
    const cue=(pack?side>0:side<0)?glance*(.5+.5*sin(2.07*t)):0
    const swing=-cos(TAU*(l.u-.052))*(bag?.69:1)
    const a=-.063+.389*swing+.093*cue
    const b=.194-.368*cos(TAU*(l.u-.084))*(bag?.63:1)+.386*cue
    const upper=pack?.259:.268,lower=pack?.248:.236
    const high=base+(pack?.462:.486)+roll*side
    const front=.021+swing*.024
    const shoulder=[lean+side*.166,high,front-.012]
    const ey=high-upper*cos(a),ez=front+upper*sin(a)
    const wy=ey-lower*cos(b),wz=ez+lower*sin(b)
    const reach=.216+.035*cue+(bag?.042:0)
    const elbow=[lean+side*(.203+.017*cue+(bag?.022:0)),ey,ez]
    const wrist=[lean+side*reach,wy,wz]
    const bend=.069+.46*b+.065*sin(phase-.85)
    const hand=[lean+side*(reach+.012*cue),wy-.126*cos(bend),wz+.126*sin(bend)]
    limb(parts,p,sides,cloth.sleeve,sleeveShape,side,shoulder,elbow,wrist)
    limb(parts,p,min(sides,8),cloth.hand,handShape,side,wrist,hand)
  }
  const neck=p(lean,base+(pack?.55:.578),.039)
  // Look toward the companion briefly. The second glance follows the
  // first rather than synchronizing two identical movements.
  const glance=smooth((sin(.917*t+(pack?-.5:.18)+.41*sin(.39*t))-.65)/.3)
  const yaw=(pack?.31:-.28)*glance+.05*sin(.87*t+phase*.14)
  const head=p(lean+.006*sin(t*.71)+.038*sin(yaw),
    base+(pack?.797:.823)-.007*glance,.051+.008*sin(t*1.1)+.01*glance)
  ctx.save()
  // The heel lifts before the toe. Keep the dark contact patch tied to
  // the supporting end of the shoe as the observer walks past.
  if(shadow)for(const l of legs){
    for(const z of [-.07,.006,.084,.144]){
      const [x,y,t]=l.foot(0,z),q=p(x,0,t)
      const weight=.78*clip(1-y/.095)
      if(weight>0)shadow(ctx,q.x,q.y,.09*q.s,(.018+.046/dist)*q.s,weight)
    }
  }
  portraitHead(ctx,kind,atlas,Math.atan2(sin(angle-yaw),cos(angle-yaw)),t,neck,head)
  jacket(parts,cloth,pack,p,base,sway,lean,roll,phase,n)
  for(const l of legs){
    arm(l)
    limb(parts,p,sides,cloth.trouser,trouserShape,l.side,l.hip,l.knee,l.ankle)
    footwear(parts,p,min(n,16),cloth,pack,l)
  }
  drawCloth(ctx,cloth.buffer,parts,px)
  ctx.restore()
}
