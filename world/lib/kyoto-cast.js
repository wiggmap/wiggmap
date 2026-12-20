// Sub-scenes are tiny independently rendered transparent canvases. Use the
// exact homography of the detail camera, including pitch. No screen-space
// offsets or device breakpoints. The large environment stays idle.
import {walker} from './kyoto-stride.js'
import {coat} from './kyoto-coat.js'
import {pack} from './kyoto-pack.js'
import {lane as stations} from './kyoto-set.js'
import {pour,pourBounds} from './kyoto-pour.js'
import {brush,brushBounds} from './kyoto-brush.js'
import {blind,blindBounds} from './kyoto-blind.js'
import {projectPatch} from './kyoto-project.js'

const {sin,cos,tan,PI,min,max,abs}=Math
const jobs={
  start:['shopkeeper',blindBounds,blind],
  tea:['host',pourBounds,pour],
  potter:['potter',brushBounds,brush]
}
const feetBox=[436,436,746,556]
const fx=793/(1.6*tan(37.5*PI/180)),fy=496/tan(37.5*PI/180)
const clamp=v=>min(1,max(v,0))

// Project a reflection below each pair of feet. The plane of reflection
// is midway between the lens and its virtual image, 1.56 m below the eye.
// Downsample much more along the road than across it. The rough stone
// breaks up the reflected light, especially towards the ends of the legs.
function paving(){
  const c=document.createElement('canvas')
  c.width=135;c.height=64
  const g=c.getContext('2d')
  return function sheen(ctx,axis,horizon,depth,lo,hi){
    const scale=fy/depth
    const ground=horizon+1.56*scale
    const x=max(feetBox[0],axis+scale*lo),right=min(feetBox[0]+feetBox[2],axis+scale*hi)
    const width=right-x,height=1.36*scale
    if(width<5||ground>990)return
    const w=Math.ceil(.52*width),h=Math.ceil(.16*height)
    g.clearRect(0,0,w,h)
    g.drawImage(ctx.canvas,x-feetBox[0],ground-height-feetBox[1],width,height,0,0,w,h)
    ctx.save()
    ctx.globalCompositeOperation='destination-over'
    ctx.translate(x,ground);ctx.scale(1,-1)
    // Break the grazing highlight at the joints. Use plate coordinates so
    // the roughness belongs to the ground, never to the moving person.
    const start=Math.floor(ground)
    for(let i=start;i<min(992,ground+height);i+=4){
      const gap=i-start
      const grain=.78+.15*sin(i*4.793)+.07*sin(i*.66)
      ctx.globalAlpha=.46*grain*(1-gap/height)**1.4
      ctx.drawImage(c,0,h-(gap+4)*h/height,w,4*h/height,.9*sin(i*.86),-gap-4,width,4.2)
    }
    ctx.restore()
  }
}
// On the first plate the kerb bends left towards the vanishing point.
// Ground these feet on that bend, not on the geometric camera centre.
export function laneCentre(index,depth){
  if(index!==0)return 793
  const turn=clamp((depth-12)/14)
  return min(793,641+455/depth)-18*turn*turn*(3-2*turn)
}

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
    const depth=cp*rz+sp*a
    return [w*.5*depth+focus*rx,h*.5*depth-focus*(cp*a-sp*rz),0,depth]
  }
  const [x,y,a,b]=box,start=ray(x,y)
  const col=ray(x+a,y).map((v,i)=>(v-start[i])/a)
  const row=ray(x,y+b).map((v,i)=>(v-start[i])/b)
  return [...col,...row,0,0,1,0,...start]
}

// Time belongs to the pedestrian, never to the particular photograph.
// A four-metre walk is cut down to less than a second in the viewer. If
// a visitor would overtake her during a cut, elide whole stride cycles
// with that same cut, retaining her support phase, direction and lead.
export function progress(state,index,dt){
  if(!state)return {distance:0,origin:4*index,seconds:0,depth:2.92,speed:0,companions:0}
  const seconds=state.seconds+dt
  const speed=(.985+.065*sin(seconds*.92)+.04*sin(2.17*seconds))*clamp(seconds/.63)
  let distance=state.distance+dt*speed
  const local=state.origin-4*index
  if(local+distance<-.02)distance+=1.12*Math.ceil((-local-distance)/1.12)
  let companions=state.companions+dt*(1.07+.048*sin(seconds*1.35))
  if(local+companions< -3)companions+=1.28*Math.ceil((-3-local-companions)/1.28)
  return {distance,origin:state.origin,seconds,depth:2.92+local+distance,speed,companions}
}

// Missing frames while a pedestrian is out of sight cost no renders. Integrate
// their gait once on return, with bounded work even after a very long absence.
export function catchUp(state,index,gap){
  if(!state)return progress(null,index,0)
  let left=min(46,gap)
  // Apply the camera cut after the elapsed walk, otherwise advancing along
  // a side street and rejoining the lane would count the same metres twice.
  while(left>.05&&state.distance+state.origin<43){
    state=progress(state,0,.05)
    left-=.05
  }
  return progress(state,index,max(0,min(left,.05)))
}

export function cast(surface,small,reduce,audio){
  const software=/AppleWebKit/.test(navigator.userAgent)&&!/Chrom(e|ium)\//.test(navigator.userAgent)
  let pose,travel,passage,prev,raf,point,paused=false,still=false
  let clock=0,since,lastSeen=0
  function time(){
    return clock+(since==null?0:(performance.now()-since)/1000)
  }
  function sync(){
    clock=time()
    since=paused||still||reduce.matches||document.hidden?null:performance.now()
    if(since==null)stop()
    else wake()
  }
  const views=new Map(),layers=new Map(),timers=new Map()
  reduce.addEventListener('change',sync)
  sync()
  let reflect
  function layer(kind,plate,box){
    if(layers.has(kind))return
    const [x,y,w,h]=box,canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    canvas.setAttribute('aria-hidden','true')
    canvas.className='k-actor';canvas.dataset.actor=kind
    canvas.style.width=w+'px';canvas.style.height=h+'px'
    const source=software?document.createElement('canvas'):canvas
    if(software){source.width=w;source.height=h}
    const ctx=source.getContext('2d',{willReadFrequently:software})
    ctx.translate(-x,-y)
    const scene={canvas,ctx,plate,box,patch:software?projectPatch(ctx,canvas,small):null}
    layers.set(kind,scene)
    surface.append(canvas)
  }
  function stop(){
    cancelAnimationFrame(raf)
    prev=raf=0
  }
  function clear(){
    stop()
    for(const {canvas} of layers.values())canvas.remove()
    layers.clear()
  }
  function show(scene){
    const {canvas,plate,box}=scene
    const w=surface.clientWidth,h=surface.clientHeight
    const matrix=screenMatrix(w,h,pose,plate,box,travel)
    const visible=(sign,limit,offset)=>
      [0,box[2]].some(x=>[0,box[3]].some(y=>{
        const z=matrix[3]*x+matrix[7]*y+matrix[15]
        const u=matrix[offset]*x+matrix[4+offset]*y+matrix[12+offset]
        return z>0&&(sign>0?u>=0:u<=limit*z)
      }))
    const hidden=canvas.hidden
    canvas.hidden=!(visible(1,w,0)&&visible(-1,w,0)&&visible(1,h,1)&&visible(-1,h,1))
    if(canvas.hidden)return
    if(hidden)delete canvas.dataset.painted
    if(scene.patch)scene.patch.aim(matrix,w,h)
    else canvas.style.transform='matrix3d('+matrix.join(',')+')'
  }
  function reset(){
    if(!pose)return
    for(const scene of layers.values())show(scene)
    paint(performance.now(),true)
  }
  function paint(now,forced=false){
    if(!forced)raf=0
    const run=!paused&&!still&&!document.hidden&&!reduce.matches
    if(!run&&!forced)return
    if(!forced&&now-prev<(small?48:30)&&prev){wake();return}
    if(!forced||!prev)prev=now
    const elapsed=time()
    let active=false
    for(const [kind,{ctx,box,plate,canvas,patch}] of layers){
      if(canvas.hidden)continue
      const img=views.get(plate.key)?.original
      if(!img)continue
      active=true
      if(forced&&canvas.dataset.painted){patch?.draw();continue}
      ctx.clearRect(...box)
      ctx.save()
      if(kind==='walker'){
        const index=stations.indexOf(plate.key)
        passage=catchUp(passage,index,elapsed-lastSeen)
        lastSeen=elapsed
        const {origin,distance,depth,seconds,speed,companions}=passage
        const world=origin+distance
        const horizon=496+fy*tan(plate.v)+(index===0?22:14)
        const near=7.65+origin+companions-4*index
        const spacing=.11*sin(seconds*1.3)+.15
        reflect??=paving()
        ctx.globalAlpha=clamp((39-origin-companions)/4.5)
        if(ctx.globalAlpha>0){
          const x=(index===0?-.63:-1.08)+.07*sin(.6*companions)
          const centre=laneCentre(index,near)
          const vanishing=index===0?641:793
          const a=centre+fx*x/near,b=laneCentre(index,near+spacing)+fx*(x+.76)/(near+spacing)
          pack(ctx,img,seconds,companions,near,a,horizon,vanishing)
          coat(ctx,img,seconds,companions+.21+spacing,near+spacing,b,horizon,vanishing)
          reflect(ctx,a,horizon,near,-.32,.32)
          reflect(ctx,b,horizon,near+spacing,-.32,.32)
        }
        // At the far end of the lane she disappears behind the bend.
        ctx.globalAlpha=clamp((42-world)/5)
        if(ctx.globalAlpha>0){
          const axis=laneCentre(index,depth)
          walker(ctx,img,seconds,distance,depth,axis,horizon)
          reflect(ctx,axis,horizon,depth,.08,1.22)
          if(run&&speed>0)audio.passer(distance,depth,.345+min(.48,distance*.06),speed)
        }else if(origin+companions>=39){
          ctx.restore()
          canvas.remove();layers.delete(kind)
          continue
        }
      }else{
        if(!timers.has(kind))timers.set(kind,elapsed)
        jobs[plate.key][2](ctx,img,elapsed-timers.get(kind))
      }
      ctx.restore()
      patch?.draw()
      canvas.dataset.painted='true'
    }
    if(active&&run)wake()
    else stop()
  }
  function wake(){
    if(!raf&&!paused&&!still&&!document.hidden&&!reduce.matches&&layers.size)
      raf=requestAnimationFrame(now=>paint(now))
  }
  return {
    install(id){
      clear();views.clear();pose=null;point=id
    },
    refine(plate,record,old){
      if(old){
        views.delete(old.key)
        for(const [id,l] of layers)if(l.plate===old){l.canvas.remove();layers.delete(id)}
      }
      views.set(plate.key,{...record,plate})
      const job=jobs[plate.key]
      if(job)layer(job[0],plate,job[1])
      const index=stations.indexOf(plate.key)
      if(record.rider&&index>=0&&(!passage||passage.origin+passage.distance<42))
        layer('walker',plate,feetBox)
      reset()
    },
    aim(view,shift){pose=view;travel=shift;reset()},
    pause(v){paused=v;sync()},
    hold(v){still=v;sync()},
    replay(){
      if(point==='tea')timers.delete('host')
      else if(point==='shop')timers.delete('potter')
      else{
        if(point==='start')timers.delete('shopkeeper')
        passage=null
        for(const {plate,rider} of views.values())if(rider)layer('walker',plate,feetBox)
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
