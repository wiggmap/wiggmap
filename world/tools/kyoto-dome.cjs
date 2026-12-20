// Offline only. Render the shared sky and the independently positioned
// pagoda in separate passes. The distant sky never moves with the walker.
// All six generated matte plates are in crossing/source/dome. The north
// plate uses the uncropped Kyoto sky from the previous street. The others
// supply the reverse view and the full 360° background, including the poles.
'use strict'
const path=require('node:path')
const sharp=require('sharp')
const root=path.join(__dirname,'../media/kyoto')
const rad=Math.PI/180
const width=6144,height=width/2

async function plate(key){
  const {data,info}=await sharp(path.join(root,'crossing/source/dome',key+'.webp'))
    .removeAlpha().raw().toBuffer({resolveWithObject:true})
  return {width:info.width,height:info.height,data}
}

function ramp(a,b,x){
  const t=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return t*t*(3-2*t)
}

// Wrap the latitude-longitude plate across the lower hemisphere. The higher
// resolution directions overlap it above the treeline. A soft cap removes
// undefined longitude where all rays meet at the nadir.
function fillGround(out,plate){
  const {width:w,height:h,data}=plate
  const shade=[18,21,13]
  for(let j=Math.ceil(height*.37);j<height;j++){
    const alt=90-(j+.5)*180/height
    const v=562+(h-563)*(23.4-alt)/113.4
    const row=Math.floor(v),fy=v-row,cap=ramp(71,90,-alt)
    for(let i=0;i<width;i++){
      const u=(i+.5)*(w-34)/width
      const left=Math.floor(u),fx=u-left
      const blend=ramp(31,0,u)
      const index=(row*w+left)*3
      for(let c=0;c<3;c++){
        let value=bilinear(data,w*3,index+c,fx,fy)
        if(blend)value+=(bilinear(data,w*3,index+c+(w-34)*3,fx,fy)-value)*blend
        out[(j*width+i)*3+c]=Math.round(value+(shade[c]-value)*cap)
      }
    }
  }
}

function bilinear(data,step,index,fx,fy){
  const top=data[index]+(data[index+3]-data[index])*fx
  index+=step
  return top+(data[index]+(data[index+3]-data[index])*fx-top)*fy
}

function overlay(out,dst,image,u,v,opacity,light=0){
  const {width:w,height:h,data}=image
  if(!opacity||u<0||u>=w-1||v<0||v>=h-1)return
  const px=Math.floor(u),py=Math.floor(v),index=(py*w+px)*3
  for(let k=0;k<3;k++){
    let color=bilinear(data,w*3,index+k,u-px,v-py)
    if(light)color+=((k===0?215:k===1?204:209)-color)*light
    out[dst+k]=Math.round(out[dst+k]+(color-out[dst+k])*opacity)
  }
}

// Blend the side and rear views in cylindrical coordinates. The long
// horizontal axis is matched to the local horizon, independently of tilt.
function horizon(out,east,west,south){
  for(let i=0;i<width;i++){
    const yaw=360*(i+.5)/width-180,abs=Math.abs(yaw)
    const panel=yaw>0?east:west
    const u=(yaw>0?abs-6:154-abs)*(panel.width-2)/148
    const back=(yaw>0?abs-122:238-abs)*(south.width-2)/116
    const h=yaw>0?10+9*ramp(64,12,abs)+8*ramp(104,141,abs):
      10+16*ramp(70,13,abs)+5.3*ramp(101,137,abs)
    for(let j=0;j<height*.64;j++){
      const alt=90-180*(j+.5)/height
      const dst=(j*width+i)*3
      const f=56-alt
      // Centre and upper sky are covered by the north and zenith textures.
      if(abs<154){
        const v=562*f/(56-h)
        const mix=ramp(882,725,v)
        overlay(out,dst,panel,u,v,mix)
      }
      if(abs>122){
        const v=f*11.3
        // Restrict the overlap to the matched peak at ±136°. Clouds
        // tolerate more blending than the outline of a distant ridge.
        const ridge=ramp(0,12,alt)*ramp(37,20,alt)
        const mix=ramp(122+11*ridge,151-12*ridge,abs)*ramp(883,730,v)
        overlay(out,dst,south,back,v,mix)
      }
    }
  }
}

// The optical axis is north at +17.2°. Solve the principal point from
// the measured solar disc in the plate (868,603) and its target direction.
function northFace(out,image){
  const a=10.6*rad,b=18.6*rad,p=17.2*rad,f=1456
  const s=Math.sin(p),c=Math.cos(p)
  const X=Math.cos(b)*Math.sin(a),Y=Math.sin(b),Z=Math.cos(b)*Math.cos(a)
  const ox=868-f*X/(Y*s+Z*c),oy=603+f*(Y*c-Z*s)/(Y*s+Z*c)
  for(let i=Math.floor(width*.42);i<width*.58;i++){
    const yaw=360*(i+.5)/width-180,sa=Math.sin(yaw*rad),ca=Math.cos(yaw*rad)
    for(let j=Math.floor(height*.25);j<height*.56;j++){
      const alt=90-180*(j+.5)/height
      const x=Math.cos(alt*rad)*sa,y=Math.sin(alt*rad),z=Math.cos(alt*rad)*ca
      const d=z*c+y*s
      const u=ox+f*x/d,v=oy-f*(y*c-z*s)/d
      const opacity=ramp(0,218,Math.min(u,image.width-1-u))*ramp(0,220,v)*ramp(image.height-1,image.height-188,v)
      overlay(out,(j*width+i)*3,image,u,v,opacity)
    }
  }
}

function cap(out,image){
  const size=image.width
  for(let j=0;j<height*.4;j++){
    const alt=90-180*(j+.5)/height
    const r=287/Math.tan(alt*rad)
    for(let i=0;i<width;i++){
      const yaw=360*(i+.5)/width-180
      const u=size/2+r*Math.sin(yaw*rad),v=size/2-r*Math.cos(yaw*rad)
      const north=ramp(52,21,Math.abs(yaw))
      const mix=ramp(34-8*north,55-17*north,alt)
      const light=.09+(.29+.29*north)*ramp(78,31,alt)
      overlay(out,(j*width+i)*3,image,u,v,mix,light)
    }
  }
}

async function heavens(){
  const [band,north,south,east,west,zenith]=await Promise.all(
    ['horizon','north','south','east','west','zenith'].map(plate))
  const data=Buffer.alloc(width*height*3)
  fillGround(data,band)
  horizon(data,east,west,south)
  northFace(data,north)
  cap(data,zenith)
  return {width,height,data}
}

// The edge follows the five eaves of detail/tower.webp. Coordinates scaled
// to the tracing board. Feather at subpixel scale instead of blurring roofs.
const silhouette=`M278 18 h4 v11 q9 10 0 18 l4 7 -3 13 3 19 6 8 v36 l-4 12 6 8
L295 209 298 299 292 318 288 337 294 349 304 352 302 377
Q393 421 450 406 L458 411 418 523 380 528 380 534
Q444 539 478 528 L420 636 368 638 368 651
Q450 667 498 656 L440 750 381 756 381 770
Q467 788 523 782 L497 826 454 870 395 875 395 896
Q470 917 531 919 L503 945 469 960 447 984 411 994 390 1027
H173 L156 1009 119 991 92 973 64 943 34 921 Q111 922 162 901 L162 874
L104 867 65 828 39 781 Q99 790 177 771 L177 757 116 748 62 655
Q119 669 190 651 L190 638 133 633 80 528 Q123 539 196 534
L196 528 149 523 104 410 Q165 423 258 377 L256 354 266 352
L272 332 266 311 266 207 265 154 270 146 267 114 270 91 275 85 277 72
Q269 65 276 55 L277 48 Q269 36 277 30 Z`
async function pagoda(){
  const width=312,height=576
  const svg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="312" height="576" viewBox="0 0 562 1037"><path fill="white" d="${silhouette}"/></svg>`)
  const [data,alpha]=await Promise.all([
    sharp(path.join(root,'detail/tower.webp')).extract({left:637,top:60,width,height})
      .ensureAlpha().raw().toBuffer(),
    sharp(svg,{density:216}).resize(width,height).extractChannel(3).blur(.38).raw().toBuffer()
  ])
  for(let i=0;i<width*height;i++){
    let opacity=alpha[i]
    // Keep the gaps in the spire's metalwork transparent to the actual sky.
    if(i<width*133&&opacity){
      const offset=4*i
      opacity*=ramp(192,96,data[offset+1])
    }
    data[4*i+3]=Math.round(opacity)
  }
  return {width,height,data}
}

module.exports=async function dome(){
  const [sky,tower]=await Promise.all([heavens(),pagoda()])
  return {sky,tower}
}
