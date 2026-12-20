// Dark jacket on the northbound walk. Texture coordinates are authored against
// lattice.webp. Positive z is forward along the street, y is height in metres.
const {sin,cos,hypot,sqrt,min,max,PI}=Math
const TAU=2*PI,F=646.4,base=3.56
const cut=x=>max(0,min(1,x))
const smooth=t=>t*t*(3-2*t)
const masks={
  face:'M575 526 Q575 521 571 519 L569 513 Q566 497 574 491 Q582 484 593 489 Q603 494 600 509 Q601 519 594 522 L593 528Z',
  back:'M574 525 Q583 524 593 526 Q595 532 599 534 Q610 538 613 544 L610 549 L607 591 L604 606 L609 641 Q583 643 552 641 L558 599 L552 556 Q547 542 555 539 L566 534 Q572 532 574 525Z',
  leather:'M578 586 L583 585 L586 590 Q601 594 610 600 L619 626 Q620 631 615 642 Q598 642 582 625Z',
  upperL:'M546 544 Q551 539 556 542 Q554 556 556 574 L553 593 Q547 597 541 595 Q538 589 541 574 Q541 556 546 544Z',
  lowerL:'M541 588 L553 588 Q550 611 550 635 Q546 639 540 636Z',
  handL:'M542 636 L549 635 Q555 641 553 647 L550 646 Q553 656 544 651 Q539 648 542 636Z',
  upperR:'M604 541 Q612 540 615 544 Q620 556 623 582 Q625 597 611 594 L608 571Z',
  lowerR:'M610 587 L623 583 Q628 606 629 633 Q625 636 620 634 L615 611Z',
  handR:'M621 634 L628 633 L629 641 Q629 651 620 651 Q619 650 622 645 Q616 647 621 634Z',
  thighL:'M555 638 L582 637 L581 660 L580 696 L562 697Z',
  thighR:'M582 637 L610 638 L602 683 L601 694 L584 694Z',
  shinL:'M562 688 L580 689 Q580 713 578 747 L567 749 Q558 721 562 688Z',
  shinR:'M584 687 L601 688 Q599 725 590 766 L575 766 Q583 721 584 687Z',
  shoe:'M570 774 Q574 768 582 770 L589 779 L589 787 Q582 791 571 788Z'
}
const costumes=new WeakMap()
// Rasterise the source masks only once. Store a compact strip of padded
// parts at double density so the edges survive changes in scale and angle.
function costume(img){
  const c=document.createElement('canvas'),s=c.getContext('2d')
  const cuts={}
  let height=0
  for(const [name,path] of Object.entries(masks)){
    const coords=path.match(/\d+/g).map(Number)
    const xs=coords.filter((_,i)=>!(i%2)),ys=coords.filter((_,i)=>i%2)
    const x=min(...xs)-2,y=min(...ys)-2
    const w=max(...xs)+2-x,h=max(...ys)+2-y
    cuts[name]=[0,height*2,w*2,h*2,x,y,w,h]
    height+=h
  }
  c.width=156;c.height=height*2
  for(const [name,path] of Object.entries(masks)){
    const [,offset,,,x,y,w,h]=cuts[name]
    s.save()
    s.setTransform(2,0,0,2,-2*x,offset-2*y)
    s.clip(new Path2D(path))
    s.drawImage(img,x,y,w,h,x,y,w,h)
    if(name==='back'){
      // Reconstruct the short piece of jacket hidden by the satchel.
      // A displaced satchel would otherwise leave its own double behind.
      const shade=s.createLinearGradient(582,586,603,640)
      shade.addColorStop(0,'#1b1b26')
      shade.addColorStop(1,'#0e1019')
      s.fillStyle=shade
      s.fill(new Path2D('M577 587 L584 589 L613 598 L613 643 L590 644 L580 620Z'))
    }
    s.restore()
  }
  const parts={c,cuts}
  costumes.set(img,parts)
  return parts
}
// Orient one rigid, photographed surface between projected joints. The
// width follows distance and the long axis follows foreshortening.
function bone(c,img,id,ax,ay,bx,by,a,b,width=1){
  const parts=costumes.get(img)||costume(img)
  const u=bx-ax,v=by-ay,length=hypot(u,v)
  const dx=b.x-a.x,dy=b.y-a.y
  const side=(a.s+b.s)*.5*width/hypot(dx,dy)
  const xx=dx*u/(length*length)+dy*side*v/length
  const xy=dy*u/(length*length)-dx*side*v/length
  const yx=dx*v/(length*length)-dy*side*u/length
  const yy=dy*v/(length*length)+dx*side*u/length
  c.save()
  c.transform(xx,xy,yx,yy,a.x,a.y)
  c.translate(-ax,-ay)
  c.drawImage(parts.c,...parts.cuts[id])
  c.restore()
}

function gait(d,side){
  const u=(d/1.28+(side===-1?.24:.74))%1
  const swing=cut((u-.61)/.39)
  // Toe stays grounded during heel lift. In swing, the leg carries the
  // foot through and the heel lands on the next stone.
  const roll=1.19*sin(PI*cut((u-.46)/.51))**2
  const lift=.085*sin(PI*swing)**2
  const z=(.274-u+smooth(swing))*1.28
  const x=side*(.073+.01*sin(PI*swing)**2)
  const y=lift+.174*sin(roll)
  return {x,z:z+.174*(1-cos(roll)),y,roll,lift,u,side}
}
function joints(p,hip,foot){
  const {x,y,z,side,roll}=foot
  const ax=x,ay=y+.065*cos(roll),az=z-.065*sin(roll)
  const dy=hip.y-ay,dz=az-hip.z,r=hypot(dy,dz)
  // Solve the two trouser sections with a forward-bending knee.
  const bend=sqrt(max(0,.416**2-r*r*.25))
  const knee=p((hip.x+ax)*.5+side*.012,hip.y-dy*.5+dz*bend/r,hip.z+dz*.5+dy*bend/r)
  return {knee,ankle:p(ax,ay,az),hip:p(hip.x,hip.y,hip.z)}
}
function shoe(c,img,p,f){
  const {x,y,z,side,roll,lift}=f
  const heel=p(x,y,z),toe=p(x+side*.018,lift,z+.193*cos(roll))
  const ankle=p(x,y+.076*cos(roll),z-.076*sin(roll))
  const s=heel.s
  c.save()
  c.translate(heel.x,heel.y)
  c.scale(s,s)
  const dx=(toe.x-heel.x)/s,dy=(toe.y-heel.y)/s
  c.lineCap=c.lineJoin='round'
  function seam(dx,dy,width,tint){
    c.beginPath()
    c.moveTo(0,-width/2)
    c.lineTo(dx,dy-width/2)
    c.lineWidth=width
    c.strokeStyle=tint
    c.stroke()
  }
  seam(dx,dy,17,'#51311d')
  c.translate(0,-1)
  seam(dx,dy,17,'#dbc195')
  c.translate(0,-4)
  const shade=c.createLinearGradient(-7,1,dx+8,dy-19)
  shade.addColorStop(0,'#1c130f')
  shade.addColorStop(.74,'#573e31')
  shade.addColorStop(1,'#bc8560')
  seam(dx,dy+2,16,shade)
  c.translate(0,5)
  if(dy>0){
    // Visible underside of the sneaker during the swing.
    const leather=c.createLinearGradient(-7,0,9,0)
    leather.addColorStop(0,'#1c1514');leather.addColorStop(.55,'#563e30');leather.addColorStop(1,'#926343')
    c.fillStyle=leather
    c.beginPath()
    c.moveTo(-8,-2)
    c.bezierCurveTo(-7,dy*.4,dx-10,dy*.62,dx-8,dy-2)
    c.quadraticCurveTo(dx,dy+2,dx+8,dy-2)
    c.bezierCurveTo(dx+11,dy*.56,6,dy*.55,8,-2)
    c.closePath();c.fill()
    c.strokeStyle='#160f0c66';c.lineWidth=.9
    for(let i=3;i<dy-2;i+=3){
      const offset=dx*i/dy
      c.beginPath();c.moveTo(offset-6,i);c.lineTo(offset+6,i);c.stroke()
    }
  }
  c.restore()
  // Keep the collar thick even as the heel turns towards the lens.
  ankle.y=min(heel.y-6*s,ankle.y)
  bone(c,img,'shoe',579,771,579,789,ankle,heel,.98)
}
function pool(c,pt,w,h,alpha,tilt=0){
  c.save()
  c.translate(pt.x,pt.y)
  c.rotate(tilt)
  c.scale(pt.s*w,pt.s*h)
  const sh=c.createRadialGradient(0,0,0,0,0,1)
  sh.addColorStop(0,'rgba(22,12,12,'+alpha+')')
  sh.addColorStop(1,'rgba(26,14,9,0)')
  c.fillStyle=sh
  c.fillRect(-1,-1,2,2)
  c.restore()
}
export function coat(ctx,img,t,d,depth,axis=793,horizon=507,vanishing=793,angle=PI){
  const origin=(axis-vanishing)*depth/F
  const c=cos(angle),s=sin(angle)
  const p=(x,y,z=0)=>{
    const distance=max(.35,depth-z*c-x*s)
    return {x:vanishing+F*(origin+z*s-x*c)/distance,y:horizon+F*(1.56-y)/distance,s:base/distance}
  }
  const phase=TAU*(d/1.28+.24)
  const hips=.852-.016*cos(phase*2-.32)
  const sway=-.026*sin(phase-.31)
  const feet=[gait(d,-1),gait(d,1)].sort((a,b)=>b.z-a.z)
  pool(ctx,p(-.066,0,-.303),42,85,.54,.33)
  pool(ctx,p(0,0),59,24,.38)
  for(const f of feet){
    const dark=1-f.lift*10
    pool(ctx,p(f.x,0,f.z+.04),22,8,.84*dark)
    pool(ctx,p(f.x+f.side*.019,0,f.z+.155),17,6,.76*dark)
  }
  for(const f of feet){
    const side=f.side
    const {hip,knee,ankle}=joints(p,{x:sway+.078*side,y:hips,z:-.038*side*cos(phase-.35)},f)
    const suffix=side<0?'L':'R'
    shoe(ctx,img,p,f)
    bone(ctx,img,'shin'+suffix,side<0?571:592,693,side<0?572:583,side<0?746:764,knee,ankle,1.08)
    bone(ctx,img,'thigh'+suffix,side<0?568:596,640,side<0?571:592,693,hip,knee,1.05)
  }
  const tilt=.011*cos(phase-.32)
  const waist=p(sway,hips-.03)
  const neck=p(sway*.84+tilt,hips+.598,.054)
  const glance=Math.sin(1.04*t+.38)**10
  bone(ctx,img,'face',585,526,585,489,neck,p(sway*.79+tilt+.005*sin(t*1.1)-.012*glance,hips+.799-.005*glance,.07+.013*sin(t*.71)))
  bone(ctx,img,'back',584,526,582,640,neck,waist,1.02)
  const strap=p(sway-.009,hips+.256,.033)
  const bag=p(sway+.117+.012*cos(phase-.51),hips+.047+.013*sin(phase*2-1.6),.015+.025*cos(phase-1.39))
  bone(ctx,img,'leather',580,588,604,626,strap,bag)
  for(const side of [-1,1]){
    // The arm opposite the planted leg swings forward. Keep a small elbow
    // angle on the backswing. Counter-rotate the shoulder and hip girdles.
    const swing=side*cos(phase-.68)
    const ax=sway*.87+tilt
    const az=.029+.031*swing
    const reach=side*(.225+.006*sin(phase*2-.84)-.02*max(swing,0))
    const elbow=p(ax+reach*.9,hips+.235+.013*swing*swing,az+.083*swing)
    const wrist=p(ax+reach,hips+.003+.018*swing+.029*swing*swing,az+.189*swing+.037)
    const shoulder=p(ax+side*.155-.01,hips+.509+side*.001,.054)
    const palm=p(ax+reach-side*.009,hips-.083+.018*swing+.029*swing*swing,az+.205*swing+.051)
    const suffix=side<0?'L':'R'
    const a=side<0?546:625
    bone(ctx,img,'hand'+suffix,a,635,a,651,wrist,palm)
    bone(ctx,img,'lower'+suffix,side<0?547:617,591,a,635,elbow,wrist)
    bone(ctx,img,'upper'+suffix,side<0?551:611,543,side<0?547:617,591,shoulder,elbow)
  }
}
