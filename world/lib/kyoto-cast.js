// Sub-scenes are tiny independently rendered transparent canvases. Use the
// exact homography of the detail camera, including pitch. No screen-space
// offsets or device breakpoints. The large environment stays idle.
import {pedestrians,passing,relative,startOfWalk,costume,tangentMatrix} from './kyoto-procession.js'
import {onSet} from './kyoto-set.js'
import {byId} from './kyoto-plan.js'
import {pour,pourBounds,serve} from './kyoto-pour.js'
import {brush,brushBounds} from './kyoto-brush.js'
import {blind,blindBounds} from './kyoto-blind.js'
import {projectPatch} from './kyoto-project.js'
import {portraitDetail} from './cinema-head.js'

const {sin,cos,tan,PI,min,max,abs}=Math
const jobs={
  tea:['host',pourBounds,pour],
  potter:['potter',brushBounds,brush]
}
const fx=793/(1.6*tan(37.5*PI/180)),fy=496/tan(37.5*PI/180)
// Local pinhole -> camera-space -> CSS homogeneous coordinates. Retain the
// perspective divisor instead of linearly interpolating the four corners.
export function screenMatrix(w,h,pose,plate,box,travel){
  const focus=.5*h/tan(pose.fov*PI/360)
  const c=cos(plate.h-pose.heading),s=sin(plate.h-pose.heading)
  const cp=cos(pose.pitch),sp=sin(pose.pitch)
  const cv=cos(plate.v),sv=sin(plate.v)
  const dx=travel?sin(travel.h-pose.heading)*travel.d:0
  const dz=travel?cos(travel.h-pose.heading)*travel.d:0
  function ray(x,y){
    if(plate.plane){
      const [x0,y0,s0,dx,dy,ds,ex,ey,es]=plate.plane
      const u=(x-box[0])/box[2],v=(y-box[1])/box[3]
      const X=x0+dx*u+ex*v-pose.x,Y=y0+dy*u+ey*v-pose.y,S=s0+ds*u+es*v-20+pose.z
      const depth=cp*(c*S-s*X)+sp*Y
      return [w*.5*depth+focus*(c*X+s*S),h*.5*depth-focus*(cp*Y-sp*(c*S-s*X)),0,depth]
    }
    const u=(x-793)/fx,v=(496-y)/fy
    const a=sv+cv*v,b=cv-sv*v
    let rx=c*u+s*b,rz=c*b-s*u
    if(travel){
      const theta=travel.h-pose.heading
      const side=rx*cos(theta)-rz*sin(theta)
      const front=rz*cos(theta)+rx*sin(theta)
      const inv=max(-a/1.56,abs(side)/3.4,abs(front)/24)
      rx-=dx*inv;rz-=dz*inv
    }
    if(plate.kiosk){
      const north=2.4+2.6*(x-65)/480-plate.station
      const lateral=-2.56-(plate.eye||0),high=3.3*(856-y)/609-1.56
      rx=c*lateral+s*north-dx;rz=c*north-s*lateral-dz
      const depth=cp*rz+sp*high
      return [w*.5*depth+focus*rx,h*.5*depth-focus*(cp*high-sp*rz),0,depth]
    }
    const depth=cp*rz+sp*a
    return [w*.5*depth+focus*rx,h*.5*depth-focus*(cp*a-sp*rz),0,depth]
  }
  const [x,y,a,b]=box,start=ray(x,y)
  const col=ray(x+a,y).map((v,i)=>(v-start[i])/a)
  const row=ray(x,y+b).map((v,i)=>(v-start[i])/b)
  return [...col,...row,0,0,1,0,...start]
}

// Clip the moving layer to the same lintel, sill and jambs as the exterior
// rays. Clip in homogeneous coordinates before dividing by depth, so the
// frame stays put when a post passes behind the camera during a turn.
export function aperture(w,h,pose,lateral){
  const focus=.5*h/tan(pose.fov*PI/360)
  const a=-Math.sign(lateral)*PI/2-pose.heading
  const cp=cos(pose.pitch),sp=sin(pose.pitch)
  const height=lateral<0?.54:.66
  const corners=[[-3.65,height],[3.65,height],[3.65,-2.55],[-3.65,-2.55]].map(([x,y])=>{
    const along=cos(a)-x*sin(a)
    return [sin(a)+x*cos(a),cp*y-sp*along,cp*along+sp*y]
  })
  const visible=[]
  const near=.04
  function project([x,y,z]){
    visible.push(`${w/2+x*focus/z}px ${h/2-y*focus/z}px`)
  }
  for(let i=0;i<4;i++){
    const p=corners[i],q=corners[(i+1)%4]
    if(p[2]>=near)project(p)
    if((p[2]>=near)!==(q[2]>=near)){
      const d=(near-p[2])/(q[2]-p[2])
      project(p.map((v,k)=>v+(q[k]-v)*d))
    }
  }
  return visible.length>=3?'polygon('+visible.join(',')+')':'inset(100%)'
}

export function cast(surface,small,reduce,audio,continuity){
  const software=/AppleWebKit/.test(navigator.userAgent)&&!/Chrom(e|ium)\//.test(navigator.userAgent)
  let pose,travel,passage,prev,raf,point,atlas,station,wait,paused=false,still=false
  let clock=continuity?.clock??0,since,frame,lateral,compositor,driven=false
  passage=continuity?.passage
  function time(){
    return clock+(since==null?0:(performance.now()-since)/1000)
  }
  function sync(){
    clock=time()
    since=paused||still||reduce.matches||document.hidden?null:performance.now()
    if(since==null)stop()
    else wake()
  }
  const views=new Map(),layers=new Map(),timers=new Map(continuity?.timers)
  reduce.addEventListener('change',sync)
  sync()
  function layer(kind,plate,box,figure=null){
    if(layers.has(kind))return
    const [x,y,w,h]=box,canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    canvas.setAttribute('aria-hidden','true')
    canvas.className='k-actor';canvas.dataset.actor=kind
    canvas.style.width=w+'px';canvas.style.height=h+'px'
    const source=software?document.createElement('canvas'):canvas
    source.dataset.performer=kind
    if(software){source.width=w;source.height=h}
    const ctx=source.getContext('2d',{willReadFrequently:software})
    ctx.translate(-x,-y)
    const scene={canvas,ctx,plate,box,figure,patch:software&&!compositor?projectPatch(ctx,canvas,small):null}
    layers.set(kind,scene)
    ;(frame||surface).append(canvas)
  }
  function stop(){
    clearTimeout(wait);cancelAnimationFrame(raf)
    prev=raf=0
  }
  function clear(){
    stop()
    for(const {canvas} of layers.values())canvas.remove()
    frame?.remove();frame=null
    layers.clear()
  }
  function show(scene,w,h,matrix){
    const {canvas,box}=scene
    const visible=(sign,limit,offset)=>
      [0,box[2]].some(x=>[0,box[3]].some(y=>{
        const z=matrix[3]*x+matrix[7]*y+matrix[15]
        const u=matrix[offset]*x+matrix[4+offset]*y+matrix[12+offset]
        return z>0&&(sign>0?u>=0:u<=limit*z)
      }))
    const hidden=canvas.hidden
    canvas.hidden=!(visible(1,w,0)&&visible(-1,w,0)&&visible(1,h,1)&&visible(-1,h,1))
    if(canvas.hidden)return false
    if(hidden)delete canvas.dataset.painted
    if(compositor){scene.matrix=matrix;return true}
    if(scene.patch)scene.patch.aim(matrix,w,h)
    else canvas.style.transform='matrix3d('+matrix.join(',')+')'
    return !canvas.hidden
  }
  function reset(){
    if(!pose)return
    paint(performance.now(),true)
  }
  function stage(){
    if(!atlas)return
    if(compositor||!lateral&&station<=12)layer('shopkeeper',{kiosk:true,station,h:0,v:0},blindBounds)
    for(const kind of ['walker','coat','pack']){
      if(layers.has(kind))continue
      // WebKit's CPU projection copies the source pixels back on each
      // frame. Cap that cost on small machines while retaining HD scenery.
      const f=costume(kind,small||software&&navigator.hardwareConcurrency<=4)
      layer(kind,null,f.box,f)
    }
  }
  function resolution(scene,kind,near){
    if(!scene.normal)scene.normal={ctx:scene.ctx,box:scene.box,figure:scene.figure}
    if(near&&!scene.close){
      const source=document.createElement('canvas')
      const figure=costume(kind,false,small?352:424)
      const box=figure.box
      source.width=box[2];source.height=box[3];source.dataset.performer=kind
      scene.close={ctx:source.getContext('2d'),box,figure}
    }
    const level=near?scene.close:scene.normal
    if(level.ctx!==scene.ctx){
      Object.assign(scene,level)
      delete scene.canvas.dataset.painted
    }
  }
  function paint(now,forced=false){
    if(!forced)raf=0
    const run=!paused&&!still&&!document.hidden&&!reduce.matches
    if(!run&&!forced)return
    if(!forced&&now-prev<(small?48:30)&&prev){wake();return}
    const elapsed=time(),w=surface.clientWidth,h=surface.clientHeight
    let active=false,waiting=false,removed=false
    const animate=!forced||!prev||now-prev>=(small?48:30)
    if(animate)prev=now
    for(const [kind,scene] of layers){
      const {ctx,box,plate,canvas,patch}=scene
      if(!plate)continue
      if(forced&&!show(scene,w,h,screenMatrix(w,h,pose,plate,box,travel)))continue
      if(canvas.hidden)continue
      const img=plate.img||(plate.kiosk?atlas?.original:views.get(plate.key)?.original)
      if(!img)continue
      if(!plate.plane||pose.x<-2.45)active=true
      if(!animate&&canvas.dataset.painted){patch?.draw();continue}
      ctx.clearRect(...box)
      ctx.save()
      if(!timers.has(kind)&&(!plate.plane||pose.x<-4.3))timers.set(kind,elapsed)
      const gesture=plate.plane?serve:plate.kiosk?blind:jobs[plate.key][2]
      gesture(ctx,img,elapsed-(timers.get(kind)??elapsed))
      ctx.restore()
      patch?.draw()
      canvas.dataset.painted='true'
    }
    if(atlas){
      passage??={origin:startOfWalk(!compositor&&lateral?station-8:station,pose.heading),start:elapsed}
      const t=elapsed-passage.start
      const eye=compositor&&!driven&&run&&!surface.dataset.orbit?{x:lateral,s:station}:null
      const crowd=passing(pedestrians(passage.origin,t),passage.paths??=[],eye)
      for(const actor of crowd)actor.view=relative(actor,station,travel,lateral)
      crowd.sort((a,b)=>b.view.depth-a.view.depth)
      for(const [order,actor] of crowd.entries()){
        const {kind,s,view}=actor
        const scene=layers.get(kind)
        if(!scene)continue
        if(compositor)resolution(scene,kind,!driven&&view.depth<2.8&&(!run||!small))
        const {ctx,canvas,box,patch,figure}=scene
        if(s>=45){
          removed=true
          canvas.remove();layers.delete(kind)
          continue
        }
        const matrix=tangentMatrix(w,h,pose,view,figure)
        if(!show(scene,w,h,matrix)){waiting=true;continue}
        active=true
        canvas.style.zIndex=String(2+order)
        const side=abs(view.angle)<.87?'front':abs(view.angle)>2.24?'back':'profile'
        if(canvas.dataset.side!==side)canvas.dataset.side=side
        canvas.style.opacity=String(min(1,(45-s)/2.8))
        if(animate||!canvas.dataset.painted||view.depth!==scene.distance||scene.angle!==view.angle){
          ctx.clearRect(...box)
          figure.paint(ctx,atlas,t,actor,view)
          if(compositor)scene.portrait=portraitDetail(ctx)
          scene.distance=view.depth;scene.angle=view.angle
          canvas.dataset.painted='true'
          if(kind==='walker'&&run&&actor.speed>0)audio.passer(actor.d,view.ds,view.x,actor.speed)
        }
        patch?.draw()
      }
    }
    if(compositor&&(forced||active||waiting||removed)){
      const visible=[...layers.values()].filter(l=>l.matrix&&!l.canvas.hidden&&l.canvas.dataset.painted)
      compositor(visible.sort((a,b)=>Number(a.canvas.style.zIndex)-Number(b.canvas.style.zIndex)))
    }
    if(active&&run)wake()
    else{
      stop()
      if(waiting&&run&&!driven)wait=setTimeout(wake,120)
    }
  }
  function wake(){
    clearTimeout(wait)
    if(!driven&&!raf&&pose&&!paused&&!still&&!document.hidden&&!reduce.matches&&layers.size)
      raf=requestAnimationFrame(now=>paint(now))
  }
  return {
    checkpoint(){return {clock:time(),passage,timers:[...timers]}},
    pick(x,y){
      // Invert the homogeneous projection. Empty pixels pass through.
      if(!compositor)return
      const sorted=[...layers.values()].filter(l=>l.figure&&l.matrix&&!l.canvas.hidden)
      for(const {matrix:m,ctx} of sorted.sort((a,b)=>a.distance-b.distance)){
        const a=m[0]-x*m[3],b=m[4]-x*m[7],c=x*m[15]-m[12]
        const d=m[1]-y*m[3],e=m[5]-y*m[7],f=y*m[15]-m[13]
        const det=a*e-b*d
        if(Math.abs(det)<1e-8)continue
        const u=(c*e-b*f)/det,v=(a*f-c*d)/det
        if(u<0||u>=ctx.canvas.width||v<0||v>=ctx.canvas.height)continue
        if(ctx.getImageData(u,v,1,1).data[3]>160)return ctx.canvas.dataset.performer
      }
    },
    crowd(){
      return passage?passing(pedestrians(passage.origin,time()-passage.start),passage.paths??=[]).filter(a=>a.s<45):[]
    },
    enter(id,images,compose,staff){
      clear();views.clear();point=id;atlas=images;compositor=compose
      station=20-byId[id].z;lateral=0;pose=null;travel=null
      stage()
      const host=staff?.get('tea-service.webp')
      if(host)layer('host',{...host,h:0,v:0},[654,116,484,570])
    },
    ground(id,view,moving){
      // During travel the eye owns the frame clock. Avoid painting once
      // against yesterday's depth buffer and again with the new camera.
      if(moving&&!driven)stop()
      driven=moving
      point=id;pose=view;station=20-view.z;lateral=view.x
      const shop=layers.get('shopkeeper')
      if(shop){shop.plate.eye=lateral;shop.plate.station=station}
      reset()
    },
    install(id){
      if(compositor){clear();atlas=null;compositor=null;driven=false}
      views.clear();pose=null;point=id;station=20-byId[id].z
      const prior=lateral
      lateral=byId[id].x
      if(!onSet(id)){clear();atlas=null;return}
      if(lateral||prior){
        clear()
        if(lateral){
          frame=document.createElement('div')
          frame.style.cssText='position:absolute;inset:0;pointer-events:none'
          surface.append(frame)
        }
      }
      // Reuse the rigs and atlas across a cut, even while the next high
      // resolution plate is still loading on a slower connection.
      if(atlas){
        const shop=layers.get('shopkeeper')
        if(shop&&station>12){shop.canvas.remove();layers.delete('shopkeeper')}
        else if(shop)shop.plate.station=station
        stage()
      }
    },
    refine(plate,record,old){
      if(old){
        views.delete(old.key)
        for(const [id,l] of layers)if(l.plate===old){l.canvas.remove();layers.delete(id)}
      }
      views.set(plate.key,{...record,plate})
      const job=jobs[plate.key]
      if(job)layer(job[0],plate,job[1])
      if(record.cast&&!atlas){atlas=record.cast;stage()}
      reset()
    },
    aim(view,shift){
      pose=view;travel=shift
      if(frame)frame.style.clipPath=aperture(surface.clientWidth,surface.clientHeight,pose,lateral)
      reset()
    },
    pause(v){paused=v;sync()},
    hold(v){still=v;sync()},
    replay(heading=pose.heading){
      if(point==='tea')timers.delete('host')
      else if(point==='shop')timers.delete('potter')
      else{
        timers.delete('shopkeeper')
        passage={origin:startOfWalk(station,heading),start:time()}
        stage()
      }
      for(const {canvas} of layers.values())delete canvas.dataset.painted
      reset()
    },
    portrait(plate){
      const tile=views.get(plate.key)?.tile
      let copy
      for(const scene of layers.values()){
        if(!tile||scene.plate!==plate||scene.canvas.hidden)continue
        if(!copy){
          copy=document.createElement('canvas')
          copy.width=1586;copy.height=992
          copy.getContext('2d').drawImage(tile,0,0)
        }
        copy.getContext('2d').drawImage(scene.ctx.canvas,...scene.box)
      }
      return copy?{copy,tile}:null
    },
    stop(){reduce.removeEventListener('change',sync);clear();views.clear()}
  }
}
