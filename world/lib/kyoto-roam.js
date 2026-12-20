import {nearest,norm,bearing,distance,towards,allowed} from './kyoto-plan.js'
import {lens} from './lens.js'
import {kyotoSound} from './kyoto-sound.js'
import {closestPlate,lightLens,lift} from './kyoto-light.js'
import {air} from './kyoto-air.js'
import {cast} from './kyoto-cast.js'
import {production,places,onSet} from './kyoto-set.js'

const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
const ease=v=>v*v*(3-2*v)
const tau=2*Math.PI
const elevation=p=>({tea:-.18,shop:-.12,tower:.17,water:-.18,garden:-.08,bank:-.11})[p.id]??.045
const delay=ms=>new Promise(r=>setTimeout(r,ms))
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const lite=()=>navigator.connection?.saveData||navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2
const hd=new Set('start lantern curtain lattice paper cross knot cotton kiln bell tower door tea sill shop garden garden1 garden2 garden3 water water1 water2 water3 bank bridge gate cedar'.split(' '))
function capable(){
  const gl=document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true})
  if(!gl)return false
  const flag=gl.getExtension('WEBGL_debug_renderer_info')
  const ok=!flag||!/swiftshader|llvmpipe|software|softpipe/i.test(gl.getParameter(flag.UNMASKED_RENDERER_WEBGL))
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return ok
}

// Walk in world coordinates. The light client uses the same camera model and
// bearings but makes discrete cuts at the surveyed stops of this fictional set.
export function roam({surface,start,heading,engine,onView,onVisit,onError,onLoad,onKey}){
  const audio=kyotoSound(),events=new AbortController(),bind=(target,type,fn,opts={})=>
    target.addEventListener(type,fn,{signal:events.signal,...opts})
  let cinema=engine==='light'||engine==='gl'
  const height=p=>cinema?lift(p):elevation(p)
  const pose={x:start.x,z:start.z,heading,pitch:height(start),fov:60,t:2,y:1.56}
  const keys=new Set(),cache=new Map()
  let at=start,canvas,render,projector,paused=false,here=true,muted=true,ready=false
  let raf,prev=0,tween,loading=0,generation=0,dirty=true,quality=1,frames=[],stepTime=0,retry
  const hardware=engine!=='360'&&capable()
  let is3d=engine==='3d',gpu=cinema&&(hardware||engine==='gl')
  let light,shift,preload,weather,actors,continuity,heldFrame=false
  const set=production()
  const saving=navigator.connection?.saveData
  const details=new Map()
  const sharper=!lite()&&surface.clientWidth>=860
  const pressed=new Map()
  let zoom=0,drag,pinch,turnKey=0,locked=false
  const touch=new Map()
  const resize=()=>{
    if(!here||!canvas)return
    const w=surface.clientWidth,h=surface.clientHeight
    if(!w||!h)return
    pose.fov=clamp(54+Math.max(0,1.58-w/h)*22+zoom,35,94)
    if(is3d){
      const res=Math.min(devicePixelRatio,1.55,Math.sqrt((!hardware?300000:lite()?640000:1590000)/(w*h)))*quality
      canvas.width=Math.round(w*res);canvas.height=Math.round(h*res)
    }
    dirty=true;wake()
  }
  const obs=new ResizeObserver(resize)
  obs.observe(surface)
  function fetchView(p){
    if(cache.has(p.id))return cache.get(p.id)
    async function get(folder){
      const image=new Image()
      image.src='media/kyoto/'+folder+'/'+p.id+'.webp'
      await image.decode()
      return image
    }
    const high=sharper&&hd.has(p.id)
    const film=()=>onSet(p.id)?get('crossing/sphere').catch(()=>get('light')):get('light')
    const ready=(cinema?film():high?get('hd').catch(()=>get('stills')):get('stills')).catch(()=>{cache.delete(p.id);return null})
    cache.set(p.id,ready)
    if(cache.size>(cinema||sharper?2:4))cache.delete(cache.keys().next().value)
    return ready
  }
  function detail(plate,cachedOnly=false){
    if(!cinema||!plate||saving)return null
    const {key}=plate
    if(details.has(key))return details.get(key)
    if(cachedOnly)return null
    const record={tile:null}
    record.ready=set.view(plate,record).then(tile=>record.tile=tile).catch(()=>null)
    details.set(key,record)
    if(details.size>2)details.delete(details.keys().next().value)
    return record
  }
  function expose(p,img){
    light.install(p.id,img,pose.heading)
  }
  function visit(point){
    at=point;dirty=true
    onVisit(point)
    if(cinema&&!saving){
      clearTimeout(preload)
      preload=setTimeout(()=>{
        const next=towards(at,pose.heading)
        if(next&&!loading&&!tween&&!document.hidden)fetchView(next)
      },650)
    }else if(!is3d&&!sharper&&!saving){
      const next=towards(at,pose.heading)
      if(next)fetchView(next)
    }
  }
  function stamp(){
    weather?.move(at,pose,!!shift)
    onView(at,pose,is3d)
  }
  function showStill(img){
    projector?.stop()
    projector=lens(canvas,img,true)
    projector.aim(pose.heading,pose.pitch,pose.fov,true)
  }
  async function load(){
    const token=++generation
    ready=false
    canvas=document.createElement('canvas')
    canvas.setAttribute('aria-hidden','true')
    surface.replaceChildren(canvas)
    resize()
    if(is3d){
      try{
        const {createView}=await import('./kyoto-render.js')
        if(!here||token!==generation)return
        const world=await createView(canvas,{low:!hardware||lite()||matchMedia('(pointer:coarse)').matches,progress:onLoad})
        if(!here||token!==generation){world.dispose();return}
        render=world;render.render(pose)
        bind(canvas,'webglcontextlost',()=>fallback('context'))
      }catch{if(token===generation)fallback('startup');return}
    }else{
      detail(closestPlate(at.id,pose.heading))
      const img=await fetchView(at)
      if(!here||token!==generation)return
      if(!img){retry=load;onError(true);return}
      if(cinema){
        if(!saving)actors=cast(surface,lite(),motion,audio,continuity)
        try{light=lightLens(canvas,gpu,lite(),detail,actors)}
        catch{
          actors?.stop()
          if(gpu){recover();return}
          retry=load;onError(true);return
        }
        if(gpu)bind(canvas,'webglcontextlost',()=>{if(token===generation)recover()})
        expose(at,img)
        light.aim(pose,null,true)
        if(!saving)weather=air(surface,lite(),motion)
        actors?.hold(heldFrame);actors?.pause(paused)
        weather?.pause(heldFrame||paused)
      }else showStill(img)
    }
    ready=true
    visit(at);stamp();setSound(false)
    dirty=false
    surface.dataset.mode=is3d?'3d':cinema?'light':'360'
    wake()
  }
  function reset(){
    tween=null;shift=null;loading=0;keys.clear();pose.x=at.x;pose.z=at.z
    surface.removeAttribute('style')
    surface.classList.remove('k-cut','k-shifting')
  }
  function recover(){
    if(!here||!gpu)return
    continuity=actors?.checkpoint()
    gpu=false;light?.stop();light=null;weather?.stop();weather=null;reset()
    onError(false,'software')
    load()
  }
  function fallback(reason){
    if(!here||!is3d)return
    render?.dispose();render=null;is3d=false;cinema=true;gpu=false
    reset()
    onError(false,reason)
    load()
  }
  function setSound(moving){
    if(!muted)audio.update({...pose,area:at.area,moving})
  }
  async function sound(){
    if(!muted){audio.stop();muted=true;return false}
    muted=!await audio.start()
    setSound(false)
    return !muted
  }
  function paint(){
    if(render)render.render(pose)
    else if(light)light.aim(pose,shift,motion.matches)
    else projector?.aim(pose.heading,pose.pitch,pose.fov)
  }
  function wake(){
    if(!raf&&here&&ready&&!paused&&!document.hidden)raf=requestAnimationFrame(loop)
  }
  function look(delta,tilt=0){
    if(!ready||loading)return
    pose.heading=norm(pose.heading+delta);pose.pitch=clamp(pose.pitch+tilt,cinema?-.88:-1.05,1.18)
    if(tween?.arrive){
      if(tween.base)tween.arrive=null
      else tween=null
    }
    if(tween)tween.free=true
    dirty=true;wake()
  }
  function turn(delta,pitch=pose.pitch){
    if(tween?.street&&Math.abs(delta)===Math.PI){
      tween.arrive=()=>turn(delta,pitch)
      return
    }
    if(!ready||loading||tween||Math.abs(delta)+Math.abs(pitch-pose.pitch)<.002)return
    if(light&&Math.abs(delta)>.75)detail(closestPlate(at.id,pose.heading+delta))
    if(motion.matches){look(delta,pitch-pose.pitch);return}
    tween={from:{...pose},delta,tilt:pitch-pose.pitch,elapsed:0,duration:clamp(Math.abs(delta)*.3,.32,.82)}
    wake()
  }
  async function jump(to,angle,immediate=false){
    if(!here||loading||!ready||!to)return
    if(tween?.base||shift)reset()
    loading=1;tween=null;keys.clear()
    detail(closestPlate(to.id,angle))
    const token=generation
    const img=is3d?null:await fetchView(to)
    if(!here||token!==generation)return
    if(!img&&!is3d){loading=0;retry=()=>jump(to,angle,immediate);onError(true);return}
    const cut=!immediate&&!motion.matches
    if(cut){
      surface.classList.add('k-cut')
      await delay(145)
    }
    if(!here||token!==generation)return
    Object.assign(pose,{x:to.x,z:to.z,y:1.56,heading:norm(angle),pitch:height(to)})
    if(light){expose(to,img);light.aim(pose,null,true)}
    else if(render)paint();else showStill(img)
    visit(to);stamp();dirty=false;setSound(false)
    surface.classList.remove('k-cut')
    loading=0;wake()
  }
  async function track(to,delta,back){
    loading=1
    const token=generation
    const tile=detail(closestPlate(to.id,pose.heading+delta))
    const base=await fetchView(to)
    if(!here||token!==generation)return
    if(!base){loading=0;retry=()=>walk(to,back);onError(true);return}
    if(tile&&!tile.tile)await Promise.race([tile.ready,delay(95)])
    if(!here||token!==generation)return
    loading=0
    const pivot=clamp(Math.abs(delta)*.32,0,.79)
    const street=places.includes(at.id)&&places.includes(to.id)
    tween={to,base,from:{...pose},delta,elapsed:0,pivot,duration:pivot+(street?.84:.64),
      street,dolly:street?distance(at,to):.84,h:bearing(at,to)}
    surface.classList.add('k-shifting')
    wake()
  }
  function walk(to,back=false){
    if(!ready||loading||!to||tween?.to||tween?.arrive||!at.links.includes(to))return
    tween=null
    const h=bearing(at,to)+(back?Math.PI:0)
    const reveal=!cinema&&to.id==='tea'&&!back?-.64:0
    const delta=norm(h-pose.heading),dist=distance(pose,to)
    if(cinema){
      // Keep the gaze on the same side of the street. Explicit branches turn
      // before advancing. A backward step never forces a half-turn.
      const swing=Math.abs(delta)<.7854?0:delta
      if(motion.matches)jump(to,pose.heading+swing,true)
      else track(to,swing,back)
      return
    }
    if(!is3d||motion.matches){
      // Reveal the chosen direction from here before crossing the threshold.
      // Rotate the spherical camera only. Never stretch the old view into the new one.
      if(Math.abs(delta)>.31&&!motion.matches){
        fetchView(to)
        tween={from:{...pose},delta,elapsed:0,duration:clamp(Math.abs(delta)*.29,.21,.65),arrive:()=>jump(to,h+reveal)}
        wake()
      }else jump(to,h+reveal)
      return
    }
    const pivot=clamp(Math.abs(delta)*.24,0,.68)
    // Re-centre before turning out of a side street. No corner cutting.
    const via=distance(at,pose)>.03?at:null
    tween={to,via,from:{...pose},delta,pivot,reveal,elapsed:0,duration:pivot+clamp(dist*.31,.77,1.7)}
    wake()
  }
  function travel(dt){
    const tr=tween
    tr.elapsed+=dt
    const q=clamp(tr.elapsed/tr.duration,0,1)
    if(!tr.free){
      pose.heading=norm(tr.from.heading+tr.delta*ease(Math.min(1,tr.elapsed/(tr.pivot||tr.duration)))+
        (tr.reveal||0)*ease(Math.max(0,2*q-1)))
      if(tr.tilt)pose.pitch=tr.from.pitch+tr.tilt*ease(q)
      if(tr.to){
        const leaveDetail=['tea','shop','tower'].includes(at.id)
        const toPitch=tr.base&&!leaveDetail&&Math.abs(tr.from.pitch-height(at))>.08?tr.from.pitch:height(tr.to)
        pose.pitch=tr.from.pitch+(toPitch-tr.from.pitch)*ease(q)
      }
    }
    if(tr.to){
      let a=tr.via||tr.from,b=tr.to
      const u=ease(clamp((tr.elapsed-tr.pivot)/(tr.duration-tr.pivot),0,1))
      let f=u
      if(tr.via){
        const split=distance(tr.from,a)/(distance(tr.from,a)+distance(a,b))
        if(u<split){b=a;a=tr.from;f=u/split}else f=(u-split)/(1-split)
      }
      pose.x=a.x+(b.x-a.x)*f;pose.z=a.z+(b.z-a.z)*f
      pose.y=1.56+.019*Math.sin(u*6*Math.PI)*Math.sin(u*Math.PI)
      if(tr.base){
        // Change source at the midpoint. For the common set, both sides
        // describe the same eye position, even when crossing a pedestrian.
        if(u>=.5&&!tr.changed){expose(tr.to,tr.base);tr.changed=true}
        shift={h:tr.h,d:(u<.5?u:u-1)*tr.dolly}
        const shutter=Math.max(0,1-Math.abs(2*u-1)*1.8)
        surface.style.filter=shutter?`blur(${shutter*(tr.street?2.4:5)}px) brightness(${1-shutter*(tr.street?.035:.14)})`:''
      }
    }
    if(q===1){
      tween=null
      if(tr.base){shift=null;surface.classList.remove('k-shifting')}
      if(tr.to)visit(tr.to)
      tr.arrive?.()
    }
    dirty=true
    return !!tr.to&&tr.elapsed>tr.pivot&&q<1
  }
  const held=(...codes)=>Number(codes.some(code=>keys.has(code)))
  function manual(dt){
    const move=held('w','z','arrowup')-held('s','arrowdown')
    const tilt=held('pageup')-held('pagedown')
    const turn=held('d','arrowright')-held('a','q','arrowleft')
    if(turn||tilt)look(turn*dt*1.72,tilt*dt)
    if(!move||!is3d||motion.matches||tween||locked)return false
    const x=pose.x+move*Math.sin(pose.heading)*dt*3.1,z=pose.z-move*Math.cos(pose.heading)*dt*3.1
    if(!allowed(x,z))return false
    pose.x=x;pose.z=z
    const next=nearest(pose)
    if(next!==at)visit(next)
    stepTime+=dt;pose.y=1.56+.019*Math.sin(stepTime*11.4)
    dirty=true
    return true
  }
  function loop(now){
    raf=0
    if(!here||!ready||paused||document.hidden)return
    const dt=prev?Math.min(.11,(now-prev)/1000):.016
    const free=is3d&&!motion.matches
    if(free&&prev&&frames.length<55&&quality>.56){
      frames.push(now-prev)
      if(frames.length===55){
        const average=frames.reduce((a,b)=>a+b)/frames.length
        frames=[]
        // A slow frame budget may lower resolution, never the chosen mode.
        if(average>42){quality*=.8;resize()}
      }
    }
    prev=now
    const moving=tween?travel(dt):manual(dt)
    if(!moving&&pose.y!==1.56){pose.y=1.56;dirty=true}
    if(dirty)stamp()
    if(free)pose.t+=dt
    if(free||dirty)paint()
    setSound(moving)
    dirty=false
    if(free||tween||keys.size)wake()
    else prev=0
  }
  function handleKey(e){
    if(paused||!ready||e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return
    const k=e.key.toLowerCase(),move=['arrowup','arrowdown','w','s','z'].includes(k)
    const direction=['arrowleft','arrowright','a','q','d','pageup','pagedown'].includes(k)
    if(!move&&!direction&&!onKey(k,e))return
    e.preventDefault();e.stopPropagation()
    if(locked&&(move||direction)){
      if(!e.repeat||e.timeStamp-turnKey>70){
        turnKey=e.timeStamp
        if(move||k.includes('page'))look(0,['arrowup','w','z','pageup'].includes(k)?.07:-.07)
        else look(['a','q','arrowleft'].includes(k)?-.083:.083)
      }
    }else if(move&&(!is3d||motion.matches)){
      const back=k==='s'||k==='arrowdown'
      if(!e.repeat||e.timeStamp-turnKey>435){
        turnKey=e.timeStamp
        walk(towards(at,pose.heading+(back?Math.PI:0)),back)
      }
    }else if(direction&&motion.matches){
      if(k.includes('page'))look(0,k==='pageup'?.16:-.16)
      else look(['arrowleft','a','q'].includes(k)?-.26:.26)
    }else if(move||direction){
      if(tween&&!tween.base){tween=null;visit(nearest(pose))}
      if(!e.repeat)pressed.set(k,e.timeStamp)
      keys.add(k);wake()
    }
  }
  const span=()=>{const [a,b]=[...touch.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
  const magnify=delta=>{zoom=clamp(zoom+delta,-18,16);resize()}
  bind(surface,'pointerdown',e=>{
    if(!ready||e.button!==0)return
    surface.setPointerCapture(e.pointerId)
    const p={x:e.clientX,y:e.clientY,id:e.pointerId}
    touch.set(p.id,p)
    if(touch.size>1){drag=null;pinch=span()}else drag={...p,travel:0}
  })
  bind(surface,'pointermove',e=>{
    const point=touch.get(e.pointerId)
    if(!point)return
    point.x=e.clientX;point.y=e.clientY
    if(touch.size>1){
      const d=span();magnify((pinch-d)*.09);pinch=d;return
    }
    if(drag?.id!==e.pointerId)return
    const dx=drag.x-point.x,dy=point.y-drag.y,f=pose.fov*.024/surface.clientHeight
    drag.travel+=Math.abs(dx)+Math.abs(dy)
    look(dx*f,dy*f)
    drag.x=point.x;drag.y=point.y
  })
  bind(surface,'pointerup',e=>{
    if(!locked&&drag?.id===e.pointerId&&drag.travel<7){
      const rect=surface.getBoundingClientRect()
      const a=Math.atan((e.clientX-rect.left-rect.width/2)*2/rect.height*Math.tan(pose.fov*tau/720))
      const next=towards(at,pose.heading+a)
      if(next)walk(next)
      else turn(a||Math.PI)
    }
    drag=null;touch.delete(e.pointerId)
  })
  bind(surface,'lostpointercapture',e=>{touch.delete(e.pointerId);drag=null})
  bind(surface,'wheel',e=>{if(!e.ctrlKey){e.preventDefault();magnify(e.deltaY*.027)}},{passive:false})
  bind(window,'keydown',handleKey,true)
  bind(window,'keyup',e=>{
    const k=e.key.toLowerCase()
    if(!keys.delete(k)||paused||loading)return
    if(e.timeStamp-pressed.get(k)<128){
      if(['arrowup','arrowdown','w','s','z'].includes(k)){
        const back=k==='s'||k==='arrowdown'
        walk(towards(at,pose.heading+(back?Math.PI:0)),back)
      }else if(!k.includes('page')){
        const sign=['arrowleft','a','q'].includes(k)?-1:1
        turn(sign*Math.PI/2+Math.round(pose.heading*2/Math.PI)*Math.PI/2-pose.heading)
      }
    }
    pressed.delete(k)
  })
  bind(window,'blur',()=>keys.clear())
  bind(document,'visibilitychange',()=>{
    prev=0;keys.clear()
    weather?.pause(heldFrame||paused||document.hidden)
    actors?.pause(paused||document.hidden);wake()
  })
  bind(motion,'change',()=>{dirty=true;wake()})
  load()
  return {
    sound,walk,jump,turn,retry:()=>retry?.(),
    lock(value){
      locked=value
      if(value){
        tween=null;keys.clear();pose.x=at.x;pose.z=at.z
        zoom=0;resize()
      }
    },
    print(){
      if(render)paint()
      else if(light){light.aim(pose,null,true);light.snapshot()}
      else projector?.aim(pose.heading,pose.pitch,pose.fov,true)
      return canvas
    },
    hold(v){heldFrame=v;actors?.hold(v);weather?.pause(paused||v)},
    replay(heading){actors?.replay(heading)},
    pause(v){paused=v;keys.clear();weather?.pause(v||heldFrame);actors?.pause(v);prev=0;setSound(false);if(!v)wake()},
    dispose(){
      here=false;generation++;events.abort();cache.clear();obs.disconnect()
      weather?.stop()
      surface.classList.remove('k-cut','k-shifting')
      surface.style.filter=''
      clearTimeout(preload);details.clear();set.clear()
      cancelAnimationFrame(raf);projector?.stop();light?.stop();render?.dispose();audio.dispose()
    }
  }
}
