// Local ground coordinates of the illustrated set. No route, gaze or pause
// here represents an observation of a person in the real city.
const {abs,min,max,sin,cos,atan2,PI}=Math
const clip=x=>min(1,max(0,x))
const smooth=x=>clip(x)**2*(3-2*clip(x))

// The longitudinal coordinate integrates a gradual stop and restart. During
// the brief rest both feet touch the ground. Arm and gaze clocks keep going.
function track(actor,lo,hi){
  const {pace,dir,stop,size,at,pause}=actor
  const length=hi-lo,duration=length/pace+pause+1
  const initial=(dir>0?at-lo:hi-at)/pace+(dir*(at-stop)>0?1+pause:0)
  return seconds=>{
    // A very small cadence change avoids marching in lockstep. Joint phase
    // uses the same integral so that a supporting foot stays on its stone.
    const clock=initial+seconds+.064*(sin(1.13*seconds+actor.face)-sin(actor.face))
    const lap=Math.floor(clock/duration)
    const sign=lap%2?-dir:dir
    const rest=sign>0?stop-lo:hi-stop
    const t=clock-lap*duration
    const u=t-rest/pace+.5
    let walked=t
    if(u>0&&u<1)walked-=u*u/2
    else if(u>=1&&u<=1+pause)walked=rest/pace
    else if(u>1+pause&&u<2+pause)walked=rest/pace+(u-1-pause)**2/2
    else if(u>=2+pause)walked-=1+pause
    const travel=walked*pace,s=sign>0?lo+travel:hi-travel
    // The full-cycle offset also keeps the skirt rig's signed modulo
    // positive along the approach to a stop on a long street.
    const stroll=actor.kind==='stroll'
    const d=(travel-rest)/size+(stroll?1.12*(Math.ceil(length/(1.12*size))+.598):
      1.28*(actor.kind==='coat'?-.192:-.021))
    const x=actor.x+.095*sin(.53*s+actor.face)+.038*sin(.84*s)
    const slope=.05035*cos(.53*s+actor.face)+.03192*cos(.84*s)
    const speed=pace*(1+.07232*cos(1.13*seconds+actor.face))*
      (1-clip(u)+clip(u-1-pause))
    return {s,x,d,sign,lap,slope,travel,speed,opacity:smooth(min(travel,length-travel)/1.46)}
  }
}

// A passing curve is anchored to the point where paths meet. Look direction
// never enters this calculation. A lateral visitor movement changes the
// clearance, but cannot reverse the chosen passing side mid-encounter.
function bypass(actor,other,key,state,clear,reach,prefer){
  const side=Math.sign(actor.x)
  const gap=abs(actor.s-other.s)
  if(gap>=reach||abs(actor.x-other.x)>1.12){state.delete(key);return}
  let choice=state.get(key)
  if(!choice){
    choice=prefer||((side*other.x<.88?1:-1)*side)
    state.set(key,choice)
  }
  const u=clip((reach-gap)/(reach-.55))
  const diff=choice*(other.x-actor.x)+clear
  if(diff<=0)return
  const dx=choice*diff*smooth(u)
  const approach=Math.sign((other.s-actor.s)*actor.sign)
  actor.x+=dx
  actor.slope=actor.slope*(1-smooth(u))+
    actor.sign*approach*choice*diff*6*u*(1-u)/(reach-.55)
}

// Resolve the nearest allowable lateral position on the pavement, including
// the uncommon case where a visitor crosses between two oncoming walkers.
function reserve(actor,others,mark,dt,size){
  const continuous=dt>0&&dt<.5&&mark.lap===actor.lap
  const xCap=continuous?dt*2.7:Infinity
  const sCap=continuous?dt*1.72:Infinity
  const lo=max(-1.62,mark.x-xCap),hi=min(1.62,mark.x+xCap)
  const target=actor.s
  actor.s=max(mark.s-sCap,min(mark.s+sCap,actor.s))
  actor.d+=(actor.s-target)*actor.sign/size
  const spans=[]
  for(const other of others){
    const gap=abs(actor.s-other.s)
    if(gap>=.595)continue
    const width=Math.sqrt(.595**2-gap**2)
    spans.push([other.x-width,other.x+width])
  }
  if(!spans.length)return
  const free=x=>x>=lo&&x<=hi&&spans.every(([a,b])=>x<=a||x>=b)
  if(free(actor.x))return
  const candidates=spans.flat().filter(free)
  if(candidates.length){
    actor.x=candidates.reduce((a,b)=>abs(a-actor.x)<=abs(b-actor.x)?a:b)
    return
  }
  // If a side-stepping observer leaves no opening against a shopfront,
  // yield along the street. Never jump to the opposite side of the eye.
  let best=Infinity,chosen=actor.x,station=actor.s
  for(const x of [lo,hi,actor.x,mark.x]){
    const blocked=[]
    for(const other of others){
      const gap=abs(x-other.x)
      if(gap>=.595)continue
      const width=Math.sqrt(.595**2-gap**2)
      blocked.push([other.s-width,other.s+width])
    }
    for(const s of blocked.flat()){
      if(blocked.some(([a,b])=>s>a&&s<b))continue
      const cost=abs(s-mark.s)+abs(x-mark.x)+.18*abs(s-target)
      if(cost<best){best=cost;chosen=x;station=s}
    }
  }
  actor.x=chosen
  actor.d+=(station-actor.s)*actor.sign/size
  actor.s=station
}

// Renderer and collision controller share the same mutable marks. Obstacles
// continue moving behind the eye, even when no corresponding layer is drawn.
export function pavement(people,range){
  const paths=people.map(fit=>track(fit,range[0]-2.75,range[1]+2.75))
  const crowd=people.map(fit=>({kind:fit.kind,x:fit.x,s:fit.at,heading:fit.dir<0?PI:0}))
  const claims=people.map(()=>new Map())
  let previous=-Infinity
  function move(pose,seconds){
    const dt=seconds-previous
    if(dt<=0||dt>1)for(const m of claims)m.clear()
    previous=seconds
    const fixed=[pose]
    for(const [i,mark] of crowd.entries()){
      const actor=paths[i](seconds)
      if(mark.lap!==actor.lap)claims[i].clear()
      const side=Math.sign(people[i].x)
      const peerInside=pose.x*side>.21
      // Leave space for the outer shoulder when another pedestrian can
      // overtake. Otherwise the reserve solver would have to swap sides
      // if the two met at the widest point of the lane.
      if(abs(actor.x)>1&&people.some((p,j)=>j>i&&Math.sign(p.x)===side)){
        actor.x=side
        actor.slope=0
      }
      let pair=false
      for(let j=0;j<i;j++){
        const peer=crowd[j]
        if(Math.sign(people[j].x)!==side)continue
        pair=true
        bypass(actor,peer,j,claims[i],.7,4.35,side*(peerInside?-1:1))
      }
      // When the visitor occupies this side of the street, reserve the
      // other shoulder of the visitor for the overtaking pedestrian.
      bypass(actor,pose,-1,claims[i],.74,3.04,pair?side*(peerInside?-1:1):0)
      actor.x=max(-1.61,min(1.61,actor.x))
      // Do not chase a visitor who changes lanes after we have started
      // yielding. Only the hard clearance pass can exceed this lateral rate.
      if(dt>0&&dt<.5&&mark.lap===actor.lap){
        const cap=dt*1.35
        actor.x=max(mark.x-cap,min(mark.x+cap,actor.x))
      }
      reserve(actor,fixed,mark,dt,people[i].size)
      const aim=atan2(actor.sign*actor.slope,actor.sign)
      const angle=aim-mark.heading
      actor.heading=dt>0&&dt<.5?
        mark.heading+atan2(sin(angle),cos(angle))*(1-Math.exp(-11*dt)):aim
      Object.assign(mark,actor)
      fixed.push(mark)
    }
    return crowd
  }
  return {crowd,move}
}
