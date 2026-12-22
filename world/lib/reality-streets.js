// Named photo networks. Street names come from a reviewed overlay, not reverse
// geocoding in the browser. At a junction the visitor always chooses the exit.
import {offset,delta,itinerary} from './reality-route.js'

export function streets(data,guide,places){
  const names=[]
  for(const [name,ranges] of guide?.streets||[]){
    for(const [start,end] of ranges)for(let i=start;i<=end;i++)names[i]=name
  }
  const stories=places.map(item=>{
    const [stop,name]=guide.anchors[item.id]
    const vector=offset(data.nodes[stop],item)
    return {...item,stop,name,...vector}
  })
  const at=i=>stories.find(p=>p.stop===i)
  const street=i=>names[i]||data.nodes[i].area||data.area
  const sign=(i,j)=>guide?.signs?.[i+'-'+j]||names[j]||''
  const label=i=>guide?.labels[i]||street(i)
  return {street,sign,at,stories,label}
}

// A short leg always stops at a decision, at a discovery or at the last
// photograph. A ring of two-way captures must not run forever.
export function leg(graph,start,next,stop=()=>false){
  const steps=[],seen=new Set()
  let at=start
  while(!seen.has(next)&&graph.exits[at]?.some(e=>e.id===next)){
    steps.push(next)
    if(next===start)break
    seen.add(next)
    const choices=graph.exits[next].filter(e=>e.id!==at)
    if(choices.length!==1||stop(next))break
    at=next
    next=choices[0].id
  }
  return steps
}

// When hand-held pan and the nearest exit disagree, never guess a fork.
// A back step retains the original camera bearing.
export function forward(graph,index,yaw){
  const options=graph.exits[index].map(e=>({...e,error:Math.abs(delta(e.az,yaw))})).sort((a,b)=>a.error-b.error)
  return options[0]?.error<65&&(!options[1]||options[1].error-options[0].error>12)?options[0]:null
}

// An optional thread suggests a route. The visitor still picks every exit.
// Re-plan on *arrival*, not on each frame. Skipping a stop is not a visit.
export function thread(graph,start,stops){
  if(!stops.length||stops.length>3||new Set(stops).size!==stops.length)
    throw Error('Select one to three distinct stops')
  const seen=new Set()
  let route
  function enter(here){
    if(stops.includes(here))seen.add(here)
    const rest=stops.filter(i=>!seen.has(i))
    const path=itinerary(graph,here,rest)
    if(!path)throw Error('Disconnected photographic stops')
    route={...path,remaining:path.steps.filter((i,j,steps)=>rest.includes(i)&&steps.indexOf(i)===j)}
    return route
  }
  enter(start)
  return {enter,stops,get route(){return route}}
}
