// Offline, from repo root: node world/tools/build_kyoto_street.cjs [id ...]
// Interactive set: node world/tools/build_kyoto_street.cjs --web (no compiler)
// Needs a C++17 compiler, Node and sharp. Output is ordinary WebP. Nothing
// from this module is served to the visitor as a runtime dependency.
const path=require('node:path')
const fs=require('node:fs/promises')
const os=require('node:os')
const {spawn,execFileSync}=require('node:child_process')
const {once}=require('node:events')
const sharp=require('sharp')
const root=path.join(__dirname,'../media/kyoto')
const output=process.env.KYOTO_OUT||path.join(root,'crossing')
const textures=[],panels=[],lights=[],pools=[]
const deg=Math.PI/180
const media=(key,group='detail')=>sharp(path.join(root,group,key+'.webp'))
function add(data,width,height,name){
  if(data.length!==4*width*height)throw Error('Missing alpha or wrong size')
  return textures.push({data,width,height,name})-1
}
async function raw(q,name){
  const {data,info}=await q.ensureAlpha().raw().toBuffer({resolveWithObject:true})
  return add(data,info.width,info.height,name)
}
function rgb(data,width,height,name){
  return raw(sharp(data,{raw:{width,height,channels:3}}),name)
}
function rect(img,o,u,v,gain=1,type=0){
  panels.push([...o,...u,...v,img,type,gain])
}
function vertical(img,x,s,y,w,h,ang=0,gain=1,type=0){
  const a=w*Math.cos(ang*deg),b=w*Math.sin(ang*deg)
  rect(img,[x-a/2,y+h,s-b/2],[a,0,b],[0,-h,0],gain,type)
}
const region=(left,top,width,height)=>({left,top,width,height})

// Bamboo screen. The moving arms and this crop have the same calibration
// in the wall's local space, see screenMatrix in kyoto-cast.js.
async function merchant(){
  const crop=await media('start').extract(region(65,247,480,609)).raw().toBuffer()
  // The reference is oblique. Above the blind and after the last post
  // it shows a second roof and a sliver of sky. Continue the shop there.
  const screen=await media('blind','crossing/source/walls').resize(480,609,{fit:'fill'}).raw().toBuffer()
  for(let y=0;y<609;y++)for(let x=0;x<480;x++){
    const k=3*(y*480+x)
    if(y<95||x>343||(x>214&&y<95+(x-214)*.58)){
      for(let f=0;f<3;f++)crop[k+f]=screen[k+f]
    }
  }
  return rgb(crop,480,609,'blind')
}

async function architecture(){
  const {sky,tower}=await require('./kyoto-dome.cjs')()
  await rgb(sky.data,sky.width,sky.height,'sky')
  await raw(media('stone','crossing/source/lane'),'stone')
  const eaves=(box,name)=>raw(media('eaves','crossing/source/lane').extract(box),name)
  const tile=await eaves(region(0,0,1536,257),'tile'),edge=await eaves(region(0,845,1536,179),'edge')
  const loft=await eaves(region(0,245,1536,570),'loft')
  const timber=await eaves(region(14,289,25,517),'timber')
  const ceiling=await eaves(region(0,926,1536,98),'ceiling')
  const blind=await merchant()
  const walls=await require('./kyoto-walls.cjs')()
  for(const [i,p] of walls.entries()){
    const {side,start,end,height}=p
    const stall=start===2.4&&side===-1
    const span=end-start,s=(start+end)/2
    const x=stall?-2.56:side*3.25
    const src=stall?blind:await rgb(p.data,p.width,p.pixelsHigh,p.key)
    const isDoor=s===8||s===32,mask=stall?0:(s===8&&side===-1||s===32&&side===1)?5:1
    vertical(src,x,s,0,span,height,-90*side,stall?1:isDoor?1.05:1,mask)
    if(stall){
      vertical(timber,x+.014,start+span*344/480,0,.115,height,90,.98)
      vertical(ceiling,x+.03,s,height-3.3*95/609-.05,span,.13,90,.85)
    }
    const roof=height+1.05+(i*5%7)*.276
    const lip=x-side*.53
    const floor=height-.12
    rect(ceiling,[lip,floor,start],[x-lip,0,0],[0,0,span],.57)
    vertical(edge,lip,s,floor-.13,span,.37,-90*side,.86)
    rect(tile,[x,height+.4,start],[0,0,span],[lip-x,-.22,0],.83)
    const topX=side*3.3
    vertical(loft,topX,s,floor+.12,span,roof-floor,-90*side,.79+(i%3)*.07,1)
    rect(ceiling,[topX,roof,start],[-side*.73,0,0],[0,0,span],.55)
    vertical(edge,topX-side*.73,s,roof-.11,span,.44,-90*side,.92)
    rect(tile,[topX+side*2,roof+1,start],[0,0,span],[-side*2.73,-.84,0])
    // Jamb reveals, rain posts, feet and roof returns.
    for(const z of [start,end]){
      vertical(loft,side*4.86,z,0,3.3,roof,0,.54,1)
      vertical(timber,side*2.91,z,floor-.14,.8,.42,0,.52)
      vertical(timber,side*2.91,z,roof-.14,.8,.42,0,.47)
      vertical(timber,x-side*.05,z,0,.14,floor,-90*side,.81)
      vertical(timber,x+side*.05,z,0,.24,floor,0,.84)
      if(stall)vertical(timber,-2.95,z,0,.83,floor,0,.68)
    }
    for(let j=0;j<(span-.15)/.39;j++){
      const z=start+.14+j*.39
      vertical(ceiling,x-side*.26,z,floor-.185,.54,.07,0,.46)
    }
    // Narrow step, continuous baseboard and a dark lip under the roof.
    const width=stall?.12:.235
    rect(ceiling,[x,0.07,start],[-side*width,0,0],[0,0,span],.87)
    vertical(edge,x-side*width,s,0,span,.07,-side*90,.68)
    vertical(ceiling,x-side*.12,s,floor-.22,span,.1,-side*90,.56)
    lights.push([x,s-1,1.3],[x,s+1.15,.84])
  }
  // The doors at the end of the lane and the side streets. These are
  // distant backdrops, behind solid returns on both sides of each gap.
  const gate=await raw(media('tower').extract(region(543,629,505,196)),'gate')
  vertical(gate,0,48,0,14,3.04,0,1.06)
  const spire=add(tower.data,tower.width,tower.height,'spire')
  vertical(spire,0,69,4.75,21.4,30.4,0,1.07)
  const lower=await raw(media('start-south').extract(region(289,41,995,638)),'start-south')
  vertical(lower,0,-5.7,-.12,8.8,5.63,180,1,2)
  for(const [key,side,s] of [['start-east',1,0],['start-west',-1,0],['cross-east',1,20],['garden3',-1,20],['tower-south',1,40],['garden2',-1,40]]){
    const src=await raw(media(key).extract(region(324,0,938,708)),key)
    vertical(src,side*4.85,s,-.12,7.56,5.36,-90*side,1,2)
    for(const sign of [-1,1]){
      if(s===20||s===0&&sign===1||s===40&&sign===-1)continue
      const length=s===0?3.32:5.7
      vertical(loft,side*3.27,s+sign*(2.39+length*.5),0,length,3.72,-90*side,.73)
      vertical(edge,side*3.18,s+sign*(2.39+length*.5),3.57,length,.44,-90*side,.84)
      vertical(loft,side*4.83,s+sign*2.42,0,3.18,3.78,0,.83)
      // The free eye sees above and behind these two returns. Carry the
      // eaves around the corner and cover the old exposed edge of the loft.
      if(process.argv[2]==='--web'){
        const z=s+sign*2.42
        const e=z-sign*.38
        const x=side*2.87
        const centre=side*4.65
        rect(tile,[x,3.96,e],[side*3.56,0,0],[0,.48,sign*1.6],.97)
        rect(ceiling,[x,3.68,e],[side*3.56,0,0],[0,0,sign*.55],.53)
        vertical(edge,centre,e,3.62,3.56,.36,0,.82)
        vertical(edge,x,e+sign*(length+.4)*.5,3.62,length+.4,.36,90,.85)
        rect(ceiling,[x,3.68,z],[side*.46,0,0],[0,0,sign*length],.48)
        vertical(timber,side*3.22,z-sign*.03,0,.19,3.68,0,.58)
        vertical(timber,side*3.15,z,0,.16,3.68,90,.65)
        for(let i=1;i<=7;i++){
          vertical(timber,side*(3.22+i*.4),z-sign*.045,0,.05,3.62,0,.71)
        }
        vertical(edge,centre,z-sign*.056,.03,3.26,.19,0,.69)
      }
    }
  }
  const lantern=await raw(media('lantern','crossing/source/garden'),'lantern')
  const ochre=await raw(media('light','crossing/source/garden'),'light')
  for(const [x,z,red,h] of [[2.56,3.6,0,.83],[-2.68,10.36,0,.64],[2.65,11.86,1,.76],[-2.64,14,1,.73],[-2.65,23.71,1,.8],[2.6,25.9,0,.85],[2.65,33.94,1,.69],[-2.59,35.65,0,.83],[-2.65,16.33,1,.6],[2.65,15.17,0,.63]]){
    const y=3.08
    vertical(timber,x,z,y-.47,.04,.47,0,.64)
    vertical(timber,x,z,y-.47,.04,.47,90,.64)
    vertical(red?lantern:ochre,x,z,y-.385-h,.75*h,h,0,.5,3)
    lights.push([x,z,1.3])
  }
  const plants={}
  for(const key of ['maple','pine','branch','pot'])
    plants[key]=await raw(media(key,'crossing/source/garden'),key)
  function plant(key,x,z,h,angle=0){
    const anchor={maple:.454,pine:.496,pot:.547}[key]
    const span=h*(key==='pot'?1:.81)
    vertical(plants[key],x+span*(.5-anchor)*Math.cos(angle*deg),z+span*(.5-anchor)*Math.sin(angle*deg),-.006,span,h,angle,anchor,3)
    pools.push([x,z,.2+h*.108])
  }
  for(const [x,z,h,angle] of [[-2.42,2.1,.86,25],[2.5,2.3,.96,-16],[2.75,5.9,.86,-55],[-2.78,11,.94,36],[2.75,14,1.13,-38],[-2.73,15,.72,-28],[2.62,17.4,1.1,14],[-2.68,22.64,.76,42],[2.69,23,1.24,-39],[-2.85,27,.88,-45],[2.7,29.3,1.2,-50],[2.78,35.6,.64,15],[-2.53,37,.9,-25],[2.67,42,.95,35]])plant('pot',x,z,h,angle)
  for(const [name,x,z,h,a] of [['maple',-2.69,-4,6.72,20],['pine',2.55,-4.7,5.3,-17],['pine',2.81,10.96,3.55,-30],['maple',-2.65,17.9,5.34,26],['pine',-2.71,29.58,4.34,30],['maple',-2.9,42.4,4.8,20],['pine',2.9,43.8,4.3,-13],['maple',4.35,45.3,6.6,7]])plant(name,x,z,h,a)
  for(const [side,z,y,w,a] of [[-1,2.79,3.92,4.66,9],[1,8,4.2,3.7,-23],[-1,16,3.95,4.04,18],[-1,20,4.58,4.7,-7],[1,21,3.9,3.54,16],[-1,29,4.12,2.98,15],[1,38,3.74,3.8,13],[-1,41,4.5,4,0]]){
    const span=w*(z<3?1:.63),b=span*.5625
    rect(plants.branch,[side*3.35,y+b*.58,z],[-side*span*Math.cos(a*deg),0,span*Math.sin(a*deg)],[0,-b,0],.87,4)
  }
}

async function render(bin){
  await architecture()
  const shots=[],{plates}=await import('../lib/kyoto-light.js')
  const {places,thresholds}=await import('../lib/kyoto-set.js')
  const {byId}=await import('../lib/kyoto-plan.js')
  const ids=[...places,...Object.keys(thresholds)]
  const test=Number(process.env.KYOTO_PROOF||0)
  for(const id of ids){
    if(process.argv.length>2&&!process.argv.slice(2).includes(id))continue
    const outside=thresholds[id]
    const list=plates[id].filter(p=>!outside||outside.includes(p.key))
    const inside=outside?await raw(media(id,'light')):-1
    const edge=outside?await raw(media(id==='door'?'door-east':'sill-west').extract(
      id==='door'?region(294,0,320,112):region(661,0,183,34))):-1
    const oblique=id==='door'?await raw(media('door-south')):-1
    const add=(file,w,h,yaw,tilt,pano)=>{
      if(test&&process.env.KYOTO_ANGLES&&!process.env.KYOTO_ANGLES.split(',').includes(String(Math.round(yaw/deg))))return
      shots.push({file,w,h,params:[byId[id].x,1.56,20-byId[id].z,w,h,test||pano?1:2,yaw,tilt,pano,inside,edge,file==='views/door-south'?oblique:-1]})
    }
    for(const p of list)add('views/'+p.key,test||1586,test?Math.round(test/1.6):992,p.h,p.v,0)
    if(!test)add('sphere/'+id,2048,1024,0,0,1)
  }
  await Promise.all(['views','sphere'].map(key=>fs.mkdir(path.join(output,key),{recursive:true})))
  const task=spawn(bin,{stdio:['pipe','pipe','inherit']})
  const finished=once(task,'exit')
  const put=async b=>{if(!task.stdin.write(b))await once(task.stdin,'drain')}
  const numbers=(...a)=>put(Buffer.from(new Float32Array(a).buffer))
  await numbers(textures.length)
  for(const {data,width,height} of textures){
    await numbers(width,height);await put(data)
  }
  for(const a of [panels,lights,pools])await numbers(a.length,...a.flat())
  await numbers(shots.length,...shots.flatMap(s=>s.params))
  task.stdin.end()
  let offset=0,i=0
  const buffer=Buffer.alloc(Math.max(...shots.map(s=>s.w*s.h*3)))
  for await(const chunk of task.stdout){
    let pos=0
    while(pos<chunk.length){
      const {file,w,h}=shots[i]
      const bytes=Math.min(chunk.length-pos,w*h*3-offset)
      chunk.copy(buffer,offset,pos,pos+bytes)
      pos+=bytes;offset+=bytes
      if(offset!==w*h*3)continue
      const img=sharp(buffer.subarray(0,offset),{raw:{width:w,height:h,channels:3}})
      const result=await img.webp({quality:test?95:file.startsWith('views/')?93:84,smartSubsample:true}).toFile(path.join(output,file+'.webp'))
      console.log(++i,file,result.size)
      offset=0
    }
  }
  if((await finished)[0]!==0||i!==shots.length)throw Error('Incomplete render')
}
;(async()=>{
  if(process.argv[2]==='--web'){
    await architecture()
    return require('./kyoto-export.cjs')(process.env.KYOTO_OUT||path.join(root,'free'),{textures,panels,lights,pools})
  }
  const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'kyoto-ray-'))
  const bin=path.join(tmp,'ray')
  try{
    execFileSync(process.env.CXX||'g++',['-std=c++17','-O3','-ffast-math','-fopenmp',path.join(__dirname,'kyoto-street.cpp'),'-o',bin])
    await render(bin)
  }finally{await fs.rm(tmp,{recursive:true,force:true})}
})().catch(err=>{console.error(err);process.exitCode=1})
