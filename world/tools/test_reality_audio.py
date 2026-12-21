"""Measure Reality's Web Audio output in Chromium. Serve the repo on localhost:3000."""
from shutil import which
from playwright.sync_api import sync_playwright

# Use the actual audio graph, with silent analyser taps on its final stereo bus.
CHECK = r"""
async () => {
    const {atmosphere}=await import('/world/lib/reality-audio.js')
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
    const insist=(condition,msg)=>{if(!condition)throw Error(msg)}
    const Native=window.AudioContext, contexts=[]
    window.AudioContext=class extends Native {
      constructor(){
        super()
        contexts.push(this)
        this.pans=[]
      }
      createStereoPanner(){
        const p=super.createStereoPanner()
        this.pans.push(p)
        return p
      }
    }
    const connect=GainNode.prototype.connect
    GainNode.prototype.connect=function(node,...args){
      const ctx=this.context
      if(node===ctx.destination){
        const splitter=ctx.createChannelSplitter(2)
        connect.call(this,splitter)
        ctx.taps=[0,1].map(i=>{
          const tap=ctx.createAnalyser()
          tap.fftSize=4096
          splitter.connect(tap,i)
          return tap
        })
      }
      return connect.call(this,node,...args)
    }
    const results={}
    for(const city of Object.keys((await import('/world/lib/reality-index.js')).tracks)){
      const n=contexts.length, sound=atmosphere(city)
      sound.aim(0,0)
      insist(contexts.length===n,'implicit start')
      const starts=await Promise.all([sound.start(),sound.start()])
      insist(starts.every(Boolean)&&contexts.length===n+1,'start')
      const ctx=contexts[n], data=new Float32Array(4096)
      const peak=[0,0],power=[0,0],path=[],samples=40
      await wait(550)
      const left=ctx.pans[0].pan.value
      for(let j=0;j<samples;j++){
        if(j===6)sound.aim(180,9)
        await wait(125)
        path.push(ctx.pans[3].pan.value)
        for(let i=0;i<2;i++){
          ctx.taps[i].getFloatTimeDomainData(data)
          for(const s of data){
            peak[i]=Math.max(peak[i],Math.abs(s))
            power[i]+=s*s/(4096*samples)
          }
        }
      }
      const rms=power.map(Math.sqrt)
      insist(rms.every(x=>x>.001&&x<.09)&&peak.every(x=>x<.65),'levels')
      insist(left<-.2&&ctx.pans[0].pan.value>.2,'direction')
      insist(Math.max(...path)-Math.min(...path)>.19,'pass motion')
      results[city]={rms,peak}
      sound.stop()
      sound.stop()
      await wait(200)
      insist(ctx.state==='closed','stop')
    }
    const again=atmosphere('kyoto')
    const pending=again.start()
    again.stop()
    insist(!(await pending),'late activation')
    // Model an implementation without stereo panners, then a backgrounded tab.
    window.AudioContext.prototype.createStereoPanner=undefined
    insist(await again.start(),'restart with mono fallback')
    const active=contexts[contexts.length-1]
    async function visibility(hidden,state){
      Object.defineProperty(document,'hidden',{value:hidden,configurable:true})
      document.dispatchEvent(new Event('visibilitychange'))
      await wait(200)
      insist(active.state===state,'visibility: '+active.state)
    }
    await visibility(true,'suspended')
    await visibility(false,'running')
    window.dispatchEvent(new PageTransitionEvent('pagehide'))
    await wait(200)
    insist(contexts.every(c=>c.state==='closed'),'pagehide')
    window.AudioContext=window.webkitAudioContext=undefined
    insist(!(await again.start()),'unsupported browser')
    return results
}
"""

if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        try:
            page = browser.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto('http://localhost:3000/world/lib/reality-audio.js')
            results = page.evaluate(CHECK)
            for city, values in results.items():
                print(city, {name: [round(v, 4) for v in levels] for name, levels in values.items()})
            assert not errors, errors
        finally:
            browser.close()
