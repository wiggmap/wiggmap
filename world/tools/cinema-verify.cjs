// Validate the scene graph and limits. Negative tests mutate memory only.
'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {validate}=require('./cinema-factory.cjs')
const base=path.join(__dirname,'../media/workshop')
const json=p=>JSON.parse(fs.readFileSync(p))
for(const id of fs.readdirSync(base)){
  const folder=path.join(base,id)
  const manifest=path.join(folder,'set.json')
  if(!fs.existsSync(manifest))continue
  const scene=json(manifest),ledger=json(path.join(folder,'provenance.json'))
  validate(scene)
  assert.equal(scene.id,id)
  const entry=json(path.join(base,'index.json')).find(row=>row.id===id)
  assert.deepEqual(entry,{id,cityName:scene.cityName,title:scene.title})
  assert(scene.textures[0].endsWith('sky.webp'))
  assert(/(?:stone|pavement)\.webp$/.test(scene.textures[1]))
  const used=new Set(scene.panels.map(row=>row[9]))
  for(let i=2;i<scene.textures.length;i++)assert(used.has(i),id+' unused '+scene.textures[i])
  const transfer=id==='kyoto'?[7600000,1950000]:[7000000,1700000]
  const pixels=id==='kyoto'?[27000000,5700000]:[24000000,5000000]
  for(const [tier,files] of [scene.textures,scene.lowTextures].entries()){
    const rows=ledger.textures.filter(t=>files.includes(t.file))
    assert.equal(rows.length,files.length)
    assert.equal(rows[0].width,2*rows[0].height)
    assert(rows.reduce((a,t)=>a+t.bytes,fs.statSync(manifest).size)<transfer[tier])
    assert(rows.reduce((a,t)=>a+t.width*t.height,0)<pixels[tier])
  }
  if(id==='kyoto'){
    const original=json(path.join(base,'../kyoto/free/set.json'))
    for(const key of ['panels','pools','lights','rooms'])assert(JSON.stringify(scene[key])===JSON.stringify(original[key]),'Rebuild Kyoto to sync '+key)
    for(const [i,name] of original.textures.entries()){
      assert.equal(scene.textures[i],'../../kyoto/free/'+name)
      assert.equal(scene.lowTextures[i],'../../kyoto/free/low/'+name)
    }
  }
  const invalid=[
    s=>s.slope=NaN,
    s=>s.repeat=[2,0],
    s=>s.motion=[{kind:'taxi',x:0,s:3,dx:0,ds:1,speed:10,span:80}],
    s=>s.publication='open',
    s=>s.rights='unchecked',
    s=>delete s.notice.en,
    s=>delete s.route[1].label.es,
    s=>s.route[0].heading=Infinity,
    s=>s.route[0].x=-100,
    s=>s.panels.push([-1,1.56,2,2,0,0,0,-1,0,2,0,1]),
    s=>s.panels[0][9]=s.textures.length,
    s=>s.panels[0][10]=-1,
    s=>s.panels[0].splice(3,3,0,0,0),
    s=>s.panels[0][0]=NaN,
    s=>s.lowTextures.pop(),
    s=>s.textures[1]='https://example.invalid/t.webp',
    s=>s.textures[1]='../other/file.webp'
  ]
  if(scene.people?.length)invalid.push(
    s=>s.people[0].x=4,
    s=>s.people[0].face=4,
    s=>s.people[0].size=1.5,
    s=>s.people[0].pace=0,
    s=>s.people[0].stop=-1,
    s=>s.people[0].skin[2]=NaN,
    s=>delete s.people[0][s.people[0].kind==='coat'?'coat':'knit']
  )
  for(const change of invalid){
    const copy=structuredClone(scene)
    change(copy)
    assert.throws(()=>validate(copy),assert.AssertionError)
  }
  console.log(id,scene.panels.length,'panels, both budgets OK,',invalid.length,'bad inputs rejected.')
}
