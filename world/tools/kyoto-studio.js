// Browser-side production code. No entrance projection, silhouette extraction
// or full-frame readbacks are needed on the visitor's device.
import {frontView,frontKey} from './kyoto-fronts.js'
import {skyline,skylineKey} from './kyoto-skyline.js'
import {plates} from '../lib/kyoto-light.js'
import {lane,places} from '../lib/kyoto-set.js'

function panel(width,height){
  const c=document.createElement('canvas')
  c.width=width;c.height=height
  return c.getContext('2d',{willReadFrequently:true})
}
async function source(key,group='detail'){
  if(!key)return null
  const img=new Image()
  img.src='../media/kyoto/'+group+'/'+key+'.webp'
  await img.decode()
  return img
}

// Bounds in the original lens. The generated backplates fill only areas
// hidden by the performers in their original poses, including reflections.
export const rect={
  start:[553,465,550,527],lantern:[559,459,595,533],
  'curtain-north':[626,478,323,310],lattice:[338,416,725,576],
  paper:[0,376,1586,616],cross:[657,474,247,340],
  knot:[470,469,482,390],cotton:[598,454,426,345],
  'kiln-north':[600,441,446,376]
}
async function paving(key,img){
  if(!rect[key])return img
  const [x,y,w,h]=rect[key]
  const clean=await source(key,'presence/source')
  const g=panel(w,h)
  g.drawImage(clean,0,0,w,h)
  g.globalCompositeOperation='destination-in'
  function blend(axis,size,stops){
    const fill=g.createLinearGradient(0,0,axis==='x'?size:0,axis==='x'?0:size)
    for(const [a,b] of stops)fill.addColorStop(a/size,b?'#000':'#0000')
    g.fillStyle=fill
    g.fillRect(0,0,w,h)
  }
  blend('y',h,[[0,0],[43,1],[h-54,1],[h,y+h===992]])
  // Preserve the tree trunk, painted signs, and foreground doors.
  if(key==='paper'){
    blend('x',w,[[0,1],[406,1],[460,0],[670,0],[714,1],[844,1],[897,0],[1430,0],[1492,1]])
  }else blend('x',w,[[0,0],[47,1],[w-47,1],[w,0]])
  const out=panel(1586,992)
  out.drawImage(img,0,0)
  out.drawImage(g.canvas,x,y)
  return out.canvas
}

export async function atlas(){
  const [left,right]=await Promise.all([source('lattice'),source('start')])
  const ctx=panel(1586,992)
  for(const [img,x,y,w,h] of [[left,404,438,255,424],[right,774,475,241,432],[right,124,413,278,266]])
    ctx.drawImage(img,x,y,w,h,x,y,w,h)
  return ctx.canvas
}
function project(sphere,plate,view){
  // Sample the corrected rectilinear camera into the original sphere.
  // Eliminate the static counterparts of moving people on the horizon.
  const w=sphere.width,h=sphere.height,g=panel(w,h),c=panel(1586,992)
  g.drawImage(sphere,0,0)
  c.drawImage(view,0,0)
  const data=g.getImageData(0,0,w,h),base=data.data,tex=c.getImageData(0,0,1586,992).data
  const cv=Math.cos(plate.v),sv=Math.sin(plate.v),f=1/Math.tan(37.5*Math.PI/180)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=((i+.5)/w-.5)*Math.PI*2-plate.h
    const a=Math.cos(u),y=Math.tan((.5-(j+.5)/h)*Math.PI)
    const z=a*cv+y*sv
    if(z<.1)continue
    const px=Math.sin(u)*f/(1.6*z),py=(a*sv-y*cv)*f/z
    const t=Math.min(1,(1-Math.max(Math.abs(px),Math.abs(py)))/.19)
    if(t<=0)continue
    const x=(px+1)*792.5,v=(py+1)*495.5
    const p=(Math.floor(v)*1586+Math.floor(x))*4,q=(j*w+i)*4
    for(let b=0;b<3;b++){
      const n=(tex[p+b]+tex[p+b+4]+tex[p+6344+b]+tex[p+6348+b])*.25
      base[q+b]+=(n-base[q+b])*t*t*(3-2*t)
    }
  }
  g.putImageData(data,0,0)
  return g.canvas
}
async function view(id,key){
  const plate=plates[id].find(x=>x.key===key)
  const front=frontKey(id,plate),sky=skylineKey(key)
  const [img,entrance,tower,skyImg,wall]=await Promise.all([
    source(key==='bell-south'?'kiln-south':key),source(front),source(sky),
    sky?source('sky','presence/source'):null,key==='bell-south'?source(key):null
  ])
  let out=await paving(key,img)
  if(entrance)out=frontView(id,out,entrance,plate,wall)
  if(sky)out=skyline(key,out,tower,skyImg)
  return {plate,out}
}
export async function render(index){
  const id=places[index],key=lane[index],front=frontKey(id)
  const [base,master,{plate,out}]=await Promise.all([source(id,'light'),source(front),view(id,key)])
  let sphere=project(frontView(id,base,master),plate,out)
  const files={[`views/${key}`]:out}
  if(id==='lattice'||id==='bell'){
    const reverse=await view(id,id+'-south')
    sphere=project(sphere,reverse.plate,reverse.out)
    files['views/'+id+'-south']=reverse.out
  }
  files['sphere/'+id]=sphere
  return files
}
