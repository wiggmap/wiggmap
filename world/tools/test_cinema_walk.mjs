import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stride} from '../lib/cinema-drive.js'
import {passing,pedestrians} from '../lib/kyoto-procession.js'

const bounds={x:[-2.31,2.31],s:[0,40]}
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
