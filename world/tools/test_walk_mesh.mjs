// Static facts about the two illustrations, their cameras and their mobility.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sets,cameraAt,shotLink,restoreShot,walkable} from '../lib/legacy-cameras.js'
import {district,clear} from '../lib/walk-mesh.js'
import {look} from '../lib/walk-light.js'

for(const id of walkable){
  const set=sets[id],rio=id==='rio-de-janeiro'
  const {indices,block,vertices}=district(rio)
  const allowed=(x,z)=>clear(rio,x,z,block)
  assert(vertices.every(Number.isFinite))
  assert.equal(indices.length%3,0)
  assert(indices.every(i=>i<vertices.length/10))
  assert.equal(set.views.length,4)
  assert.equal(new Set(set.views.map(row=>row[5])).size,4)
  // Flood the ground on a 25 cm grid. A valid viewpoint in a disconnected
  // room would be a poor substitute for a genuinely walkable interior.
  const key=(x,z)=>x+z*1024
  const queue=[[0,0]],seen=new Set([key(0,0)])
  for(const [x,z] of queue){
    for(const [a,b] of [[x-1,z],[x+1,z],[x,z-1],[x,z+1]]){
      if(seen.has(key(a,b))||!allowed(a/4,b/4))continue
      seen.add(key(a,b))
      queue.push([a,b])
    }
  }
  for(const k of set.views.keys()){
    const pos=cameraAt(set,k)
    assert(allowed(pos.x,pos.z))
    assert(seen.has(key(Math.round(pos.x*4),Math.round(pos.z*4))))
    const m=look(pos.yaw,pos.pitch)
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      const dot=m[i]*m[j]+m[i+3]*m[j+3]+m[i+6]*m[j+6]
      assert(Math.abs(dot-(i===j?1:0))<1e-8)
    }
    for(let hour=0;hour<4;hour++){
      const pic=readFileSync(new URL(`../media/doors/${id}-${k}-${hour}.webp`,import.meta.url))
      assert.equal(pic.toString('ascii',8,12),'WEBP')
      assert(pic.length>6000)
      const u=new URL(shotLink('https://example.org/world/?topic=private#letter','es',id,k,hour,pos))
      assert(!u.href.includes('private')&&!u.href.includes('letter'))
      assert.deepEqual(restoreShot(u.hash,allowed),pos)
    }
  }
  assert(!allowed(-50,8)&&!allowed(0,80))
  for(const malformed of ['#shot=0,0,0,0','#shot=NaN,0,0,1.0','#shot=99.0000,1.0000,0.0000,0.0000','#shot=0.0000,1.0000,9.0000,0.0000'])
    assert.equal(restoreShot(malformed,allowed),null)
  console.log(id,indices.length/3,'triangles, 4 reachable marks, 16 fallback frames and shot links OK')
}
