// Offline only. Produces an isolated studio catalog, no deployment or network calls.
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
  assert(translations(s.title)&&translations(s.notice)&&translations(s.cityName))
  assert(safe.test(s.ambience))
  if(s.slope!==undefined)assert(Number.isFinite(s.slope)&&Math.abs(s.slope)<.25)
  if(s.repeat)assert(s.repeat.length===2&&s.repeat.every(n=>n>0&&n<=64))
  for(const {x,s:z,dx,ds,y=0,speed,span,kind} of s.motion||[]){
    assert(['tram','taxi','boat'].includes(kind))
    assert([x,z,dx,ds,y,speed,span].every(Number.isFinite))
    assert(Math.abs(Math.hypot(dx,ds)-1)<1e-5&&speed>0&&speed<20&&span>12)
    if(kind==='boat')assert(dx===1&&z>s.floor[3]+1.5)
    else assert(dx===0&&x>s.bounds.x[1]+1.35&&x<s.floor[1]-1.35)
  }
  const limit=s.bounds
  assert(limit.x[0]<limit.x[1]&&limit.s[0]<limit.s[1])
  if(s.people!==undefined){
    assert(Array.isArray(s.people)&&s.people.length<=8)
    for(const person of s.people){
      const {kind,face,x,pace,size,at,dir,stop,pause,pants,skin}=person
      assert(['coat','pack','stroll'].includes(kind))
      assert(Number.isInteger(face)&&(kind==='stroll'?face>=4&&face<=6:face>=0&&face<=3))
      assert([x,pace,size,at,dir,stop,pause].every(Number.isFinite))
      assert(x>=limit.x[0]&&x<=limit.x[1]&&Math.abs(dir)===1)
      assert(size>=.8&&size<=1.2&&pace>=.4&&pace<=2&&pause>=0&&pause<=30)
      assert(stop>=limit.s[0]&&stop<=limit.s[1]&&(stop-at)*dir>=0)
      assert(s.floor&&at>=s.floor[2]&&at<=s.floor[3])
      for(const rgb of kind==='stroll'?[]:[pants,skin,kind==='coat'?person.coat:person.knit]){
        assert(Array.isArray(rgb)&&rgb.length===3&&rgb.every(c=>Number.isFinite(c)&&c>0&&c<=4))
      }
    }
  }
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
  assert(s.panels.length>0&&s.panels.length<(s.store?4700:2500))
  const passages=[]
  if(s.store){
    const {x,s:z,stop,name,width,height}=s.store
    assert([x,z,width,height].every(Number.isFinite)&&width>2&&height>2)
    assert(translations(name)&&Number.isInteger(stop)&&x<limit.x[0])
    assert(s.route[stop]?.s===z&&Math.abs(s.route[stop].heading+Math.PI/2)<.00001)
    assert(Array.isArray(s.rooms)&&s.rooms.length===1)
    const room=s.rooms[0]
    assert(room.threshold===x&&room.height>=0&&room.height<=.12)
    assert(Array.isArray(room.target)&&room.target.length===3&&room.target.every(Number.isFinite))
    const [eye,at,yaw]=room.target
    assert(at===z&&eye<x&&Math.abs(yaw)<=Math.PI)
    assert(Array.isArray(room.bounds)&&room.bounds.length>0)
    let reach=limit.x[0]
    for(const zone of room.bounds){
      assert(Array.isArray(zone)&&zone.length===4&&zone.every(Number.isFinite))
      const [a,b,c,d]=zone
      assert(a<reach&&b>=reach&&b<=limit.x[0]&&c<=z-.37&&d>=z+.37&&d-c<=width)
      reach=a
      passages.push({x:[a+.02,b-.02],s:[c+.02,d-.02]})
    }
    assert(reach<eye-.1)
  }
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
      for(const r of passages)assert(!(inAxis(x,a,d,r.x)&&inAxis(z,c,f,r.s)&&inAxis(y,b,e,[.17,1.92])),'Blocked threshold: '+p)
    }
  }
  for(const p of [...s.lights,...s.pools])assert(p.length===3&&p.every(Number.isFinite)&&p[2]>0)
}

async function prepare(id,check){
  const start=performance.now(),cpu=process.cpuUsage()
  assert(safe.test(id))
  const recipe=await fs.readFile(path.join(catalog,id+'.json'))
  const spec=JSON.parse(recipe)
  assert.equal(id,spec.id)
  const dir=path.join(base,id)
  const {stops,assets,stalls,layout,...meta}=spec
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
    if(source.rooms)scene.rooms=source.rooms
    for(const file of source.textures){
      assert(/^[a-z0-9-]+\.webp$/.test(file))
      scene.textures.push(relative(dir,path.join(folder,file)))
      scene.lowTextures.push(relative(dir,path.join(folder,'low',file)))
    }
  }else{
    const sets=require('./cinema-sets.cjs')
    const ctx={scene,input,encode,spec}
    await sets(ctx)
    if(spec.store)await require('./cinema-shop.cjs')({...ctx,...sets.helpers})
  }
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
  const consumed=process.cpuUsage(cpu)
  const report={id,panels:scene.panels.length,full:stats(scene.textures),low:stats(scene.lowTextures),
    elapsedMs:Math.round(performance.now()-start),cpuMs:Math.round((consumed.user+consumed.system)/1000),
    peakProcessKiB:process.resourceUsage().maxRSS}
  console.log(JSON.stringify(report))
  return report
}

async function writeIndex(all,check){
  const entries=[]
  for(const id of all){
    assert(safe.test(id))
    const row=JSON.parse(await fs.readFile(path.join(catalog,id+'.json')))
    const {cityName,title}=row
    assert(row.id===id&&translations(cityName)&&translations(title)&&row.publication==='blocked')
    entries.push({id,cityName,title})
  }
  const file=path.join(base,'index.json'),payload=JSON.stringify(entries,null,2)+'\n'
  if(check)assert.equal(await fs.readFile(file,'utf8'),payload,'Rebuild the Studio catalog')
  else {
    await fs.mkdir(base,{recursive:true})
    await fs.writeFile(file+'.tmp',payload)
    await fs.rename(file+'.tmp',file)
  }
}
async function main(){
  const args=process.argv.slice(2),ids=args.filter(k=>!['--check','--catalog'].includes(k))
  const all=(await fs.readdir(catalog)).filter(f=>f.endsWith('.json')).sort().map(f=>f.slice(0,-5))
  if(!args.includes('--catalog'))for(const id of ids.length?ids:all)await prepare(id,args.includes('--check'))
  await writeIndex(all,args.includes('--check'))
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={validate,prepare}
