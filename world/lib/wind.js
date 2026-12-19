import {$,$$,t,icon,seed,fetchJSON,dayKey,esc,names as n} from './catalog.js'
import {serial,dayFrame,localMinute,minuteLabel,stride} from './rhythm.js'
import {withDay} from './crossings.js'

let preference
export const quiet=()=>preference===false
const tau=Math.PI*2
const randFrom=initial=>{let n=initial;return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
const pause=t('Suspendre les effets','Pause effects','Pausar efectos')
const play=t('Animer le paysage','Animate the landscape','Animar el paisaje')
const moments=t('Les heures de la ville','Hours in the city','Las horas de la ciudad')
const local=t('Heure locale','Local time','Hora local')
const times=[
  ['sunrise',t('Le matin','Morning','La mañana')],
  ['sun',t('Midi solaire','Solar noon','Mediodía solar')],
  ['sunset',t('Le soir','Evening','La tarde')],
  ['moon',t('La nuit','Night','La noche')]
]
// Reuse the elapsed five-minute slots of WiggLife, even on a clock-change day.
function skyClock(p,portrait,draw,popup,go,reduce){
  const control=$('#sky-hour')
  const first={kyoto:0,lisbon:2,'rio-de-janeiro':1,istanbul:3,sydney:0,tokyo:3,paris:2}
  let choice=first[p.id]??seed('hour/'+p.id)%4,previous,fade
  const raw=new URLSearchParams(location.search).get('at')
  let preset=/^\d{1,3}$/.test(raw)?Number(raw):null
  const date=()=>withDay().date||dayKey()
  function show(transition=false){
    const f=dayFrame(serial(date()),p,p)
    const near=Math.min(38,(f.sun.set-f.sun.rise)/5)
    const indices=[f.sun.rise+near,f.sun.midday,f.sun.set-near,f.first+60].map(value=>
      Math.max(0,Math.min((f.last-f.first)/stride-1,Math.round((value-f.first)/stride))))
    if(preset!==null){
      if(indices.includes(preset))choice=indices.indexOf(preset)
      preset=null
    }
    const stamp=i=>minuteLabel(localMinute(f.first+indices[i]*stride,p.zone))
    control.innerHTML=icon(times[choice][0],16)+' '+stamp(choice)+' '+icon('chevron-down',13)
    control.title=moments
    control.ariaLabel=moments+' · '+local+' '+stamp(choice)
    control.dataset.slot=indices[choice]
    control.hidden=false
    if(transition&&!reduce.matches&&!portrait.closest('.still')&&portrait.width){
      fade?.cancel()
      previous?.remove()
      const old=portrait.cloneNode()
      old.getContext('2d').drawImage(portrait,0,0)
      portrait.after(old)
      previous=old
      fade=old.animate([{opacity:1},{opacity:0}],{duration:570,easing:'ease-in-out'})
      fade.onfinish=()=>old.remove()
    }
    draw(f,f.first+indices[choice]*stride)
    control.onclick=()=>{
      popup(moments,`<div class="stack"><div class="eyebrow">${esc(p.name)} · ${local}</div>
        <div class="hour-list">${times.map(([glyph,title],i)=>`<button class="spread" aria-pressed="${choice===i}" data-hour="${i}">
          <span class="flex">${icon(glyph,20)}${title}</span>${stamp(i)}</button>`).join('')}</div>
        <p>${t('Quatre illustrations à différentes heures. La lumière dépend de la date et de la latitude. Le soleil peut rester levé la nuit ou ne pas se lever du tout.',
          'Four illustrated moments. Light depends on date and latitude. The sun may stay up at night or never rise.',
          'Cuatro escenas ilustradas. La luz depende de la fecha y de la latitud. El sol puede seguir visible de noche o no salir.')}</p>
        <button id="at-hour" class="cta">${n.live} · ${stamp(choice)} ${icon('arrow-right',17)}</button></div>`)
      $('#at-hour').onclick=()=>go('day',p.id,false,{date:date(),at:indices[choice]})
      $$('[data-hour]',$('#modal')).forEach(el=>el.onclick=()=>{
        choice=+el.dataset.hour
        const url=new URL(location.href)
        url.searchParams.set('date',date())
        url.searchParams.set('at',indices[choice])
        history.replaceState(history.state,'',url)
        $('#modal').close()
        show(true)
      })
    }
  }
  $('#year-cursor').addEventListener('change',()=>{
    show(true)
    const url=new URL(location.href)
    if(url.searchParams.has('at')){
      url.searchParams.set('at',control.dataset.slot)
      history.replaceState(history.state,'',url)
    }
  })
  return show
}
export function breeze(node,p,theme,reduce,popup,go){
  const c=$('#wind',node),g=c.getContext('2d')
  const trigger=$('[data-action=fx]',node)
  const r=randFrom(seed('motion'+p.id))
  const petals=theme==='ink',snow=theme==='ice'||theme==='peak'
  const dust=Array.from({length:petals?46:snow?95:69},()=>({x:r(),y:r(),phase:r()*tau,z:Math.pow(r(),2),speed:r()*.5+.65}))
  const light=matchMedia('(pointer:coarse)').matches||navigator.connection?.saveData
  const portrait=$('.view-print',node)
  let redraw,frame=0,last=0,active=false,shown=true,dead=false,w=0,h=0,scale=1
  let x=0,y=0,toX=0,toY=0,seconds=0,drift=0,scroll=0
  if(portrait)Promise.all([import('./panorama.js'),fetchJSON('./ridges/'+p.id+'.json').catch(()=>null)]).then(([{painter},lines])=>{
    if(dead)return
    redraw=skyClock(p,portrait,painter(portrait,p,lines),popup,go,reduce)
    redraw()
  }).catch(()=>{if(!dead)portrait.hidden=true})
  function draw(){
    const u=seconds
    g.setTransform(scale,0,0,scale,0,0)
    g.clearRect(0,0,w,h)
    // Each petal has its own fall speed, lateral gust and pitch.
    for(let i=0;i<dust.length;i++){
      if(w<640&&i>dust.length*.61)break
      const d=dust[i],z=.24+d.z*.92,phase=d.phase
      const t=u*d.speed,curve=t*.85+phase
      const mx=petals?22:snow?13:5,my=petals?17:snow?11:-7
      const px=((d.x*(w+140)+mx*z*t+Math.sin(curve*.57)*46*z+(w+140)*2)%(w+140))-70+x*18*z
      const py=((d.y*(h+120)+my*t*z+Math.cos(curve)*14*z+(h+120)*4)%(h+120)+(h+120))%(h+120)-60+y*20*z+drift*z*.2
      const fx=px-w*(.5+toX*.5),fy=py-h*(.5+toY*.5)
      const push=active&&!light&&toX!==0?Math.exp(-(fx*fx+fy*fy)/22000):0
      const size=(petals?7.2:snow?1.56:2.05)*z
      if(petals){
        g.save()
        g.translate(px+fx*push,py+fy*push)
        g.rotate(curve+push*.65)
        g.scale(size,size*(.2+.65*Math.abs(Math.sin(curve*1.23))))
        g.fillStyle=i%3?'#ffe1cf':'#f89897'
        g.globalAlpha=.35+z*.37
        g.beginPath()
        g.moveTo(-1,0);g.bezierCurveTo(-.5,-.83,.56,-.88,1,-.28)
        g.lineTo(.79,0);g.lineTo(1,.17);g.bezierCurveTo(.29,.83,-.5,.75,-1,0)
        g.fill();g.restore()
      }else{
        g.fillStyle=snow?'#e7fcff':'#ffe6a0'
        g.globalAlpha=(.28+.17*Math.sin(curve))*z
        g.beginPath();g.arc(px+fx*push,py+fy*push,size,0,tau);g.fill()
      }
    }
    g.globalAlpha=1
  }
  function update(ts){
    frame=0
    if(dead||!shown||document.hidden||!active)return
    const dt=last?Math.min(ts-last,90):50
    const blend=1-Math.exp(-dt/145)
    x+=(toX-x)*blend;y+=(toY-y)*blend;drift+=(scroll-drift)*blend
    const n=light?0:1
    node.style.setProperty('--shift-x',(x*10*n).toFixed(1)+'px')
    node.style.setProperty('--shift-y',(y*9*n+drift*.12).toFixed(1)+'px')
    if(dt>(light?45:30)){
      seconds+=dt*.001
      last=ts
      draw()
    }
    frame=requestAnimationFrame(update)
  }
  function schedule(){
    if(dead)return
    cancelAnimationFrame(frame);frame=0
    if(active&&shown&&!document.hidden)frame=requestAnimationFrame(update)
  }
  function resize(){
    w=c.clientWidth;h=c.clientHeight
    if(!w||!h)return
    scale=Math.min(devicePixelRatio,light?1:1.55,2048/w,1350/h)
    c.width=Math.round(w*scale);c.height=Math.round(h*scale)
    draw()
    redraw?.()
  }
  function apply(){
    active=preference??(!reduce.matches&&!navigator.connection?.saveData&&!new URLSearchParams(location.search).has('lite'))
    trigger.innerHTML=icon(active?'pause':'play',16)
    trigger.title=trigger.ariaLabel=active?pause:play
    trigger.ariaPressed=String(active)
    node.classList.toggle('still',!active)
    if(!active){
      x=y=drift=toX=toY=0
      node.style.removeProperty('--shift-x')
      node.style.removeProperty('--shift-y')
      draw()
    }
    schedule()
  }
  const motion=()=>{preference=undefined;apply()}
  const move=e=>{
    if(!active||e.pointerType!=='mouse')return
    const b=node.getBoundingClientRect()
    toX=2*(e.clientX-b.left)/w-1;toY=2*(e.clientY-b.top)/h-1
  }
  const exit=()=>{toX=toY=0}
  const travel=()=>{scroll=Math.min(window.scrollY,h*.6)}
  node.onpointermove=move;node.onpointerleave=exit
  trigger.onclick=()=>{preference=!active;apply()}
  const watch=new ResizeObserver(resize);watch.observe(c)
  const io=new IntersectionObserver(([e])=>{shown=e.isIntersecting;schedule()})
  io.observe(node)
  window.addEventListener('scroll',travel,{passive:true})
  document.addEventListener('visibilitychange',schedule)
  reduce.addEventListener('change',motion)
  apply()
  return ()=>{
    dead=true
    cancelAnimationFrame(frame);watch.disconnect();io.disconnect()
    window.removeEventListener('scroll',travel)
    document.removeEventListener('visibilitychange',schedule)
    reduce.removeEventListener('change',motion)
  }
}

// Original, explicitly opt-in procedural sound. No recordings or remote files.
export function score(node,p,theme,notify){
  const trigger=$('[data-action=sound]',node)
  const start=t('Écouter la création sonore','Play the soundscape','Escuchar el paisaje sonoro')
  const stop=t('Couper le son','Mute sound','Silenciar')
  if(!window.AudioContext){trigger.hidden=true;return ()=>{}}
  let ctx,bus,timer
  const notes={ink:[0,2,3,7,9,12,14],ice:[0,7,12,14,19],ochre:[0,1,5,7,8,12],grove:[0,4,7,9,11,14,16],cove:[0,2,5,7,10,14],peak:[0,5,7,12,17]}
  const random=randFrom(seed('score/'+p.id))
  function label(){
    trigger.ariaPressed=String(!!ctx)
    trigger.title=trigger.ariaLabel=ctx?stop:start
    trigger.innerHTML=icon('audio-lines',18)
  }
  function off(){
    clearTimeout(timer)
    if(!ctx)return
    const old=ctx
    ctx=null
    label()
    bus.gain.cancelScheduledValues(old.currentTime)
    bus.gain.setTargetAtTime(0,old.currentTime,.075)
    setTimeout(()=>old.close().catch(()=>{}),420)
  }
  function play(){
    if(ctx)return off()
    try{
      ctx=new AudioContext()
      const current=ctx
      current.resume().catch(()=>{if(ctx===current)off()})
      const root=theme==='ice'?146.83:theme==='grove'?110:theme==='ink'?196:130.81
      const list=notes[theme]
      bus=ctx.createGain()
      bus.gain.value=0
      bus.connect(ctx.destination)
      bus.gain.linearRampToValueAtTime(.32,ctx.currentTime+1.5)
      const buffer=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate)
      const stream=buffer.getChannelData(0)
      for(let i=0;i<stream.length;i++)stream[i]=random()*2-1
      const air=ctx.createBufferSource(),pass=ctx.createBiquadFilter(),mod=ctx.createOscillator(),wave=ctx.createGain()
      pass.type='lowpass';pass.frequency.value=theme==='grove'?660:420
      mod.frequency.value=theme==='cove'?.13:.058
      wave.gain.value=230;mod.connect(wave).connect(pass.frequency)
      air.buffer=buffer;air.loop=true
      air.connect(pass).connect(bus)
      air.start();mod.start()
      const note=(freq,delay,length,volume)=>{
        const voice=current.createOscillator(),amp=current.createGain()
        voice.frequency.value=freq
        const at=current.currentTime+delay
        amp.gain.setValueAtTime(0,at)
        amp.gain.linearRampToValueAtTime(volume,at+Math.min(1,length*.055))
        amp.gain.exponentialRampToValueAtTime(.0001,at+length)
        voice.connect(amp).connect(bus)
        voice.start(at);voice.stop(at+length+.03)
      }
      const chord=()=>{
        if(ctx!==current)return
        note(root/2,0,10,.23)
        note(root*.75,.6,9,.16)
        for(let i=0;i<5;i++){
          const hz=root*2**(list[Math.floor(random()*list.length)]/12)
          const delay=i*(theme==='grove'?.72:1.12)+.28+random()*.23
          note(hz,delay,4.7,.155);note(hz*2.002,delay,2.4,.035)
        }
        timer=setTimeout(chord,theme==='grove'?5600:7700)
      }
      chord();label()
    }catch{off();notify(t('Son indisponible','Sound unavailable','Sonido no disponible'))}
  }
  label()
  trigger.onclick=play
  const sleep=()=>{if(document.hidden)off()}
  document.addEventListener('visibilitychange',sleep)
  return ()=>{document.removeEventListener('visibilitychange',sleep);off()}
}
