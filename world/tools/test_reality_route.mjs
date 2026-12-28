// Run from the repository root with node --test world/tools/test_reality_route.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {basis,delta,itinerary,layout,trail,network,norm,offset,project} from '../lib/reality-route.js'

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

for(const city of Object.keys(tracks)){
  test(city+' · every declared move, return and camera alignment',()=>{
    const study=JSON.parse(readFileSync(new URL('../media/reality/'+city+'/data.json',import.meta.url)))
    const {nodes,edges,start}=study
    const g=network(study,tracks[city].bearings)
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
        const az=tracks[city].bearings?.[i+'-'+link.id]??(link.id===i+1?node.forward:link.id===i-1?node.backward:null)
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

import {catalogue as tracks} from '../lib/reality-index.js'
import {realCities,isReal,realityURL,realityFlight,selectTrack} from '../lib/reality-cities.js'

test('Every registered location has dated notes, a playable target and an explicit fare scope',()=>{
  const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)))
  const all=read('../references/reality.json')
  const languages=['fr','en','es']
  const translated=obj=>languages.every(key=>typeof obj?.[key]==='string'&&obj[key].trim())
  assert.deepEqual(Object.keys(tracks).sort(),Object.keys(read('../references/reality-tracks.json')).sort())
  assert.equal(selectTrack('kyoto','paris'),'kyoto')
  assert.equal(selectTrack('kyoto','__proto__'),'kyoto')
  assert.equal(isReal('constructor'),false)
  for(const [id,city] of Object.entries(tracks)){
    assert.ok(translated(city))
    assert.ok(['foot','car','taxi','bike','unknown'].includes(city.vehicle))
    const {nodes}=read('../media/reality/'+id+'/data.json')
    if(!city.withheld){
      assert.ok(isReal(city.city))
      assert.equal(selectTrack(city.city,id),id)
    }
    const notes=city.local?read('../references/tracks/'+id+'.json'):all[id]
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
      if(n.kind==='transit'&&(!city.local||n.fare)){
        const {unit,cap,label,currency}=n.fare
        assert.ok(unit>0&&Number.isFinite(unit)&&(!cap||cap>=unit))
        assert.match(currency,/^[A-Z]{3}$/)
        assert.ok(translated(label))
      }
    }
    for(const lang of languages){
      assert.ok(realityFlight(city.city,lang).includes('pose=reality'))
      const url=realityURL(city.city,lang,id)
      assert.ok(url.includes('city='+city.city+'&lang='+lang))
      if(id!==city.city&&!city.withheld)assert.ok(url.includes('&walk='+id))
    }
  }
})

test('Retrace any itinerary, never treat a map jump as a connection',()=>{
  for(const [id,track] of Object.entries(tracks)){
    const data=JSON.parse(readFileSync(new URL('../media/reality/'+id+'/data.json',import.meta.url)))
    const g=network(data,track.bearings)
    assert.deepEqual(g.exits.flatMap((e,i)=>e.length>2?[i]:[]),track.forks)
    for(const a of data.nodes.keys())for(const b of data.nodes.keys()){
      const travel=trail(g,a)
      const route=g.path(a,b)
      const expected=[a,...route]
      for(const i of route)travel.enter(i)
      assert.equal(travel.visited.size,expected.length)
      while(expected.length>1){
        expected.pop()
        assert.equal(travel.options(230).back.id,expected.at(-1))
        travel.enter(expected.at(-1))
      }
      assert.equal(travel.options(0).back,undefined)
      if(a!==b&&!g.exits[a].some(e=>e.id===b))assert.throws(()=>travel.enter(b))
      travel.enter(b,true)
      assert.equal(travel.options(0).back,undefined)
    }
  }
})

test('All projected choices stay visible in portrait and landscape, even looking away',()=>{
  for(const [id,track] of Object.entries(tracks)){
    const data=JSON.parse(readFileSync(new URL('../media/reality/'+id+'/data.json',import.meta.url)))
    const graph=network(data,track.bearings)
    for(const e of graph.exits)for(const [w,h] of [[320,568],[667,320],[390,844],[1280,720]]){
      for(let yaw=0;yaw<360;yaw+=10){
        const points=layout(e,{yaw,pitch:6,fov:66},w,h)
        for(const [i,p] of points.entries()){
          assert.ok(p.x>=32&&p.x<=w-32&&p.y>60&&p.y<h-80)
          for(const q of points.slice(i+1)){
            assert.ok(Math.abs(p.x-q.x)>=62||Math.abs(p.y-q.y)>=51,JSON.stringify({id,w,h,yaw,p,q}))
          }
        }
      }
    }
  }
})

test('A narrated walk covers each local story from any viewpoint',()=>{
  const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)))
  const notes=read('../references/reality.json')
  for(const [id,track] of Object.entries(tracks)){
    const data=read('../media/reality/'+id+'/data.json')
    const stops=(notes[id]||read('../references/tracks/'+id+'.json')).map(n=>n.stop)
    const graph=network(data,track.bearings)
    for(const start of data.nodes.keys()){
      const {steps,length}=itinerary(graph,start,stops)
      assert.ok(stops.every(i=>i===start||steps.includes(i)))
      let meters=0,from=start
      for(const next of steps){
        meters+=graph.exits[from].find(e=>e.id===next).d
        from=next
      }
      near(meters,length)
      assert.ok(stops.includes(steps.at(-1)))
    }
  }
})
