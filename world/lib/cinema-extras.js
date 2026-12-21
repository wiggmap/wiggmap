// Fictional studio performers. All timings and marks belong to the sets,
// not to the geography or people of the real districts. World +s is north.
import {costume,relative,tangentMatrix} from './kyoto-procession.js'
import {portraitDetail} from './cinema-head.js'
const {abs,min,max,sin,cos,atan2,PI}=Math
const clip=x=>min(1,max(0,x))
const smooth=x=>clip(x)**2*(3-2*clip(x))

async function source(file,signal){
  signal?.throwIfAborted()
  const img=new Image()
  const release=()=>img.removeAttribute('src')
  signal?.addEventListener('abort',release,{once:true})
  try{
    img.src=new URL('../media/'+file+'.webp',import.meta.url).href
    await img.decode()
    signal?.throwIfAborted()
    return img
  }finally{signal?.removeEventListener('abort',release)}
}

// Front eye midpoints, interpupillary distances, profile ear centres
// and eye heights in the paired synthetic portraits of passers.webp.
const marks=[
  [186,213,118,144,722],
  [574,209,121,518,713],
  [958,207,126,906,714],
  [1338,209,122,1280,723]
]
// Re-use the rig, never the facial material. Dye both sides of each garment
// just once during loading. Preserve the bags, buckles and shirt collars.
function dress(fit,friends,original,passers){
  const pack=fit.kind==='pack'
  const row=pack?1024:0
  function grade(source,width,height,x0,y0,w,h,rear){
    const c=document.createElement('canvas'),s=c.getContext('2d',{willReadFrequently:true})
    c.width=width;c.height=height
    s.drawImage(source,x0,y0,w,h,x0,y0,w,h)
    const pixels=s.getImageData(x0,y0,w,h),a=pixels.data
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=4*(x+y*w),r=a[i],g=a[i+1],b=a[i+2]
      if(!a[i+3])continue
      let dye
      const neck=pack?(186-y)*1.03:(201-y)*.77
      if(!rear&&y>=162&&abs(x-(pack?165:174))<neck&&r>104&&r-g>26)dye=fit.skin
      else if(!rear&&y>=501&&y<602&&r>80&&r-g>20&&g-b>8&&(x<73||x>266&&x<321||x>880))dye=fit.skin
      else if(!rear&&y>515&&y<924&&r<110)dye=fit.pants
      else if(rear||y>167&&y<524){
        if(pack&&g>90&&r-g<46&&(rear||y>185||abs(x-165)>54))dye=fit.knit
        if(!pack&&r<112&&b>.86*r)dye=fit.coat
      }
      if(dye)for(let k=0;k<3;k++)a[i+k]*=dye[k]
    }
    s.putImageData(pixels,x0,y0)
    return c
  }
  const back=grade(original,626,648,446,520,180,128,true)
  const sheet=grade(friends,1032,row+1013,0,row,1032,1013,false)
  const s=sheet.getContext('2d')
  const [mid,eye,span,ear,sideY]=marks[fit.face]
  function register(cx,hw,x,y,scale,profile=false){
    s.save()
    s.beginPath();s.rect(cx-hw,row,2*hw,162);s.clip()
    s.clearRect(cx-hw,row,2*hw,162)
    if(profile){
      // Extend the neutral hair behind the ear around the occiput. A
      // missing sample here would expose a second face on the far side.
      s.drawImage(passers,x-110,y-186,110,380,cx-hw,row,hw,162)
    }
    const left=profile?100:156
    const right=profile?141:156
    const tx=cx-left*scale,tw=(left+right)*scale
    s.drawImage(passers,x-left,y-192,left+right,12,tx,row,tw,15)
    s.drawImage(passers,x-left,y-192,left+right,192,tx,row+15,tw,66)
    s.drawImage(passers,x-left,y,left+right,239,tx,row+81,tw,81)
    s.restore()
  }
  register(pack?165:174,68,mid,eye,37/span)
  register(pack?901:872,90,ear,sideY,.438,true)
  return {friends:sheet,original:back}
}

function lane(fit,s){
  return fit.x+.105*sin(.53*s+fit.face)+.045*sin(.84*s)
}

// The integral of an eased stop. During the brief rest both feet are in
// contact with the paving. Gaze and breathing continue independently.
function track(actor,lo,hi){
  const {pace,dir,stop,size,at,pause}=actor
  const length=hi-lo,duration=length/pace+pause+1
  const initial=(dir>0?at-lo:hi-at)/pace+(dir*(at-stop)>0?1+pause:0)
  return seconds=>{
    const clock=initial+seconds
    const lap=Math.floor(clock/duration)
    const sign=lap%2?-dir:dir
    const rest=sign>0?stop-lo:hi-stop
    const t=clock-lap*duration
    const u=t-rest/pace+.5
    let walked=t
    if(u>0&&u<1)walked-=u*u/2
    else if(u>=1&&u<=1+pause)walked=rest/pace
    else if(u>1+pause&&u<2+pause)walked=rest/pace+(u-1-pause)**2/2
    else if(u>=2+pause)walked-=1+pause
    const travel=walked*pace
    const s=sign>0?lo+travel:hi-travel
    const d=(travel-rest)/size+1.28*(actor.kind==='coat'?-.192:-.021)
    const x=lane(actor,s)
    const slope=.05565*cos(.53*s+actor.face)+.0378*cos(.84*s)
    return {s,x,d,sign,lap,slope,travel,opacity:smooth(min(travel,length-travel)/1.46)}
  }
}

// Plan a gentle bypass one time, in ground coordinates. A turn of the
// viewer's head cannot move a performer or reverse their stride.
function around(who,pose,actor,fit){
  const {s,sign,lap,travel}=actor
  const gap=(pose.s-s)*sign
  if(who.pass?.lap!==lap)who.pass=null
  if(!who.pass&&gap>(who.seen?1.3:-.7)&&gap<3.36){
    // Choose the side at the meeting point, not at the start of the bend.
    // Leave the central path open until the visitor enters this lane.
    const x=lane(fit,pose.s),offset=pose.x-x
    if(abs(offset)<.72){
      const side=Math.sign(x)
      const out=side*pose.x<.94
      const dx=offset+(out?.74:-.74)*side
      // When the studio opens beside someone, begin mid-bend instead of
      // starting a visible dodge or spawning them inside the camera.
      const span=max(gap,1.3)
      who.pass={lap,start:travel+gap-span,span,dx}
    }
  }
  who.seen=true
  if(who.pass){
    const {start,span,dx}=who.pass
    const forward=travel-start
    const back=forward>span+.62
    const u=back?1-(forward-span-.62)/3.3:forward/span
    if(u<0)who.pass=null
    else{
      actor.x+=dx*smooth(u)
      actor.slope+=sign*dx*6*clip(u)*(1-clip(u))/(back?-3.3:span)
    }
  }
  actor.heading=atan2(sign*actor.slope,sign)
}

function performer(fit,atlas,range,low,mark){
  const figure=costume(fit.kind,low,low?172:278)
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  canvas.width=figure.box[2];canvas.height=figure.box[3]
  canvas.dataset.actor='passer-'+fit.face
  const layer={canvas,ctx,distance:Infinity}
  const scale={...figure,scale:figure.scale/fit.size}
  const route=track(fit,range[0]-2.75,range[1]+2.75)
  const who={pass:null}
  let stamp=-Infinity,lastAngle=0
  return (pose,t,w,h,slope)=>{
    const actor=route(t)
    around(who,pose,actor,fit)
    // Keep the obstacle even when it leaves the field of view. Reading
    // this pose from the renderer avoids a second clock or a second path.
    mark.x=actor.x
    mark.s=actor.s
    const view=relative(actor,pose.s,null,pose.x)
    const bearing=view.yaw-pose.heading
    const field=Math.atan(Math.tan(pose.fov*PI/360)*w/h)
    if(!actor.opacity||view.depth>30||cos(bearing)<cos(field+Math.atan(.58/max(.15,view.depth))))return
    const alpha=actor.opacity*smooth((view.depth-.32)/.32)*smooth((30-view.depth)/6)
    if(alpha<=.001)return
    const eye={...pose,y:(pose.y??1.56)-view.ds*slope}
    layer.matrix=tangentMatrix(w,h,eye,view,scale)
    layer.canvas.style.opacity=String(alpha)
    const refresh=low?1/18:1/26
    if(t-stamp>=refresh||t<stamp||abs(view.angle-lastAngle)>.025||abs(view.depth-layer.distance)>.09){
      ctx.clearRect(...figure.box)
      figure.paint(ctx,atlas,t+fit.face*1.351,actor,{...view,depth:view.depth/fit.size})
      layer.portrait=portraitDetail(ctx)
      layer.distance=view.depth
      stamp=t
      lastAngle=view.angle
    }
    return layer
  }
}

export async function extras(canvas,set,low,signal){
  const people=set.people
  if(!people?.length)return ()=>[]
  const assets=await Promise.all(['kyoto/crossing/friends','transit/strap','transit/passers']
    .map(file=>source(file,signal)))
  const marks=people.map(fit=>({kind:fit.kind,x:fit.x,s:fit.at}))
  const actors=people.map((fit,i)=>performer(fit,dress(fit,...assets),set.bounds.s,low,marks[i]))
  const drawPeople=(pose,seconds)=>{
    if(signal?.aborted)return []
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return []
    const layers=[]
    for(const draw of actors){
      const layer=draw(pose,seconds,w,h,set.slope||0)
      if(layer)layers.push(layer)
    }
    return layers.sort((a,b)=>b.distance-a.distance)
  }
  drawPeople.crowd=marks
  return drawPeople
}
