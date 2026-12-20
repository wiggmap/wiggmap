// Project two fixed shop entrances into neighbouring station views. Do this
// once at decode time so the Canvas and WebGL cameras share the same result.
// Metres in the fictional street. The camera rays use the 75° vertical FOV
// of the original 1586 × 992 perspective plates.
const F=496/Math.tan(37.5*Math.PI/180)
const tea={key:'curtain',sign:-1,z:12,depth:2.7,left:459,right:1089,lintel:441,sill:908}
const clay={key:'kiln',sign:1,z:-12,depth:3.64,left:585,right:1203,lintel:343,sill:954}
const stops={lantern:[tea,16],curtain:[tea,12],lattice:[tea,8],
  cotton:[clay,-8],kiln:[clay,-12],bell:[clay,-16]}

export function frontKey(id,plate){
  const pair=stops[id]
  if(!pair)return null
  const [shop,z]=pair
  // Only the axial plates facing the shop need its texture. At the central
  // stop the frontal plate itself is the reference, so only bake the sphere.
  if(plate&&(z===shop.z||(z-shop.z)*Math.cos(plate.h)<=0))return null
  return shop.key
}

const cache=new WeakMap()
function texture(img){
  if(cache.has(img))return cache.get(img)
  const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true})
  c.width=1586;c.height=992
  g.drawImage(img,0,0,c.width,c.height)
  const data=g.getImageData(0,0,c.width,c.height).data
  c.width=c.height=0
  cache.set(img,data)
  return data
}
const ramp=u=>u<=0?0:u>=1?1:u*u*(3-2*u)

// At bell the old southern view has a contradictory second entrance.
// Preserve the plaster wall on the west, then project the same distant
// street seen from kiln 4 m farther away. Optical centres are measured
// from the converging eaves. 17 m is a staging depth, not a survey.
function returnLane(g,lane,wall){
  g.drawImage(wall,899,0,687,992,899,0,687,992)
  const scale=17/(17+4),x=880-844*scale,y=496-501*scale
  const panel=document.createElement('canvas')
  panel.width=800;panel.height=Math.ceil(992*scale)
  const q=panel.getContext('2d',{willReadFrequently:true})
  q.drawImage(lane,0,0,1586*scale,992*scale)
  q.globalCompositeOperation='destination-in'
  const w=panel.width,h=panel.height
  function mask(gradient,start,end){
    gradient.addColorStop(0,'#0000')
    gradient.addColorStop(start,'#000')
    gradient.addColorStop(end,'#000')
    gradient.addColorStop(1,'#0000')
    q.fillStyle=gradient;q.fillRect(0,0,w,h)
  }
  mask(q.createLinearGradient(0,0,w,0),.09,.98)
  mask(q.createLinearGradient(0,0,0,h),.09,.9)
  g.drawImage(panel,x,y)
  panel.width=panel.height=0
}

export function frontView(id,img,frontImg,plate=null,returnWall=null){
  if(!frontImg||!frontKey(id,plate))return img
  const [shop,z]=stops[id]
  const {sign,depth,left,right,lintel,sill}=shop
  const shift=F*sign*(z-shop.z)/depth
  const out=document.createElement('canvas'),g=out.getContext('2d',{willReadFrequently:true})
  const W=out.width=img.naturalWidth||img.width,H=out.height=img.naturalHeight||img.height
  const tex=texture(frontImg)
  g.drawImage(img,0,0)
  if(returnWall)returnLane(g,img,returnWall)

  // For a north/south perspective plate or a sphere, each column has
  // constant ray X. Intersect the ray with the fixed shop plane. Cache
  // the affine coefficients and only read back the occupied rectangle.
  const ch=Math.cos(plate?.h||0),cp=Math.cos(plate?.v||0),sp=Math.sin(plate?.v||0)
  const start=plate?0:H>>2,end=plate?H:H-start
  const k=new Float32Array(W),u0=new Float32Array(W),du=new Float32Array(W)
  let first=W,last=-1
  for(let i=0;i<W;i++){
    const u=plate?(i+.5-W*.5)*(1.6*992/W)/F:((i+.5)/W-.5)*Math.PI*2
    const along=sign*(plate?ch*u:Math.sin(u))
    if(along<.18)continue
    const scale=F/along
    const x=793+shift-sign*scale*(plate?ch*cp:Math.cos(u))
    const slope=plate?-sign*scale*ch*sp:0
    if(x+Math.abs(slope)<0||x-Math.abs(slope)>=1585)continue
    k[i]=scale;u0[i]=x;du[i]=slope
    first=Math.min(first,i);last=i
  }
  if(last<first)return img
  const width=last-first+1
  const data=g.getImageData(first,start,width,end-start),pixels=data.data
  for(let j=start;j<end;j++){
    const v=plate?(j+.5-H*.5)*(992/H)/F:Math.tan(((j+.5)/H-.5)*Math.PI)
    const ry=cp*v-sp
    for(let i=first,dst=(j-start)*width*4;i<=last;i++,dst+=4){
      if(!k[i])continue
      let x=u0[i]+du[i]*v
      const y=496+ry*k[i]
      if(x<0||x>=1585||y<0||y>=991)continue
      let gain=1
      const alpha=ramp(Math.min(x,1585-x)/56)*ramp(y/95)*ramp((991-y)/65)
      // A room is recessed behind the posts. At oblique angles one jamb
      // occludes the occupants, while the other reveals its inner face.
      if(x>left&&x<right&&y>lintel&&y<sill){
        x-=shift*.13
        if(x<left||x>right){
          const d=x<left?left-x:x-right
          x=x<left?left-5-d*.33:right+8+d*.33
          gain=.48+.35*Math.exp(-d/30)
        }
      }
      const u=x|0,row=y|0,f=x-u,h=y-row
      const offset=4*(u+1586*row),bottom=offset+6344
      for(let b=0;b<3;b++){
        const a=tex[offset+b]+(tex[offset+b+4]-tex[offset+b])*f
        const c=tex[bottom+b]+(tex[bottom+b+4]-tex[bottom+b])*f
        pixels[dst+b]+=alpha*((a+(c-a)*h)*gain-pixels[dst+b])
      }
    }
  }
  g.putImageData(data,first,start)
  return out
}
