// A steel step-through bicycle. The rider's hip axis is the local origin,
// distances in metres, -Y up, +Z forwards. The handlebar and front assembly
// share the steering pivot. Wheels roll by travel, not by elapsed time.
const {sin,cos,hypot,sqrt,min,max,abs,ceil,floor,PI}=Math
const TAU=2*PI, axle=-.66, front=.435, rear=-.625, radius=.34
const buffers=new WeakMap()
const unit=x=>max(0,min(1,x))
const chrome=0,rubber=1,leather=2,steel=3,cream=4,amber=5,red=6,brass=7

// The steel reflects a warm shop, cool sky and dark paving. A small normal
// lookup keeps this local software pass independent of a second GPU context.
let paint
function lights(){
  const lut=new Uint32Array(8*4096)
  const pigment=(r,g,b)=>min(255,r)|min(255,g)<<8|min(255,b)<<16
  for(let i=0;i<4096;i++){
    const x=(i%64-31.5)/32,y=((i>>6)-31.5)/32
    const z=sqrt(max(0,1-x*x-y*y))
    const h=-2*y*z+.23*(1-2*z*z)
    const sun=max(0,z*.80-x*.48-y*.36)
    const up=unit(.33-.66*y+x*.13),glare=sun**60*195
    const sky=unit(6*(h-.43)),sash=unit(1-abs(h-.12)*12)
    const bounce=unit(1-abs(h+.62)*8)*(.65+.25*x)
    const edge=unit((1-z)**4*1.6)
    const glow=glare+42*edge
    const silver=28+47*up+sky*(121+34*x)+sash*136+bounce*135+glow
    const clay=20+59*up+.5*glow
    lut[i]=pigment(silver+10,silver*.93+10*sky,silver*.83+43*sky)
    lut[i+4096]=pigment(19+up*30+.21*glow,15+up*28+.19*glow,16+up*26+.17*glow)
    lut[i+8192]=pigment(clay+14,clay*.66+3,clay*.46+4)
    lut[i+12288]=pigment(15+silver*.75,12+silver*.72,12+silver*.7)
    lut[i+16384]=pigment(103+up*105+glow,88+up*92+glow,65+up*80+glow)
    lut[i+20480]=pigment(131+up*151+glow,56+up*84+glow,5+up*25+glow)
    lut[i+24576]=pigment(97+up*124+glow,4+.54*glow,9+.45*glow)
    lut[i+28672]=pigment(68+silver*.62,42+silver*.44,26+silver*.33)
  }
  return lut
}

function buffer(ctx,w,h){
  let b=buffers.get(ctx)
  if(b&&b.w>=w&&b.h>=h)return b
  const c=document.createElement('canvas')
  c.width=w=ceil(w/64)*64;c.height=h=ceil(h/64)*64
  const painter=c.getContext('2d',{willReadFrequently:true})
  const image=painter.createImageData(w,h)
  b={w,h,painter,c,image,pixels:new Uint32Array(image.data.buffer),z:new Float32Array(w*h)}
  buffers.set(ctx,b)
  return b
}

function camera(t,d,depth,angle){
  const ca=cos(angle),sa=sin(angle),turn=.026*sin(2.49*d)+.012*sin(4.1*d)
  const ct=cos(turn),st=sin(turn)
  const sway=.011*sin(5.61*d)+.003*sin(1.7*t)
  function project(x,y,z,steer=false){
    if(steer){
      const offset=z-.26
      z=offset*ct-x*st+.26
      x=x*ct+offset*st
    }
    const u=axle+x+sway
    const near=ca*z-sa*u
    const k=depth/max(.31,depth-near)
    return [(u*ca+z*sa)*k,(1.56+y)*k-1.56,near,k]
  }
  return project
}

// Pin-sharp little tubes also cover the laced spokes and rims. Depth testing
// their analytic cross-sections keeps near and far spokes on the correct side
// of the fork, even when the rolling wheels become edge-on.
function raster(ctx,project){
  let l=Infinity,r=-Infinity,u=Infinity,b=-Infinity
  function include([x,y,,k]){
    const a=.071*k
    l=min(l,x-a);r=max(r,x+a);u=min(u,y-a);b=max(b,y+a)
  }
  for(const z of [front,rear]){
    for(let i=0;i<40;i++){
      const a=i*TAU/40
      include(project(0,-radius+.36*cos(a),z+.36*sin(a),z===front))
    }
    for(const side of [-1,1])include(project(.075*side,-radius,z,z===front))
  }
  // Along the near plane the basket's widest projected point can lie
  // between its far edge and its centre, especially when passing closely.
  for(let i=0;i<24;i++)for(const q of [0,1])include(project(...hoop(q,i/24),true))
  for(const side of [-1,1]){
    include(project(.314*side,-1.07,.145,true))
    include(project(.12*side,-.93,-.5))
    include(project(.18*side,-.151,-.11))
  }
  const m=ctx.getTransform(),actual=hypot(m.a,m.b)
  // Limit memory even if a camera comes very close to the bike.
  const scale=min(max(105,actual*1.13),596/(r-l),524/(b-u))
  const width=ceil((r-l)*scale)+2,height=ceil((b-u)*scale)+2
  const {w,c,painter,image,pixels,z}=buffer(ctx,width,height)
  pixels.fill(0,0,w*(height+1));z.fill(-10,0,w*height)
  const lut=paint??=lights()
  function p(x,y,d,s){
    const v=project(x,y,d,s)
    v[0]=(v[0]-l)*scale+1;v[1]=(v[1]-u)*scale+1
    v[3]*=scale
    return v
  }

  function tube(A,B,rad,material,smooth=false){
    const ax=A[0],ay=A[1],az=A[2],dx=B[0]-ax,dy=B[1]-ay,dz=B[2]-az
    const length=sqrt(dx*dx+dy*dy),inv=length>1e-5?1/length:0
    const sx=dx*inv,sy=dy*inv,front=dz*.5*(A[3]+B[3])
    const tilt=front/max(.01,sqrt(length*length+front*front)),stretch=min(2.4,1/sqrt(1-tilt*tilt))
    const maxR=rad*max(A[3],B[3])+.8
    const y0=max(0,floor(min(ay,B[1])-maxR)),y1=min(height-1,ceil(max(ay,B[1])+maxR))
    const minX=max(0,floor(min(ax,B[0])-maxR)),maxX=min(width-1,ceil(max(ax,B[0])+maxR))
    const oblique=abs(sy)>.12,step=oblique?dx/dy:0,band=oblique?maxR/abs(sy):0
    for(let y=y0;y<=y1;y++){
      const v=y+.5-ay,centre=ax+step*v
      const x0=oblique?max(minX,floor(centre-band)):minX
      const x1=oblique?min(maxX,ceil(centre+band)):maxX
      for(let x=x0;x<=x1;x++){
        const s=x+.5-ax,q=unit((sx*s+sy*v)*inv)
        const rx=s-dx*q,ry=v-dy*q
        const dist2=rx*rx+ry*ry
        if(dist2>maxR*maxR)continue
        const k=B[3]+q*(A[3]-B[3]),radius=A[3]*B[3]/k*rad
        const dist=sqrt(dist2)
        const opacity=min(1,radius+.52-dist,2*radius)
        if(opacity<.02)continue
        const m=1/max(.62,radius),across=(ry*sx-rx*sy)*m
        const nx=smooth?-sy*across:rx*m,ny=smooth?sx*across:ry*m
        const nz=sqrt(max(0,1-nx*nx-ny*ny))
        const j=x+w*y,near=az+dz*(q*A[3]/k)+rad*nz*stretch
        const behind=near<z[j]
        if(behind&&(pixels[j]>>>24)===255)continue
        if(!behind)z[j]=near
        const shift=smooth||q>0&&q<1?tilt*nz:0
        const tx=(63*unit(.5+.5*(nx-sx*shift)))|0
        const ty=(63*unit(.5+.5*(ny-sy*shift)))|0
        const color=lut[tx+64*ty+4096*material]
        if((!behind&&opacity>.98)||!pixels[j])pixels[j]=color|((255*opacity)|0)<<24
        else{
          const bg=pixels[j]
          const before=bg>>>24,total=before+(255-before)*opacity
          const a=((behind?total-before:255*opacity)/total*256)|0,d=256-a
          pixels[j]=((((color&0xff00ff)*a+(bg&0xff00ff)*d)>>>8)&0xff00ff)|
            ((((color&0xff00)*a+(bg&0xff00)*d)>>>8)&0xff00)|(total<<24)
        }
      }
    }
  }
  function line(a,b,rad,material,steer=false){
    tube(p(a[0],a[1],a[2],steer),p(b[0],b[1],b[2],steer),rad,material)
  }
  function path(points,rad,material,steer=false){
    const at=v=>p(v[0],v[1],v[2],steer)
    let a=at(points[0])
    for(let i=1;i<points.length;i++){
      const b=at(points[i])
      tube(a,b,rad,material,true);a=b
    }
  }
  function finish(){
    painter.putImageData(image,0,0,0,0,width+1,height+1)
    ctx.drawImage(c,0,0,width,height,l-1/scale,u-1/scale,width/scale,height/scale)
  }
  function wicker(point){
    // Two triangles per strip. The weave is attached to the basket's own
    // coordinates, including its darker visible inner lining.
    const n=28,top=[],bottom=[]
    for(let i=0;i<n;i++){
      const a=i*TAU/n
      const shade=.78+.18*cos(a)+.11*sin(a)
      const uv=q=>[...p(...point(q,i/n),true),shade]
      top.push(uv(1));bottom.push(uv(0))
    }
    function facet(a,b,c,flip){
      const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1]
      const det=dx*ey-dy*ex
      if(abs(det)<.01)return
      const minX=max(0,floor(min(a[0],b[0],c[0]))),maxX=min(width,ceil(max(a[0],b[0],c[0])))
      const minY=max(0,floor(min(a[1],b[1],c[1]))),maxY=min(height,ceil(max(a[1],b[1],c[1])))
      const light=det>0?1:.52
      const contrast=.81*unit(abs(det)/540)
      for(let y=minY;y<maxY;y++)for(let x=minX;x<maxX;x++){
        const left=x+.5-a[0],high=y+.5-a[1]
        const u=(left*ey-high*ex)/det,v=(high*dx-left*dy)/det
        if(u<0||v<0||u+v>1)continue
        const k=x+w*y,near=a[2]+(b[2]-a[2])*u+(c[2]-a[2])*v
        if(near<z[k])continue
        const s=(flip?1-u:u)*2,h=(flip?1-v:v)*24
        const band=h-(h|0),warp=abs(s-(s|0)-.5)
        const overlap=((s|0)+(h|0))%2===0
        const weft=.62+.78*min(band/.39,(1-band)/.61)
        const reed=weft+unit((warp-.28)/.13)*((overlap?1.23:.82)-weft)
        const brightness=light*(a[4]+(b[4]-a[4])*u)*(1+contrast*(reed-1))
        pixels[k]=(156*brightness)|((97*brightness)<<8)|((63*brightness)<<16)|0xff000000
        z[k]=near
      }
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      facet(top[i],top[j],bottom[i],false)
      facet(bottom[j],bottom[i],top[j],true)
    }
  }
  return {line,path,finish,wicker,detail:actual>180}
}

// Cross-three lacing. Hub caps, side stripes, valve stems and the rear amber
// reflector rotate with the rim. The mudguard and its stays do not.
function wheel({line,path,detail},center,phase){
  const steer=center===front
  const seg=(a,b,r,m)=>line(a,b,r,m,steer)
  const at=(theta,r,x=0)=>[x,-radius-r*cos(theta),center+r*sin(theta)]
  const ring=(r,width,m,x=0,from=0,to=TAU)=>{
    const pts=[],n=ceil((detail?52:26)*(to-from)/TAU)
    for(let i=0;i<=n;i++)pts.push(at(from+(to-from)*i/n,r,x))
    path(pts,width,m,steer)
  }
  const count=detail?28:16
  for(let i=0;i<count;i++){
    const a=phase+i*TAU/count,side=i%2?1:-1
    seg(at(a+(i%4<2?.83:-.83),.023,.035*side),at(a,.296),detail?.00118:.0016,steel)
    if(i===0)seg(at(a,.274),at(a,.297),.0024,rubber)
  }
  if(!steer)ring(.231,.0065,amber,0,phase-1.66,phase-1.54)
  seg(at(0,0,-.077),at(0,0,.077),steer?.018:.029,steel)
  for(const side of [-1,1]){
    seg(at(0,0,.029*side),at(0,0,.036*side),.028,chrome)
    seg(at(0,0,.065*side),at(0,0,.074*side),.013,chrome)
  }
  ring(.321,.019,rubber)
  ring(.294,.0095,chrome)
  if(detail)for(const side of [-1,1])ring(.309,.002,cream,.014*side)
  const a=steer?-1.57:-1.71,b=steer?.99:1.04
  ring(.341,.021,chrome,0,a,b)
  for(const side of [-1,1]){
    ring(.335,.006,steel,.017*side,a,b)
    seg(at(0,0,.054*side),at(-1.22,.344,.024*side),.003,chrome)
  }
  if(!steer){
    ring(.359,.019,steel,0,-1.47,-1.39)
    ring(.371,.015,red,0,-1.47,-1.39)
  }
}

function frame({line,path,detail}){
  // Crank, low arch, head tube, seat tube and saddle rails.
  const hub=[0,-.296,-.156]
  path([[0,-.76,.303],[0,-.462,.161],[0,-.386,.102],hub],.024,steel)
  path([[0,-.295,-.156],[0,-.745,-.283]],.019,steel)
  path([[0,-.741,-.283],[0,-.847,-.315]],.013,chrome)
  path([[0,-.676,.336],[0,-.858,.271]],.023,chrome)
  const arch=[]
  for(let i=0;i<=12;i++){
    const q=i/12
    arch.push([0,-.786+.53*q-.237*q*q,.305-.531*q])
  }
  path(arch,.014,steel)
  for(const side of [-1,1]){
    const rearAxle=[.054*side,-radius,rear]
    line(hub,rearAxle,.009,steel)
    line([.02*side,-.701,-.272],rearAxle,.008,steel)
    line(rearAxle,[.064*side,-.741,-.779],.005,chrome)
    path([[.02*side,-.726,-.284],[.067*side,-.743,-.453],[.067*side,-.743,-.824]],.006,chrome)
    path([[.02*side,-.842,-.272],[.058*side,-.841,-.384],[.058*side,-.868,-.398]],.005,steel)
  }
  for(const z of [-.445,-.581,-.714,-.824])line([-.067,-.743,z],[.067,-.743,z],.005,chrome)
  // Vary the width through the leather seat, preserving the narrow nose.
  for(let i=0;i<=15;i++){
    const u=i/15,x=.026+.055*(1-ease((u-.22)/.65)),z=-.436+.197*u
    const y=-.876+.013*sin(PI*u)
    line([-x,y,z],[x,y,z],.024,leather)
  }
  if(detail)for(const side of [-1,1]){
    path([[side*.106,-.877,-.435],[side*.106,-.868,-.395],[side*.091,-.864,-.343],
      [side*.052,-.869,-.298],[side*.05,-.878,-.243]],.0022,brass)
    line([side*.105,-.873,-.414],[side*.105,-.873,-.41],.0045,chrome)
  }
  // Chain and cranks are stationary while the freewheel rolls.
  const cog=[-.069,-.296,-.156],teeth=[]
  for(let i=0;i<=28;i++)teeth.push([cog[0],cog[1]+.085*sin(i*TAU/28),cog[2]+.085*cos(i*TAU/28)])
  path(teeth,.008,steel)
  for(let i=0;i<28;i+=7)line(cog,teeth[i],.006,steel)
  path([[-.069,-.383,-.158],[-.069,-.381,rear],[-.069,-.297,rear],[-.069,-.21,-.156]],.003,rubber)
  line([-.069,-.381,rear],[-.069,-.356,-.155],.022,steel)
  line([-.095,-.296,-.156],[.094,-.296,-.156],.018,steel)
  for(const sign of [-1,1]){
    const y=-.296+.114*sign,z=-.156+.113*sign,x=.088*sign
    line([x,-.296,-.156],[x,y,z],.012,chrome)
    for(const dir of [-1,1])line([x,y,z+.023*dir],[x+.09*sign,y,z+.023*dir],.01,rubber)
    line([x,y,z],[x+.094*sign,y,z],.01,chrome)
    if(detail)line([x+.065*sign,y,z+.032],[x+.037*sign,y,z+.032],.006,amber)
  }
}

function ease(v){v=unit(v);return v*v*(3-2*v)}

function bars({line,path,detail}){
  const seg=(a,b,r,m)=>line(a,b,r,m,true)
  const stem=[0,-.998,.247]
  seg([0,-.839,.27],stem,.011,chrome)
  seg([0,-.842,.27],[0,-.871,.266],.018,steel)
  seg([-.034,-1,.247],[.034,-1,.247],.015,chrome)
  for(const side of [-1,1]){
    const at=(w,y,z)=>[w*side,y,z]
    path([[0,-.682,.331],at(.048,-.643,.343),at(.055,-.452,.394),at(.055,-.371,.418),at(.055,-.34,front)],.012,chrome,true)
    path([stem,at(.094,-1.008,.242),at(.158,-1.061,.214),at(.192,-1.07,.19),at(.29,-1.07,.11)],.011,chrome,true)
    seg(at(.198,-1.07,.185),at(.286,-1.07,.111),.016,rubber)
    seg(at(.285,-1.07,.112),at(.293,-1.07,.106),.015,chrome)
    path([at(.183,-1.064,.197),at(.199,-1.041,.232),at(.26,-1.039,.194),at(.293,-1.042,.174)],.005,steel,true)
    if(detail){
      // Brake cable, curved away from the handle.
      const cable=[]
      for(let i=0;i<=9;i++){
        const f=i/9
        cable.push(at(.189*(1-f),-1.043+.335*f*f,.226+.20*sin(f*PI)+.121*f))
      }
      path(cable,.002,rubber,true)
      seg(at(.053,-.34,front),at(.126,-.747,.576),.004,steel)
    }
  }
  seg([.146,-1.053,.212],[.146,-1.076,.212],.022,chrome)
  seg([.146,-1.076,.212],[.146,-1.084,.212],.017,chrome)
}

function hoop(q,i){
  return [(.155+.059*q)*sin(i*TAU),-.754-.224*q,.488+(.117+.055*q)*cos(i*TAU)]
}
function basket({line,path,detail,wicker}){
  const n=detail?32:22
  wicker(hoop)
  for(let i=0;i<n;i+=4)line(hoop(0,i/n),hoop(1,i/n),.0025,brass,true)
  for(const q of [0,.025,.97,1]){
    const loop=[]
    for(let i=0;i<=n;i++)loop.push(hoop(q,i/n))
    path(loop,.0055,q===1?chrome:leather,true)
  }
  // Nickel headlamp and amber glass under the basket.
  line([0,-.727,.564],[0,-.727,.658],.034,chrome,true)
  line([0,-.727,.676],[0,-.727,.678],.025,cream,true)
}

export function cycle(ctx,t,d,depth,angle,paintBike=true){
  const project=camera(t,d,depth,angle)
  const [x,y,toward]=project(.245,-1.07,.145,true)
  if(paintBike){
    const brush=raster(ctx,project)
    wheel(brush,rear,d/radius)
    wheel(brush,front,d/radius+1.3)
    frame(brush);bars(brush);basket(brush)
    brush.finish()
  }
  // Preserve axial depth for the articulated wrist, even on a handlebar turn.
  return [x,y,toward]
}
