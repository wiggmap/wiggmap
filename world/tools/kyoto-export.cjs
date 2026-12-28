// Real-time edition. Keep the offline set's panel order, metres, texture
// indices and unrounded UV frames. Both tiers share one scene description.
'use strict'
const fs=require('node:fs/promises')
const path=require('node:path')
const sharp=require('sharp')

// Width caps in pixels. Give the two active doorways and the repeated lane
// surface the original resolution. Distant backdrops have a smaller budget.
const caps={
  sky:3072,stone:1024,curtain:1550,kiln:1400,
  flower:640,garden:640,shutters:640,
  maple:896,pine:896,pot:512,lantern:320,light:320,
  'start-south':768,'start-east':768,'start-west':768,'cross-east':768,
  garden3:768,'tower-south':768,garden2:768
}

async function write(folder,textures,low){
  await fs.mkdir(folder,{recursive:true})
  let bytes=0,pixels=0
  for(const {data,width,height,name} of textures){
    const indoor=name.startsWith('tea-')
    const full=Math.min(width,caps[name]||(indoor?1536:1120))
    const w=low?name==='sky'?1024:name==='stone'?768:Math.ceil(full*(indoor?.35:.5)):full
    const h=low&&name==='stone'?768:Math.round(height*w/width)
    const file=path.join(folder,name+'.webp')
    const quality=low?78:name==='curtain'||name==='kiln'||name==='blind'?91:84
    // Resize in premultiplied space (sharp default), retaining the source
    // cutouts. WebGL2 generates the individual mip chains after decoding.
    const result=await sharp(data,{raw:{width,height,channels:4}})
      .resize(w,h,{fit:'fill'})
      .webp({quality,alphaQuality:100,smartSubsample:true}).toFile(file)
    bytes+=result.size
    pixels+=w*h
  }
  console.log(folder,bytes,'bytes,',pixels,'pixels')
}

module.exports=async function exportSet(folder,{textures,panels,lights,pools}){
  const rooms=await require('./kyoto-tearoom.cjs')({textures,panels})
  const files=textures.map(({name})=>name+'.webp')
  if(files[0]!=='sky.webp'||files[1]!=='stone.webp'||textures.some(t=>!t.name)||new Set(files).size!==files.length)
    throw Error('Missing, duplicate or misplaced material in street set')
  if(panels.some(p=>p.length!==12||!p.every(Number.isFinite)||!textures[p[9]]))
    throw Error('Invalid street panel')
  await write(folder,textures,false)
  await write(path.join(folder,'low'),textures,true)
  await fs.writeFile(path.join(folder,'set.json'),JSON.stringify({textures:files,panels,lights,pools,rooms})+'\n')
}
