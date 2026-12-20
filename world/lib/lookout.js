// An equirectangular window produced by tools/sculpt.py. Coordinates are
// grid cells (east, south). The same rays drive the drawing and solar test.
import {clamp,wrap} from './planet.js'
import {dayFrame,sunlight} from './rhythm.js'

const {sin,cos,atan2,asin,PI,floor,max,min}=Math
const rad=PI/180,earth=6371008.8
export const bearing=a=>((a%360)+360)%360
export const ordinate=angle=>.58-.114*Math.asinh(angle/1.45)
export const direction=(angle,columns)=>Math.round(bearing(angle)*columns/360)%columns

export function sample(mesh,x,y){
  const n=mesh.n,h=mesh.metres
  x=clamp(x,0,n-1);y=clamp(y,0,n-1)
  const i=min(floor(x),n-2),j=min(floor(y),n-2),a=x-i,b=y-j
  const p=j*n+i
  return ((1-a)*h[p]+a*h[p+1])*(1-b)+b*((1-a)*h[p+n]+a*h[p+n+1])
}

export function coordinate(mesh,x,y){
  const unit=mesh.km/(mesh.n-1)/111.195,mid=(mesh.n-1)/2
  return {lat:mesh.lat+(mid-y)*unit,lon:wrap(mesh.lon+(x-mid)*unit/cos(mesh.lat*rad))}
}

// The camera stays inside the central 40 km square, so each ray has a
// minimum of 20 km of observations. Negative samples are a level surface
// in the rendering, not evidence of water.
export function scan(mesh,x,y,eye=120,columns=1800,paint){
  const step=mesh.km*1000/(mesh.n-1)
  const alt=max(0,sample(mesh,x,y))+eye
  const angles=new Float32Array(columns),distances=new Float32Array(columns),heights=new Int16Array(columns)
  const steps=floor(min(x,y,mesh.n-1-x,mesh.n-1-y))
  for(let col=0;col<columns;col++){
    const a=col*2*PI/columns,u=sin(a),v=-cos(a)
    let top=-Infinity
    for(let i=1;i<=steps;i++){
      const tx=x+u*i,ty=y+v*i
      const d=i*step,z=max(0,sample(mesh,tx,ty))
      const slope=(z-alt-d*d/(2*earth))/d
      if(slope<=top)continue
      top=slope
      distances[col]=d
      heights[col]=Math.round(z)
      if(paint)paint(col,tx,ty,z,d,Math.atan(slope)/rad)
    }
    angles[col]=Math.atan(top)/rad
  }
  return {angles,distances,heights,columns,radius:steps*step,alt,x,y,eye,...coordinate(mesh,x,y)}
}

// A cylindrical view of the visible facets. The sky's vertical projection
// is the same nonlinear one as the terrain. Hue, contrast and haze are
// illustrative. Render once per observation point and pan by cropping it.
export function panorama(mesh,x,y,eye,lean=false){
  const canvas=document.createElement('canvas')
  const w=canvas.width=lean?1440:2880,h=canvas.height=lean?530:850
  const ctx=canvas.getContext('2d')
  const image=ctx.createImageData(w,h),pixels=image.data
  let last=-1,base=h,r=0,g=0,b=0
  const profile=scan(mesh,x,y,eye,w,(column,tx,ty,z,d,elevation)=>{
    if(column!==last){base=h;last=column}
    const top=clamp(Math.round(ordinate(elevation)*h),0,h)
    if(top>=base)return
    const radius=1.5
    const dx=sample(mesh,tx-radius,ty)-sample(mesh,tx+radius,ty)
    const dy=sample(mesh,tx,ty-radius)-sample(mesh,tx,ty+radius)
    const slope=clamp((-dx+.35*dy)/(120+.4*Math.hypot(dx,dy)),-1,1)
    const light=z>0?slope*min(1,d/800):0
    const mist=1-Math.exp(-d/18000)
    const nr=7+mist*(221+23*light)+13*light
    const ng=21+mist*(142+19*light)+11*light
    const nb=36+mist*(101+15*light)+7*light
    if(base===h){r=nr;g=ng;b=nb}
    for(let j=top;j<base;j++){
      const f=(j-top)/(base-top)
      const idx=(j*w+column)*4
      const grain=(((idx*48271)>>>8)%23)/7-1.6
      pixels[idx]=nr+(r-nr)*f+grain
      pixels[idx+1]=ng+(g-ng)*f+grain
      pixels[idx+2]=nb+(b-nb)*f+grain
      pixels[idx+3]=255
    }
    r=nr;g=ng;b=nb;base=top
  })
  ctx.putImageData(image,0,0)
  return {profile,canvas}
}

// Solar position based on the NOAA fractional-year series used by WiggLife.
// Evaluate the geometric centre of the solar disc on the civil day, including
// 23/25-hour dates. No apparent refraction correction or solar radius here.
export function daylight(profile,zone,n){
  const p={...profile,zone}
  const {first,last,sun}=dayFrame(n,p,p)
  // At the pole the 'base' term is sin(declination). This avoids a
  // division by sin(latitude) for equatorial viewpoints.
  const declination=asin(sunlight(n,{lat:90,lon:0}).base)
  const lat=profile.lat*rad
  const q=sin(declination),k=cos(declination)
  const times=[]
  let rise,set,firstRay,lastRay
  for(let t=first;t<last;t++){
    const hour=(t-sun.midday)*PI/720
    const angle=asin(clamp(sun.base+sun.power*cos(hour),-1,1))/rad
    const az=bearing(atan2(-k*sin(hour),cos(lat)*q-sin(lat)*k*cos(hour))/rad)
    const ridge=profile.angles[direction(az,profile.columns)]
    const lit=angle>=0&&angle>=ridge
    if(angle>=0){rise??=times.length;set=times.length}
    if(lit){firstRay??=times.length;lastRay=times.length}
    times.push({t,angle,az,ridge,lit})
  }
  return {times,rise,set,firstRay,lastRay}
}

export function regionalMap(mesh,canvas){
  const n=512,ctx=canvas.getContext('2d')
  canvas.width=canvas.height=n
  const image=ctx.createImageData(n,n)
  const pixels=image.data
  const step=max(10,mesh.step||100)
  for(let i=0;i<n*n;i++){
    const x=(i%n)/2,y=floor(i/n)/2
    const z=sample(mesh,x,y)
    const dx=sample(mesh,x-1,y)-sample(mesh,x+1,y)
    const dy=sample(mesh,x,y-1)-sample(mesh,x,y+1)
    const shade=clamp((dx+dy)/max(10,mesh.span*.08),-.7,.7)
    const altitude=clamp((z-mesh.base)/mesh.span,0,1)
    const line=z>0&&z%step<step*.05?15:0
    pixels[i*4]=z<=0?9:28+altitude*154+shade*72+line
    pixels[i*4+1]=z<=0?50:77+altitude*97+shade*88+line
    pixels[i*4+2]=z<=0?74:77+altitude*38+shade*64+line
    pixels[i*4+3]=255
  }
  ctx.putImageData(image,0,0)
}
