import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pedestrians,relative} from '../lib/kyoto-procession.js'

test('Both shoulders can be overtaken on world paths with tangent headings',()=>{
  const dt=.00001
  for(let i=0;i<2400;i++){
    const t=.4+i/60
    const crowd=pedestrians(0,t),before=pedestrians(0,t-dt),after=pedestrians(0,t+dt)
    const [walker,pack,coat]=crowd
    assert.ok(pack.x> -2.45+.68)
    assert.ok(walker.x+.66<2.45-.68)
    assert.ok(coat.x-pack.x>.7)
    assert.ok(walker.x-coat.x>1.36)
    for(const [j,person] of crowd.entries()){
      const direction=Math.atan2(after[j].x-before[j].x,after[j].s-before[j].s)
      assert.ok(Math.abs(person.heading-direction)<1e-7)
      assert.ok(after[j].s>before[j].s&&after[j].d>before[j].d)
    }
  }
})

test('Walking round a companion leaves their path and orientation intact',()=>{
  for(const person of pedestrians(4,1.3)){
    const snapshot={...person}
    for(let i=-720;i<=720;i++){
      const a=i*Math.PI/180
      const x=person.x+.68*Math.sin(a),s=person.s+.68*Math.cos(a)
      const view=relative(person,s,null,x)
      assert.ok(Math.abs(view.angle)<=Math.PI)
      assert.ok(Math.abs(view.depth-.68)<1e-12)
      assert.ok(Math.abs(Math.cos(view.angle+person.heading-a)-1)<1e-12)
      assert.ok(Math.abs(Math.cos(view.yaw-a)+1)<1e-12)
    }
    assert.deepEqual(person,snapshot)
  }
})
