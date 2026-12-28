// Run with node world/tools/test_kyoto_plan.mjs. No DOM, renderer or server.
// Coordinates describe the fictional set, never actual distances in Kyoto.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {
  points, byId, edges, bearing, norm, distance, nearest, towards,
  route, allowed, itinerary, stops
} from '../lib/kyoto-plan.js'

const pi=Math.PI
const close=(actual,expected,context)=>assert.ok(
  Math.abs(actual-expected)<1e-8, `${context}: expected ${expected}, got ${actual}`)
// Only print IDs on failure: expanding a cyclic graph makes diagnostics unreadable.
const same=(actual,expected,context='view')=>assert.ok(actual===expected,
  `${context}: expected ${expected?.id}, got ${actual?.id}`)
const key=(a,b)=>[a.id,b.id].sort().join('/')
const length=(a,b)=>Math.sqrt((a.x-b.x)**2+(a.z-b.z)**2)
const step=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t})

test('All 51 views belong to a single undirected graph with four independent loops',()=>{
  assert.equal(points.length,51)
  assert.equal(edges.length,54)
  assert.equal(new Set(points.map(p=>p.x+','+p.z)).size,points.length)
  assert.deepEqual(Object.keys(byId).sort(),points.map(p=>p.id).sort())
  const connections=new Set()
  let total=0
  for(const [a,b] of edges){
    const id=key(a,b)
    assert.ok(!connections.has(id),'Duplicate '+id)
    assert.ok(a!==b && (a.x===b.x || a.z===b.z),'Non-axial link '+id)
    assert.ok(a.links.includes(b) && b.links.includes(a),'Missing reverse link '+id)
    assert.ok(length(a,b)<=5,'Oversized step '+id)
    connections.add(id)
    total+=length(a,b)
  }
  close(total,255.8,'network length in model metres')
  for(const p of points){
    assert.match(p.id,/^[a-z][a-z0-9]*$/)
    same(byId[p.id],p)
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z),p.id)
    assert.ok(['street','garden','water','tea','shop'].includes(p.area),p.id)
    assert.ok(p.links.length>=1 && p.links.length<=4,p.id)
    assert.equal(new Set(p.links).size,p.links.length,p.id)
    for(const q of p.links)assert.ok(connections.has(key(p,q)),key(p,q))
  }
  const reached=new Set([byId.start])
  for(const p of reached)for(const q of p.links)reached.add(q)
  assert.equal(reached.size,points.length)
  assert.equal(edges.length-reached.size+1,4)
  assert.deepEqual(points.filter(p=>p.links.length===1).map(p=>p.id).sort(),['shop','tea'])
  assert.deepEqual(points.filter(p=>p.links.length>2).map(p=>p.id).sort(),
    ['cross','curtain','garden','kiln','start','tower','water'])
})

test('Compass convention and all exits, including wrapped headings and blind directions',()=>{
  // North, east, south, west. Null indicates a wall rather than an exit.
  const exits={
    start:['lantern','bank3',null,'gate3'],
    curtain:['lattice',null,'lantern','door'],
    cross:['knot','water3','paper','garden3'],
    kiln:['bell','sill','cotton',null],
    tower:[null,'bridge3','bell','cedar3'],
    garden:['cedar6','garden1','gate6',null],
    water:['bridge6',null,'bank6','water1']
  }
  for(const [id,directions] of Object.entries(exits))
    directions.forEach((dest,i)=>assert.equal(towards(byId[id],i*pi/2)?.id,dest??undefined,id+' heading '+90*i))
  for(const a of points){
    for(const b of a.links){
      const theta=bearing(a,b),d=length(a,b)
      close(Math.sin(theta),(b.x-a.x)/d,key(a,b))
      close(-Math.cos(theta),(b.z-a.z)/d,key(a,b))
      close(Math.abs(norm(theta-bearing(b,a))),pi,'opposite heading')
      for(const revolution of [-9,-1,0,1,7]){
        for(const offset of [-.14,0,.14]){
          const angle=theta+2*pi*revolution+offset
          same(towards(a,angle),b,'steer '+a.id+' to '+b.id)
          assert.ok(Math.abs(norm(angle))<=pi)
          close(norm(norm(angle)-theta),offset,'wrapped heading')
        }
      }
    }
    // Independent dot-product oracle at half-degree offsets, away from ties.
    // The acceptance cone ends at 1.38 rad, including at the two indoor leaves.
    for(let i=0;i<360;i++){
      const angle=(i+.5)*pi/180
      let best=Math.cos(1.38),choice
      for(const b of a.links){
        const alignment=((b.x-a.x)*Math.sin(angle)-(b.z-a.z)*Math.cos(angle))/length(a,b)
        if(alignment>best){best=alignment;choice=b}
      }
      same(towards(a,angle),choice,a.id+' direction '+(i+.5))
    }
  }
  for(const a of [byId.tea,byId.shop]){
    const b=a.links[0],theta=bearing(a,b)
    for(const side of [-1,1]){
      same(towards(a,theta+side*1.3799),b)
      same(towards(a,theta+side*1.3801),undefined)
    }
  }
})

test('All 2,601 ordered pairs use connected, minimum-distance paths',()=>{
  // Floyd–Warshall as an independent reference. Equal-cost routes may differ.
  const n=points.length,index=new Map(points.map((p,i)=>[p,i]))
  const expected=points.map(a=>points.map(b=>a===b?0:a.links.includes(b)?length(a,b):Infinity))
  for(let k=0;k<n;k++)for(let i=0;i<n;i++)for(let j=0;j<n;j++)
    expected[i][j]=Math.min(expected[i][j],expected[i][k]+expected[k][j])
  for(const [i,a] of points.entries())for(const [j,b] of points.entries()){
    const context=a.id+' → '+b.id
    close(distance(a,b),length(a,b),context)
    const walk=route(a,b)
    assert.equal(walk.length===0,a===b,context)
    assert.equal(new Set([a,...walk]).size,walk.length+1,context+' contains a loop')
    let p=a,cost=0
    for(const q of walk){
      assert.ok(p.links.includes(q),context+' contains a jump')
      same(towards(p,bearing(p,q)),q,context)
      cost+=length(p,q)
      close(cost,expected[i][index.get(q)],context+' prefix')
      p=q
    }
    same(p,b,context)
    close(cost,expected[i][j],context)
  }
})

test('Every path is walkable with lateral clearance and continuous nearest-view handoff',()=>{
  for(const p of points){
    assert.ok(allowed(p.x,p.z),p.id)
    same(nearest(p),p)
  }
  for(const [a,b] of edges){
    const d=length(a,b),samples=Math.ceil(100*d)
    for(let i=0;i<=samples;i++){
      const t=i/samples,p=step(a,b,t),view=nearest(p)
      if(t<.5)same(view,a,key(a,b))
      else if(t>.5)same(view,b,key(a,b))
      else assert.ok(view===a || view===b)
      for(const lateral of [-.25,0,.25]){
        assert.ok(allowed(p.x+lateral*(b.z-a.z)/d,p.z-lateral*(b.x-a.x)/d),
          key(a,b)+' blocked at '+t)
      }
    }
  }
})

test('Walls, thresholds, dead ends and the outer boundary block shortcuts',()=>{
  // Probe the narrower doors independently of the continuous centre lines.
  for(const [x,z] of [[-8.27,12],[-4,11.19],[8.27,-12],[4,-11.19],
    [2.01,6],[9,1.26],[14,21.57],[21.04,7],[20,21.57],[0,21.57]]){
    assert.ok(allowed(x,z),'Blocked '+x+','+z)
  }
  for(const [x,z] of [[-8.29,12],[-4,11.17],[8.29,-12],[4,-11.17],
    [4,12],[-4,-12],[2.03,6],[9,1.28],[14,21.59],[21.06,7],[20,21.59],
    [0,21.59],[Infinity,0],[0,-Infinity],[0,NaN],[NaN,0]]){
    assert.equal(allowed(x,z),false,'Leak '+x+','+z)
  }
  // 10 cm raster. Flood the complete square, including the space outside
  // the set. This catches disconnected areas even if no graph node is inside.
  const half=220,width=2*half+1,grid=new Uint8Array(width*width)
  for(let z=-half;z<=half;z++)for(let x=-half;x<=half;x++){
    const inside=allowed(x/10,z/10)
    if(Math.max(Math.abs(x),Math.abs(z))===half)assert.equal(inside,false)
    grid[(z+half)*width+x+half]=inside?1:0
  }
  const components=[0,0]
  for(let i=0;i<grid.length;i++){
    const type=grid[i]
    if(type===2)continue
    components[type]++
    const queue=[i]
    grid[i]=2
    for(const k of queue)for(const j of [k-width,k+width,k-1,k+1]){
      if(grid[j]!==type || Math.abs(j%width-k%width)>1)continue
      queue.push(j);grid[j]=2
    }
  }
  assert.deepEqual(components,[5,1],'Expected four enclosed blocks, outside and one connected walking surface')
})

test('The guide visits every stop, goes indoors twice and returns to the start',()=>{
  assert.deepEqual(stops,['start','tea','garden','tower','shop','water','bank'])
  assert.equal(itinerary.at(-1),'start')
  const visit=['start'],legs=[]
  let p=byId.start
  for(const dest of itinerary){
    const target=byId[dest]
    assert.ok(target?.topic,'No story at '+dest)
    assert.ok(p!==target,'Repeated step '+dest)
    let metres=0
    for(const q of route(p,target)){
      metres+=length(p,q)
      visit.push(q.id)
      p=q
    }
    same(p,target)
    legs.push(Number(metres.toFixed(2)))
  }
  assert.deepEqual(legs,[8,7.9,19.9,20,20,20,8,7.9,19.9,20,20,20])
  assert.deepEqual(visit.filter(id=>stops.includes(id)),[...stops,'start'])
  close(legs.reduce((a,b)=>a+b),191.6,'guide length in model metres')
  for(const [inside,opening] of [['tea','door'],['shop','sill']]){
    const k=visit.indexOf(inside)
    assert.equal(visit[k-1],opening)
    assert.equal(visit[k+1],opening)
  }
})
