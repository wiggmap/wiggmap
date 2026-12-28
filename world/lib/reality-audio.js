// Optional sound design, not location recordings or a live feed. No microphones,
// voices, pitched oscillators or network. Directions are artistic approximations.
const rad=Math.PI/180
const random=(a,b)=>a+Math.random()*(b-a)
const near=(index,center,width)=>1/(1+((index-center)/width)**2)

// [direction of traffic, traffic level, breeze level, time between passes, river]
// These mixes describe these particular walks, not a city-wide sound signature.
const mixes={
  paris:i=>[115,.24+.35*near(i,10,3),.92,16,0],
  lyon:i=>[85,.44,.78,15,0],
  'lisbon-centre':i=>[110,.16,1.1,18,.5],
  'kyoto-park':i=>[90,.81,.82,8.5,0],
  'bangkok-centre':i=>[105,1.05,.71,6,0],
  'new-york-south':i=>[135,.16,.75,24,0],
  kyoto:i=>{
    const crossing=near(i,9,1.8)
    return [crossing>.45?90:180,.47+.51*crossing,.92,14-7*crossing,0]
  },
  bangkok:i=>[i<3?68:94,1.08,.72,5.4,0],
  lisbon:i=>{
    const bank=Math.min(i/17,1)
    return [104,.26,1+.3*bank,21,.45+.55*bank]
  },
  'new-york':i=>[28,.88+.17*near(i,16,4),.9,6.6,0]
}

function scene(ctx,listener,mix){
  const bus=ctx.createGain()
  bus.gain.value=0
  bus.connect(ctx.destination)
  const noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=random(-1,1)
  // A stationary listener should not enqueue hundreds of redundant events.
  const targets=new WeakMap()
  function fade(param,value,time=.14){
    if(targets.get(param)===value)return
    targets.set(param,value)
    param.setTargetAtTime(value,ctx.currentTime,time)
  }

  // Each layer has a different playback speed and phase. A broad band of
  // filtered air keeps the repeating noise buffer from sounding periodic.
  function layer(low,high){
    const src=ctx.createBufferSource(),amp=ctx.createGain()
    src.buffer=noise
    src.loop=true
    src.playbackRate.value=random(.81,1.09)
    function filter(type,frequency){
      const f=ctx.createBiquadFilter()
      f.type=type
      f.Q.value=-4
      f.frequency.value=frequency
      return f
    }
    const cut=filter('lowpass',high)
    amp.gain.value=0
    src.connect(filter('highpass',low)).connect(cut).connect(amp)
    const pan=ctx.createStereoPanner?.()
    if(pan)amp.connect(pan).connect(bus)
    else amp.connect(bus)
    src.start(0,random(0,noise.duration))
    return (gain,azimuth,brightness=1,width=.68)=>{
      const angle=(azimuth-listener.yaw)*rad
      const direct=.87+.13*Math.cos(angle)
      if(pan)fade(pan.pan,width*Math.sin(angle),.065)
      fade(cut.frequency,high*brightness*direct)
      fade(amp.gain,gain*direct)
    }
  }

  const breeze=layer(72,310),gust=layer(260,1320),road=layer(55,495)
  const tread=layer(96,580),spray=layer(530,2480)
  const water=mix(0)[4]>0?layer(310,1730):null
  let nextGust=0,wind=1,nextPass=ctx.currentTime+random(.65,1.8),pass
  let lap=0,wash=0
  function tick(){
    if(ctx.state!=='running'||document.hidden)return
    const t=ctx.currentTime
    const [axis,density,air,spacing,river]=mix(listener.index)
    if(t>=nextGust){
      wind=random(.57,1.3)
      nextGust=t+random(.95,4.2)
    }
    breeze(air*.235,254,.78+.22*wind,.41)
    gust(air*.047*wind,291,wind,.54)
    road(density*.285,water?13:axis,.8+.17*wind,.58)

    // One pass at a time. Lateral distance keeps the source on the road
    // through closest approach. Hold the axis until the pass has ended.
    if(t>=nextPass){
      const speed=random(.43,.88)
      pass={axis:axis+(Math.random()<.5?0:180),side:Math.random()<.5?-1:1,
        peak:t+speed*3.5,speed,level:random(.68,1.1)}
      nextPass=t+Math.max(speed*7.5,spacing*random(.68,1.48))
    }
    if(pass){
      const d=Math.min(3.5,(t-pass.peak)/pass.speed)
      const gain=Math.max(0,1/Math.hypot(d,1)-.275)*pass.level*density
      const bearing=pass.axis+Math.atan2(pass.side,d)/rad
      tread(.32*gain,bearing,1-.08*d)
      spray(.121*gain,bearing,.6+gain)
      if(d>=3.5)pass=null
    }
    if(water){
      if(t>=lap){
        wash=random(.024,.084)
        lap=t+random(.42,1.95)
      }
      water(wash*river,187,.68+wash*6)
    }
  }
  tick()
  fade(bus.gain,.92,.19)
  const timer=setInterval(tick,72)
  return ()=>{
    clearInterval(timer)
    fade(bus.gain,0,.013)
  }
}

// Call start only from a user gesture, and stop on changing city or leaving
// Reality. aim accepts true clockwise degrees from north and a zero-based node.
export function atmosphere(city){
  const id=city?.id||city
  const mix=Object.prototype.hasOwnProperty.call(mixes,id)?mixes[id]:()=>[0,.48,.9,12,0]
  const listener={yaw:0,index:0}
  let ctx,detach,pending
  function aim(yaw,index){
    if(Number.isFinite(yaw))listener.yaw=yaw%360
    if(Number.isSafeInteger(index)&&index>=0)listener.index=index
  }
  function visibility(){
    const active=ctx
    if(!active)return
    const action=document.hidden?active.suspend():active.resume()
    action.catch(()=>{if(ctx===active)stop()})
  }
  function stop(){
    document.removeEventListener('visibilitychange',visibility)
    window.removeEventListener('pagehide',stop)
    const old=ctx
    ctx=pending=null
    if(!old)return
    const close=()=>old.close().catch(()=>{})
    if(detach){
      detach()
      detach=null
      setTimeout(close,90)
    }else close()
  }
  async function start(){
    if(document.hidden)return false
    if(pending)return pending
    if(ctx?.state==='running')return true
    if(ctx)stop()
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio)return false
    try{ctx=new Audio()}catch{return false}
    const active=ctx
    const task=(async()=>{
      let timer
      try{
        await Promise.race([active.resume(),new Promise(resolve=>{timer=setTimeout(resolve,1500)})])
        if(ctx!==active)return false
        if(document.hidden||active.state!=='running'){stop();return false}
        detach=scene(active,listener,mix)
        document.addEventListener('visibilitychange',visibility)
        window.addEventListener('pagehide',stop)
        return true
      }catch{
        if(ctx===active)stop()
        return false
      }finally{clearTimeout(timer)}
    })()
    pending=task
    const result=await task
    if(pending===task)pending=null
    return result
  }
  return {start,stop,aim}
}
