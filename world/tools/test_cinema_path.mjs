import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {corridors,floorRise,stride} from '../lib/cinema-drive.js'
import {advance,pathTo,direction,shopEye} from '../lib/cinema-path.js'

for(const id of ['lisbon','bangkok','new-york']){
  const set=JSON.parse(readFileSync(new URL('../media/workshop/'+id+'/set.json',import.meta.url)))
  const {store,rooms,route}=set
  const domain=corridors(set.bounds,rooms)
  const facing={...route[store.stop],pitch:-.02,fov:59}
  const contains=({x,s})=>domain.zones.some(([l,r,a,b])=>l-1e-8<=x&&x<=r+1e-8&&a-1e-8<=s&&s<=b+1e-8)
  const elevation=p=>floorRise(p.x,p.s,rooms)
  const trace=(start,i,inside,exit=false)=>{
    const trajectory=pathTo(set,{...start},i,inside,exit)
    const p={...start}
    let n=0
    while(trajectory.length){
      const prev={...p}
      advance(p,trajectory,1/60,false)
      assert(contains(p),'Camera crossed a wall')
      assert(++n<1700,'Stalled on a leg')
      assert(Math.abs(elevation(prev)-elevation(p))<.015)
      assert(Math.abs(Math.sin((p.heading-prev.heading)/2))<.07)
      assert(Math.hypot(p.x-prev.x,p.s-prev.s)<(p.x<set.bounds.x[0]?.065:.32))
    }
    const goal=inside?shopEye(set):route[i]
    assert(Math.hypot(goal.x-p.x,goal.s-p.s)<.001)
    assert(Math.cos(p.heading-(exit?0:goal.heading))>.99999)
    return p
  }
  test(id+' · every guided approach and every departure stays inside the walkable union',()=>{
    for(const entry of route){
      const inside=trace({...entry,pitch:-.4},store.stop,true)
      route.forEach((_,i)=>trace(inside,i,false))
    }
    for(const [a,b,c,d] of rooms[0].bounds){
      for(const x of [a,b])for(const s of [c,d]){
        const corner={x,s,pitch:.6,heading:1.9}
        trace(corner,store.stop,false,true)
        trace(corner,store.stop,true)
      }
    }
  })
  test(id+' · aperture, walk back, interrupted approach and reduced motion',()=>{
    const label=direction(facing,store,768,650,set.slope)
    assert(Math.abs(label.x-384)<.02&&label.y<325)
    const p={...facing}
    for(let i=0;i<200;i++){
      const before=elevation(p)
      Object.assign(p,stride(p,0,i<100?1:-1,.064,domain))
      assert(Math.abs(before-elevation(p))<.01)
      assert(contains(p))
      if(i===99)assert(p.x<store.x-2&&elevation(p)===rooms[0].height)
      if(i%11===0)trace(p,route.length-1,false)
    }
    assert(Math.abs(p.x)<.001)
    for(const ds of [-1,1])assert.equal(stride({...facing,s:store.s+ds},0,1,7,domain).x,set.bounds.x[0])
    const path=pathTo(set,p,store.stop,true)
    assert(!advance(p,path,0,true))
    assert.equal(p.x,shopEye(set).x)
  })
}
