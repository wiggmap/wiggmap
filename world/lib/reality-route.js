// Geographic observations are discrete. Never turn a large gap into a street.
export const rad=Math.PI/180
export const norm=a=>((a%360)+360)%360
export const delta=(to,from)=>norm(to-from+180)-180
export function offset(a,b){
  const x=delta(b.lon,a.lon)*111195*Math.cos((a.lat+b.lat)*rad/2)
  const y=(b.lat-a.lat)*111195
  return {x,y,d:Math.hypot(x,y),az:norm(Math.atan2(x,y)/rad)}
}
export function network(data,bearings={}){
  const {nodes,edges}=data
  const exits=nodes.map(()=>[])
  for(const [a,b] of edges){
    for(const [i,j] of [[a,b],[b,a]]){
      const step=offset(nodes[i],nodes[j])
      const bearing=bearings[i+'-'+j]??(j===i+1?nodes[i].forward:j===i-1?nodes[i].backward:null)
      if(Number.isFinite(bearing))step.az=norm(bearing)
      if(step.d<=40&&step.d>.25)exits[i].push({...step,id:j})
    }
  }
  function path(a,b){
    const costs=nodes.map(()=>Infinity),via=[],todo=new Set([a])
    costs[a]=0
    while(todo.size){
      const i=Array.from(todo).reduce((u,v)=>costs[u]<costs[v]?u:v)
      todo.delete(i)
      if(i===b){
        const steps=[]
        for(let j=b;j!==a;j=via[j])steps.unshift(j)
        return steps
      }
      for(const {id,d} of exits[i]){
        if(costs[id]<=costs[i]+d)continue
        costs[id]=costs[i]+d
        via[id]=i
        todo.add(id)
      }
    }
    return null
  }
  function towards(i,az){
    const steps=exits[i].map(e=>({...e,error:Math.abs(delta(e.az,az))}))
    return steps.sort((a,b)=>a.error-b.error).find(e=>e.error<77)
  }
  return {path,exits,towards}
}
// Inverse camera, y is up. Metadata is the pose of the panorama centre.
// Expose the basis to both the GPU and the software lens, column-major.
export function basis(node,yaw,pitch){
  const a=delta(yaw,node.heading)*rad,b=pitch*rad
  const c=Math.cos(a),s=Math.sin(a),u=Math.cos(b),v=Math.sin(b)
  const p=(node.pitch||0)*rad,r=(node.roll||0)*rad
  function rotate(x,y,z){
    const h=y*Math.cos(p)-z*Math.sin(p),d=z*Math.cos(p)+y*Math.sin(p)
    return [x*Math.cos(r)+h*Math.sin(r),h*Math.cos(r)-x*Math.sin(r),d]
  }
  return [...rotate(c,0,-s),...rotate(-s*v,u,-c*v),...rotate(s*u,v,c*u)]
}
export function project(az,alt,pose,w,h){
  const a=delta(az,pose.yaw)*rad,b=pose.pitch*rad,y=Math.tan(alt*rad)
  const z=Math.cos(a)*Math.cos(b)+y*Math.sin(b)
  const f=h/2/Math.tan(pose.fov*rad/2)
  return [w/2+f*Math.sin(a)/z,h/2-f*(y*Math.cos(b)-Math.cos(a)*Math.sin(b))/z,z]
}

// A step records its actual predecessor, including the path taken through a
// junction. Direct map changes and viewfinder jumps start a fresh breadcrumb.
export function trail(graph,start){
  const history=[],visited=new Set([start])
  let at=start
  function enter(i,reset=false){
    if(reset)history.length=0
    else if(i!==at){
      if(!graph.exits[at]?.some(x=>x.id===i))throw Error('Missing photographic link')
      if(i===history.at(-1))history.pop()
      else history.push(at)
    }
    at=i
    visited.add(i)
  }
  function options(yaw){
    const links=graph.exits[at]
    const before=history.at(-1)
    const back=links.find(e=>e.id===before)
    const ahead=links.filter(e=>e!==back).sort((a,b)=>Math.abs(delta(a.az,yaw))-Math.abs(delta(b.az,yaw)))
    return {back,ahead}
  }
  // Prefer little-seen branches for the next guided passage. End at a tip.
  function destination(){
    const options=[]
    for(const [target,links] of graph.exits.entries()){
      if(target===at)continue
      const route=graph.path(at,target)
      if(!route?.length)continue
      const fresh=route.filter(i=>!visited.has(i)).length
      options.push({target,fresh,count:route.length,tip:links.length===1})
    }
    return options.sort((a,b)=>b.fresh-a.fresh||b.tip-a.tip||b.count-a.count)[0]?.target
  }
  return {enter,options,destination,visited}
}

// Order the three local stories by total distance on the photograph graph.
// A segment may encounter another stop on the way. Do not visit it twice.
export function itinerary(graph,start,stops){
  if(stops.length>3)throw RangeError('Select up to three stories')
  function visit(from,pending){
    let best
    for(const to of pending){
      const leg=graph.path(from,to)
      if(!leg)continue
      const next=pending.filter(i=>i!==to&&!leg.includes(i))
      const remainder=visit(to,next)
      if(!remainder)continue
      let length=remainder.length
      for(const [i,id] of leg.entries())length+=graph.exits[i?leg[i-1]:from].find(e=>e.id===id).d
      if(!best||length<best.length)best={steps:leg.concat(remainder.steps),length}
    }
    return pending.length?best:{steps:[],length:0}
  }
  return visit(start,stops.filter(i=>i!==start))
}

// The actual bearing determines screen position. Off-camera arrows are edge
// tabs, never projected onto a photographed façade. Keep each tap target clear.
export function layout(exits,pose,w,h,obstacles=[]){
  const small=h<=520
  const yMax=h*(small?.53:w<671?.57:.62)
  const yMin=small?80:Math.min(115,h*.2)
  const gap=small?54:64
  const anchors=[]
  return exits.map(e=>{
    const angle=delta(e.az,pose.yaw)
    const [u,v,z]=project(e.az,-12,pose,w,h)
    const side=z<.1||u<64||u>w-64
    const x=side?(angle<0?35:w-35):u
    const y=side?h*.445:Math.max(h*.31,Math.min(yMax,v))
    // Preserve the projected column first. On very shallow screens three
    // rearward exits can otherwise stack on the same edge with no room left.
    const rows=[y,y-gap,y+gap,y-gap*2,y+gap*2,yMin,yMax,yMin+gap,yMax-gap]
    const open=(x,y)=>x>=34&&x<=w-34&&y>=yMin&&y<=yMax+4&&
      !anchors.some(a=>Math.abs(a.x-x)<69&&Math.abs(a.y-y)<53)&&
      !obstacles.some(o=>x>=o.left-35&&x<=o.right+35&&y>=o.top-29&&y<=o.bottom+29)
    let anchor
    for(const dx of [0,70,-70,140,-140,210,-210]){
      const cy=rows.find(v=>open(x+dx,v))
      if(cy!==undefined){anchor={x:x+dx,y:cy,side,angle};break}
    }
    anchor??={x,y,side,angle}
    anchors.push(anchor)
    return anchor
  })
}
