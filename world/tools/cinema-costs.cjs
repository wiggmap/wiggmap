// Plan with measured files, not prices guessed for a provider. GB are decimal.
// Each unit is ONE district. Traffic assumes cold loads. No network access.
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {validate}=require('./cinema-factory.cjs')
const workshop=path.join(__dirname,'../media/workshop')
const args={}
for(const arg of process.argv.slice(2)){
  const match=/^--(loads|lowFraction|storage|egress|hours|rate|license|render)=(\d+(?:\.\d+)?|\.\d+)$/.exec(arg)
  assert(match,'Expected --name=nonnegative_number')
  const n=Number(match[2])
  assert(Number.isFinite(n)&&!Object.hasOwn(args,match[1]))
  args[match[1]]=n
}
const {loads=1000,lowFraction=.5,storage,egress,hours,rate,license,render}=args
assert(lowFraction<=1)
const sum=(list,f)=>list.reduce((v,r)=>v+f(r),0)
const round=n=>Number(n.toFixed(5))
function district(id){
  const dir=path.join(workshop,id)
  const read=file=>fs.readFileSync(path.join(dir,file))
  const manifest=read('set.json'),record=read('provenance.json')
  const set=JSON.parse(manifest),ledger=JSON.parse(record)
  validate(set)
  function level(files){
    const textures=ledger.textures.filter(row=>files.includes(row.file))
    assert.equal(textures.length,files.length)
    let bytes=0,pixels=0,gpu=0
    for(const row of textures){
      const size=fs.statSync(path.join(dir,row.file)).size
      assert.equal(size,row.bytes)
      bytes+=size
      let {width:w,height:h}=row
      pixels+=w*h
      for(;;){
        gpu+=w*h*4
        if(w===1&&h===1)break
        w=Math.max(1,w>>1);h=Math.max(1,h>>1)
      }
    }
    return {transferB:manifest.length+bytes,pixels,textureMiB:round(gpu/2**20)}
  }
  const full=level(set.textures),low=level(set.lowTextures)
  // Runtime overlays and the static fallback have different sharing rules.
  // Keep them itemised rather than multiplying a common actor sheet per city.
  const overlays=low=>{
    const files=[...new Set((set.motion||[]).map(m=>'transit/'+(low?'low/':'')+m.kind))]
    if(set.people?.length)files.push('kyoto/crossing/friends','transit/strap','transit/passers')
    if(set.people?.some(p=>p.kind==='stroll'))files.push('kyoto/crossing/rider','transit/people-stroll')
    return sum(files,file=>fs.statSync(path.join(workshop,'../'+file+'.webp')).size)
  }
  const supplements={fullB:overlays(false),lowB:overlays(true)}
  return {id,panels:set.panels.length,full,low,supplements,reads:1+set.textures.length,writes:2+ledger.textures.length,
    storageB:full.transferB+low.transferB-manifest.length+record.length}
}
function plan(templates,districts){
  const scale=districts/templates.length
  const disk=scale*sum(templates,row=>row.storageB)/1e9
  const transfer=scale*loads*sum(templates,row=>row.full.transferB*(1-lowFraction)+row.low.transferB*lowFraction)/1e9
  const monthly=[storage,egress].every(Number.isFinite)?round(disk*storage+transfer*egress):null
  const setup=[hours,rate,license,render].every(Number.isFinite)?round(districts*(hours*rate+license+render)):null
  // Illustrative Standard rate for a new subscription from Jan 2027, one
  // bucket, no other use, one PUT per file, no CDN. No remote operations.
  // https://developers.cloudflare.com/r2/pricing/ retrieved 2026-12-21.
  const reads=scale*loads*sum(templates,row=>row.reads)
  const writes=scale*sum(templates,row=>row.writes)
  const excess=(x,allowance)=>Math.max(0,Math.ceil(x)-allowance)
  const exampleR2StandardUSD=round(.0185*excess(disk,10)+
    4.50*excess(writes/1e6,1)+.36*excess(reads/1e6,10))
  return {districts,storageGB:round(disk),monthlyGB:round(transfer),reads,writes,exampleR2StandardUSD,
    monthlyStorageAndTransferEUR:monthly,setupEUR:setup}
}
const examples=fs.readdirSync(workshop).filter(k=>fs.existsSync(path.join(workshop,k,'set.json'))).sort().map(district)
const model=templates=>[10,100,500,1000].map(n=>plan(templates,n))
console.log(JSON.stringify({loadsPerDistrictPerMonth:loads,lowFraction,parameters:args,examples,
  workshopAverage:model(examples.filter(e=>e.id!=='kyoto')),
  kyotoReference:model(examples.filter(e=>e.id==='kyoto'))},null,2))
