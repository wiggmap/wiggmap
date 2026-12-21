// Both men use one skeleton rotating about the hips. Metres above ground,
// eye height 1.56 m. The 1.28 m stride and stance intervals match the
// north plate on every bearing, including when walking backwards past them.
import {portraitHead} from './cinema-head.js'
const {abs,sin,cos,min,max,hypot,sqrt,PI}=Math
const TAU=2*PI
const clip=x=>min(1,max(0,x))
const smooth=x=>{const s=clip(x);return s*s*(3-2*s)}

// Limb materials are cut from the front and right-side strips.
const origin=[168,0,1030,0,150,0,1030]
const panels={
  coat:[
    ['arm',0,230,221,214,356,'M204 292 Q207 208 232 199 Q258 198 251 294 L242 373 Q220 396 195 372Z'],
    ['cuff',0,214,356,208,503,'M196 349 Q217 340 243 354 L224 498 L192 511 Q184 490 196 349Z'],
    ['hand',0,208,503,218,573,'M194 507 L222 501 Q237 518 232 565 L228 561 Q234 590 212 580 Q188 572 194 507Z'],
    ['thigh',0,295,520,282,728,'M247 510 L343 510 Q340 602 315 730 L253 742Z'],
    ['calf',0,282,722,280,923,'M255 711 Q288 700 315 722 L306 916 L260 928 Q232 837 255 711Z'],
    ['toe',0,277,928,262,992,'M233 973 Q247 965 263 926 Q280 911 303 928 L308 965 L287 991 L232 988Z'],
    ['sole',2,1134,986,1290,986,'M1131 960 L1144 948 Q1182 954 1201 926 Q1268 969 1288 966 Q1302 994 1267 993 L1133 991Z'],
  ],
  pack:[
    ['arm',4,202,226,194,365,'M208 204 Q220 202 213 262 L216 368 Q192 393 170 373 Q177 215 208 204Z'],
    ['cuff',4,194,365,186,516,'M166 353 L214 350 L203 514 L173 521 Q152 414 166 353Z'],
    ['hand',4,186,516,199,590,'M175 521 L201 514 Q221 535 217 576 L211 572 L216 595 Q167 580 175 521Z'],
    ['thigh',4,265,509,257,733,'M220 497 L320 497 L287 748 L224 741Z'],
    ['calf',4,257,731,252,930,'M225 721 Q266 733 287 721 L279 930 L229 931 Q207 832 225 721Z'],
    ['toe',4,256,934,236,995,'M207 976 Q227 962 233 931 Q257 920 277 939 L282 977 L262 998 L209 996Z'],
    ['sole',6,1166,994,1323,994,'M1164 965 Q1207 957 1232 937 Q1274 970 1322 969 L1325 994 Q1240 1004 1164 996Z'],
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
  s.drawImage(img,x+col%4*344-origin[col],y+(col>3?1024:0),w,h,x,y,w,h)
  const region={sheet,x,y}
  cache.set(id,region)
  return region
}
function draw(c,patch,ax,ay,bx,by,a,b,width){
  const u=bx-ax,v=by-ay,dx=b.x-a.x,dy=b.y-a.y
  const n=u*u+v*v
  const w=(a.s+b.s)*.5*width/(sqrt(n)*max(.0001,hypot(dx,dy)))
  c.save()
  c.transform(dx*u/n+dy*v*w,dy*u/n-dx*v*w,dx*v/n-dy*u*w,dy*v/n+dx*u*w,a.x,a.y)
  c.translate(-ax,-ay)
  c.drawImage(patch.sheet,patch.x,patch.y)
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
  c.width=688;c.height=396
  const y=pack?1024:0
  // The original plate has much less resolution. Interpolate its cloth
  // before projection, especially on the diagonal strap and stitching.
  if(plate)s.drawImage(plate,446,520,180,128,0,0,540,384)
  const back=s.getImageData(0,0,540,384).data
  s.clearRect(0,0,688,396)
  s.drawImage(img,0,148+y,344,396,0,0,344,396)
  s.drawImage(img,688,148+y,344,396,344,0,344,396)
  const front=s.getImageData(0,0,688,396).data
  function map(bag,w,h){
    const rgba=new Uint8ClampedArray(w*h*4)
    const ring=Array.from({length:w},(_,i)=>{
      const a=i/w*TAU,x=sin(a),z=cos(a)
      // Blend fabric only near the side seam. In particular there can be
      // no second buckle, pocket or strap superimposed on the first one.
      const rear=!bag?smooth((.18-z)/.41):pack?smooth((-z-.45)/.43):smooth((-z-.23)/.33)
      return {x,z,rear:plate?rear:0,flank:smooth((.44-z)/.51)}
    })
    for(let j=0;j<h;j++){
      const v=j/(h-1),shoulder=smooth(v/.19)
      const width=shoulder*(1-.116*sin(PI*v))+(1-shoulder)*.34
      const backWeight=1-smooth((v-.135)/.08)
      const flankWeight=smooth((v-.124)/.12)
      const round=.69+.31*smooth(v/.24)
      for(let i=0;i<w;i++){
        const {x,z,rear,flank}=ring[i],k=4*(i+w*j)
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
            fx+=(163-61*x-fx)*flank*flankWeight
            if(v>.58)fx=max(87,min(241,fx))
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
          fx=344+125+41*(z-.5*x)-18*v
          fy=414+88*v+13*(z-.5*x)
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
  const screen=s.createImageData(244,376)
  c.width=screen.width;c.height=screen.height
  const depth=new Float32Array(screen.width*screen.height)
  return pair[kind]={plate,c,s,screen,depth,body:map(false,416,256),bag:map(true,208,156)}
}

// Scan-convert the two volumes into one small depth buffer. The nearer
// triangle wins even where a bag wraps around the flank or hides the hip.
// Geometry, seams and the body's yaw stay continuous through ±π.
function jacket(ctx,cloth,pack,point,base,sway,lean,roll,phase,distance){
  const {c,s,screen,depth}=cloth
  const vertices=[]
  let x0=1,y0=1,x1=-1,y1=-2
  function vertex(x,y,z,u,v,light){
    const q=point(x,y,z)
    q.u=u;q.v=v;q.light=light
    x0=min(x0,q.x);y0=min(y0,q.y);x1=max(x1,q.x);y1=max(y1,q.y)
    vertices.push(q)
  }
  // Match cloth density to apparent size on the street. Preserve detail
  // near eye level while keeping distant companions affordable on mobile.
  const near=ctx.getTransform(),px=min(hypot(near.a,near.b),max(108,920/distance))
  const n=px>220?24:16
  const levels=[0,.055,.12,.19,.3,.45,.6,.77,.91,.98,1]
  const h=pack?.567:.595
  const swing=sin(phase-.58)
  for(const v of levels){
    const shoulders=smooth(v/.153),a=1-v
    const width=.055+shoulders*((pack?.134:.128)-.019*sin(PI*v))
    const thick=.043+.079*shoulders-.016*v
    const twist=.115*cos(phase-.49)*(1-1.6*v)
    const ct=cos(twist),st=sin(twist)
    for(let i=0;i<=n;i++){
      const u=i/n,b=u*TAU
      const x=sin(b),z=cos(b)
      const wave=sin(13*b+3*v+cos(phase+b)*v)
      const w=width+.003*wave*v
      const y=base+h-v*(h+.034)+x*roll*a-.013*x*x*shoulders+.003*wave*v*v
      vertex(lean*a+sway*v+ct*w*x+st*thick*z,y,.039*a+ct*thick*z-st*w*x,u,v,
        .97+.059*z+.055*x+.043*v*wave)
    }
  }
  const rows=vertices.length
  const bounce=.011*sin(phase*2-.85)
  for(const v of levels){
    const round=.68+.32*smooth(v/.19)-.18*smooth((v-.91)/.09)
    const width=(pack?.145:.124)*round
    const thick=(pack?.082:.057)*round
    const x=pack?lean+(sway-lean+.014*swing)*v:sway+.099+.068*v+.009*swing*v
    const z=pack?-.104-.051*v-.009*swing*v:-.078+.063*v+.019*cos(phase-1.3)*v
    const y=base+(pack?.457:.241)-v*(pack?.415:.242)+bounce*v
    for(let i=0;i<=n;i++){
      const u=i/n,b=u*TAU
      const bx=sin(b),bz=cos(b)
      const dx=width*bx,dz=thick*bz
      vertex(x+(pack?dx:dx*.52-dz*.854),y+roll*bx*.54-(pack?0:.044*bx),
        z+(pack?dz:dx*.854+dz*.52),u,v,.94+.08*bx+.12*(.5-v))
    }
  }
  const scale=min(px,(c.width-3)/(x1-x0),(c.height-3)/(y1-y0))
  const width=Math.ceil((x1-x0)*scale)+2,height=Math.ceil((y1-y0)*scale)+2
  const out=screen.data
  // The bilinear sampler can read a neighbouring texel outside the crop.
  // Clear a one-pixel apron so a larger previous frame leaves no ghost rim.
  out.fill(0,0,(height+1)*c.width*4)
  depth.fill(-Infinity,0,height*c.width)
  for(const q of vertices){
    q.x=(q.x-x0)*scale+1;q.y=(q.y-y0)*scale+1
  }
  const stride=c.width
  function triangle(a,b,d,tex,cap=false){
    const bx=b.x-a.x,by=b.y-a.y,dx=d.x-a.x,dy=d.y-a.y
    const det=bx*dy-by*dx
    if(cap?abs(det)<.001:det>-.001)return
    const {w,h,rgba}=tex
    const l=min(a.x,b.x,d.x)|0,r=max(a.x,b.x,d.x)|0
    const top=min(a.y,b.y,d.y)|0,bottom=max(a.y,b.y,d.y)|0
    for(let y=top;y<=bottom;y++)for(let x=l;x<=r;x++){
      const m=((x+.5-a.x)*dy-(y+.5-a.y)*dx)/det
      const n=((y+.5-a.y)*bx-(x+.5-a.x)*by)/det
      if(m<-.002||n<-.002||m+n>1.002)continue
      const k=y*stride+x,z=a.toward+m*(b.toward-a.toward)+n*(d.toward-a.toward)
      if(z<=depth[k])continue
      depth[k]=z
      const u=clip(a.u+m*(b.u-a.u)+n*(d.u-a.u))*(w-1.001)
      const v=clip(a.v+m*(b.v-a.v)+n*(d.v-a.v))*(h-1.001)
      const X=u|0,Y=v|0,du=u-X,dv=v-Y
      const light=a.light+m*(b.light-a.light)+n*(d.light-a.light)
      for(let j=0;j<3;j++){
        const p=4*(X+Y*w)+j,q=p+4*w
        const l=rgba[p]+du*(rgba[p+4]-rgba[p])
        const r=rgba[q]+du*(rgba[q+4]-rgba[q])
        out[4*k+j]=light*(l+dv*(r-l))
      }
      out[4*k+3]=255
    }
  }
  for(const offset of [0,rows]){
    const tex=offset?cloth.bag:cloth.body
    if(offset){
      for(let i=1;i<n-1;i++)triangle(vertices[offset],vertices[offset+i],vertices[offset+i+1],tex,true)
    }
    for(let j=0;j<levels.length-1;j++)for(let i=0;i<n;i++){
      const k=offset+j*(n+1)+i
      const a=vertices[k],b=vertices[k+1],d=vertices[k+n+1],e=vertices[k+n+2]
      triangle(a,b,d,tex);triangle(d,b,e,tex)
    }
  }
  s.putImageData(screen,0,0,0,0,width+1,height+1)
  ctx.drawImage(c,0,0,width,height,x0-1/scale,y0-1/scale,width/scale,height/scale)
}

export function friend(ctx,atlas,kind,t,d,depth,angle,shadow,plate){
  const pack=kind==='pack'
  const dir=angle<0?-1:1
  const cosine=cos(angle),sine=sin(angle)
  const dist=max(.58,depth)
  const p=(x,y,z=0)=>{
    const toward=z*cosine+x*sine
    const s=dist/max(dist*.54,dist-toward)
    return {x:(z*sine-x*cosine)*s,y:(1.56-y)*s-1.56,s,toward}
  }
  const phase=TAU*(d/1.28+(pack?.07:.24))
  const base=pack?.899-.018*cos(phase*2-.5):.852-.016*cos(phase*2-.32)
  const sway=pack?-.024*sin(phase-.23):-.026*sin(phase-.31)
  const lean=sway+.012*sin(phase+.42)+.003*sin(1.47*t)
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
    const side=smooth((abs(toe.x-heel.x)/(.5*(toe.s+heel.s))-.105)/.077)
    function profile(){
      // A lateral view exposes the length of the leather shoe. Rotate
      // around the toe as the heel lifts off the ground.
      ctx.save()
      ctx.globalAlpha*=side
      ctx.scale(dir,1)
      material('sole',{...heel,x:heel.x*dir},{...toe,x:toe.x*dir},1.06)
      ctx.restore()
    }
    if(side===1)return profile()
    const base=[],welt=[],upper=[]
    for(const [x,z] of [[-.042,.1],[-.052,.74],[-.033,.96],[0,1],[.033,.96],[.052,.74],[.042,.1],[0,0]]){
      base.push(point(x,.002,z))
      welt.push(point(x,.022,z))
      upper.push(point(x*.89,.116-.076*z,z))
    }
    const a=point(-.052,.07,.29),b=point(.052,.09,.29)
    const leather=ctx.createLinearGradient(a.x,a.y,b.x,b.y)
    leather.addColorStop(0,'#2d201d');leather.addColorStop(.64,'#79503b');leather.addColorStop(1,'#362420')
    const winding=(base[3].x-base[0].x)*(base[6].y-base[0].y)-
      (base[3].y-base[0].y)*(base[6].x-base[0].x)
    if(winding<0){
      envelope(ctx,upper.concat(welt),leather)
      envelope(ctx,base.concat(welt),'#cbad8b')
      envelope(ctx,base,'#362824')
      for(let j=1;j<=7;j++){
        const z=j*.115
        line(point(-.034,.002,z),point(.034,.002,z),.004,'#624536')
      }
    }else{
      envelope(ctx,base.concat(welt),'#dec5a4')
      envelope(ctx,upper.concat(welt),leather)
    }
    const face=point(0,.1,.26),edge=point(0,.012,.98),flip=l.side
    if(cosine>0&&edge.y>face.y+.032){
      ctx.save()
      ctx.globalAlpha*=smooth(cosine/.5)*smooth((edge.y-face.y-.032)/.033)
      ctx.scale(flip,1)
      const drift=.016*face.s
      material('toe',{...face,x:face.x*flip+drift},{...edge,x:edge.x*flip},.82)
      ctx.restore()
    }
    if(side>0)profile()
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
    const front=.026+swing*.024
    const shoulder=p(lean+side*.164,high,front)
    const ey=high-upper*cos(a),ez=front+upper*sin(a)
    const wy=ey-lower*cos(b),wz=ez+lower*sin(b)
    const reach=.216+.035*cue+(bag?.031:0)
    const elbow=p(lean+side*(.203+.017*cue+(bag?.022:0)),ey,ez)
    const wrist=p(lean+side*reach,wy,wz)
    const bend=.069+.46*b+.065*sin(phase-.85)
    const hand=p(lean+side*(reach+.012*cue),wy-.126*cos(bend),wz+.126*sin(bend))
    const fabric=pack?'#b9a499':'#222330'
    line(shoulder,elbow,.053,fabric)
    disk(elbow,.036,fabric)
    material('hand',wrist,hand,1.06*side)
    material('cuff',elbow,wrist,1.1*side)
    material('arm',shoulder,elbow,side*(pack?1.18:1.08))
  }
  const neck=p(lean,base+(pack?.55:.578),.039)
  // Look toward the companion briefly. The second glance follows the
  // first rather than synchronizing two identical movements.
  const glance=smooth((sin(.917*t+(pack?-.5:.18)+.41*sin(.39*t))-.65)/.3)
  const yaw=(pack?.31:-.28)*glance+.05*sin(.87*t+phase*.14)
  const head=p(lean+.006*sin(t*.71)+.038*sin(yaw),
    base+(pack?.797:.823)-.007*glance,.051+.008*sin(t*1.1)+.01*glance)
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
  // Cloth continues under the sleeve where shoulder and chest meet.
  for(const {side} of legs)disk(p(lean+side*.151,base+(pack?.448:.47)+roll*side,.026),
    .047,pack?'#baaa9e':'#222330')
  // The sleeve gradually moves behind the torso at a grazing angle.
  // In the overlap, draw the same material twice without altering pose.
  const weight=l=>smooth((l.side*sine+.45)/.31)
  for(const l of legs)if(weight(l)<1)arm(l)
  portraitHead(ctx,kind,atlas,Math.atan2(sin(angle-yaw),cos(angle-yaw)),t,neck,head)
  jacket(ctx,suit(kind,atlas,plate),pack,p,base,sway,lean,roll,phase,dist)
  for(const l of legs)if(weight(l)>0){
    ctx.save()
    ctx.globalAlpha*=weight(l)
    arm(l)
    ctx.restore()
  }
  ctx.restore()
}
