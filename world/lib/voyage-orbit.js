// Track a point on the live atlas, then splice in an orthographic MODIS crop.
// Draw only the visible area. Never promote a 20× viewport to a GPU layer.
const ramp=(t,a,b)=>{
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
export const descent=4
const units=6 // zoom curve in its original keyframe units
// Soft alpha borders are calculated once, not at every level of magnification.
function layer(path,width){
  const image=new Image(), layer={width}
  image.onload=()=>{
    const n=image.naturalWidth, tile=document.createElement('canvas')
    tile.width=tile.height=n
    const c=tile.getContext('2d')
    c.drawImage(image,0,0)
    const edge=c.createRadialGradient(n/2,n/2,n*.31,n/2,n/2,n*.499)
    edge.addColorStop(0,'white');edge.addColorStop(1,'transparent')
    c.globalCompositeOperation='destination-in'
    c.fillStyle=edge;c.fillRect(0,0,n,n)
    layer.tile=tile
  }
  image.src=path
  return layer
}
export function approach({earth,p,mount,reel,origin}){
  const host=earth.host, marker=mount.querySelector('.vy-mark')
  const canvas=mount.querySelector('canvas'), ctx=canvas.getContext('2d',{alpha:true})
  const mist=new Image(), layers=[]
  function prepare(){
    if(layers.length)return
    const prefix='media/voyages/'+p.id+'-'
    layers.push(layer(prefix+'orbit.webp',5200),layer(prefix+'region.webp',320),layer(prefix+'city.webp',reel.width))
    mist.src='media/clouds-small.webp'
  }
  const dx=origin?((origin.lon-p.lon+540)%360-180):p.id==='lisbon'?-18:22, dy=origin?origin.lat-p.lat:p.id==='bangkok'?-11:13
  const portrait=matchMedia('(max-aspect-ratio: 9/10)')
  let at=0, last=-1, scale=1, w,h,d,origX,origY
  const saved=host.getAttribute('style')
  host.inert=true
  function redraw(){
    w=mount.clientWidth;h=mount.clientHeight
    if(!w||!h)return
    d=earth.size=host.clientWidth
    origX=w*(origin?.x??(portrait.matches?.5:.704));origY=h*(origin?.y??(portrait.matches?.292:.457))
    const density=Math.min(1.7,devicePixelRatio,Math.sqrt(2350000/(w*h)))
    canvas.width=w*density;canvas.height=h*density
    ctx.setTransform(density,0,0,density,0,0)
    last=-1;draw(at)
  }
  function draw(time){
    at=time
    const t=time*units/descent
    if(t>=units+.96){
      host.style.opacity=0
      marker.hidden=canvas.hidden=true
      return
    }
    const turn=ramp(t,0,1.66)
    if(last<0||turn===1&&last!==1||turn<1&&Math.abs(turn-last)>.014){
      earth.lat=p.lat+dy*(1-turn)
      earth.lon=p.lon+dx*(1-turn)
      earth.zoom=1+((origin?.zoom??1)-1)*(1-turn)
      earth.paint(turn>0&&turn<1)
      last=turn
    }
    const orbit=ramp(t,0,1.83)
    const x=origX+(w*.5-origX)*orbit, y=origY+(h*.5-origY)*orbit
    const diagonal=Math.hypot(w,h)
    const size=origin?d+(Math.min(w,h)*origin.diameter-d)*(1-orbit):d
    const base=size/(2*1.14*6371.0088)
    // Keep velocity continuous while adapting to the narrower Lisbon crop.
    const magnification=Math.exp(Math.max(0,t-.11)**1.68*.409)
    const target=diagonal*3.1/(reel.width*base)
    scale=magnification*(target/3117.6)**ramp(t,2.8,6)
    const zoom=base*scale
    const hide=layers.some(l=>l.tile&&l.width*zoom>diagonal*1.66)
    host.style.opacity=hide||t>5.94?'0':'1'
    if(!hide&&t<=5.94)host.style.transform=`translate3d(${x-d/2}px,${y-d/2}px,0) scale(${Math.min(scale*size/d,6)})`
    marker.hidden=t>2.66
    if(!marker.hidden){
      const [mx,my]=earth.xy(p)
      marker.style.transform=`translate(${x+(mx-d/2)*scale*size/d}px,${y+(my-d/2)*scale*size/d}px)`
      marker.style.opacity=1-ramp(t,1.5,2.66)
    }
    canvas.hidden=t<1.53
    if(canvas.hidden)return
    ctx.clearRect(0,0,w,h)
    for(let i=0;i<layers.length&&t<units;i++){
      const {width,tile}=layers[i]
      if(!tile)continue
      const span=width*zoom
      if(layers.slice(i+1).some(l=>l.tile&&l.width*zoom>diagonal*1.66))continue
      ctx.globalAlpha=i?ramp(span/diagonal,.16,1.12):ramp(t,1.53,2.38)
      if(!ctx.globalAlpha)continue
      const k=tile.width/span
      const ox=Math.max(0,x-span/2), oy=Math.max(0,y-span/2)
      const dw=Math.min(w,x+span/2)-ox, dh=Math.min(h,y+span/2)-oy
      if(dw>0&&dh>0)ctx.drawImage(tile,tile.width/2+(ox-x)*k,tile.height/2+(oy-y)*k,dw*k,dh*k,ox,oy,dw,dh)
    }
    const arrival=ramp(t,units,units+.96)
    const haze=ramp(t,5.47,5.94)*(1-arrival)
    ctx.globalAlpha=haze
    ctx.fillStyle=p.id==='kyoto'?'#dce4ec':p.id==='lisbon'?'#f4e3ca':'#d7e5eb'
    ctx.fillRect(0,0,w,h)
    if(mist.naturalWidth){
      ctx.globalCompositeOperation='screen'
      for(let layer=0;layer<2;layer++){
        // Crop well inside both poles and the anti-meridian on every screen.
        const s=Math.max(w*1.72,h*3.35)*(1+layer*.15)*Math.exp((t-1.86)*(.24+layer*.12))
        const wisp=.36+.41*Math.exp(-((t-3.57)**2)/.23)-.27*ramp(t,4.2,5.1)
        ctx.globalAlpha=ramp(t,1.86+layer*.25,3.34)*(1-arrival)*(wisp+.83*ramp(t,5.3,5.9))
        ctx.drawImage(mist,x-s*(layer?.38:.62),y-s*(layer?.33:.215),s,s/2)
      }
      ctx.globalCompositeOperation='source-over'
    }
    if(arrival>0){
      const size=Math.hypot(w,h), radius=size*arrival*.76
      const opening=ctx.createRadialGradient(x,y,Math.max(0,radius-size*.35),x,y,radius+size*.1)
      opening.addColorStop(0,'white');opening.addColorStop(1,'transparent')
      ctx.globalCompositeOperation='destination-out'
      ctx.globalAlpha=ramp(t,units,units+.54)
      ctx.fillStyle=opening
      ctx.fillRect(0,0,w,h)
      ctx.globalCompositeOperation='source-over'
    }
    ctx.globalAlpha=1
  }
  redraw()
  const resize=new ResizeObserver(redraw);resize.observe(mount)
  return {prepare,draw,ready:()=>layers.length===3&&layers.every(l=>l.tile)&&!!mist.naturalWidth,close(){
    resize.disconnect()
    host.inert=false
    if(saved===null)host.removeAttribute('style')
    else host.setAttribute('style',saved)
  }}
}
