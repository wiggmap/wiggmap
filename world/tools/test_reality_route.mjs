// Run from the repository root with node --test world/tools/test_reality_route.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {basis,delta,network,norm,offset,project} from '../lib/reality-route.js'

const radians=Math.PI/180
function near(a,b,epsilon=1e-8){
  assert.ok(Math.abs(a-b)<epsilon, String(a)+' differs from '+b+' (tolerance '+epsilon+')')
}

// Independent great-circle computation. The runtime approximation is suitable
// only for the short steps in an individual street survey.
function sphere(a,b){
  const u=a.lat*radians,v=b.lat*radians,d=(b.lon-a.lon)*radians
  const sin2=Math.sin((v-u)/2)**2+Math.cos(u)*Math.cos(v)*Math.sin(d/2)**2
  const x=Math.sin(d)*Math.cos(v)
  const y=Math.cos(u)*Math.sin(v)-Math.sin(u)*Math.cos(v)*Math.cos(d)
  return [12742000*Math.asin(Math.sqrt(sin2)),Math.atan2(x,y)/radians]
}

test('Bearings wrap on the shorter arc including the antimeridian',()=>{
  assert.equal(norm(-725),355)
  assert.equal(delta(1,359),2)
  assert.equal(delta(346,7),-21)
  const {az,d}=offset({lat:60,lon:179.9999},{lat:60,lon:-179.9999})
  near(az,90)
  near(d,11.1195,.0001)
})

test('Only declared edges are routable. Gaps never become steps.',()=>{
  const nodes=[0,5,5.1,100,101].map(d=>({lon:0,lat:d/111195}))
  const g=network({nodes,edges:[[0,1],[1,2],[1,3],[3,4]]})
  assert.deepEqual(g.path(0,0),[])
  assert.deepEqual(g.path(1,0),[0])
  assert.equal(g.path(0,3),null)
  assert.equal(g.exits[2].length,0)
  assert.equal(g.towards(0,80),undefined)
  assert.equal(g.towards(0,359).id,1)
  assert.equal(g.towards(0,180),undefined)
})

test('Choose the shortest metric route through a fork even with more stops',()=>{
  const nodes=[[0,0],[12,14],[0,6],[0,10],[0,16]].map(([x,y])=>({lon:x/111195,lat:y/111195}))
  const g=network({nodes,edges:[[0,1],[1,4],[0,2],[2,3],[3,4]]})
  assert.deepEqual(g.path(0,4),[2,3,4])
  assert.deepEqual(g.path(4,0),[3,2,0])
  assert.equal(g.towards(0,33).id,1)
  assert.equal(g.towards(0,-5).id,2)
})

const dot=(a,b)=>a.reduce((v,n,i)=>v+n*b[i],0)
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
function frame(node,yaw,pitch){
  const b=basis(node,yaw,pitch)
  const right=b.slice(0,3),up=b.slice(3,6),front=b.slice(6)
  for(const a of [right,up,front])near(dot(a,a),1)
  near(dot(right,up),0)
  near(dot(cross(right,up),front),1)
  return front
}

test('Camera ray and projected markers agree across the 360° seam and in portrait',()=>{
  for(const [w,h] of [[320,680],[1366,768]]){
    const pose={yaw:355,pitch:14,fov:66}
    const [x,y,z]=project(355,14,pose,w,h)
    near(x,w/2)
    near(y,h/2)
    assert.ok(z>0)
    assert.ok(project(175,-14,pose,w,h)[2]<0)
    assert.ok(project(355,20,pose,w,h)[1]<y)
    const [i,j]=project(5,21,pose,w,h)
    assert.ok(i>x)
    const image={heading:91,pitch:-4.7,roll:11}
    const b=basis(image,pose.yaw,pose.pitch)
    const k=2*Math.tan(pose.fov*radians/2)/h
    const v=b.slice(6).map((a,t)=>a+k*((i-x)*b[t]-(j-y)*b[t+3]))
    near(dot(v,frame(image,5,21))/Math.hypot(...v),1)
  }
})

for(const city of ['kyoto','bangkok','lisbon','new-york']){
  test(city+' · every declared move, return and camera alignment',()=>{
    const study=JSON.parse(readFileSync(new URL('../media/reality/'+city+'/data.json',import.meta.url)))
    const {nodes,edges,start}=study
    const g=network(study)
    assert.ok(nodes.length>1)
    assert.equal(g.exits.flat().length,edges.length*2)
    for(const [i,node] of nodes.entries()){
      const forward=frame(node,node.heading,node.pitch||0)
      near(forward[0],0)
      near(forward[1],0)
      near(forward[2],1)
      for(const link of g.exits[i]){
        const [distance,heading]=sphere(node,nodes[link.id])
        near(link.d,distance,.001)
        // A reviewed camera bearing can override a noisy GPS baseline.
        // Check the geographic vector and the on-screen arrow separately.
        const az=link.id===i+1?node.forward:link.id===i-1?node.backward:null
        near(delta(offset(node,nodes[link.id]).az,heading),0,.005)
        near(delta(link.az,az??heading),0,.005)
        assert.ok(g.exits[link.id].some(back=>back.id===i))
        assert.equal(g.towards(i,link.az).id,link.id)
        const [x,y,z]=project(link.az,-12,{yaw:az??heading,pitch:-12,fov:65},800,460)
        near(x,400,.05)
        near(y,230,.05)
        assert.ok(z>0)
      }
      for(const [a,b] of [[start,i],[i,start]]){
        let now=a
        const steps=g.path(a,b)
        assert.ok(steps,city+' unreachable photo '+i)
        assert.equal(new Set([a,...steps]).size,steps.length+1)
        for(const next of steps){
          assert.ok(g.exits[now].some(e=>e.id===next))
          now=next
        }
        assert.equal(now,b)
      }
    }
  })
}

import {realCities,isReal,realityURL,realityFlight} from '../lib/reality-cities.js'

test('Every registered location has dated notes, a playable target and an explicit fare scope',()=>{
  const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)))
  const all=read('../references/reality.json')
  const languages=['fr','en','es']
  const translated=obj=>languages.every(key=>typeof obj?.[key]==='string'&&obj[key].trim())
  assert.deepEqual(Object.keys(all).sort(),Object.keys(realCities).sort())
  assert.equal(isReal('constructor'),false)
  for(const [id,city] of Object.entries(realCities)){
    assert.ok(translated(city))
    assert.ok(['foot','car','taxi'].includes(city.vehicle))
    const {nodes}=read('../media/reality/'+id+'/data.json')
    const notes=all[id]
    assert.deepEqual(notes.map(n=>n.kind).sort(),['culture','daily','transit'])
    assert.equal(new Set(notes.map(n=>n.stop)).size,notes.length)
    for(const n of notes){
      assert.ok(Number.isInteger(n.stop)&&nodes[n.stop])
      assert.ok(translated(n.title)&&translated(n.text)&&translated(n.caption))
      assert.equal(new URL(n.url).protocol,'https:')
      assert.ok(n.source.trim()&&new Date(n.checked).toISOString().startsWith(n.checked))
      if(n.kind==='culture'){
        assert.equal(n.stop,n.index)
        assert.ok(translated(n.clue))
        assert.ok(norm(n.heading)===n.heading&&Math.abs(n.pitch)<=78)
      }
      if(n.kind==='transit'){
        const {unit,cap,label,currency}=n.fare
        assert.ok(unit>0&&Number.isFinite(unit)&&(!cap||cap>=unit))
        assert.match(currency,/^[A-Z]{3}$/)
        assert.ok(translated(label))
      }
    }
    for(const lang of languages){
      assert.ok(realityFlight(id,lang).includes('pose=reality'))
      assert.ok(realityURL(id,lang).includes('city='+id+'&lang='+lang))
    }
  }
})
