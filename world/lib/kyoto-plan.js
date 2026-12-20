// Local artistic coordinates in metres, not GPS. Headings are clockwise from -Z.
// A path supplies the stops of both the continuous and the spherical edition.
export const points=[],byId=Object.create(null),edges=[]
function path(row){
  let a
  for(const [id,x,z,area='street',topic] of row){
    const b=byId[id]??{id,x,z,area,topic,links:[]}
    if(!byId[id]){points.push(b);byId[id]=b}
    if(a){a.links.push(b);b.links.push(a);edges.push([a,b])}
    a=b
  }
}
path([['start',0,20,'street','lane'],['lantern',0,16],['curtain',0,12,'street','tea'],['lattice',0,8],
 ['paper',0,4],['cross',0,0,'street','transit'],['knot',0,-4],['cotton',0,-8],
 ['kiln',0,-12,'street','craft'],['bell',0,-16],['tower',0,-20,'street','tower']])
path([['curtain'],['door',-3.8,12,'tea'],['tea',-7.9,12,'tea','tea']])
path([['kiln'],['sill',3.8,-12,'shop'],['shop',7.9,-12,'shop','craft']])
for(const [id,z,w,e] of [['tower',-20,'cedar','bridge'],['cross',0,'garden','water'],['start',20,'gate','bank']]){
  path([[w,-20,z,z?'street':'garden',z?'lane':'garden'],[w+'1',-15,z,z?'street':'garden'],
   [w+'2',-10,z,'street',z===0?'garden':null],[w+'3',-5,z],
   [id],[e+'3',5,z],[e+'2',10,z,'street',z===0?'shop':null],[e+'1',15,z],[e,20,z,'water',z===20?'night':'water']])
}
for(const [x,a,b,c] of [[-20,'cedar','garden','gate'],[20,'bridge','water','bank']]){
  const area=x<0?'garden':'water'
  path([[a],[a+'4',x,-15,x<0?'street':area],[a+'5',x,-10,area],[a+'6',x,-5,area],
    [b],[c+'6',x,5,area],[c+'5',x,10,area],[c+'4',x,15,x<0?'street':area],[c]])
}
export const bearing=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
export const norm=x=>Math.atan2(Math.sin(x),Math.cos(x))
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const nearest=p=>points.reduce((best,n)=>distance(n,p)<distance(p,best)?n:best)
export function towards(point,angle){
  let result,delta=1.38
  for(const n of point.links){
    const d=Math.abs(norm(bearing(point,n)-angle))
    if(d<delta){result=n;delta=d}
  }
  return result
}
export function route(from,to,preferred){
  const costs=new Map([[from,0]]),via=new Map(),rest=new Set(points)
  const detours=new Map([[from,0]])
  while(rest.size){
    const a=Array.from(rest).reduce((u,v)=>(costs.get(u)??Infinity)<(costs.get(v)??Infinity)?u:v)
    if(a===to)break
    rest.delete(a)
    for(const b of a.links){
      const cost=costs.get(a)+distance(a,b)
      const count=detours.get(a)+(preferred&&!preferred(b.id)?1:0)
      const previous=costs.get(b)??Infinity
      // Same walking distance along two sides of a block: keep the detailed street.
      if(cost<previous-1e-8||Math.abs(cost-previous)<1e-8&&count<detours.get(b)){
        costs.set(b,cost);via.set(b,a);detours.set(b,count)
      }
    }
  }
  const itinerary=[]
  for(let n=to;n&&n!==from;n=via.get(n))itinerary.unshift(n)
  return itinerary
}
// Union of the walkable strips. Keep enough clearance for the camera near plane.
export function allowed(x,z){
  const ax=Math.abs(x),az=Math.abs(z)
  return (ax<=2.02&&az<=21.5)||
    ((az<=1.27||Math.abs(az-20)<=1.58)&&ax<=21.05)||
    (Math.abs(ax-20)<=1.05&&az<=21.25)||
    (Math.abs(z-12)<=.82&&x>=-8.28&&x<0)||
    (Math.abs(z+12)<=.82&&x<=8.28&&x>0)
}
export const itinerary=['curtain','tea','cross','garden','cedar','tower','kiln','shop','cross','water','bank','start']
export const stops=['start','tea','garden','tower','shop','water','bank']
