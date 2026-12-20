import {clamp,wrap} from './planet.js'
import {ordinate,bearing,direction} from './lookout.js'
import {t} from './catalog.js'

const points=['N','NE','E','SE','S',t('SO','SW','SO'),t('O','W','O'),t('NO','NW','NO')]
export const heading=angle=>points[Math.round(bearing(angle)/45)%8]+' · '+Math.round(bearing(angle))%360+'°'
function mix(a,b,x){
  return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*x)).join(',')+')'
}
export function camera(canvas,map,focus,onTurn){
  let angle=0,light,frame=0,width=0,height=0,span=110
  const ctx=canvas.getContext('2d',{alpha:false})
  function paint(){
    frame=0
    if(!light||!width||!height)return
    const {profile,canvas:texture}=map
    const {az,angle:sun}=light
    const w=width,h=height,dev=canvas.width/w
    const x=w*(.5+wrap(az-angle)/span),y=ordinate(sun)*h
    const glow=clamp(1-Math.abs(sun-1)/10,0,1),day=clamp((sun+12)/25,0,1)
    ctx.setTransform(dev,0,0,dev,0,0)
    const sky=ctx.createLinearGradient(0,0,0,h*.65)
    sky.addColorStop(0,mix([6,14,30],[28,77,122],day))
    sky.addColorStop(.38,mix([11,23,46],[89,155,183],day))
    sky.addColorStop(.68,mix([22,36,64],[207,223,215],day))
    sky.addColorStop(1,mix([53,58,87],[247,246,225],day))
    ctx.fillStyle=sky
    ctx.fillRect(0,0,w,h)
    if(day<.42){
      ctx.fillStyle='white'
      for(let i=1;i<=180;i++){
        ctx.globalAlpha=(.42-day)*(1+i%3)*.65
        ctx.fillRect(w*(.5+wrap(i*137.5-angle)/span),h*.49*((i*127)%251)/251,1.3,1.3)
      }
      ctx.globalAlpha=1
    }
    const haze=ctx.createLinearGradient(0,h*.06,0,h*.65)
    haze.addColorStop(0,'#e2646000')
    haze.addColorStop(.6,'#efa07a99')
    haze.addColorStop(.9,'#ffb35a')
    haze.addColorStop(1,'#ffbc82')
    ctx.globalAlpha=glow*.91
    ctx.fillStyle=haze;ctx.fillRect(0,0,w,h)
    ctx.globalAlpha=1
    const r=Math.max(9,Math.min(w,h)*.022)
    if(x>-w&&x<2*w&&y>-h&&y<1.5*h){
      const size=Math.max(h*.58,.43*w)
      const flare=ctx.createRadialGradient(x,y,0,x,y,size)
      flare.addColorStop(0,'#fff7bfee')
      flare.addColorStop(.12,'#ffdf8d89')
      flare.addColorStop(.48,'#ff9b524f')
      flare.addColorStop(1,'#ff804000')
      ctx.globalAlpha=clamp((sun+8)/8,0,1)
      ctx.fillStyle=flare;ctx.fillRect(0,0,w,h)
      if(sun>=0){
        ctx.fillStyle='#fffee6';ctx.shadowBlur=22;ctx.shadowColor='#ffffae'
        ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
        ctx.shadowBlur=0
      }
      ctx.globalAlpha=1
    }
    const src=texture.width,sw=src*span/360,start=src*bearing(angle-span/2)/360
    const available=Math.min(src-start,sw),offset=w*available/sw
    ctx.drawImage(texture,start,0,available,texture.height,0,0,offset,h)
    if(sw>available)ctx.drawImage(texture,0,0,sw-available,texture.height,offset-.25,0,w-offset+.25,h)
    ctx.fillStyle='rgba(3,10,26,'+(1-day)*.44+')'
    ctx.fillRect(0,0,w,h)
    if(sun>0&&x>0&&x<w){
      const fade=ctx.createRadialGradient(x,y,0,x,y,h*.33)
      fade.addColorStop(0,'#ffdb8d85');fade.addColorStop(1,'#ffc17700')
      ctx.fillStyle=fade
      ctx.fillRect(0,0,w,h)
    }
    // Compass engraved in the sky. The central line ends at the measured
    // horizon along the selected bearing, even when the sun is off-screen.
    const index=direction(angle,profile.columns)
    const line=ordinate(profile.angles[index])*h
    const mark=w<670?152:105
    ctx.font='600 11px DM, sans-serif'
    ctx.textAlign='center'
    ctx.strokeStyle='#fffc'
    ctx.fillStyle='#fff'
    ctx.shadowColor='#041823';ctx.shadowBlur=4
    for(let d=Math.floor((angle-span/2)/5)*5;d<=angle+span/2;d+=5){
      const pos=w*(.5+(d-angle)/span)
      if(Math.abs(pos-w/2)<58)continue
      const major=d%15===0
      ctx.fillStyle=major?'#ffffffba':'#ffffff65'
      ctx.fillRect(pos,mark,1,major?11:5)
      if(major)ctx.fillText(d%45===0?points[bearing(d)/45]:bearing(d)+'°',pos,mark-8)
    }
    ctx.shadowBlur=0
    ctx.beginPath()
    ctx.moveTo(w/2,mark+16)
    ctx.lineTo(w/2,line)
    ctx.strokeStyle='#fff9'
    ctx.setLineDash([2,5]);ctx.stroke();ctx.setLineDash([])
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(w/2,line,3.8,0,Math.PI*2);ctx.fill()
    const label=heading(angle)
    canvas.setAttribute('aria-valuenow',Math.round(angle)%360)
    canvas.setAttribute('aria-valuetext',label)
    focus(label,profile.heights[index],profile.distances[index],angle)
  }
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(paint)}
  function set(value){angle=bearing(value);schedule()}
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight
    const dpr=Math.min(devicePixelRatio,1.5,1600/Math.max(1,width))
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr)
    span=clamp(84*width/Math.max(1,height),72,137)
    schedule()
  }
  let drag
  canvas.onpointerdown=e=>{
    if(e.button)return
    drag=[e.clientX,angle];canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(!drag)return
    set(drag[1]-(e.clientX-drag[0])*span/width)
    onTurn()
  }
  canvas.onpointerup=canvas.onpointercancel=()=>{drag=null}
  canvas.onkeydown=e=>{
    const d={ArrowLeft:-3,ArrowRight:3,ArrowDown:-3,ArrowUp:3,PageUp:30,PageDown:-30,Home:-angle,End:359-angle}[e.key]
    if(d==null)return
    e.preventDefault();set(angle+d);onTurn()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  return {
    set,update(data,track){light=data;if(track)angle=light.az;schedule()},
    close(){observer.disconnect();cancelAnimationFrame(frame)}
  }
}
