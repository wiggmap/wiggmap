// Independent of Chromium. node --test world/tools/test_kyoto*.mjs
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {pilot,plates,closestPlate,detailed} from '../lib/kyoto-light.js'
import {projection} from '../lib/kyoto-air.js'
import {points,edges,byId,route,bearing,distance} from '../lib/kyoto-plan.js'

function files(dir,ids,budget){
  const root=new URL('../media/kyoto/'+dir+'/',import.meta.url)
  assert.deepEqual(readdirSync(root).sort(),ids.map(id=>id+'.webp').sort())
  for(const id of ids){
    const data=readFileSync(new URL(id+'.webp',root))
    assert.ok(data.byteLength<budget,id)
    assert.equal(data.toString('ascii',8,12),'WEBP')
    assert.equal(data.toString('ascii',12,16),'VP8 ')
    const w=data.readUInt16LE(26),h=data.readUInt16LE(28)
    assert.ok(dir==='light'?w===h*2:Math.abs(w/h-1.6)<.01,id)
  }
}
test('Every graph vertex has its own cinematic source with the correct aspect',()=>{
  files('light',points.map(p=>p.id),1100000)
  // These lateral views first appeared on the shared street set.
  const newer=/^(lantern|lattice|paper|knot|cotton|bell|tower)-(west|east)$/
  files('detail',Object.values(plates).flat().map(x=>x.key).filter(k=>!newer.test(k)),1150000)
})
test('All 23 primary stations connect within 95.8 metres of unique set paths',()=>{
  assert.equal(pilot.length,23)
  const core=edges.filter(([a,b])=>pilot.includes(a.id)&&pilot.includes(b.id))
  assert.equal(core.length,22)
  assert.ok(Math.abs(core.reduce((sum,[a,b])=>sum+distance(a,b),0)-95.8)<1e-7)
  for(const a of pilot){
    for(const b of pilot)assert.ok(route(byId[b],byId[a],detailed).every(p=>pilot.includes(p.id)),a+' from '+b)
    for(const b of byId[a].links){
      const tile=closestPlate(a,bearing(byId[a],b))
      if(pilot.includes(b.id))assert.ok(tile,a+' → '+b.id)
    }
  }
})
test('Fine detail follows the optical axis, including wraparound',()=>{
  for(const [id,tiles] of Object.entries(plates)){
    for(const tile of tiles)for(const d of [0,-2*Math.PI,2*Math.PI]){
      assert.equal(closestPlate(id,tile.h+d),tile)
      const aim=projection({heading:tile.h+d,pitch:tile.v,fov:55},1024,760)
      const p=aim(tile.h,tile.v)
      assert.ok(Math.abs(p.x-512)+Math.abs(p.y-380)<1e-8)
      assert.equal(aim(tile.h+Math.PI,-tile.v),null)
    }
  }
})
