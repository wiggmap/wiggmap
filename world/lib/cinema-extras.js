// Fictional studio performers. All timings and marks belong to the sets,
// not to the geography or people of the real districts. World +s is north.
import {studioFigure,linenDress} from './cinema-stroll.js'
import {pavement} from './cinema-pavement.js'
import {relative,tangentMatrix} from './kyoto-procession.js'
import {portraitDetail} from './cinema-head.js'
const {abs,min,max,cos,PI}=Math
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

// Keep two independent texture budgets. A sustained approach or retreat
// changes band once. Gentle head motion cannot toggle the material size.
function performer(fit,assets,low,sun){
  const figures=[]
  let atlas,band=0,stamp=-Infinity,lastAngle=0
  return (pose,t,w,h,slope,actor)=>{
    const view=relative(actor,pose.s,null,pose.x)
    const bearing=view.yaw-pose.heading
    const field=Math.atan(Math.tan(pose.fov*PI/360)*w/h)
    if(!actor.opacity||view.depth>29||cos(bearing)<cos(field+Math.atan(.58/max(.15,view.depth))))return
    const alpha=actor.opacity*smooth((29-view.depth)/6)
    if(alpha<=.001)return
    if(!atlas){
      atlas=fit.kind==='stroll'?linenDress(fit,assets[3],assets[4]):dress(fit,...assets)
    }
    const near=view.depth<(band&&t>stamp?4.7:4.08)
    if(near!==!!band){
      band=near?1:0
      stamp=-Infinity
    }
    const px=near?(low?225:368):(low?122:186)
    const {layer,geometry,paint}=figures[band]??=studioFigure(fit,px)
    const eye={...pose,y:(pose.y??1.56)-view.ds*slope}
    layer.matrix=tangentMatrix(w,h,eye,view,geometry)
    layer.canvas.style.opacity=String(alpha)
    const refresh=1/(near?(low?20:30):view.depth>11?13:low?16:24)
    if(t-stamp>=refresh-.001||t<stamp||!t||abs(view.angle-lastAngle)>.025||abs(view.depth-layer.distance)>.09){
      paint(atlas,t+fit.face*1.351,actor,view,sun)
      layer.portrait=portraitDetail(layer.ctx)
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
  const garments=['kyoto/crossing/friends','transit/strap','transit/passers']
  if(people.some(fit=>fit.kind==='stroll'))garments.push('kyoto/crossing/rider','transit/people-stroll')
  const assets=await Promise.all(garments.map(file=>source(file,signal)))
  const {crowd,move}=pavement(people,set.bounds.s)
  const actors=people.map(fit=>performer(fit,assets,low,set.sun||[.174,.32,.931]))
  const drawPeople=(pose,seconds)=>{
    if(signal?.aborted)return []
    move(pose,seconds)
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return []
    const layers=[]
    for(const [i,draw] of actors.entries()){
      const layer=draw(pose,seconds,w,h,set.slope||0,crowd[i])
      if(layer)layers.push(layer)
    }
    return layers.sort((a,b)=>b.distance-a.distance)
  }
  drawPeople.crowd=crowd
  return drawPeople
}
