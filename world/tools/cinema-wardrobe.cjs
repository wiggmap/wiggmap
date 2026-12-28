// Keep the coordinates of the shared costume rig, encode just the used fabric.
const fs=require('node:fs/promises')
const path=require('node:path')
const sharp=require('sharp')
async function wardrobe(){
  const media=path.join(__dirname,'../media')
  const crop=(file)=>sharp(path.join(media,file))
  const texture=await crop('kyoto/presence/figures.webp')
    .extract({left:446,top:520,width:180,height:128}).png().toBuffer()
  const back=await sharp({create:{width:626,height:648,channels:4,background:'#00000000'}})
    .composite([{input:texture,top:520,left:446}]).webp({lossless:true}).toBuffer()
  const file=path.join(media,'transit/strap.webp')
  if(process.argv.includes('--check')){
    if(!back.equals(await fs.readFile(file)))throw Error('Stale costume texture')
  }else await fs.writeFile(file,back)
}
wardrobe().catch(e=>{console.error(e);process.exitCode=1})
