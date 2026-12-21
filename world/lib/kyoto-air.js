// Foreground phenomena live on rays from the observer, never screen pixels.
// No displacement of the background, no camera motion and no video playback.
const {cos,sin,PI}=Math,turn=PI*2
const rand=i=>{const n=sin(i*123.51+37.8)*9234;return n-Math.floor(n)}
const rad=PI/180
export function projection({heading,pitch,fov},w,h){
  const ca=cos(pitch),sa=sin(pitch),focus=h*.5/Math.tan(fov*rad*.5)
  return (yaw,tilt)=>{
    const a=yaw-heading,z=cos(a)*cos(tilt),y=sin(tilt),depth=ca*z+sa*y
    if(depth<.14)return null
    const scale=focus/depth,x=w/2+scale*sin(a)*cos(tilt),v=h/2+scale*(sa*z-ca*y)
    if(x<-w*.2||x>w*1.2||v<-h*.2||v>h*1.2)return null
    return {x,y:v,scale}
  }
}
function haze(ctx,x,y,r,alpha,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,`rgba(${color},${alpha})`)
  g.addColorStop(1,`rgba(${color},0)`)
  ctx.fillStyle=g
  ctx.fillRect(x-r,y-r,2*r,2*r)
}
function steam(ctx,aim,t,point){
  const [yaw,tilt]=point==='tea'?[-7.3,-19.1]:[-28.4,-13.3]
  if(!aim(yaw*rad,tilt*rad))return
  // A slow train of growing vapour parcels in a light cross draft.
  for(let strand=0;strand<3;strand++){
    for(let i=0;i<36;i++){
      const u=(i/36+t*(.21+strand*.036))%1
      const x=yaw-1.6+strand*1.05+u*(1.9*sin(u*8-t*1.3+strand)+1.4*sin(u*19-t*2)-2)
      const p=aim(x*rad,(tilt+u*18)*rad)
      if(!p)continue
      const size=(.009+.028*u)*p.scale
      haze(ctx,p.x,p.y,size,.033*sin(u*PI)*(.76+.24*cos(7*u+t*2+strand)), '255,248,225')
    }
  }
}
// Geometric anchors on the counter and the kettle on the tatami platform.
function vapour(ctx,aim,t,pose){
  if(pose.x>-3.42)return
  for(const [x,y,s] of [[-6.6,1.17,9.45],[-6.09,.9,6.18],[-6.68,1.2,9.96]]){
    const dx=x-pose.x,dz=s+pose.z-20
    for(let i=0;i<42;i++){
      const u=(i/42+t*.37)%1
      const x=dx+u*.049*(sin(7*u-1.6*t)+.4*sin(11*u-2.8*t))
      const d=Math.hypot(x,dz)
      const p=aim(Math.atan2(x,dz),Math.atan2(y-pose.y+u*.34,d))
      if(p)haze(ctx,p.x,p.y,(.012+.05*u)*p.scale/d,.047*sin(u*PI),'255,244,221')
    }
  }
}
// Tiny highlights carried by the two falls in the courtyard. Unproject
// the measured points in the west plate into the common spherical frame.
function falls(ctx,aim,t){
  if(!aim(-93*rad,-27*rad))return
  for(let n=0;n<2;n++){
    const x=n?370:351,y=n?318:343,len=n?10:25
    for(let i=0;i<38;i++){
      const v=(t*(2.15+rand(i+8)*.62)+rand(i))%1
      const u=(x+(rand(i+19)-.5)*(n?13:22)-340)/277
      const a=-96*rad+Math.atan(u)
      const b=Math.atan((212.5-y-len*v*(.4+.6*v))/(277*Math.hypot(u,1)))
      const p=aim(a,b)
      if(!p)continue
      const scale=p.scale/277
      ctx.fillStyle=`rgba(220,244,255,${(.09+rand(i+4)*.26)*sin(v*PI)})`
      ctx.beginPath();ctx.ellipse(p.x,p.y,.41*scale,scale*(.48+v*1.52),0,0,turn);ctx.fill()
    }
  }
}
function stream(ctx,aim,t){
  // Reflection band strictly inside the water of the canal, away from paving,
  // stone walls and the far bank. Glints are short lived and slope with waves.
  for(let i=0;i<152;i++){
    const u=(rand(i)-.5)*.216,v=rand(i+261)
    const p=aim((.25+u+sin(t*.72+i)*.0017)*turn,-PI*(.108+.084*v-.14*Math.abs(u)))
    if(!p)continue
    const glint=Math.max(0,cos(i*76+t*(.48+rand(i+40)*1.6)))**4
    if(glint<.01)continue
    const l=p.scale*(.001+rand(i+161)*.015)
    ctx.fillStyle=`rgba(255,218,156,${glint*.34})`
    ctx.beginPath();ctx.ellipse(p.x,p.y,l,Math.max(.4,l*.07),u*.25,0,turn);ctx.fill()
  }
}
const leaf=globalThis.Path2D&&new Path2D('M0 5 L-3 5 -2 3 -6 1 -3 0 -5 -5 -1 -3 0 -8 2 -3 5 -5 4 0 7 1 3 3 4 5 1 5 0 8 Z')
function drift(ctx,aim,t,seed,eye){
  // Spinning, wind-driven leaves on short arcs around the viewer. Different
  // release times and terminal velocities, fading at ground level.
  for(let i=0;i<16;i++){
    const j=i+seed,age=t+17*rand(j),period=8+6*rand(j+1)
    const u=age%period/period
    if(u>.5)continue
    const r=rand(j+Math.floor(age/period)*27),phase=j*1.37+t*2.7
    const yaw=turn*r+.07*cos(phase)+.29*u
    const tilt=.75-u*2.32+.027*sin(phase*1.9)
    let p
    if(eye){
      // Leaves drift in the same lane as the cast. Passing a named stop
      // must not reseed them or attach them to a travelling camera.
      const x=2.28*sin(yaw)+.28*cos(phase)-eye.x
      const z=eye.z-21+43*rand(j+6)+u*.96
      const d=Math.hypot(x,z)
      if(d<.6||d>12)continue
      p=aim(Math.atan2(x,z),Math.atan2(3.2-9.16*u,d))
    }else p=aim(yaw,tilt)
    if(!p)continue
    const s=p.scale*(.00036+.0009*rand(j+27))
    ctx.save();ctx.translate(p.x,p.y)
    ctx.rotate(.8*cos(phase)+u*5)
    ctx.scale(s,s*cos(phase*1.76))
    ctx.globalAlpha=Math.min(.87,Math.max(0,Math.sin(turn*u)*2.1))
    ctx.fillStyle=['#a8471d','#db8032','#b8842e','#d69e58'][i%4]
    ctx.fill(leaf);ctx.restore()
  }
}
export function air(surface,small,reduce){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  canvas.className='k-air';canvas.setAttribute('aria-hidden','true')
  surface.append(canvas)
  let pose,point,prior=0,raf,t=1,paused=false,travel=false
  const stop=()=>{cancelAnimationFrame(raf);raf=prior=0}
  function paint(now,held=false){
    raf=0
    if(reduce.matches||paused&&!held||!pose||document.hidden||travel)return
    if(!held){
      if(now-prior<(small?57:35)){wake();return}
      t+=Math.min(.1,(now-prior)*.001);prior=now
    }
    const W=surface.clientWidth,H=surface.clientHeight
    const s=Math.min(devicePixelRatio,1.3,Math.sqrt((small?245000:795000)/(W*H)))
    const w=Math.round(W*s),h=Math.round(H*s)
    if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
    else ctx.clearRect(0,0,w,h)
    const aim=projection(pose,w,h)
    if(point.area==='tea'&&surface.dataset.space==='true'){
      vapour(ctx,aim,t,pose)
    }else if(point.area==='tea'){
      steam(ctx,aim,t,point.id)
      if(point.id==='tea')falls(ctx,aim,t)
    }
    else if(point.area!=='shop'){
      if(point.id==='water')stream(ctx,aim,t)
      if(point.id==='start'){
        const sun=aim(10.6*rad,18.6*rad)
        if(sun)haze(ctx,sun.x,sun.y,sun.scale*.25,.105+.032*sin(t*1.12)+.02*sin(t*2.73),'255,181,96')
      }
      if(leaf){
        const street=surface.dataset.space==='true'
        drift(ctx,aim,t,street?733:point.x*4+point.z*11+733,street?pose:null)
      }
    }
    if(point.area!=='shop')wake()
  }
  function wake(){
    if(!raf&&!reduce.matches&&!paused&&!document.hidden&&!travel)raf=requestAnimationFrame(paint)
  }
  return {
    move(p,view,moving){
      point=p;pose=view
      travel=moving
      canvas.hidden=moving||reduce.matches
      if(!canvas.hidden){
        // Even a frozen wisp of steam belongs over its cup as we turn.
        if(paused)paint(0,true)
        else wake()
      }
    },
    pause(v){paused=v;if(v)stop();else wake()},
    stop(){stop();canvas.remove()}
  }
}
