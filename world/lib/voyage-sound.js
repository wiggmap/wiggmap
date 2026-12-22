// Original score, generated locally. Its clock pauses with the projection.
const voices={
  kyoto:  {root:146.83,notes:[0,7,14,16,19,14,7,12,16,14],pulse:.75,wind:470},
  bangkok:{root:110,notes:[0,12,7,14,19,11,7,9,16,12],pulse:.49,wind:820},
  lisbon: {root:130.81,notes:[0,7,12,15,19,22,17,14,10,7],pulse:.62,wind:590}
}
export function score(id,at){
  const c=new AudioContext(), master=c.createGain(), now=c.currentTime
  const {root,notes,pulse,wind}=voices[id]
  const timeline=now-at
  master.connect(c.destination)
  master.gain.setValueAtTime(0,now)
  master.gain.linearRampToValueAtTime(.48,now+.22)
  function tone(hz,start,length,level,attack){
    const t=timeline+start
    if(t<now-.01)return
    const osc=c.createOscillator(), envelope=c.createGain()
    osc.frequency.value=hz
    osc.connect(envelope).connect(master)
    envelope.gain.setValueAtTime(0,t)
    envelope.gain.linearRampToValueAtTime(level,t+attack)
    envelope.gain.exponentialRampToValueAtTime(.0001,t+length)
    osc.start(t);osc.stop(t+length)
  }
  // A soft filtered rush during the descent. No recordings or voices.
  const air=c.createBufferSource(), filter=c.createBiquadFilter(), level=c.createGain()
  const noise=air.buffer=c.createBuffer(1,c.sampleRate*3,c.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  air.loop=true
  filter.type='lowpass';filter.frequency.value=wind*.6
  air.connect(filter).connect(level).connect(master)
  level.gain.value=.18
  if(at<6){
    filter.frequency.linearRampToValueAtTime(wind*2,timeline+6)
    filter.frequency.exponentialRampToValueAtTime(wind*.6,timeline+7.9)
    level.gain.linearRampToValueAtTime(.5,timeline+5.99)
    level.gain.linearRampToValueAtTime(.18,timeline+7.9)
  }
  air.start()
  for(let i=0;i<5;i++){
    const bass=root*[.5,.75,.667,.375,.5][i]
    tone(bass,i*5,7,.21,1)
    tone(bass*2.005,i*5,8,.08,1.3)
  }
  for(let i=0;i*pulse<25;i++){
    if(i%10===8||i%10===9)continue
    const t=i*pulse, hz=root*2**(notes[i%10]/12)
    tone(hz,t,3.8,.145,.045)
    tone(hz*2.002,t,1.7,.045,.009)
    if(i%4===0)tone(hz*3,t+.255,2.1,.02,.025)
  }
  c.resume().catch(()=>{})
  let closed=false
  return {
    active(on){if(!closed)c[on?'resume':'suspend']().catch(()=>{})},
    close(){
      if(closed)return
      closed=true
      master.gain.cancelScheduledValues(c.currentTime)
      master.gain.setTargetAtTime(0,c.currentTime,.045)
      setTimeout(()=>c.close().catch(()=>{}),250)
    }
  }
}
