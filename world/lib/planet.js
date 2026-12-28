// Orthographic ray / sphere intersection. Both engines and the picker use the
// same local basis (east, north, outward). Longitudes increase to the east.
const rad = Math.PI / 180, pad = 1.14
const {sin, cos, asin, atan2, sqrt, abs, min, max} = Math
export const clamp = (x, a, b) => min(b, max(a, x))
export const wrap = x => ((x + 180) % 360 + 360) % 360 - 180
export const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')??{matches:true}
export function project(p, lat, lon) {
  const a = lat*rad, b = p.lat*rad, l = (p.lon-lon)*rad
  return [cos(b)*sin(l), cos(a)*sin(b)-sin(a)*cos(b)*cos(l), sin(a)*sin(b)+cos(a)*cos(b)*cos(l)]
}
export function unproject(x, y, lat, lon) {
  const a = lat*rad, rr = x*x+y*y
  if (rr > 1) return
  const z = sqrt(1-rr)
  return {lat:asin(clamp(y*cos(a)+z*sin(a),-1,1))/rad, lon:wrap(lon+atan2(x,z*cos(a)-y*sin(a))/rad)}
}
export function distance(a,b) {
  return Math.round(6371.0088 * Math.acos(clamp(project(a,b.lat,b.lon)[2],-1,1)))
}
// Approximate subsolar position for the optional solar clock, in UTC.
export function sunAt(time) {
  const date = new Date(time), mins = date.getUTCHours()*60+date.getUTCMinutes()
  const day = (time-Date.UTC(date.getUTCFullYear(),0,1))/86400000
  const f = 2*Math.PI/365 * (day-.5)
  const eq = 229.18*(.000075+.001868*cos(f)-.032077*sin(f)-.014615*cos(2*f)-.040849*sin(2*f))
  return {lat:(.006918-.399912*cos(f)+.070257*sin(f)-.006758*cos(2*f)+.000907*sin(2*f)-.002697*cos(3*f)+.00148*sin(3*f))/rad,
    lon:wrap(180-(mins+eq)/4)}
}

const fragment = `#version 300 es
precision highp float;
uniform sampler2D day,night,cloud,land,palette;
uniform vec3 sun, center;
uniform float layer, picked, borders;
in vec2 point;
out vec4 outColor;
const float pi=3.14159265359;
float cell(vec2 at) { return floor(texture(land,at).r*255.+.5); }
void main() {
  vec2 p=point*1.14/center.z;
  float r=length(p);

  float flare=max(0.,dot(p/max(r,.001),sun.xy));
  vec3 air=mix(vec3(.065,.28,.59),vec3(.23,.73,1.),flare);
  if(r>1.) {
    float h=(r-1.)*center.z;
    float halo=(exp(-h*31.)*.62+exp(-h*155.)*.86+exp(-h*13.)*.18)*(.42+flare*.94);
    outColor=vec4(air+vec3(.56,.52,.33)*exp(-h*220.)*flare, min(halo,1.)*(1.-smoothstep(0.,.14,h)));
    return;
  }
  float z=sqrt(max(0.,1.-r*r));
  vec3 n=vec3(p,z);
  float a=center.x;
  vec2 uv=vec2(.5+(center.y+atan(p.x,z*cos(a)-p.y*sin(a)))/(2.*pi),
               .5-asin(clamp(p.y*cos(a)+z*sin(a),-1.,1.))/pi);
  // Blend across the date line without a false high mip level at the seam.
  vec2 du=clamp(dFdx(uv),-.004,.004), dv=clamp(dFdy(uv),-.004,.004);
  vec3 terrain=textureGrad(day,uv,du,dv).rgb;
  vec3 cities=textureGrad(night,uv,du,dv).rgb;
  float clouds=textureGrad(cloud,uv,du,dv).r;
  float shadow=textureGrad(cloud,uv+vec2(-.0008,-.00065),du,dv).r;
  float water=smoothstep(.04,.20,terrain.b-terrain.r);
  vec3 ocean=vec3(.017,.077,.155)+vec3(.04,.23,.33)*max(0.,(terrain.g-.15)*3.);
  vec3 ground=mix(pow(terrain,vec3(1.05,1.,1.04))*vec3(1.,1.06,1.04),ocean,water);
  float light=dot(n,sun);
  float sunlight=smoothstep(-.17,.23,light);
  float diffuse=.235+.95*sqrt(max(light,0.));
  float shine=pow(max(0.,dot(n,normalize(sun+vec3(0,0,1.001)))),44.)*water;
  ground=ground*(1.-shadow*.35)+vec3(.24,.48,.65)*shine;
  ground=mix(ground,vec3(1.),smoothstep(.045,.97,clouds)*.81);
  vec3 evening=cities*vec3(2.55,1.67,1.11)+vec3(.006,.016,.034)+.038*clouds;
  vec3 color=mix(evening,ground*diffuse,sunlight);
  color+=vec3(.045,.12,.245)*pow(1.-z,1.8);
  float id=cell(uv);
  if (id>0. && id<255.) {
    vec4 metric=texelFetch(palette,ivec2(int(id),0),0);
    if(layer>0.5) color=mix(color,metric.rgb*(.65+.35*z),metric.a);
    if(id==picked) color=mix(color,vec3(.19,1.,.75),.36);
    if(borders>0. || id==picked || layer>0.5) {
      float line=step(.5,max(max(abs(id-cell(uv+du)),abs(id-cell(uv+dv))),
                         max(abs(id-cell(uv-du)),abs(id-cell(uv-dv)))));
      color=mix(color,vec3(.76,.99,1.),line*(id==picked?.98:.31));
    }
  }
  color+=air*(.40+.80*flare)*pow(1.-z,5.);
  color+=vec3(.82,.93,1.)*pow(1.-z,12.)*(.25+flare*.75);
  outColor=vec4(color,1.);
}`

export function gpu(canvas, gl, images, cells) {
  const prog = gl.createProgram()
  function compile(kind, code) {
    const shader=gl.createShader(kind)
    gl.shaderSource(shader,code)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(prog,shader)
    gl.deleteShader(shader)
  }
  compile(gl.VERTEX_SHADER,`#version 300 es
    out vec2 point;
    void main() {
      point = vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
      gl_Position=vec4(point,0,1);
    }`)
  compile(gl.FRAGMENT_SHADER,fragment)
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog))
  gl.useProgram(prog)
  const uniform = key=>gl.getUniformLocation(prog,key)
  for(const [i,name] of ['day','night','cloud','land','palette'].entries()){
    gl.activeTexture(gl.TEXTURE0+i)
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,i<3?gl.LINEAR:gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,i<3?gl.LINEAR_MIPMAP_LINEAR:gl.NEAREST)
    if(i<3){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,images[i])
      gl.generateMipmap(gl.TEXTURE_2D)
    }else if(i===3)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,4096,2048,0,gl.RED,gl.UNSIGNED_BYTE,cells)
    gl.uniform1i(uniform(name),i)
  }
  const u=Object.fromEntries(['center','sun','picked','layer','borders'].map(k=>[k,uniform(k)]))
  let previous
  return (state, sun, moving)=>{
    const size = min(moving?850:1680,Math.round(state.size*min(2,state.dpr||globalThis.devicePixelRatio||1)))
    // A fresh HTML canvas is 300 × 150. A width-only check crops a 300px Earth.
    if(canvas.width!==size||canvas.height!==size)canvas.height=canvas.width=size
    gl.viewport(0,0,size,size)
    if(previous!==state.palette){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,1,0,gl.RGBA,gl.UNSIGNED_BYTE,state.palette)
      previous=state.palette
    }
    gl.uniform3f(u.center,state.lat*rad,state.lon*rad,state.zoom)
    gl.uniform3fv(u.sun,sun)
    gl.uniform1f(u.picked,state.highlight)
    gl.uniform1f(u.borders,state.borders?1:0)
    gl.uniform1f(u.layer,state.layer?1:0)
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
}

function cellAt(x,y){ return clamp(Math.floor(y*2048),0,2047)*4096+(Math.floor(x*4096)&4095) }
// A lower-resolution CPU renderer keeps navigation, data, and day/night usable
// even without a GPU. It draws only when the view changes.
export function software(canvas, images, cells){
  const ctx=canvas.getContext('2d')
  const textures=images.map(img=>{
    const temp=typeof document==='undefined'?new OffscreenCanvas(1536,768):document.createElement('canvas')
    temp.width=1536;temp.height=768
    const c=temp.getContext('2d')
    c.drawImage(img,0,0,1536,768)
    return c.getImageData(0,0,1536,768).data
  })
  // Only interpolate at rest when a texture texel is wider than a pixel.
  // Categorical land IDs stay discrete for picking and map layers.
  function sample(tex,k,right,down,dx,dy){
    return (tex[k]*(1-dx)+tex[k+right]*dx)*(1-dy)+
      (tex[k+down]*(1-dx)+tex[k+down+right]*dx)*dy
  }
  return (s,sun,moving)=>{
    const n=min(moving?220:630,Math.round(s.size)),radius=n*s.zoom/(2*pad)
    const interpolate=!moving&&s.zoom>1.15&&radius>240
    if(canvas.width!==n||canvas.height!==n) canvas.height=canvas.width=n
    const frame=ctx.createImageData(n,n), ca=cos(s.lat*rad),sa=sin(s.lat*rad)
    for(let i=0;i<n*n;i++){
      const x=(i%n-n/2)/radius,y=(n/2-Math.floor(i/n))/radius,r=x*x+y*y
      if(r>1)continue
      const z=sqrt(1-r), u=(1.5+(s.lon*rad+atan2(x,z*ca-y*sa))/(2*Math.PI))%1
      const v=.5-asin(clamp(y*ca+z*sa,-1,1))/Math.PI
      const col=Math.floor(u*1536),row=min(767,Math.floor(v*768))
      const index=(col+row*1536)*4
      const dx=u*1536-col,dy=v*768-row,right=col===1535?-1535*4:4,down=row===767?0:1536*4
      const cloud=interpolate?sample(textures[2],index,right,down,dx,dy):textures[2][index]
      const cell=cellAt(u,v),id=cells[cell],light=clamp(x*sun[0]+y*sun[1]+z*sun[2],0,1)
      const edge=s.borders && (id!==cells[cell+1]||id!==cells[cell+4096])
      const shade=sqrt(light),rim=(1-z)**4*58
      for(let j=0;j<3;j++){
        const day=interpolate?sample(textures[0],index+j,right,down,dx,dy):textures[0][index+j]
        const night=interpolate?sample(textures[1],index+j,right,down,dx,dy):textures[1][index+j]
        let c=(day+cloud*.46)*shade+night*(1-light)+rim*(j+1)
        if(id && id!==255 && s.layer && s.palette[id*4+3]) c=.27*c+.73*s.palette[id*4+j]
        if(id===s.highlight&&id)c=.62*c+[15,97,76][j]
        frame.data[i*4+j]=edge?175:c
      }
      frame.data[i*4+3]=255
    }
    ctx.putImageData(frame,0,0)
  }
}

async function loadRaster(){
  const raw=new Uint8Array(await (await fetch('./lib/land.rle')).arrayBuffer())
  const cells=new Uint8Array(4096*2048)
  let offset=0
  for(let i=0;i<raw.length;i+=3){
    const len=raw[i+1]+256*raw[i+2]
    cells.fill(raw[i],offset,offset+len)
    offset+=len
  }
  if(offset!==cells.length)throw Error('Land raster')
  return cells
}
export class Planet {
  lat=22;lon=28;zoom=1;highlight=0;borders=false;layer=false;time=null
  palette=new Uint8Array(1024)
  constructor(host,actions){
    this.host=host
    this.canvas=host.querySelector('canvas')
    this.actions=actions
    this.observer=new ResizeObserver(()=>{this.size=this.host.clientWidth;this.paint()})
    this.observer.observe(host)
    this.size=host.clientWidth
    this.input()
  }
  async load(){
    const forceCPU=new URLSearchParams(location.search).has('lite')
    const lean=forceCPU||navigator.connection?.saveData||innerWidth<600
    const raster=loadRaster()
    if(this.canvas.transferControlToOffscreen&&globalThis.Worker&&globalThis.createImageBitmap){
      try{
        const [cells,...blobs]=await Promise.all([raster,...['daymap','nightmap','clouds'].map(async name=>{
          const response=await fetch('./media/'+name+(lean?'-small':'')+'.webp')
          if(!response.ok)throw Error('Globe texture')
          return response.blob()
        })])
        this.cells=cells
        await this.offscreen(blobs,forceCPU)
        return
      }catch{
        // A browser can support canvas transfer but lack a usable worker context.
      }
    }
    return this.inline(await raster,forceCPU)
  }
  offscreen(blobs,lite){
    return new Promise((resolve,reject)=>{
      const worker=new Worker(new URL('./orbit-worker.js',import.meta.url),{type:'module'})
      let active=true,started=false,busy=false,next
      const timer=setTimeout(restore,10000)
      const planet=this
      function restore(){
        if(!active)return
        active=false
        clearTimeout(timer)
        worker.terminate()
        planet.renderer=null
        const replacement=document.createElement('canvas')
        planet.canvas.replaceWith(replacement)
        planet.canvas=replacement
        delete planet.host.dataset.engine
        if(started)planet.inline(planet.cells,lite).catch(err=>console.error(err))
        else reject(Error('Using in-page globe'))
      }
      function send(){
        if(!active||busy||!next)return
        busy=true
        worker.postMessage(next)
        next=null
      }
      worker.onerror=e=>{e.preventDefault();restore()}
      worker.onmessageerror=restore
      worker.onmessage=({data})=>{
        if(!active)return
        if(data==='fallback')return restore()
        if(data==='initialized'){
          this.renderer=({lat,lon,zoom,size,highlight,layer,borders,palette},sun,moving)=>{
            // While the worker is drawing, keep just the latest requested pose.
            next={state:{lat,lon,zoom,size,highlight,layer,borders,palette,dpr:devicePixelRatio},sun,moving}
            send()
          }
          if(this.size>0)this.paint()
          else this.renderer({...this,size:1},[0,0,1],false)
          return
        }
        if(!started){
          started=true
          clearTimeout(timer)
          this.host.dataset.thread='worker'
          this.host.dataset.engine=data
          resolve()
        }
        busy=false
        send()
      }
      try{
        const canvas=this.canvas.transferControlToOffscreen()
        worker.postMessage({canvas,lite,blobs,cells:this.cells},[canvas])
      }catch{restore()}
    })
  }
  async inline(cells,forceCPU){
    this.host.dataset.thread='page'
    const gl=!forceCPU && this.canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,depth:false})
    const small=!gl||navigator.connection?.saveData||innerWidth<600||gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096
    const images=await Promise.all(['daymap','nightmap','cloud'].map(async name=>{
      const img=new Image()
      img.src='./media/'+(name==='cloud'?'clouds':name)+(small?'-small':'')+'.webp'
      await img.decode()
      return img
    }))
    this.cells=cells
    const fallback=()=>{
      if(gl && this.canvas.parentNode){
        const copy=document.createElement('canvas')
        this.canvas.replaceWith(copy)
        this.canvas=copy
      }
      this.renderer=software(this.canvas,images,cells)
      this.host.dataset.engine='2d'
      this.paint()
    }
    if(!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096)return fallback()
    else try{
      this.renderer=gpu(this.canvas,gl,images,cells)
      this.canvas.addEventListener('webglcontextlost',fallback,{once:true})
      this.host.dataset.engine='3d'
    }catch(error){console.warn(error);return fallback()}
    this.paint()
  }
  paint(moving=false){
    if (!this.renderer || this.size<1) return
    const sun=this.time===null?[-.773,.481,.414]:project(sunAt(this.time),this.lat,this.lon)
    this.renderer(this,sun,moving)
    this.actions.draw(this)
  }
  xy(point){
    const [x,y,z]=project(point,this.lat,this.lon)
    const r=this.size*this.zoom/(2*pad)
    return [this.size/2+r*x,this.size/2-r*y,z]
  }
  center(){return this.cells?.[cellAt(.5+this.lon/360,.5-this.lat/180)]}
  hit(e){
    const rect=this.host.getBoundingClientRect()
    const cx=((e.clientX-rect.left)/rect.width-.5)*2*pad/this.zoom
    const cy=(.5-(e.clientY-rect.top)/rect.height)*2*pad/this.zoom
    const geo=unproject(cx,cy,this.lat,this.lon)
    return geo && this.cells ? { ...geo,value:this.cells[cellAt(.5+geo.lon/360,.5-geo.lat/180)] } : null
  }
  fly(point,zoom=1,duration=950){
    cancelAnimationFrame(this.frame)
    const from=[this.lat,this.lon,this.zoom],dLon=wrap(point.lon-this.lon),dLat=point.lat-this.lat
    const start=performance.now(),goal=clamp(zoom,.7,3)
    const animate=now=>{
      const t=duration && !reduce.matches?clamp((now-start)/duration,0,1):1
      const u=t*t*(3-2*t)
      this.lat=from[0]+u*dLat
      this.lon=wrap(from[1]+u*dLon)
      this.zoom=from[2]+(goal-from[2])*u-(abs(dLon)>45?.25:0)*sin(Math.PI*u)
      this.paint(t<1)
      if(t<1)this.frame=requestAnimationFrame(animate)
    }
    animate(start)
  }
  // Sample the journey by distance. The camera steps back at mid-flight to
  // reveal the arc and caps its approach to avoid over-zooming the raster.
  follow(track,progress,moving=false){
    cancelAnimationFrame(this.frame)
    const t=clamp(progress,0,1),p=along(track,t)
    this.lat=p.lat
    this.lon=p.lon
    this.zoom=1.08+.54*Math.pow(Math.cos(Math.PI*t),4)
    this.paint(moving)
  }
  input(){
    const host=this.host,pointers=new Map()
    let moved=false,span,scheduled=0,settle
    const separation=()=>{const [a,b]=pointers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
    const redraw=()=>{
      if(!scheduled) scheduled=requestAnimationFrame(()=>{scheduled=0;this.paint(true)})
      clearTimeout(settle)
      settle=setTimeout(()=>this.paint(),150)
    }
    host.onpointerdown=e=>{
      if(e.button!==0||e.target.closest('button'))return
      cancelAnimationFrame(this.frame)
      pointers.set(e.pointerId,e)
      host.setPointerCapture(e.pointerId)
      moved=pointers.size>1
      if(pointers.size===2) span=separation()
      host.classList.add('grabbing')
    }
    host.onpointermove=e=>{
      const last=pointers.get(e.pointerId)
      if(!last){if(!pointers.size && e.pointerType==='mouse')this.actions.hover(this.hit(e),e);return}
      const dx=e.clientX-last.clientX,dy=e.clientY-last.clientY
      if(!moved&&Math.hypot(dx,dy)<4)return
      moved=true
      pointers.set(e.pointerId,e)
      if(pointers.size===2){
        const next=separation()
        if(span)this.zoom=clamp(this.zoom*next/span,.7,3)
        span=next
      }else{
        this.lon=wrap(this.lon-dx*155/(this.size*this.zoom))
        this.lat=clamp(this.lat+dy*155/(this.size*this.zoom),-87,87)
      }
      this.actions.hover(null,e)
      redraw()
    }
    host.onpointerleave=e=>this.actions.hover(null,e)
    host.onpointercancel=host.onpointerup=e=>{
      if(!pointers.delete(e.pointerId))return
      if(pointers.size===0)host.classList.remove('grabbing')
      if(!moved && e.type==='pointerup'){
        const coord=this.hit(e)
        if(coord)this.actions.select(coord)
      }
    }
    host.onwheel=e=>{
      if(!this.actions.full()||e.ctrlKey)return
      e.preventDefault();cancelAnimationFrame(this.frame)
      this.zoom=clamp(this.zoom*Math.exp(-e.deltaY*.0012),.7,3)
      redraw()
    }
    let keyBurst=0
    host.onkeydown=e=>{
      if(e.target!==host)return
      const d=12/this.zoom
      const steps={ArrowLeft:[0,-d],ArrowRight:[0,d],ArrowUp:[d,0],ArrowDown:[-d,0],'+':[0,0],'-':[0,0]}
      if(e.key==='Enter'&&this.cells){
        e.preventDefault()
        this.actions.select({lat:this.lat,lon:this.lon,value:this.cells[cellAt(.5+this.lon/360,.5-this.lat/180)]})
      }else if(Object.hasOwn(steps,e.key)){
        e.preventDefault()
        const [y,x]=steps[e.key]
        const point={lat:clamp(this.lat+y,-87,87),lon:this.lon+x}
        const zoom=this.zoom*(e.key==='+'?1.3:e.key==='-'?.77:1)
        if(reduce.matches&&this.actions.full()){
          // Avoid queuing full-resolution terrain renders for a burst of
          // discrete keyboard steps. Enter still sees the new point now.
          cancelAnimationFrame(this.frame)
          this.lat=point.lat
          this.lon=wrap(point.lon)
          this.zoom=clamp(zoom,.7,3)
          const now=performance.now()
          if(!keyBurst||now-keyBurst>128)keyBurst=now
          const deadline=Math.min(keyBurst+100,now+48)
          const settleKeys=t=>{
            if(t<deadline)this.frame=requestAnimationFrame(settleKeys)
            else{keyBurst=0;this.paint()}
          }
          this.frame=requestAnimationFrame(settleKeys)
        }else this.fly(point,zoom,160)
      }
    }
  }
}

// Spherical interpolation along the minor great-circle arc. Geographic
// coordinates remain valid across the antimeridian.
export function arc(a,b){
  const u=project(a,0,0),v=project(b,0,0)
  const angle=Math.acos(clamp(u[0]*v[0]+u[1]*v[1]+u[2]*v[2],-1,1))
  if(Math.abs(sin(angle))<1e-8)return [a,b]
  return Array.from({length:101},(_,i)=>{
    const x=sin(angle*(1-i/100))/sin(angle),y=sin(angle*i/100)/sin(angle)
    return {lat:asin(clamp(u[1]*x+v[1]*y,-1,1))/rad,lon:atan2(u[0]*x+v[0]*y,u[2]*x+v[2]*y)/rad}
  })
}

// Interpolate adjacent arc samples over the short longitude interval.
// In particular, never swing the camera across Greenwich at the dateline.
export function along(track,t){
  const pos=clamp(t,0,1)*(track.length-1)
  const i=Math.floor(pos),a=track[i],b=track[i+1]||a
  return {lat:a.lat+(b.lat-a.lat)*(pos-i),lon:wrap(a.lon+wrap(b.lon-a.lon)*(pos-i))}
}

// Geographic locus at a fixed angular distance from one guess, not a circle
// in screen space. Its projection yields the challenge's visible range arcs.
export function equidistant(origin,km){
  const a=origin.lat*rad,d=km/6371.0088
  return Array.from({length:161},(_,i)=>{
    const b=i*Math.PI/80
    const lat=asin(clamp(sin(a)*cos(d)+cos(a)*sin(d)*cos(b),-1,1))
    return {lat:lat/rad, lon:origin.lon+atan2(sin(b)*sin(d)*cos(a),cos(d)-sin(a)*sin(lat))/rad}
  })
}
