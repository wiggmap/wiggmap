// Run from the repository root with the local pilot on 3000.
// Requires Node, Playwright, Chromium and sharp only on the build machine.
const {chromium}=require('playwright')
const sharp=require('sharp')
const path=require('node:path')
const fs=require('node:fs/promises')
async function bake(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
  try{
    const p=await browser.newPage()
    p.on('pageerror',err=>console.error(err))
    const port=Number(process.env.WIGG_PORT||3000)
    await p.goto(`http://127.0.0.1:${port}/world/tools/kyoto-studio.js`)
    const keys=await p.evaluate(async()=>{
      window.studio=await import('./kyoto-studio.js')
      return (await import('../lib/kyoto-set.js')).lane
    })
    for(const key of ['figures',...keys]){
      if(process.argv.length>2&&!process.argv.slice(2).includes(key))continue
      const files=await p.evaluate(async index=>{
        const canvases=index<0?{figures:await studio.atlas()}:await studio.render(index)
        return Object.fromEntries(Object.entries(canvases).map(([id,c])=>[id,c.toDataURL('image/png').split(',')[1]]))
      },keys.indexOf(key))
      for(const [id,png] of Object.entries(files)){
        const folder=path.join(__dirname,'../media/kyoto/presence')
        const file=path.join(folder,id+'.webp')
        await fs.mkdir(path.dirname(file),{recursive:true})
        const image=sharp(Buffer.from(png,'base64'))
        const options=id==='figures'?{lossless:true}:{quality:id.startsWith('views/')?93:84,smartSubsample:true}
        const meta=await image.webp(options).toFile(file)
        console.log(id,meta.width,meta.height,meta.size)
      }
    }
  }finally{await browser.close()}
}
bake().catch(e=>{console.error(e);process.exitCode=1})
