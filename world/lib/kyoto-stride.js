// The same walker moves past several cameras. All longitudinal distances are
// in the local metres of kyoto-plan. The reference lens sees her from behind.
import {bike,grip} from './kyoto-bike.js'

const {sin,cos,PI,min,max,hypot}=Math
const TAU=2*PI,F=646.4,ref=2.92,unit=F/ref,ground=1.56,waist=869
const stride=1.12,contact=.61
const smooth=x=>x*x*(3-2*x)
const saturate=x=>min(1,max(0,x))

// The grounded foot stays at a fixed world point throughout stance. Roll
// off the toe, flex the knee, swing the ankle through and ease into contact.
export function step(distance,side){
  const u=(distance/stride+(side<0?.45:.95))%1
  const p=saturate((u-contact)/(1-contact))
  const z=stride*(contact/2-u+smooth(p))
  const lift=.081*sin(PI*p)**2
  const heel=.095*sin(PI*saturate((u-.45)/.45))**2
  return {z,lift,heel,u,side,x:.048*side+sin(PI*p)**2*.012*side}
}
export const stridePhase=d=>TAU*(d/stride+.45)

const panels={
  head:'M856 545 Q851 534 861 524 Q874 513 886 523 Q894 528 892 539 Q895 543 888 550 Q897 557 888 565 L887 572 L862 568 L862 558 Q854 555 854 544Z',
  body:'M863 564 Q851 568 843 570 L841 607 L845 619 L844 629 Q861 634 889 631 L906 616 L908 576 Q905 570 888 567 L880 571Z',
  sleeve:'M846 570 C835 571 830 596 828 609 Q821 619 834 632 L843 628 L846 621 L843 616 L849 602Z',
  elbow:'M833 630 L846 626 L846 636 L839 643Z',
  shoulder:'M901 571 Q910 569 920 587 L936 605 L925 621 L902 600Z',
  forearm:'M925 597 C934 600 936 607 941 604 L962 625 L956 630 L940 631 Q932 627 919 615Z',
  grip:'M956 625 Q963 620 968 624 L976 629 L975 632 L965 631 L965 636 L962 635 L960 631 L954 630Z',
  bag:'M897 569 Q907 571 898 613 L905 614 L905 601 L909 613 Q920 636 920 656 L916 660 Q922 677 904 675 Q899 675 886 661 L887 634 L892 616 Q898 585 897 569Z'
}
const masks={}
function panel(ctx,img,id,x,y,dx=0,dy=0,angle=0,scale=1){
  ctx.save()
  ctx.translate(x+dx,y+dy)
  ctx.rotate(angle);ctx.scale(scale,scale);ctx.translate(-x,-y)
  ctx.clip(masks[id]??=new Path2D(panels[id]))
  ctx.drawImage(img,812,509,172,174,812,509,172,174)
  ctx.restore()
}

// Perspective projection relative to the reference plate. Keep a little
// width between the ankles and place the knee above the moving instep.
function project(x,y,z,depth){
  const ratio=depth/(depth+z)
  return [waist+unit*x*ratio-(waist-793)*z/(depth+z),507+unit*(ground-y)*ratio]
}
function leg(ctx,l,depth){
  const {x,z,lift,heel,side}=l
  const [foot,floor]=project(x,lift,z,depth)
  const [ankle,sole]=project(x,lift+heel+.045,z-.014,depth)
  const [knee,high]=project(.076*side,.447+lift*.35,z*.32+lift*1.6,depth)
  const r=depth/(depth+z)
  ctx.save()
  const sh=ctx.createLinearGradient(ankle-11*r,sole,ankle+11*r,sole)
  ;['#6d3b27','#b87650','#e1aa83','#b57755','#673823'].forEach((c,i)=>sh.addColorStop(i*.25,c))
  ctx.fillStyle=sh
  ctx.beginPath()
  ctx.moveTo(knee-16,high)
  ctx.bezierCurveTo(knee-21,high+33,ankle-6*r,sole-22,ankle-7*r,sole+4)
  ctx.lineTo(ankle+7*r,sole+4)
  ctx.bezierCurveTo(ankle+6*r,sole-21,knee+19,high+36,knee+16,high)
  ctx.fill()
  // Black leather and a brown rubber sole, exposed as the heel lifts.
  ctx.translate(ankle,sole);ctx.scale(r,r)
  ctx.rotate(side*.065+heel*1.3)
  const toe=(foot-ankle)/r-4+side*2
  const end=(floor-sole)/r
  ctx.fillStyle='#231917'
  ctx.beginPath()
  ctx.moveTo(-8,-2);ctx.quadraticCurveTo(0,4,8,-2)
  ctx.quadraticCurveTo(11,2,9,10)
  ctx.lineTo(toe+6,end)
  ctx.quadraticCurveTo(toe-5,end+2,toe-8,end-1)
  ctx.quadraticCurveTo(-11,7,-8,-2);ctx.fill()
  const leather=ctx.createLinearGradient(-10,1,9,7)
  leather.addColorStop(0,'#100d10');leather.addColorStop(.7,'#52423d');leather.addColorStop(1,'#231912')
  ctx.fillStyle=leather
  ctx.beginPath();ctx.ellipse(0,5,9,6.1,0,0,TAU);ctx.fill()
  ctx.fillStyle='#120e10'
  ctx.beginPath();ctx.ellipse(-.3,8,7.4,3.8,0,0,TAU);ctx.fill()
  ctx.restore()
}
const clothCache=new WeakMap()
function clothRig(img){
  const c=document.createElement('canvas'),s=c.getContext('2d')
  c.width=164;c.height=238
  s.drawImage(img,790,608,164,238,0,0,164,238)
  const fabric=s.getImageData(0,0,c.width,c.height)
  return {c,s,fabric,screen:s.createImageData(c.width,c.height)}
}
// A pleated surface hangs from the pelvis. Near the knee the cloth follows
// the two legs independently, with a delayed wave at the unrestrained hem.
// Irregular edges on the actual garment determine the UVs.
const hems=[783,795,797,797,795,792,792,794,797,798,798,794,795,795,788,789,788]
function drape(ctx,img,left,right,depth,phase,sway,bob){
  if(!clothCache.has(img))clothCache.set(img,clothRig(img))
  const {s,c,screen,fabric}=clothCache.get(img)
  const pixels=screen.data,src=fabric.data
  pixels.fill(0)
  const n=16,rows=12
  let prev=[]
  function triangle(a,b,d){
    const ux=b.x-a.x,uy=b.y-a.y,vx=d.x-a.x,vy=d.y-a.y
    const det=ux*vy-uy*vx
    if(det<=0)return
    const x0=max(0,Math.floor(min(a.x,b.x,d.x))),x1=min(164,Math.ceil(max(a.x,b.x,d.x)))
    const y0=max(0,Math.floor(min(a.y,b.y,d.y))),y1=min(238,Math.ceil(max(a.y,b.y,d.y)))
    for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
      const p=((i-a.x)*vy-(j-a.y)*vx)/det,q=((j-a.y)*ux-(i-a.x)*uy)/det
      if(p<-.002||q<-.002||p+q>1.002)continue
      const u=a.u+(b.u-a.u)*p+(d.u-a.u)*q,v=a.v+(b.v-a.v)*p+(d.v-a.v)*q
      const x=u|0,y=v|0,fx=u-x,fy=v-y
      let k=4*(164*j+i),l=4*(164*y+x)
      const light=a.light+p*(b.light-a.light)+q*(d.light-a.light)
      for(let m=0;m<3;m++,k++,l++){
        const top=src[l]+(src[l+4]-src[l])*fx
        const base=src[l+656]+(src[l+660]-src[l+656])*fx
        pixels[k]=light*(top+(base-top)*fy)
      }
      pixels[k]=255
    }
  }
  for(let j=0;j<=rows;j++){
    const row=[],v=j/rows
    for(let i=0;i<=n;i++){
      const f=i/n,w=smooth(f),y=631+(hems[i]-631)*v
      const l=846-26*Math.pow(v,.65),r=897+9*Math.pow(v,.7)
      const z=((1-w)*left.z+w*right.z)*v*v*.46+.016*v*sin(i*1.68+phase-v*2)
      const flutter=v*v*(4*sin(phase-1.6*v)+1.4*cos(2*phase-.6*v))
      const [x0,y0]=project((l+(r-l)*f-waist+sway*(1-v)+flutter)/unit,
        ground-(y-507+bob*(1-.5*v))/unit,z,depth)
      // Tuck the outer pleats back towards the leg travelling forward.
      const light=1+.088*sin(phase-v*2)*sin(i*.86)+.08*z
      const a={x:x0-790,y:y0-608,u:l+(r-l)*f-790,v:y-608,light}
      row.push(a)
      if(j&&i){
        triangle(prev[i-1],prev[i],a)
        triangle(prev[i-1],a,row[i-1])
      }
    }
    prev=row
  }
  s.putImageData(screen,0,0)
  ctx.drawImage(c,790,608)
}

// Elbow from two rigid segments constrained by the handlebar. A small roll
// follows the shoulders, with a delayed pendulum on the canvas shoulder bag.
function rider(ctx,img,phase,t,sway,bob,roll,lean){
  const shoulder=[902+sway,580+bob+roll*33]
  const target=[grip[0]+lean,grip[1]+.5*sin(t*4.3)]
  const x=target[0]-shoulder[0],y=target[1]-shoulder[1]
  const length=hypot(x,y),dir=Math.atan2(y,x)
  const bend=Math.acos(saturate((length*length+37*37-46*46)/(2*37*length)))
  const upper=dir+bend
  const joint=[shoulder[0]+37*cos(upper),shoulder[1]+37*sin(upper)]
  const lower=Math.atan2(target[1]-joint[1],target[0]-joint[0])
  panel(ctx,img,'sleeve',844,577,sway,bob-roll*25,.072*cos(phase)+roll)
  panel(ctx,img,'elbow',837,629,sway-3.4*cos(phase),bob-roll*25+sin(phase)*2,.1*cos(phase))
  panel(ctx,img,'shoulder',902,580,sway,bob+roll*33,upper-Math.atan2(30,22))
  panel(ctx,img,'forearm',924,610,joint[0]-924,joint[1]-610,lower-Math.atan2(22,41))
  panel(ctx,img,'grip',965,632,target[0]-965,target[1]-632,lower*.5-.24)
  panel(ctx,img,'body',869,630,sway,bob,roll)
  panel(ctx,img,'head',871,565,sway+65*roll,bob+.65*sin(phase*2-.5),.03*cos(t*1.6)+roll*.5)
  panel(ctx,img,'bag',899,570,sway+60*roll,bob+roll*30,.047*sin(phase-.73)+roll)
}
function shade(ctx,x,y,radius,stretch,opacity){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(radius,stretch)
  const fall=ctx.createRadialGradient(0,0,0,0,0,1)
  fall.addColorStop(0,'rgba(28,16,15,'+opacity+')')
  fall.addColorStop(1,'rgba(32,18,17,0)')
  ctx.fillStyle=fall;ctx.fillRect(-1,-1,2,2)
  ctx.restore()
}
function shadow(ctx,feet,depth,lateral){
  // Dappled cast shadow along the converging paving joints. The shadow
  // broadens with distance from the planted foot on the wet stone.
  const slip=.012-lateral*.23
  ctx.save()
  ctx.globalAlpha*=min(1,ref*1.7/depth)
  ctx.transform(1,0,slip,1,-slip*851,0)
  shade(ctx,875,978,67,155,.63)
  shade(ctx,878,924,39,86,.26)
  for(const foot of feet){
    const [x,y]=project(foot.x,0,foot.z,depth)
    if(foot.lift<.035)shade(ctx,x,y+18,18,24,.35)
  }
  ctx.translate(972,872)
  ctx.transform(1,0,.24,1,0,0)
  const fall=ctx.createLinearGradient(0,0,0,232)
  fall.addColorStop(0,'#1f130e91')
  fall.addColorStop(1,'#1f130e00')
  ctx.strokeStyle=fall;ctx.lineWidth=6
  ctx.beginPath()
  ctx.ellipse(0,128,26,128,0,0,TAU)
  ctx.stroke()
  ctx.lineWidth=1.1
  for(let i=0;i<24;i++){
    ctx.beginPath()
    ctx.moveTo(0,128)
    ctx.lineTo(26*cos(i*TAU/24),128+128*sin(i*TAU/24))
    ctx.stroke()
  }
  ctx.restore()
  for(const l of feet){
    const [x,y]=project(l.x,0,l.z,depth)
    shade(ctx,x,y,29,9,.7-4*l.lift)
    shade(ctx,x,y,15,4,.9-8*l.lift)
  }
  shade(ctx,972,871,19,6,.86)
  shade(ctx,924,815,13,5,.67)
}
// depth is in metres from the current station. The performer does not
// restart on a cut, nor does she walk backwards on the return leg.
export function walker(ctx,img,t,d,depth,axis=793,horizon=507){
  const phase=stridePhase(d),pace=saturate(t*2+.1)
  const feet=[step(d,-1),step(d,1)].sort((a,b)=>b.z-a.z)
  const sway=-3.6*cos(phase-1.94)*pace
  const bob=2.7*cos(2*phase-.66)*pace+.35*sin(t*2.9)
  const roll=.029*sin(phase-.25)*pace
  const lean=1.35*sin(phase-.53)*pace
  const lateral=.048*sin(.6*d)+.19*smooth(saturate((d-2)/6))
  ctx.save()
  ctx.translate(axis+F*(.345+lateral)/depth,horizon)
  ctx.scale(ref/depth,ref/depth)
  ctx.translate(-waist,-507)
  shadow(ctx,feet,depth,lateral)
  ctx.save()
  ctx.translate(972,872)
  ctx.rotate(lean/240)
  ctx.translate(-972,-872)
  bike(ctx,img,d,t)
  ctx.restore()
  for(const l of feet)leg(ctx,l,depth)
  drape(ctx,img,feet.find(l=>l.side===-1),feet.find(l=>l.side===1),depth,phase,sway,bob)
  rider(ctx,img,phase,t,sway,bob,roll,lean)
  ctx.restore()
}
