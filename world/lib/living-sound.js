// Ambience built from filtered noise and short tones. No recording, no
// download, silent until the visitor asks for it.
const layers={
  room:[['low',220,.05]],birds:[['chirp',2600,.03]],water:[['low',520,.16],['band',1500,.03]],engine:[['hum',58,.05],['low',150,.12]],
  street:[['low',310,.09],['pass',95,.05]],crowd:[['band',620,.07],['band',980,.035]],wok:[['high',4200,.05],['band',620,.04]],rain:[['high',2400,.05],['low',640,.06]],sea:[['low',380,.2],['band',860,.045]],
  night:[['chirp',4100,.012],['low',210,.07]]
}
export function ambience(){
  let ctx,out,live=[],on=false,timers=[]
  function noise(){
    const b=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),d=b.getChannelData(0)
    for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
    const s=ctx.createBufferSource();s.buffer=b;s.loop=true;return s
  }
  function layer([type,freq,level]){
    const g=ctx.createGain();g.gain.value=0;g.connect(out)
    g.gain.linearRampToValueAtTime(level,ctx.currentTime+1.4)
    if(type==='hum'){const o=ctx.createOscillator();o.type='triangle';o.frequency.value=freq;o.connect(g);o.start();live.push([o,g]);return}
    if(type==='chirp'||type==='pass'){
      const ring=()=>{
        if(!on)return
        const now=ctx.currentTime,o=ctx.createOscillator(),e=ctx.createGain()
        const long=type==='pass'?3.4:.09
        o.type=type==='pass'?'sawtooth':'sine'
        o.frequency.setValueAtTime(freq*(.9+Math.random()*.3),now);o.frequency.exponentialRampToValueAtTime(freq*(type==='pass'?.72:1.35),now+long)
        e.gain.setValueAtTime(0,now);e.gain.linearRampToValueAtTime(1,now+long*.4);e.gain.linearRampToValueAtTime(0,now+long)
        o.connect(e);e.connect(g);o.start(now);o.stop(now+long)
        timers.push(setTimeout(ring,type==='pass'?5200+Math.random()*7000:260+Math.random()*2600))
      }
      ring();live.push([null,g]);return
    }
    const s=noise(),f=ctx.createBiquadFilter(),l=ctx.createOscillator(),a=ctx.createGain()
    f.type={low:'lowpass',band:'bandpass',high:'highpass'}[type];f.frequency.value=freq;f.Q.value=type==='band'?.9:.3
    l.frequency.value=.09+Math.random()*.14;a.gain.value=level*.4;l.connect(a);a.connect(g.gain);l.start()
    s.connect(f);f.connect(g);s.start();live.push([s,g],[l,null])
  }
  function stop(){
    timers.forEach(clearTimeout);timers=[]
    for(const [s,g] of live){g?.gain.cancelScheduledValues(ctx.currentTime);g?.gain.linearRampToValueAtTime(0,ctx.currentTime+.6);s?.stop(ctx.currentTime+.7)}
    live=[]
  }
  return {
    toggle(){
      on=!on
      if(on){ctx??=new (window.AudioContext||window.webkitAudioContext)();out??=(()=>{const g=ctx.createGain();g.gain.value=.8;g.connect(ctx.destination);return g})();ctx.resume()}
      else if(ctx)stop()
      return on
    },
    play(names=[]){if(!on||!ctx)return;stop();for(const n of names)layers[n]?.forEach(layer)},
    close(){on=false;if(ctx){stop();ctx.close()}}
  }
}
