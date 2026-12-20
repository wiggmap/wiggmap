// Rear camera. All distances in the gait are local metres. The source plate
// provides the registered cloth, hair, sleeve, hand and backpack materials.
const {sin,cos,min,max,hypot,PI}=Math
const stride=1.28,F=646.4,ref=3.48,U=F/ref,ground=1.56,waist=482,line=507
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const cache=new WeakMap()
const parts={
  head:[463,478,46,57,'M474 526 L474 520 Q467 517 469 511 Q465 500 471 489 Q481 478 497 487 Q512 494 503 506 L504 510 500 521 495 525 495 532 473 532Z'],
  coat:[443,519,76,128,'M452 540 L464 534 473 526 Q474 521 489 522 Q495 522 500 534 L514 540 Q515 550 511 577 Q508 593 513 609 L517 638 Q489 649 447 641 L448 614 Q450 587 446 573 Q444 551 455 538Z'],
  bag:[446,530,64,104,'M453 538 L462 534 470 545 Q476 537 483 546 L498 534 504 538 Q495 542 491 552 Q502 564 501 599 L506 597 Q508 625 494 627 Q475 633 449 626 L448 617 448 587 Q450 559 460 551Z'],
  left:[427,536,32,63,'M454 538 Q441 539 439 552 L430 590 Q432 598 447 595 L451 581 452 567 Q451 553 456 545Z'],
  right:[502,536,32,64,'M507 538 Q522 540 524 551 L531 590 Q524 599 510 593 L506 572Z'],
  leftFore:[427,585,25,57,'M431 588 Q441 593 449 586 L447 632 448 639 437 640 434 627 Q430 612 431 588Z'],
  rightFore:[508,584,28,58,'M510 587 Q517 593 531 587 L533 623 531 639 519 639 Q515 623 510 610Z'],
  leftHand:[434,636,18,24,'M440 638 L448 637 Q453 651 449 658 Q435 657 437 648Z'],
  rightHand:[517,635,16,24,'M521 638 L529 637 Q535 650 520 657 L519 652Z'],
  leftLeg:[447,638,40,74,'M452 645 L485 646 483 674 482 706 Q471 711 460 705 Q459 684 452 661Z'],
  rightLeg:[478,637,38,77,'M478 645 L512 645 Q513 659 511 684 L509 707 Q500 713 487 709 L483 674Z'],
  leftShin:[458,695,29,59,'M460 698 Q469 704 482 700 L480 718 478 738 474 748 465 750 Q459 724 460 698Z'],
  rightShin:[468,697,45,68,'M488 699 Q500 703 508 700 L506 709 487 755 Q477 751 471 753 L488 713Z']
}
function partsFor(img){
  if(cache.has(img))return cache.get(img)
  const tiles={},c=document.createElement('canvas')
  const rows=Object.values(parts)
  c.width=max(...rows.map(p=>p[2]))+2
  c.height=rows.reduce((sum,p)=>sum+p[3]+2,0)
  const s=c.getContext('2d')
  let row=1
  for(const [key,[x,y,w,h,shape]] of Object.entries(parts)){
    s.save()
    s.translate(1-x,row-y)
    s.clip(new Path2D(shape))
    s.drawImage(img,x,y,w,h,x,y,w,h)
    s.restore()
    tiles[key]={c,x,y,w,h,row}
    row+=h+2
  }
  cache.set(img,tiles)
  return tiles
}
function bone(ctx,{c,x,y,w,h,row},a,b,p,q,width=1){
  const u=b[0]-a[0],v=b[1]-a[1],t=q[0]-p[0],r=q[1]-p[1]
  ctx.save()
  ctx.translate(p[0],p[1])
  ctx.rotate(Math.atan2(r,t))
  ctx.scale(hypot(t,r)/hypot(u,v),width)
  ctx.rotate(-Math.atan2(v,u))
  ctx.drawImage(c,1,row,w,h,x-a[0],y-a[1],w,h)
  ctx.restore()
}
function oval(ctx,x,y,w,h,alpha){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(w,h)
  const g=ctx.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,'rgba(24,12,10,'+alpha+')')
  g.addColorStop(1,'rgba(24,12,10,0)')
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2)
  ctx.restore()
}
function gait(side,d,hip,project){
  const u=((d/stride+(side<0?.07:.57))%1+1)%1
  const support=.62,p=max(0,(u-support)/(1-support))
  // While planted, the local coordinate dZ exactly cancels the walked
  // distance. During swing it catches up with the next contact.
  const z=stride*(support*.5-u+smooth(p))
  const h=.085*sin(PI*p)**2
  const pitch=.88*smooth((u-.40)/.255)*(1-smooth((u-.70)/.25))
    -.086*(1-smooth(u/.075)+smooth((u-.92)/.08))
  const pivot=pitch>0?.145:-.134,st=sin(pitch),ct=cos(pitch)
  const x=side*(.064+.019*sin(PI*p)**2)
  function shoe(s,up,f){
    const zz=z+pivot+(f-pivot)*ct+up*st
    return [x+s,h+up*ct-(f-pivot)*st,zz]
  }
  const ankle=shoe(0,.09,-.058)
  const dx=ankle[0]-hip[0],dy=ankle[1]-hip[1],dz=ankle[2]-hip[2],dist=hypot(dy,dz)
  // Two equal segments. The knee flexes towards the direction of travel.
  const bend=Math.sqrt(max(0,.449*.449-(dx*dx+dist*dist)*.25))/dist
  const knee=[hip[0]+dx*.5,hip[1]+dy*.5+dz*bend,hip[2]+dz*.5-dy*bend]
  return {shoe,ankle,knee,hip,side,u,z,foot:project(x,0,z)}
}

// Project the complete leather, rubber and sole rings. At heel lift the
// underside becomes visible. Their convex hulls stay closed edge-on.
const profile=[[-.045,-.089],[-.046,.015],[-.051,.095],[-.033,.13],[0,.143],[.044,.124],[.05,.08],[.041,-.09],[.029,-.124],[0,-.132],[-.032,-.121]]
function wrap(ctx,ring,fill){
  ring.sort((a,b)=>a[0]-b[0])
  const h=[]
  for(let i=0;i<2;i++){
    const minCount=h.length+2
    for(const c of ring){
      while(h.length>=minCount){
        const a=h[h.length-2],b=h[h.length-1]
        if((b[0]-a[0])*(c[1]-b[1])>(b[1]-a[1])*(c[0]-b[0]))break
        h.pop()
      }
      h.push(c)
    }
    h.pop()
    ring.reverse()
  }
  ctx.beginPath()
  for(const [x,y] of h)ctx.lineTo(x,y)
  ctx.closePath()
  ctx.fillStyle=fill;ctx.fill()
}
function shoe(ctx,project,leg){
  const ring=(up,scale)=>profile.map(([x,z])=>project(...leg.shoe((x+leg.side*.055*z)*scale,up,z*scale)))
  const lower=ring(.002,1.01),welt=ring(.024,1.015)
  const leather=profile.map(([x,z])=>project(...leg.shoe(x,.059-.019*smooth((z+.08)/.21),z)))
  const heel=profile.map(([x,z])=>project(...leg.shoe(x*.91,.091,z*.41-.064)))
  const [x,y,r]=project(...leg.shoe(0,.045,-.06))
  const grad=(a,b,c,width=10)=>{
    const g=ctx.createLinearGradient(x-r*width,y,x+r*width,y)
    g.addColorStop(0,a);g.addColorStop(.63,b);g.addColorStop(1,c);return g
  }
  const upper=grad('#110f0d','#201815','#57321e')
  const rubber=grad('#664735','#c9a477','#f4e3bf')
  const sole=grad('#241b13','#302017','#522e1d')
  // Positive screen winding exposes the sole towards the viewer.
  const [a,b,c]=[lower[0],lower[4],lower[8]]
  if((b[0]-a[0])*(c[1]-a[1])>(b[1]-a[1])*(c[0]-a[0])){
    wrap(ctx,lower.concat(welt),rubber)
    wrap(ctx,welt.concat(leather,heel),upper)
    ctx.lineWidth=.85*r
    ctx.strokeStyle='#e2b58088'
    ctx.beginPath()
    ctx.moveTo(heel[5][0],heel[5][1])
    ctx.lineTo(leather[5][0],leather[5][1])
    ctx.lineTo(leather[7][0],leather[7][1])
    ctx.stroke()
  }else{
    wrap(ctx,welt.concat(leather,heel),upper)
    wrap(ctx,lower.concat(welt),rubber)
    wrap(ctx,lower,sole)
    ctx.lineWidth=.94*r
    ctx.strokeStyle='#c087492e'
    ctx.beginPath()
    for(let i=0;i<8;i++){
      const z=-.095+i*.029
      const a=project(...leg.shoe(-.034,.002,z)),b=project(...leg.shoe(.034,.002,z))
      ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])
    }
    ctx.stroke()
  }
}
function leg(ctx,tex,project,l){
  const left=l.side===-1
  const a=project(...l.hip),b=project(...l.knee),c=project(...l.ankle)
  shoe(ctx,project,l)
  ctx.strokeStyle='#161516'
  ctx.lineWidth=16*c[2]
  ctx.beginPath();ctx.moveTo(b[0],b[1]);ctx.lineTo(c[0],c[1]+2);ctx.stroke()
  ctx.fillStyle='#18191b';ctx.beginPath();ctx.ellipse(b[0],b[1],11*b[2],11*b[2],0,0,Math.PI*2);ctx.fill()
  if(left){
    bone(ctx,tex.leftShin,[472,702],[471,747],b,c,(b[2]+c[2])*.51)
    bone(ctx,tex.leftLeg,[465,640],[472,705],a,b,b[2])
  }else{
    bone(ctx,tex.rightShin,[499,702],[480,755],b,c,(b[2]+c[2])*.51)
    bone(ctx,tex.rightLeg,[500,640],[499,706],a,b,b[2])
  }
}
function arm(ctx,tex,project,l,lean,roll,base){
  const side=l.side,left=side<0
  const forward=-cos(2*PI*(l.u-.029))
  const a=project(lean+side*.164,base+.46+side*roll,.012+forward*.024)
  const b=project(lean+side*.206,base+.199+forward*forward*.018,.038+forward*.131)
  const c=project(lean+side*.23,base-.017+(forward+.25)**2*.038,.106+forward*.231)
  const hand=project(lean+side*.239,base-.111+(forward+.25)**2*.046,.145+forward*.252)
  ctx.save()
  ctx.strokeStyle='#987765'
  ctx.lineWidth=9.5
  ctx.lineCap='round'
  ctx.beginPath()
  ctx.moveTo(a[0],a[1]+6);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]-3)
  ctx.stroke()
  ctx.restore()
  if(left){
    bone(ctx,tex.leftHand,[443,638],[443,656],c,hand,c[2])
    bone(ctx,tex.leftFore,[439,591],[443,638],b,c,b[2])
    bone(ctx,tex.left,[450,540],[439,593],a,b,a[2])
  }else{
    bone(ctx,tex.rightHand,[525,638],[525,656],c,hand,c[2])
    bone(ctx,tex.rightFore,[520,591],[525,638],b,c,b[2])
    bone(ctx,tex.right,[514,540],[520,593],a,b,a[2])
  }
}
export function pack(ctx,img,t,d,depth,axis=793,horizon=507,vanishing=793,angle=PI){
  const tex=partsFor(img)
  // The opening plate bends to the left. Project depth along the actual
  // road axis so each planted foot sticks to its paving stone there too.
  const c=cos(angle),s=sin(angle)
  const point=(x,y,z=0)=>{
    const r=depth/Math.max(.35,depth-z*c-x*s)
    return [waist+U*(z*s-x*c+z*(vanishing-axis)/F)*r,line+U*(ground-y)*r,r]
  }
  const phase=2*PI*(d/stride+.07)
  const base=.899-.018*cos(phase*2-.5),sway=-.024*sin(phase-.23)
  const l=gait(-1,d,[sway-.084,base,.024*cos(phase)],point)
  const r=gait(1,d,[sway+.084,base,-.024*cos(phase)],point)
  const lean=sway+.012*sin(phase+.42),roll=.012*cos(phase+.38)
  const [x,y]=point(0,0)
  ctx.save()
  ctx.translate(axis,horizon);ctx.scale(ref/depth,ref/depth);ctx.translate(-waist,-line)
  oval(ctx,x-12,y+36,39,75,.39)
  for(const leg of [l,r]){
    const [u,v,ratio]=leg.foot
    oval(ctx,u-4,v+14,16*ratio,32*ratio,.30)
    for(const z of [-.134,-.067,0,.074,.145]){
      const [x,up,forward]=leg.shoe(0,0,z)
      const [a,b]=point(x,0,forward)
      oval(ctx,a-1,b+1,14*ratio,5.75*ratio,.83*max(0,1-up/.084))
    }
  }
  const p=point(sway,base-.057),q=point(lean,base+.55)
  ctx.fillStyle='#191718';ctx.beginPath();ctx.ellipse(p[0],p[1],28,15,0,0,2*PI);ctx.fill()
  const order=l.z>r.z?[l,r]:[r,l]
  for(const step of order)leg(ctx,tex,point,step)
  arm(ctx,tex,point,l,lean,roll,base)
  const H=point(lean+.013+.009*sin(t*.81),base+.77,.01)
  bone(ctx,tex.head,[484,526],[485,482],q,H)
  ctx.fillStyle='#b79882'
  ctx.beginPath();ctx.ellipse(q[0],q[1]+28,32,18,0,0,2*PI);ctx.fill()
  bone(ctx,tex.coat,[482,642],[482,524],p,q)
  arm(ctx,tex,point,r,lean,roll,base)
  const bounce=.009*sin(2*phase-.84)
  const bag=point(lean-.038+.002*sin(phase),base+.474+bounce*.15)
  const low=point(sway-.038+.017*sin(phase-.94),base+.021+bounce)
  bone(ctx,tex.bag,[475,539],[475,627],bag,low)
  ctx.restore()
}
