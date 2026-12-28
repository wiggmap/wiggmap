import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stride,corridors,floorRise} from '../lib/cinema-drive.js'
import {readFileSync} from 'node:fs'
import {position,hull} from '../lib/cinema-traffic.js'
import {passing,pedestrians} from '../lib/kyoto-procession.js'

const bounds={x:[-2.31,2.31],s:[0,40]}
test('Tea room and street form one walkable domain. A wall stays solid outside the opening',()=>{
  const {rooms}=JSON.parse(readFileSync(new URL('../media/kyoto/free/set.json',import.meta.url)))
  const blocks=corridors(bounds,rooms)
  let eye={x:0,s:8,heading:0},prior=0
  for(let i=0;i<176;i++){
    const step=stride(eye,i<88?-1:1,0,.1,blocks)
    const elevation=floorRise(step.x,step.s,rooms)
    assert(Math.abs(elevation-prior)<.022)
    prior=elevation
    assert(Math.abs(step.x-eye.x)<=.100001)
    if(i===80){assert(step.x<-8);assert.equal(elevation,.07)}
    Object.assign(eye,step)
  }
  assert(Math.abs(eye.x)<.001)
  for(const s of [0,6.4,7,9,10,39]){
    const end=stride({...eye,s},-1,0,10,blocks)
    assert.equal(end.x,bounds.x[0])
  }
  const end=stride({...eye,x:-7},0,1,7,blocks)
  assert(end.s<=8.95)
})
test('Transit meshes have complete triangles. Route wraps are beyond the visitor and at zero opacity',()=>{
  for(const city of ['lisbon','new-york','bangkok']){
    const {motion}=JSON.parse(readFileSync(new URL('../destinations/'+city+'.json',import.meta.url)))
    assert(motion.length>0)
    for(const lane of motion){
      const mesh=hull(lane.kind)
      assert(mesh.length>=42&&mesh.length%21===0&&mesh.every(Number.isFinite))
      let a=position(lane,0),wraps=0
      for(let i=1;i<=3600;i++){
        const b=position(lane,i/30)
        if(Math.hypot(a.x-b.x,a.s-b.s)>lane.speed/30+.00001){
          assert(Math.max(a.alpha,b.alpha)<.04)
          wraps++
        }
        a=b
      }
      assert(wraps>=3)
    }
  }
})
test('Movement never rounds the camera to a stop, even on a diagonal',()=>{
  let p={x:0,s:0,heading:0}
  const actors=pedestrians(0,0)
  for(let i=1;i<=400;i++){
    const next=stride(p,0,1,.1,bounds,actors)
    assert(Math.abs(next.s-i*.1)<1e-10)
    assert.equal(next.x,0)
    Object.assign(p,next)
  }
  for(const heading of [0,.3,Math.PI/2,Math.PI]){
    const p={x:0,s:20,heading},b=stride(p,1,1,.17,bounds)
    assert(Math.abs(Math.hypot(b.x,b.s-20)-.17)<1e-10)
    const a=stride({...b,heading},-1,-1,.17,bounds)
    assert(Math.abs(a.x)+Math.abs(a.s-20)<1e-10)
  }
})
test('Passing someone who stopped in the lane preserves the path and the group',()=>{
  for(const x of [-1.63,-1.22,-.76,.81,1.56]){
    const eye={x,s:16},paths=[]
    let previous
    const gaps=[100,100,100]
    for(let i=0;i<1200;i++){
      const actors=pedestrians(0,i/60)
      const width=actors[2].x-actors[1].x
      const step=passing(actors,paths,eye)
      assert.deepEqual(passing(pedestrians(0,i/60),paths),step)
      assert(Math.abs(step[2].x-step[1].x-width)<1e-6)
      for(const [j,a] of step.entries()){
        assert(a.x>=bounds.x[0]&&a.x<=bounds.x[1])
        gaps[j]=Math.min(gaps[j],Math.hypot(a.x-eye.x,a.s-eye.s))
        if(previous)assert(Math.abs(previous[j].x-a.x)<.02)
      }
      previous=step
    }
    assert(Math.min(...gaps)>.48,JSON.stringify({x,gaps}))
  }
})
test('Sliding along a wall or past the bicycle does not cross the set boundary',()=>{
  let p={x:0,s:0,heading:0}
  for(let i=0;i<600;i++){
    const side=Math.sin(.11*i),actors=pedestrians(0,.01*i)
    const a=stride(p,side,.48,.07,bounds,actors)
    assert(Math.abs(a.x)<=bounds.x[1]&&a.s>=0&&a.s<=40)
    for(const b of actors)assert(Math.hypot(a.x-b.x,a.s-b.s)>.55)
    Object.assign(p,a)
  }
})
