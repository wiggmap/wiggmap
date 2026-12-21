// Geographic observations are discrete. Never turn a large gap into a street.
export const rad=Math.PI/180
export const norm=a=>((a%360)+360)%360
export const delta=(to,from)=>norm(to-from+180)-180
export function offset(a,b){
  const x=delta(b.lon,a.lon)*111195*Math.cos((a.lat+b.lat)*rad/2)
  const y=(b.lat-a.lat)*111195
  return {x,y,d:Math.hypot(x,y),az:norm(Math.atan2(x,y)/rad)}
}
export function network(data){
  const {nodes,edges}=data
  const exits=nodes.map(()=>[])
  for(const [a,b] of edges){
    for(const [i,j] of [[a,b],[b,a]]){
      const step=offset(nodes[i],nodes[j])
      const bearing=j===i+1?nodes[i].forward:j===i-1?nodes[i].backward:null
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
