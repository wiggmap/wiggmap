"""Render a street crossing into memory with real Web Audio nodes, no speakers.

Run on the local pilot (WIGG_PORT=3000 by default), optionally with --webkit.
"""
import os
import sys
from shutil import which

from playwright.sync_api import sync_playwright


def main():
    with sync_playwright() as pw:
        browser = (pw.webkit.launch() if '--webkit' in sys.argv
                   else pw.chromium.launch(executable_path=which('chromium')))
        page = browser.new_page()
        port = os.getenv('WIGG_PORT', '3000')
        page.goto(f'http://127.0.0.1:{port}/world/lib/cinema-traffic.js')
        results = page.evaluate("""async()=>{
          const {soundstage}=await import('./cinema-traffic.js')
          const results=[],rate=44100
          let seed=417
          Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
          for(const [city,kind] of [['lisbon','tram'],['new-york','taxi'],['bangkok','boat']]){
            let audio,time=0,state='running'
            // Replace the real-time clock and lifecycle so we can schedule the
            // complete crossing before rendering the six seconds in one pass.
            window.AudioContext=function(){
              audio=new OfflineAudioContext(2,rate*6,rate)
              return new Proxy(audio,{get(obj,key){
                if(key==='currentTime')return time
                if(key==='state')return state
                if(key==='resume')return async()=>state='running'
                if(key==='suspend')return async()=>state='suspended'
                if(key==='close')return async()=>state='closed'
                return typeof obj[key]==='function'?obj[key].bind(obj):obj[key]
              }})
            }
            // In the boat case, the motor is to our left outside but the
            // opening that transmits it is on our right once indoors.
            const lane={x:kind==='boat'?-6:3,s:10,ds:1,dx:0,speed:0,span:80,kind}
            const stage=soundstage([lane],{x:-1.5,s:10},city)
            if(audio || !await stage.toggle(true))throw Error('audio activation')
            for(let i=0;i<120;i++){
              time=i/20
              const x=-1.38-2.7*Math.max(0,Math.min(1,(time-.8)*2,(4.8-time)*2))
              stage.update({x,s:10,heading:Math.PI*.2},0)
            }
            const data=await audio.startRendering()
            let peak=0
            function level(a,b,side){
              let sum=0
              for(let i=0;i<2;i++){
                if(side!==undefined&&side!==i)continue
                const row=data.getChannelData(i)
                for(let j=Math.round(a*rate);j<Math.round(b*rate);j++){
                  peak=Math.max(peak,Math.abs(row[j]))
                  sum+=row[j]*row[j]
                }
              }
              return 10*Math.log10(sum/((side===undefined?2:1)*rate*(b-a)))
            }
            level(0,6)
            const road=level(.47,.8),room=level(3.92,4.27),exit=level(5.58,5.94)
            if(level(3.92,4.27,1)<=level(3.92,4.27,0))throw Error('wrong side of door')
            if(kind==='boat'&&level(.47,.8,1)>=level(.47,.8,0))throw Error('wrong side of river')
            results.push({city,peak,road,room,exit})
            await stage.toggle(false)
            if(state!=='suspended')throw Error('audio mute')
            stage.close()
            if(await stage.toggle(true)||state!=='closed')throw Error('audio disposal')
          }
          return results
        }""")
        browser.close()
    for r in results:
        print(r)
        assert 0 < r['peak'] < 1
        assert -70 < r['room'] < r['road'] - 3
        assert abs(r['exit'] - r['road']) < 1.5


if __name__ == '__main__':
    main()
