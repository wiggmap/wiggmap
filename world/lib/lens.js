// Rectilinear view into a 2:1 equirectangular image. Interpolate longitude
// and latitude on short spans, then sample. No WebGL, worker or idle loop.
export function lens(canvas,image,controlled=false){
  const sphere=document.createElement('canvas'),out=canvas.getContext('2d',{alpha:false})
  const width=sphere.width=image.naturalWidth
  const height=sphere.height=image.naturalHeight
  const ctx=sphere.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(image,0,0)
  const data=new Uint32Array(ctx.getImageData(0,0,width,height).data.buffer)
  sphere.width=sphere.height=0
  let yaw=-.19,pitch=.07,fov=1.32,active,start,raf,timer,buffer,target,vertical
  const limit=(v,min,max)=>Math.min(max,Math.max(min,v))
  // Smooth the close-up view at rest. Keep the low latency single-tap
  // sampler when dragging, and wrap longitude across the back seam.
  function mix(a,b,t){
    const r=256-t
    return (((((a&0xff00ff)*r+(b&0xff00ff)*t)>>>8)&0xff00ff)|
            ((((a&0xff00)*r+(b&0xff00)*t)>>>8)&0xff00)|0xff000000)
  }
  function sample(u,v){
    u=(u+width*2-.5)%width;v=limit(v-.5,0,height-1)
    const x=u|0,y=v|0,fx=(u-x)*256|0,fy=(v-y)*256|0
    const i=y*width+x,j=x===width-1?i-x:i+1,k=y===height-1?0:width
    return mix(mix(data[i],data[j],fx),mix(data[i+k],data[j+k],fx),fy)
  }
  function draw(){
    raf=0
    const W=canvas.clientWidth,H=canvas.clientHeight
    if(!W||!H)return
    const ratio=Math.min(1.75,devicePixelRatio,Math.sqrt((active?178000:1420000)/(W*H)))
    const w=Math.ceil(W*ratio),h=Math.ceil(H*ratio)
    if(!buffer||w!==canvas.width||h!==canvas.height){
      canvas.width=w;canvas.height=h
      buffer=out.createImageData(w,h)
      target=new Uint32Array(buffer.data.buffer)
    }
    const ca=Math.cos(pitch),sa=Math.sin(pitch),f=vertical?h/2/Math.tan(vertical/2):Math.max(w,h)/2/Math.tan(fov/2)
    const U=width/(2*Math.PI),V=height/Math.PI
    for(let y=0;y<h;y++){
      const v=h/2-y,flat=f*ca-v*sa,up=f*sa+v*ca
      let a,b
      for(let x=0;x<w+6;x+=6){
        const q=x-w/2
        const u=(Math.atan2(q,flat)+yaw)*U+width/2
        const j=height/2-Math.atan2(up,Math.hypot(q,flat))*V
        if(x){
          const da=(u-a-width*Math.round((u-a)/width))/6,db=(j-b)/6
          for(let l=x-6;l<Math.min(x,w);l++){
            target[y*w+l]=controlled&&!active?sample(a,b):data[limit(Math.floor(b),0,height-1)*width+Math.floor((a+width*2)%width)]
            a+=da;b+=db
          }
        }
        a=u;b=j
      }
    }
    out.putImageData(buffer,0,0)
    canvas.dataset.ready='true'
  }
  function change(dx=0,dy=0,df=0){
    yaw=(yaw+dx)%(Math.PI*2)
    fov=limit(fov+df,.55,1.75)
    pitch=limit(pitch+dy,-.66,.66)
    active=true
    if(!raf)raf=requestAnimationFrame(draw)
    clearTimeout(timer)
    timer=setTimeout(()=>{active=false;draw()},130)
  }
  if(controlled)return {
    aim(h,p,v,now=false){
      yaw=h;pitch=p;vertical=v*Math.PI/180
      if(now){active=false;draw()}
      else change()
    },
    stop(){cancelAnimationFrame(raf);clearTimeout(timer)}
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return
    start=[e.clientX,e.clientY,e.pointerId]
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(e.pointerId!==start?.[2])return
    const factor=fov/Math.max(canvas.clientHeight,canvas.clientWidth)
    change((start[0]-e.clientX)*factor,(e.clientY-start[1])*factor)
    start=[e.clientX,e.clientY,e.pointerId]
  }
  canvas.onlostpointercapture=()=>{start=null}
  canvas.onwheel=e=>{if(!e.ctrlKey){e.preventDefault();change(0,0,e.deltaY*.001)}}
  const sizes=new ResizeObserver(()=>change())
  sizes.observe(canvas)
  draw()
  return {change,stop(){cancelAnimationFrame(raf);clearTimeout(timer);sizes.disconnect()}}
}
