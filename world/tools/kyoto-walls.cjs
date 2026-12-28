// Ground-floor materials for the fictional lane. Offline only.
// Side is the sign of X. The image reads from small to large S for
// the west frontage, and large to small S for the east frontage.
'use strict'
const path=require('node:path')
const sharp=require('sharp')
const root=path.join(__dirname,'../media/kyoto')

// The garden gate and the fabric window seen from the two thresholds
// (sill-west and door-east) have closer frontal views from the lane.
// Use these for the same building to avoid baking street furniture,
// passers-by or the opposite awning into the facade.
// Values are measured source coordinates in pixels. Each elevation has
// a pair of upright posts and a rail and threshold sampled left/centre/right.
const reference={
  curtain:       [6,1556,[120,167,139],[971,934,974]],
  kiln:          [170,1570,[196,70,3],[902,975,990],.032],
  'curtain-east':[17,1575,[135,127,132],[963,941,971]],
  'kiln-west':   [1,1584,[330,260,330],[955,929,957]]
}
const layout=[
  [-1, 2.4,   5,'blind'],
  [-1,   5,  11,'curtain'],
  [-1,  11,17.6,'joinery'],
  [ 1, 2.4,   5,'flower'],
  [ 1,   5,  11,'curtain-east'],
  [ 1,  11,17.6,'lanterns'],
  [-1,22.4,  29,'kitchen'],
  [-1,  29,  35,'kiln-west'],
  [-1,  35,37.6,'garden'],
  [ 1,22.4,  29,'linen'],
  [ 1,  29,  35,'kiln'],
  [ 1,  35,37.6,'shutters']
]
const thresholds={blind:1366,flower:1354,garden:1364,shutters:1344,joinery:859,lanterns:866,linen:855,kitchen:861}

function rail([left,centre,right],x){
  const u=x-.5
  return centre+(right-left)*u+2*(right+left-2*centre)*u*u
}

function rectify(data,stride,[left,right,top,bottom,tilt=0]){
  const width=right-left,pixelsHigh=Math.round(width*3.3/6)
  const out=Buffer.allocUnsafe(width*pixelsHigh*3)
  for(let i=0;i<width;i++){
    const u=(i+.5)/width
    const a=u/(1+tilt*(1-u))
    const x=left+a*width-.5,ix=Math.floor(x),fx=x-ix
    const y0=rail(top,a),y1=rail(bottom,a)
    for(let j=0;j<pixelsHigh;j++){
      const y=y0+(y1-y0)*(j+.5)/pixelsHigh,iy=Math.floor(y),fy=y-iy
      const source=iy*stride+ix*3,target=(i+j*width)*3
      for(let b=0;b<3;b++){
        const s=source+b,t=s+stride
        const c=data[s]+fx*(data[s+3]-data[s])
        const d=data[t]+fx*(data[t+3]-data[t])
        out[target+b]=Math.round(c+fy*(d-c))
      }
    }
  }
  return {width,pixelsHigh,data:out}
}

module.exports=async function walls(){
  return Promise.all(layout.map(async ([side,start,end,key])=>{
    const ref=reference[key]
    const img=sharp(path.join(root,ref?'detail':'crossing/source/walls',key+'.webp')).removeAlpha()
    const {info,data}=await img.raw().toBuffer({resolveWithObject:true})
    const width=info.width,pixelsHigh=thresholds[key]
    const material=ref?rectify(data,width*3,ref):
      {width,pixelsHigh,data:data.subarray(0,width*pixelsHigh*3)}
    return {side,start,end,key,height:3.3,...material}
  }))
}
