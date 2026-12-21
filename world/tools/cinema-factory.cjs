// Offline only. Produces isolated *drafts*. No catalog, deployment or network calls.
'use strict'
const fs=require('node:fs/promises')
const path=require('node:path')
const {createHash}=require('node:crypto')
const assert=require('node:assert/strict')
const sharp=require('sharp')
sharp.concurrency(1)
sharp.cache(false)
const media=path.join(__dirname,'../media')
const catalog=path.join(__dirname,'../destinations')
const base=path.join(media,'workshop')
const safe=/^[a-z][a-z0-9-]*$/
const hash=data=>createHash('sha256').update(data).digest('hex')
const languages=['fr','en','es']
const translations=o=>languages.every(k=>typeof o?.[k]==='string'&&o[k].trim())
const relative=(dir,file)=>path.relative(dir,file).split(path.sep).join('/')

function validate(s){
  assert(safe.test(s.id)&&s.publication==='blocked'&&s.rights==='illustration-review-required')
  assert(translations(s.title)&&translations(s.notice))
  const limit=s.bounds
  assert(limit.x[0]<limit.x[1]&&limit.s[0]<limit.s[1])
  assert(s.route.length>=2)
  let last=-Infinity
  for(const p of s.route){
    assert(Number.isFinite(p.heading)&&Math.abs(p.heading)<=Math.PI)
    assert(translations(p.label)&&Number.isFinite(p.x)&&Number.isFinite(p.s))
    assert(p.x>=limit.x[0]&&p.x<=limit.x[1]&&p.s>=limit.s[0]&&p.s<=limit.s[1]&&p.s>last)
    last=p.s
  }
  if(s.floor){
    const [left,right,start,end]=s.floor
    assert(left<limit.x[0]&&right>limit.x[1]&&start<limit.s[0]&&end>limit.s[1])
  }
  assert(s.sun.length===4&&s.sun.every(Number.isFinite)&&s.sun[3]>=0&&s.sun[3]<=1)
  assert(s.textures.length>2&&s.lowTextures.length===s.textures.length)
  assert(s.panels.length>0&&s.panels.length<2500)
  assert(new Set([...s.textures,...s.lowTextures]).size===s.textures.length*2)
  for(const name of [...s.textures,...s.lowTextures])
    assert(/^(?:\.\.\/\.\.\/kyoto\/free\/)?(?:low\/)?[a-z0-9-]+\.webp$/.test(name),'Unexpected texture path')

  for(const p of s.panels){
    assert(p.length===12&&p.every(Number.isFinite))
    const [x,y,z,a,b,c,d,e,f,i,type,g]=p
    assert(Number.isInteger(i)&&i>=2&&i<s.textures.length)
    assert(Number.isInteger(type)&&type>=0&&type<=5&&g>0&&g<=4)
    assert(Math.hypot(a,b,c)>.001&&Math.hypot(d,e,f)>.001&&Math.abs(a*d+b*e+c*f)<.0001)
    // The advertised walking envelope must fit between solid walls and under beams.
    if(type===0||type===1||type===5){
      const inAxis=(start,u,v,[lo,hi])=>start+Math.min(0,u)+Math.min(0,v)<hi&&start+Math.max(0,u)+Math.max(0,v)>lo
      assert(!(inAxis(x,a,d,limit.x)&&inAxis(z,c,f,limit.s)&&inAxis(y,b,e,[.1,1.94])),'Obstacle in walking area: '+p)
    }
  }
  for(const p of [...s.lights,...s.pools])assert(p.length===3&&p.every(Number.isFinite)&&p[2]>0)
}

async function prepare(id,check){
  assert(safe.test(id))
  const recipe=await fs.readFile(path.join(catalog,id+'.json'))
  const spec=JSON.parse(recipe)
  assert.equal(id,spec.id)
  const dir=path.join(base,id)
  const {stops,assets,stalls,...meta}=spec
  const scene={...meta,route:stops.map(([x,s,heading,fr,en,es])=>({x,s,heading,label:{fr,en,es}})),
    textures:[],lowTextures:[],panels:[],lights:[],pools:[]}
  const ledger={version:1,id,recipe:hash(recipe),inputs:{},textures:[]}
  const input={}
  for(const [key,file] of Object.entries(assets)){
    assert(/^(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:webp|json)$/.test(file))
    input[key]=await fs.readFile(path.join(media,file))
    ledger.inputs[file]=hash(input[key])
  }
  const outputs=new Map()
  const encode=async (name,source)=>{
    assert(safe.test(name))
    const file=name+'.webp'
    assert(!outputs.has(file))
    const data=await source.webp({quality:89,effort:3}).toBuffer()
    const {width,height}=await sharp(data).metadata()
    const thumb=await sharp(data).resize(Math.ceil(width/2),Math.ceil(height/2),{fit:'fill'}).webp({quality:77,effort:3}).toBuffer()
    outputs.set(file,data);outputs.set('low/'+file,thumb)
    scene.lowTextures.push('low/'+file)
    return scene.textures.push(file)-1
  }
  if(spec.edition==='existing'){
    const source=JSON.parse(input.scene),folder=path.dirname(path.join(media,assets.scene))
    for(const k of ['panels','lights','pools'])scene[k]=source[k]
    for(const file of source.textures){
      assert(/^[a-z0-9-]+\.webp$/.test(file))
      scene.textures.push(relative(dir,path.join(folder,file)))
      scene.lowTextures.push(relative(dir,path.join(folder,'low',file)))
    }
  }else await require('./cinema-sets.cjs')({scene,input,encode,spec})
  validate(scene)
  for(const files of [scene.textures,scene.lowTextures]){
    for(const [i,file] of files.entries()){
      const data=outputs.get(file)||await fs.readFile(path.join(dir,file))
      const {width,height,format}=await sharp(data).metadata()
      assert(format==='webp'&&width>1&&height>1&&width<=4096&&height<=4096&&(i!==0||width===2*height))
      ledger.textures.push({file,width,height,bytes:data.length,sha256:hash(data)})
    }
  }
  const set=Buffer.from(JSON.stringify(scene)+'\n')
  ledger.set=hash(set)
  outputs.set('provenance.json',Buffer.from(JSON.stringify(ledger,null,2)+'\n'))
  outputs.set('set.json',set)
  // Expose the manifest last. Never replace or write into the source directory.
  for(const [file,data] of outputs){
    const target=path.join(dir,file)
    if(check)assert.equal(hash(await fs.readFile(target)),hash(data),id+'/'+file+' changed')
    else{
      await fs.mkdir(path.dirname(target),{recursive:true})
      await fs.writeFile(target+'.tmp',data)
      await fs.rename(target+'.tmp',target)
    }
  }
  const stats=list=>{
    const images=ledger.textures.filter(row=>list.includes(row.file))
    return {transfer:set.length+images.reduce((n,r)=>n+r.bytes,0),pixels:images.reduce((n,r)=>n+r.width*r.height,0)}
  }
  const report={id,panels:scene.panels.length,full:stats(scene.textures),low:stats(scene.lowTextures)}
  console.log(JSON.stringify(report))
  return report
}

async function main(){
  const args=process.argv.slice(2),ids=args.filter(k=>k!=='--check')
  if(!ids.length)ids.push(...(await fs.readdir(catalog)).filter(f=>f.endsWith('.json')).sort().map(f=>f.slice(0,-5)))
  for(const id of ids)await prepare(id,args.includes('--check'))
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={validate,prepare}
