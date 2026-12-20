// Original Foley for the Kyoto set. No recordings, external services or autoplay.
// Positions use metres. A heading of zero looks down -Z, pi/2 looks along +X.
const between=(lo,hi)=>lo+(hi-lo)*Math.random()
const indoor=area=>area==='tea'||area==='shop'
const fade=(param,value,time,speed=.18)=>param.setTargetAtTime(value,time,speed)

function build(ctx,listener){
  const bus=ctx.createGain()
  bus.gain.value=0
  bus.connect(ctx.destination)
  const noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*2.7),ctx.sampleRate)
  const samples=noise.getChannelData(0)
  for(let k=0;k<samples.length;k++)samples[k]=Math.random()*2-1

  function panner(output,pan){
    if(!ctx.createStereoPanner)return output
    const node=ctx.createStereoPanner()
    node.pan.value=pan
    node.connect(output)
    return node
  }
  function emitter(){
    const pan=panner(bus,0),level=ctx.createGain()
    level.gain.value=0
    level.connect(pan)
    return {
      input:level,
      mix(time,volume,balance){
        fade(level.gain,volume,time)
        if(pan.pan)fade(pan.pan,balance,time,.07)
      }
    }
  }
  const water=emitter(),leaves=emitter(),road=emitter(),inside=emitter()
  const air=emitter()
  // Rotate a fixed source into listener space. Nearby sounds broaden rather
  // than jumping across the stereo field when the listener passes through.
  function spatial(time){
    const {x,z,heading,area}=listener
    const dx=Math.cos(heading),dz=Math.sin(heading)
    const pan=(a,b)=>(dx*a+dz*b)/Math.hypot(a,b,3)
    const distance=(a,b,r)=>1/(1+(a*a+b*b)/(r*r))
    const room=indoor(area),outside=room?.2:1
    const canal=area==='water'?1:distance(24-x,0,6)
    const garden=area==='garden'?1:distance(-20-x,-z,9)
    // The tiny courtyard cascade is behind the tea counter, west of the
    // listener. Muffle it at the curtain. The canal stays on the east side.
    const cascade=area==='tea'?distance(-10-x,12-z,3)*.65:0
    water.mix(time,canal*outside+cascade,.76*(cascade?pan(-10-x,12-z):pan(24-x,0)))
    leaves.mix(time,(.18+garden*.82)*outside,.55*pan(-20-x,-z))
    road.mix(time,(area==='street'?1:.3)*outside,.48*pan(-x,-z))
    inside.mix(time,room?1:0,area==='tea'?.55*pan(-7.9-x,10-z):.55*pan(7.9-x,-14-z))
    air.mix(time,room?.25:1,0)
  }

  function filtered(freq,q){
    const node=ctx.createBiquadFilter()
    node.type='bandpass'
    node.frequency.value=freq
    node.Q.value=q
    return node
  }
  function hiss(){
    const source=ctx.createBufferSource()
    source.buffer=noise
    source.playbackRate.value=between(.77,1.14)
    return source
  }
  // Diffuse beds, each starting at a different phase and playback speed.
  // Irregular, overlapping envelopes keep the loop from sounding periodic.
  function bed(output,pan,freq,q,level,pace){
    const source=hiss(),filter=filtered(freq,q),gain=ctx.createGain()
    gain.gain.value=level
    source.loop=true
    source.connect(filter).connect(gain).connect(panner(output,pan))
    source.start(0,between(0,noise.duration))
    let next=0
    return time=>{
      if(time<next)return
      const wait=pace*between(.7,1.3)
      fade(filter.frequency,freq*between(.72,1.25),time,wait*.45)
      fade(gain.gain,level*between(.5,1.45),time,wait*.36)
      next=time+wait
    }
  }
  const beds=[
    bed(air.input,-.52,180,.82,.16,2.4),
    bed(air.input,.52,280,.9,.13,1.7),
    bed(road.input,0,570,.85,.063,2.9),
    bed(leaves.input,.2,2450,1.1,.049,.52),
    bed(water.input,0,830,.78,.115,.39),
    bed(inside.input,0,360,1.15,.082,3.8)
  ]

  // A single short-lived noise burst or damped resonant mode. Frequencies
  // drift during impact. Only the noise buffer is shared between voices.
  function pulse(output,pan,time,volume,attack,length,hz,endHz,q=0){
    const source=q?hiss():ctx.createOscillator()
    const tone=q?filtered(hz,q):source
    if(q)source.connect(tone)
    tone.frequency.setValueAtTime(hz,time)
    tone.frequency.exponentialRampToValueAtTime(endHz,time+length)
    const amp=ctx.createGain()
    amp.gain.setValueAtTime(0,time)
    amp.gain.linearRampToValueAtTime(volume,time+attack)
    amp.gain.exponentialRampToValueAtTime(.00001,time+length)
    tone.connect(amp).connect(panner(output,pan))
    if(q)source.start(time,between(0,1))
    else source.start(time)
    source.stop(time+length+.003)
    source.onended=()=>source.disconnect()
  }
  function clink(time,bell=false){
    // Inharmonic partials for ceramic, a longer double strike at the door.
    const place=between(-.45,.45),base=bell?1570:between(1050,1490)
    const strike=(at,level)=>{
      for(const [ratio,amp,duration] of [[1,1,.62],[1.58,.42,.41],[2.67,.29,.26],[3.88,.11,.21]]){
        const f=ratio*base
        pulse(inside.input,place,at,level*amp,.002,duration*(bell?1.7:.6),f,f*.998)
      }
      pulse(inside.input,place,at,.093,.003,.085,2750,1200,1.25)
    }
    strike(time,bell?.063:.028)
    if(bell||Math.random()<.54)strike(time+between(.065,.158),bell?.02:.011)
  }
  function ripple(time){
    const pan=between(-.42,.42)
    pulse(water.input,pan,time,.15,.058,.6,600,1830,1)
    // Bubbles rise in pitch as they collapse. Several small ones trail a lap.
    for(let n=0;n<6;n++){
      const hz=between(320,1350)+n*113
      pulse(water.input,pan,time+between(.01,.32),between(.007,.023),.003,between(.035,.112),hz,hz*between(1.09,1.49))
    }
  }
  function rustle(time){
    const pan=between(-.74,.74)
    for(let n=0;n<7;n++)pulse(leaves.input,pan,time+between(0,.39),between(.024,.068),
      between(.012,.061),between(.13,.41),between(1630,4300),between(1850,6400),1.25)
  }
  function passing(time){
    // Two distant tyre washes at different angles, without a motor drone.
    const side=Math.random()<.5?1:-1
    pulse(road.input,side*.63,time,.14,.68,1.46,410,290,.84)
    pulse(road.input,-side*.63,time+.26,.068,.62,1.38,1390,780,.97)
  }
  let side=1
  function foot(time,area){
    const room=indoor(area),stone=area==='garden'
    side=-side
    const pan=side*between(.11,.23)
    // Heel and toe land separately. Loose grit trails an outdoor step.
    pulse(bus,pan,time,between(.44,.67),.008,.19,room?196:143,84,1.12)
    pulse(bus,pan,time+between(.04,.085),between(.135,.21),.012,.13,room?408:780,260,.92)
    if(!room)pulse(bus,pan,time+between(.022,.058),stone?.138:.077,.024,.18,2200,940,1.24)
  }

  let progress=0,stride=.46,lastFoot=-1,lastBell=-2,lastMix=0
  function move(previous){
    const {area,moving,x,z}=listener,time=ctx.currentTime
    const changed=area!==previous.area
    if(changed||time-lastMix>=.08){spatial(time);lastMix=time}
    if(changed&&indoor(area)&&time-lastBell>1.3){clink(time+.07,true);lastBell=time}
    const distance=Math.hypot(x-previous.x,z-previous.z)
    // Never replay a backlog of footsteps after a teleport or a paused tab.
    if(!moving||distance>2){progress=0;return}
    progress+=distance
    if(progress>=stride&&time-lastFoot>.245){
      foot(time,area)
      lastFoot=time
      stride=between(.61,.78)
      progress=0
    }
  }
  let lap=0,wind=0,traffic=ctx.currentTime+3,ceramic=ctx.currentTime+2
  function tick(){
    if(ctx.state!=='running')return
    const time=ctx.currentTime
    for(const gust of beds)gust(time)
    if(time>=lap){
      if(listener.area==='water'||Math.abs(listener.x-24)<11)ripple(time+.016)
      lap=time+between(.27,.85)
    }
    if(time>=wind){rustle(time+.012);wind=time+between(1.1,3.7)}
    if(time>=traffic){passing(time+.01);traffic=time+between(6,15)}
    if(time>=ceramic){
      if(indoor(listener.area))clink(time+.012)
      ceramic=time+between(3.5,9)
    }
  }
  spatial(ctx.currentTime)
  fade(bus.gain,.78,ctx.currentTime,.12)
  tick()
  const timer=setInterval(tick,140)
  return {
    move,
    end(){
      clearInterval(timer)
      fade(bus.gain,0,ctx.currentTime,.012)
    }
  }
}

export function kyotoSound(){
  const listener={x:0,z:0,heading:0,area:'street',moving:false}
  let ctx,graph,pending,disposed=false
  const visibility=()=>{
    if(!ctx||!graph)return
    const active=ctx
    if(document.hidden)active.suspend().catch(()=>{})
    else active.resume().catch(()=>{if(active===ctx)stop()})
  }
  function stop(){
    document.removeEventListener('visibilitychange',visibility)
    const old=ctx
    ctx=null
    pending=null
    if(!old)return
    const close=()=>old.close().catch(()=>{})
    if(graph){
      graph.end()
      graph=null
      setTimeout(close,75)
    }else close()
  }
  async function start(){
    if(disposed||!window.AudioContext||document.hidden)return false
    if(pending)return pending
    if(graph)return true
    try{ctx=new AudioContext()}catch{return false}
    const active=ctx
    const task=(async()=>{
      let timer
      try{
        await Promise.race([active.resume(),new Promise(resolve=>{timer=setTimeout(resolve,1400)})])
        if(ctx!==active)return false
        if(document.hidden||active.state!=='running'){stop();return false}
        graph=build(active,listener)
        document.addEventListener('visibilitychange',visibility)
        return true
      }catch{
        if(ctx===active)stop()
        return false
      }finally{
        clearTimeout(timer)
      }
    })()
    pending=task
    const result=await task
    if(pending===task)pending=null
    return result
  }
  function update({x,z,heading,area,moving}){
    const previous={x:listener.x,z:listener.z,area:listener.area}
    if(Number.isFinite(x))listener.x=x
    if(Number.isFinite(z))listener.z=z
    if(Number.isFinite(heading))listener.heading=heading
    if(area)listener.area=area
    listener.moving=!!moving
    if(graph&&ctx.state==='running')graph.move(previous)
  }
  function dispose(){disposed=true;stop()}
  return {start,update,stop,dispose}
}
