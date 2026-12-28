// A single pour. Camera calibration and articulated reliefs belong to detail/tea.
// Coordinates describe the fictional set. Time is in seconds since entering the view.
export const pourBounds=[688,100,426,472]
const [x0,y0,width,height]=pourBounds
const {cos,sin,min,max,sqrt}=Math
const tau=2*Math.PI
const sat=x=>max(0,min(1,x))
function ease(x){x=sat(x);return x*x*x*(10+x*(6*x-15))}
const lens=496/Math.tan(37.5*Math.PI/180),cx=793,cy=496
const local=(x,y,z)=>[(x-cx)*z/lens,(y-cy)*z/lens,z]
const tilt=(x,y)=>x*x+y*y
// Visible contours of skull, collar, fingers, bail, lid, spout and body.
// The space between the fingers and the lid must remain open to the shelf.
const face=`M833 270 Q821 246 833 216 Q841 196 858 181
 Q881 141 901 131 C934 107 1004 130 1019 196
 Q1040 177 1061 195 Q1070 201 1072 217 Q1096 239 1071 269
 Q1041 305 1022 279 Q1010 286 1047 325 Q1015 332 979 371
 Q969 357 956 351 Q938 369 924 370 Q914 370 909 360
 L905 353 L897 351 L896 346 Q886 345 887 339 L886 332
 Q869 337 869 324 L869 300 L865 296 C852 284 841 289 833 270Z`
const forearm=`M892 398 Q877 391 867 384 Q850 371 831 370 L789 362
 C785 361 782 368 777 373 Q765 378 761 388 L753 411
 Q751 418 757 416 Q744 430 746 451 Q746 463 754 478
 Q749 488 760 490 L760 500 Q745 497 741 501 Q738 503 739 510 L742 512
 Q757 512 762 526 Q766 537 783 533 C803 549 853 530 865 505
 Q883 467 847 443 Q843 440 844 432 L839 429 Q834 429 835 435
 Q833 411 814 402 L826 401 C847 411 871 444 892 454 L892 398Z`
const arm=forearm+`
 M759 480 Q737 449 764 416 L768 417 L780 415 L785 416 L796 413
 L805 410 L811 406 Q827 414 833 438 Q822 434 800 440
 C793 432 783 438 784 448 Q766 459 761 477Z`
const stream='M742 500 C728 511 722 534 715 564 L722 564 Q733 522 749 502Z'

function layer(){
  const target=document.createElement('canvas')
  target.width=width;target.height=height
  const ctx=target.getContext('2d',{willReadFrequently:true})
  ctx.translate(-x0,-y0)
  return ctx
}
// Reconstruct only the small slivers of occluded shelf which the motion will
// reveal. Materials come from the same shelf, without changing the source.
function backdrop(image){
  const c=layer()
  const ref=document.createElement('canvas')
  const offset=560
  ref.width=560;ref.height=height
  const src=ref.getContext('2d')
  src.drawImage(image,-offset,-y0)
  const data=src.getImageData(0,0,ref.width,height).data
  const clean=c.createImageData(width,height),pixels=clean.data
  function reflect(x,lo,hi){
    const len=hi-lo
    return lo+Math.abs(Math.abs(x-lo+len)%(2*len)-len)
  }
  function replace(d,pad,material){
    c.clearRect(x0,y0,width,height)
    const p=new Path2D(d)
    c.lineJoin='round';c.lineWidth=pad*2;c.stroke(p);c.fill(p,'evenodd')
    const mask=c.getImageData(0,0,width,height).data
    for(let i=0;i<mask.length;i+=4){
      if(!mask[i+3])continue
      const x=x0+(i/4%width),y=y0+(i/(4*width)|0)
      const [u,v,f=1]=material(x,y),j=4*(u-offset+(v-y0)*ref.width)
      pixels[i]=data[j]*f;pixels[i+1]=data[j+1]*f;pixels[i+2]=data[j+2]*f
      pixels[i+3]=mask[i+3]
    }
  }
  replace(face,4.2,(x,y)=>{
    if(y<170)return [x<950?x-93:x+91,y]
    if(y<280)return x<960?[reflect(x,819,824),y]:[reflect(x,1086,1090),y]
    if(x>963)return [x,y]
    if(y<323)return [reflect(x,828,859),y]
    if(x<=882&&y<345)return [x-55,y]
    if(y<364)return [reflect(x,884,888),reflect(y,348,361)]
    return [reflect(x,751,775),y-1]
  })
  replace('M868 320 H932 V363 H895 V344 H868Z',.3,(x,y)=>{
    if(x>881&&x<890)return [reflect(x,884,888),reflect(y,348,361)]
    return [x-55,y]
  })
  replace(forearm,4,(x,y)=>{
    if(x>=890)return [x,y]
    if(y<359)return [x-118,y]
    if(y<363)return [reflect(x,758,778),y]
    if(y<379)return [reflect(x,749,770),y-1]
    if(y<447){
      if(x<759)return [reflect(x,730,739),y]
      return [reflect(x,773,814),reflect(y,420,431),min(1.05,.86+(y-378)*.0029)]
    }
    if(y<=460)return [x<771?reflect(x,720,741):reflect(x,865,876),y]
    if(y<515){
      if(x<799)return [reflect(x,684,700),y]
      if(y<467)return [reflect(x,878,881),y]
      return [x-218,475+Math.round(.76*(y-467)),.74]
    }
    return [reflect(x,864,899),y]
  })
  replace(stream,2.1,(x,y)=>{
    if(y<=547)return [reflect(x,684,700),y]
    if(y<=562)return [reflect(x,731,738),y]
    return [x-12,y]
  })
  ref.width=ref.height=0
  return clean
}

// Build texture coordinates on a shallow pinhole mesh, in three dimensions.
// The shoulder stays behind the sleeve, the hand carries the kettle by its bail.
function shell(image,outline,xl,yt,xr,yb,vertex){
  const c=layer()
  c.clip(new Path2D(outline),'evenodd')
  c.drawImage(image,0,0)
  const rgba=c.getImageData(0,0,width,height).data
  const facets=[],rows=[]
  const step=9
  for(let y=yt;y<=yb+step;y+=step){
    const row=[]
    for(let x=xl;x<=xr+step;x+=step){
      const [z,w]=vertex(x,y)
      const [X,Y]=local(x,y,z)
      row.push({x,y,X,Y,z,w,u:0,v:0})
    }
    const last=rows.at(-1)
    if(last)for(let k=1;k<row.length;k++){
      const a=last[k-1],b=last[k],d=row[k-1],e=row[k]
      // Exclude fully transparent triangles before the first frame.
      let visible=false
      for(let y=a.y-1;y<=e.y&&!visible;y++){
        const start=(y-y0)*width+a.x-x0-1
        for(let i=0;i<step+2;i++)if(rgba[(start+i)*4+3]){visible=true;break}
      }
      if(visible)facets.push([a,b,d],[d,b,e])
    }
    rows.push(row)
  }
  return {rgba,facets,vertices:[...new Set(facets.flat())]}
}
function head(x,y){
  const oval=sqrt(max(0,1-tilt((x-932)/108,(y-244)/127)))
  const bun=sqrt(max(0,1-tilt((x-1040)/46,(y-238)/52)))
  const cheek=24*max(0,1-tilt((x-898)/42,(y-313)/47))
  const neck=ease((x-944)/32)*ease((y-274)/45)
  return [780-80*oval-36*bun-cheek,1-neck]
}
function reach(x,y){
  const iron=sqrt(max(0,1-tilt((x-814)/57,(y-490)/52)))
  const hand=sqrt(max(0,1-tilt((x-798)/56,(y-390)/38)))
  // Only the sleeve is anchored. The right edge of the iron pot must
  // travel rigidly with the hand even where the two overlap in x.
  const sleeve=ease((x-839)/54)*(1-ease((y-x+430)/20))
  return [676-58*iron-21*hand+62*sleeve,1-sleeve]
}
function rotation(pivot,rx,ry,rz){
  const cr=cos(rx),sr=sin(rx),ct=cos(ry),st=sin(ry),ca=cos(rz),sa=sin(rz)
  const [a,b,c]=pivot
  return q=>{
    const x=q.X-a,y=q.Y-b,z=q.z-c
    const j=y*cr-z*sr,k=y*sr+z*cr
    const i=x*ct+k*st,z2=k*ct-x*st
    const d=lens/(q.z+q.w*(z2-z))
    q.u=cx+(q.X+q.w*(i*ca-j*sa-x))*d
    q.v=cy+(q.Y+q.w*(i*sa+j*ca-y))*d
    return q
  }
}
function anchor(transform,shape,x,y){
  const [z,w]=shape(x,y),[X,Y]=local(x,y,z)
  return transform({X,Y,z,w})
}


// Scan-convert the relief in its local camera. Project corners
// first. Texture interpolation is affine within each small triangle. No canvas
// transforms or repeated image decodes in the rendering loop.
function raster(body,turn,pixels){
  const src=body.rgba
  for(const p of body.vertices)turn(p)
  for(const [a,b,c] of body.facets){
    const dx=b.u-a.u,dy=b.v-a.v,ex=c.u-a.u,ey=c.v-a.v
    const det=dx*ey-dy*ex
    if(det<=.01)continue
    const lo=Math.ceil(min(a.u,b.u,c.u)-.5),hi=Math.floor(max(a.u,b.u,c.u)-.5)
    const top=Math.ceil(min(a.v,b.v,c.v)-.5),end=Math.floor(max(a.v,b.v,c.v)-.5)
    const l=ey/det,m=-ex/det,n=-dy/det,o=dx/det
    for(let y=top;y<=end;y++){
      let i=l*(lo+.5-a.u)+m*(y+.5-a.v)
      let j=n*(lo+.5-a.u)+o*(y+.5-a.v)
      for(let x=lo;x<=hi;x++,i+=l,j+=n){
        if(i< -1e-6||j< -1e-6||i+j>1.000001)continue
        const u=(a.x-x0-.5)+(b.x-a.x)*i+(c.x-a.x)*j
        const v=(a.y-y0-.5)+(b.y-a.y)*i+(c.y-a.y)*j
        const off=4*((v|0)*width+(u|0)),below=off+width*4
        const fx=u-(u|0),fy=v-(v|0)
        const alpha=src[off+3]*(1-fx)*(1-fy),beta=src[off+7]*fx*(1-fy)
        const gamma=src[below+3]*(1-fx)*fy,delta=src[below+7]*fx*fy
        const opacity=alpha+beta+gamma+delta
        if(!opacity)continue
        const loc=4*((y-y0)*width+x-x0),old=pixels[loc+3]*(1-opacity/255)
        const weight=1/(opacity+old)
        for(let k=0;k<3;k++){
          pixels[loc+k]=(alpha*src[off+k]+beta*src[off+4+k]+gamma*src[below+k]+delta*src[below+4+k]+old*pixels[loc+k])*weight
        }
        pixels[loc+3]=opacity+old
      }
    }
  }
}

function eyelid(c,time,turn){
  // The downturned eye is nearly closed to begin with. Faster downstroke,
  // short dwell on the lower lid, slower recovery.
  const phase=time%24
  let amount=0
  for(const onset of [1.32,5.63,9.37,14.22,14.64,20.23])
    amount+=ease((phase-onset)*10)*(1-ease((phase-onset-.115)*5.8))
  if(amount<.01)return
  const p=anchor(turn,head,880,299)
  c.save()
  c.translate(p.u,p.v)
  c.rotate(-.53)
  c.globalAlpha=amount
  const skin=c.createLinearGradient(0,-6,0,6)
  skin.addColorStop(0,'rgba(136,70,37,0)');skin.addColorStop(.36,'#a85e39')
  skin.addColorStop(.66,'#945436');skin.addColorStop(1,'rgba(168,99,62,0)')
  c.fillStyle=skin
  c.beginPath();c.ellipse(0,0,8.35,5.6,0,0,tau);c.fill()
  c.lineCap='round'
  c.beginPath()
  c.moveTo(-8,amount*2.7);c.quadraticCurveTo(-3,1+amount*4.2,7,-.5+amount*1.1)
  c.strokeStyle='rgba(62,31,16,.47)';c.lineWidth=2.1;c.stroke()
  c.strokeStyle='#321306';c.lineWidth=1.1;c.stroke()
  c.restore()
}

function wrist(t){
  const shift=ease((t-4.9)/1.83),brake=ease((t-6.12)/.77)
  const lift=.022*sin(.85*t)+.014*(cos(1.7*t)-1)
  const release=.288*shift-.036*brake
  const steady=.006*sin(2.93*t)*sin(.83*t)
  return rotation(local(837,395,676),.032*sin(.95*t)+.024*shift,
    .015*sin(1.83*t)-.038*shift,lift+release+steady)
}
// See the tea rise behind the cup's near lip as the stream weakens. At the
// impact point, the ellipse reflects the same warm light as the shelf.
function cup(c,t){
  const level=5.1*sat(t/5.86)
  const waterline=562-level
  c.save()
  c.clip(new Path2D('M676 559 C682 548 755 546 759 554 C748 564 684 569 676 559Z'))
  const tea=c.createLinearGradient(0,waterline-4,0,waterline+6)
  tea.addColorStop(0,'rgba(193,162,65,.4)')
  tea.addColorStop(.32,'rgba(202,180,69,.85)')
  tea.addColorStop(1,'#b59241')
  c.fillStyle=tea
  c.beginPath();c.ellipse(715,waterline+5,37,8,-.028,0,tau);c.fill()
  if(t<7){
    const lip=anchor(wrist(t),reach,744,503)
    const x=lip.u-(26*(1-ease((t-5.45)/.55))+2.6)
    for(let i=0;i<3;i++){
      const u=(t*1.63+i/3)%1
      const amount=(1-u)*.58*(1-ease((t-6.49)*2))
      c.strokeStyle='rgba(255,244,179,'+amount+')'
      c.lineWidth=.85
      c.beginPath()
      c.ellipse(x,waterline,2+13*u,.55+u*1.7,-.02,0,tau)
      c.stroke()
    }
  }
  c.restore()
  return waterline
}
function flow(c,t,waterline){
  const stop=5.86
  if(t>stop+.81)return
  const lip=anchor(wrist(t),reach,744,503)
  const thickness=1-ease((t-5.31)/.55)
  // Follow the instantaneous jet at its source, then let gravity accelerate
  // and narrow it. The mug's front lip clips the stream at the waterline.
  const flight=.145
  const path=[]
  for(let k=0;k<=18;k++){
    const u=k/18,lag=u*flight
    if(t-lag>=stop)continue
    const loss=1-ease((t-lag-5.31)/.55)
    const pressure=.93+.025*sin(4*t-lag*10)+.02*sin(8*t-u*3)
    const x=lip.u-(26*pressure*loss+2.6)*u+.3*sin(21*t-6*u)
    const y=lip.v+7*u+(waterline-lip.v-7)*u*u
    const r=(3.9-1.42*u)*loss*pressure
    path.push({x,y,r})
  }
  if(path.length>1){
    const line=(k,w,color)=>{
      c.lineWidth=w;c.strokeStyle=color
      c.beginPath()
      for(const p of path)c.lineTo(p.x+p.r*k,p.y)
      c.stroke()
    }
    c.beginPath()
    for(const p of path)c.lineTo(p.x-p.r,p.y)
    for(let j=path.length-1;j>=0;j--){
      const p=path[j];c.lineTo(p.x+p.r,p.y)
    }
    c.fillStyle='rgba(235,197,135,.34)';c.fill()
    c.globalAlpha=min(1,thickness*2.1+.14)
    line(-1.04,1.35,'#fff3c8');line(-.45,.95,'#805129')
    line(.89,1,'#ffecbb')
    c.globalAlpha=1
    for(let j=1;j<path.length-1;j++){
      const p=path[j]
      const a=max(0,sin(47*t-9*sqrt(j)))**4
      c.fillStyle='rgba(255,255,255,'+.83*a*thickness+')'
      c.beginPath();c.ellipse(p.x-.15,p.y,.9,1.54,.18,0,tau);c.fill()
    }
  }
  if(t>stop){
    for(const delay of [.06,.43]){
      const v=(t-stop-delay)/.16
      if(v<=0||v>=1)continue
      c.fillStyle='#fffbda';c.strokeStyle='#ac7640';c.lineWidth=.85
      c.beginPath();c.ellipse(lip.u-2.6*v,lip.v+1+(waterline-lip.v)*v*v,1.3,1.6+v*1.5,0,0,tau)
      c.fill();c.stroke()
    }
  }
}

function prepare(image){
  const clean=backdrop(image)
  const surface=layer()
  return {clean,surface,frame:surface.createImageData(width,height),
    skull:shell(image,face,818,110,1094,378,head),
    grip:shell(image,arm,721,350,926,542,reach)}
}
const scenes=new WeakMap()
// Same service gesture, this time rendered on an isolated transparent
// figure in the room. Keep the shelf behind her visible through the handle.
const staff=new WeakMap()
export function serve(ctx,img,t){
  if(!staff.has(img)){
    const src=document.createElement('canvas')
    src.width=1138;src.height=686
    const c=src.getContext('2d')
    c.drawImage(img,654,116,484,570)
    c.save()
    c.lineWidth=4
    c.globalCompositeOperation='destination-out'
    for(const shape of [face,arm,stream]){
      const path=new Path2D(shape)
      c.fill(path,'evenodd')
      c.stroke(path)
    }
    c.restore()
    const art={clean:c.getImageData(x0,y0,width,height),surface:layer(),frame:c.createImageData(width,height),
      skull:shellFor(img,face,818,110,1094,378,head),grip:shellFor(img,arm,721,350,926,542,reach)}
    scenes.set(src,art)
    staff.set(img,src)
  }
  const src=staff.get(img)
  ctx.drawImage(src,0,0)
  pour(ctx,src,t)
}
function shellFor(img,...params){
  const src=document.createElement('canvas')
  src.width=1138;src.height=686
  src.getContext('2d').drawImage(img,654,116,484,570)
  return shell(src,...params)
}
export function pour(ctx,img,t){
  if(!scenes.has(img))scenes.set(img,prepare(img))
  const {clean,surface,frame,skull,grip}=scenes.get(img)
  const breathe=sin(1.41*t+.31*sin(.91*t))*.007
  const glance=ease((t-5.12)/1.37)-ease((t-7.9)/1.4)
  const nod=.063*glance-.018*(ease((t-.53)/1.61)-ease((t-3.63)/1.7))
  const turn=rotation(local(968,302,763),.007*sin(t)+.009*glance,
    .014*sin(.77*t)+.018*glance,nod+breathe+.009*sin(t*.51))
  frame.data.set(clean.data)
  raster(grip,wrist(t),frame.data)
  raster(skull,turn,frame.data)
  surface.putImageData(frame,0,0)
  eyelid(surface,t,turn)
  flow(surface,t,cup(surface,t))
  ctx.drawImage(surface.canvas,x0,y0)
}
