import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {network} from '../lib/reality-route.js'
import {forward,leg,streets,thread} from '../lib/reality-streets.js'

const read=f=>JSON.parse(readFileSync(new URL('../'+f+'.json',import.meta.url)))
const data=read('media/reality/paris/data')
const graph=network(data,read('references/reality-tracks').paris.bearings)
const guide=read('references/streets/paris')
const {sign,at,street,stories}=streets(data,guide,read('references/marais'))

test('Paris links and bookmarks survive the Marais extension',()=>{
  const rank=[557,559,561,651,653,656,659,661,663,665,668,563,566,607,604,601,610,612,615,617,620,623]
  assert.deepEqual(data.nodes.slice(0,22).map(n=>n.rank),rank)
  assert.ok(graph.exits.length>=120)
  assert.ok(stories.length>=8)
  for(const [i,exits] of graph.exits.entries()){
    assert.ok(graph.path(data.start,i))
    assert.ok(street(i))
    if(exits.length>2){
      assert.ok(guide.labels[i])
      for(const {id} of exits)assert.ok(sign(i,id))
    }
  }
  assert.equal(graph.exits.flat().length,2*data.edges.length)
  assert.deepEqual(leg(graph,data.start,1,at),[1,0])
  assert.equal(leg(graph,0,83,at).at(-1),79)
  assert.equal(leg(graph,79,119,at).at(-1),115)
  assert.deepEqual(leg(graph,0,22,at),[22,23,24,25,26,27])
  assert.equal(at(27).id,'carnavalet')
})

test('All directions stop before choosing a branch or passing a discovery',()=>{
  for(const [i,exits] of graph.exits.entries()){
    for(const {id} of exits){
      let last=i
      const steps=leg(graph,i,id,at)
      assert.equal(steps[0],id)
      assert.equal(steps.length,new Set(steps).size)
      for(const step of steps){
        assert.ok(graph.exits[last].some(e=>e.id===step))
        if(step!==steps.at(-1))assert.ok(!at(step)&&graph.exits[step].length===2)
        last=step
      }
      assert.ok(at(last)||graph.exits[last].length!==2||graph.exits[last].some(e=>e.id===i))
    }
  }
})

test('The Ormesson circuit returns to its own junction once, then stops',()=>{
  const path=leg(graph,115,105,at)
  assert.deepEqual(path,[105,106,107,108,109,110,111,112,113,114,115])
  assert.deepEqual(leg(graph,115,49),[])
})

test('Facing between two streets must not silently choose one',()=>{
  const g={exits:[[{id:1,az:359},{id:2,az:75}]]}
  assert.equal(forward(g,0,0).id,1)
  assert.equal(forward(g,0,78).id,2)
  assert.equal(forward(g,0,37),null)
  assert.equal(forward(g,0,198),null)
})

test('A detour replans from the real position and a second visit cannot count twice',()=>{
  const plan=thread(graph,2,[27,30,35])
  assert.deepEqual(plan.route.remaining,[27,30,35])
  assert.equal(plan.route.steps[0],1)
  assert.equal(plan.enter(3).steps[0],2)
  assert.deepEqual(plan.enter(27).remaining,[30,35])
  plan.enter(26)
  assert.deepEqual(plan.enter(27).remaining,[30,35])
  plan.enter(30)
  assert.equal(plan.enter(35).length,0)
  assert.throws(()=>thread(graph,0,[27,27]))
  assert.throws(()=>thread(graph,0,[27,30,35,46]))
})

test('All themes can be reached from every photograph without a jump',()=>{
  for(const item of guide.themes)for(const [start] of graph.exits.entries()){
    const points=item.stops.map(k=>guide.anchors[k][0])
    const plan=thread(graph,start,points)
    let at=start
    for(const to of plan.route.steps){
      assert.ok(graph.exits[at].some(e=>e.id===to))
      at=to
    }
    assert.ok(points.includes(at))
    assert.ok(points.every(i=>i===start||plan.route.steps.includes(i)))
  }
})
