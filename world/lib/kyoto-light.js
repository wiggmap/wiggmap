// A 360° environment and an optional rectilinear high frequency plate. Angles
// describe the *capture*, independent of viewport, device and viewing direction.
// No image generation, tracking or server-side renderer at runtime.
const rad=Math.PI/180
const axes={
  start:[0,1],lantern:[0,1],curtain:[-90,0],door:[-90,0],tea:[0,-14],
  lattice:[0,1],paper:[0,1],cross:[0,1],knot:[0,1],cotton:[0,1],
  kiln:[90,0],sill:[90,0],shop:[90,-6],bell:[0,3],tower:[0,16],
  garden3:[-90,0],garden2:[-90,0],garden1:[-90,0],garden:[-110,0],
  water3:[90,0],water2:[90,0],water1:[90,0],water:[90,-6]
}
export const detailed=id=>Object.hasOwn(axes,id)
export const pilot=Object.keys(axes)
const plateTan=Math.tan(37.5*rad)
const limit=(n,min,max)=>Math.min(max,Math.max(min,n))
export const initial=p=>({tea:0,door:-90,shop:90,sill:90,water:90,garden:-110,bridge:150,bank:40,cedar:180})[p.id]*rad||0
export const lift=p=>(({tower:23,bell:9,kiln:5,tea:-12,shop:-6,water:-6,garden:0})[p.id]??1)*rad
const extra={
  start:['west','east','south'],curtain:['north','east','south'],door:['east','south'],tea:['east','west','south'],
  kiln:['north','west','south'],sill:['west'],shop:['west','potter','south'],cross:['west','east','south']
}
const secondary={
  north:[0,1],south:[180,0],east:[90,0],west:[-90,0],potter:[0,-12]
}
export const plates=Object.fromEntries(pilot.map(id=>{
  const sides=extra[id]||(id.startsWith('garden')?['east']:id.startsWith('water')?['west']:['south'])
  const all=[{key:id,axis:axes[id]},...sides.map(side=>({
    key:side==='potter'?side:id+'-'+side,
    axis:side==='south'&&['tea','door','shop'].includes(id)?[180,-12]:
      id==='tea'&&side==='west'?[-96,0]:id==='shop'&&side==='west'?[-103,0]:secondary[side]
  }))]
  return [id,all.map(({key,axis:[h,v]})=>({key,h:h*rad,v:v*rad}))]
}))
for(const id of ['gate4','gate5','cedar4'])plates[id]=[{key:id+'-south',h:Math.PI,v:0}]
export function closestPlate(id,yaw){
  const tile=plates[id]?.reduce((a,b)=>Math.cos(yaw-a.h)>=Math.cos(yaw-b.h)?a:b)
  return tile&&Math.cos(yaw-tile.h)>.07?tile:null
}
const basis=(yaw,pitch)=>[Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch)]
const surfaceFrame=(w,h,pose,travel)=>{
  const {heading,pitch,fov}=pose
  const forward=Math.cos(travel?.h||0),right=Math.sin(travel?.h||0),d=travel?.d||0
  return {tangent:Math.tan(fov*rad/2),aspect:w/h,view:basis(heading,pitch),offset:[right*d,forward*d,forward,right]}
}
function source(image){
  const c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true})
  const w=c.width=image.naturalWidth||image.width,h=c.height=image.naturalHeight||image.height
  ctx.drawImage(image,0,0)
  const pixels=new Uint32Array(ctx.getImageData(0,0,w,h).data.buffer)
  c.width=c.height=0
  return {w,h,pixels}
}
// 8-bit fixed point interpolation, including wraparound across the rear meridian.
function mix(a,b,t){
  const s=256-t
  return (((((a&0xff00ff)*s+(b&0xff00ff)*t)>>>8)&0xff00ff)|
    ((((a&0xff00)*s+(b&0xff00)*t)>>>8)&0xff00)|0xff000000)
}
function sample({w,h,pixels},u,v,fast){
  if(u<0)u+=w
  if(u>=w)u-=w
  v=limit(v,0,h-1)
  const x=u|0,y=v|0,i=y*w+x
  if(fast)return pixels[i]
  const j=x===w-1?i-x:i+1,k=y===h-1?0:w,fx=(u-x)*256|0,fy=(v-y)*256|0
  return mix(mix(pixels[i],pixels[j],fx),mix(pixels[i+k],pixels[j+k],fx),fy)
}
function software(canvas){
  const ctx=canvas.getContext('2d',{alpha:false})
  let base,frame,pixels
  const tiles=[]
  function upload(img,slot){
    if(slot==null){base=source(img);tiles.length=0}
    else tiles[slot]=source(img)
  }
  function draw(w,h,camera,plate,fast){
    if(!base)return
    if(!frame||w!==canvas.width||h!==canvas.height){
      canvas.width=w;canvas.height=h
      frame=ctx.createImageData(w,h)
      pixels=new Uint32Array(frame.data.buffer)
    }
    const {view:[ch,sh,cp,sp],offset:[ox,oz,dz,dx],tangent}=camera
    const [ca,sa,cb,sb]=plate[0],[ca2,sa2,cb2,sb2]=plate[1]
    const one=tiles[0],two=tiles[1]
    const f=h/2/tangent,U=base.w/(2*Math.PI),V=base.h/Math.PI
    // Interpolate small scanline spans, including the homogeneous plate
    // coordinates. Only sample two textures in the narrow overlap.
    const span=fast?8:5
    for(let j=0;j<h;j++){
      const sy=h/2-j-.5,z=cp*f-sy*sp,y=sp*f+sy*cp
      let u=0,v=0,left=0,frontZ=0
      for(let i=0;i<w+span;i+=span){
        const x=i+.5-w/2
        let rx=ch*x+sh*z,rz=ch*z-sh*x
        if(ox||oz){
          const side=rx*dz-rz*dx,front=rx*dx+rz*dz
          const inv=Math.max(-y/1.56,Math.abs(side)/3.4,Math.abs(front)/24)
          rx+=ox*inv;rz+=oz*inv
        }
        const u1=base.w*.5+Math.atan2(rx,rz)*U-.5
        const v1=base.h*.5-Math.atan2(y,Math.hypot(rx,rz))*V-.5
        if(i){
          const du=(u1-u-base.w*Math.round((u1-u)/base.w))/span,dv=(v1-v)/span
          const second=two&&((rx+left)*(sa2-sa)+(rz+frontZ)*(ca2-ca)>0)
          const tile=second?two:one
          const co=second?ca2:ca,si=second?sa2:sa,ct=second?cb2:cb,st=second?sb2:sb
          const along=left*si+frontZ*co,step=((rx-left)*si+(rz-frontZ)*co)/span
          let a=(left*co-frontZ*si)/(1.6*plateTan),b=(along*st-y*ct)/plateTan,c=along*ct+y*st
          const da=((rx-left)*co-(rz-frontZ)*si)/(1.6*plateTan*span),db=step*st/plateTan,dc=step*ct
          const last=Math.min(w,i)
          for(let k=i-span;k<last;k++){
            const edge=tile&&c>0?Math.max(Math.abs(a),Math.abs(b))/c:2
            let color
            if(edge>=1)color=sample(base,u,v,fast)
            else{
              const tx=(a/c*.5+.5)*(tile.w-1),ty=(b/c*.5+.5)*(tile.h-1)
              color=sample(tile,tx,ty,fast)
              if(edge>.81){
                const m=(edge-.81)/.19
                color=mix(color,sample(base,u,v,fast),m*m*(3-2*m)*256|0)
              }
            }
            pixels[w*j+k]=color
            u+=du;v+=dv;a+=da;b+=db;c+=dc
          }
        }
        u=u1;v=v1;left=rx;frontZ=rz
      }
    }
    ctx.putImageData(frame,0,0)
  }
  return {upload,draw,stop(){tiles.length=0;base=frame=pixels=null}}
}

// The GPU path draws one full-screen triangle. No depth buffer, shadow maps,
// third-party libraries or animation loop. The displacement is confined to
// a small radius around each capture origin. North is positive Z in this basis.
const vertex=`#version 300 es
out vec2 uv;
void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
  gl_Position=vec4(uv,0,1);
}`
const fragment=`#version 300 es
precision highp float;
uniform vec4 eye,plateA,plateB,offset;
uniform vec2 size;
uniform sampler2D pano,detailA,detailB;
uniform int count;
in vec2 uv;
out vec4 color;
void main(){
  vec2 s=uv*size;
  float y=eye.w+s.y*eye.z,z=eye.z-s.y*eye.w;
  vec2 r=vec2(eye.x*s.x+eye.y*z,eye.x*z-eye.y*s.x);
  float near=max(max(abs(dot(r,vec2(offset.z,-offset.w)))/3.4,
                     abs(dot(r,offset.wz))/24.),-y/1.56);
  r+=offset.xy*near;
  vec2 sphere=vec2(atan(r.x,r.y)*0.15915494309,-atan(y,length(r))*0.31830988618)+.5;
  color=texture(pano,sphere);
  bool second=count>1 && dot(r,plateB.yx-plateA.yx)>0.;
  vec4 plate=second?plateB:plateA;
  float along=dot(r,plate.yx),depth=along*plate.z+y*plate.w;
  if(count>0 && depth>0.){
    vec2 p=vec2((r.x*plate.x-r.y*plate.y)/1.6,along*plate.w-y*plate.z)/(depth*${plateTan});
    float edge=max(abs(p.x),abs(p.y));
    if(edge<1.) color=mix(second?texture(detailB,p*.5+.5):texture(detailA,p*.5+.5),color,smoothstep(.81,1.,edge));
  }
}`
function hardware(canvas,gl){
  const program=gl.createProgram()
  function shader(kind,source){
    const s=gl.createShader(kind)
    gl.shaderSource(s,source);gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(program,s);gl.deleteShader(s)
  }
  shader(gl.VERTEX_SHADER,vertex);shader(gl.FRAGMENT_SHADER,fragment)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const loc=name=>gl.getUniformLocation(program,name)
  const eye=loc('eye'),tile=loc('plateA'),other=loc('plateB'),range=loc('size'),shift=loc('offset'),count=loc('count')
  const textures=['pano','detailA','detailB'].map((name,i)=>{
    const tex=gl.createTexture(),target=gl.TEXTURE_2D
    gl.activeTexture(gl.TEXTURE0+i)
    gl.bindTexture(target,tex)
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texParameteri(target,gl.TEXTURE_WRAP_S,i?gl.CLAMP_TO_EDGE:gl.REPEAT)
    gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texImage2D(target,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    gl.uniform1i(loc(name),i)
    return tex
  })
  return {
    upload(img,slot){
      gl.activeTexture(gl.TEXTURE0+(slot==null?0:slot+1))
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
    },
    draw(w,h,{view,offset,tangent,aspect},plate){
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
      gl.viewport(0,0,w,h)
      gl.uniform4fv(eye,view);gl.uniform4fv(shift,offset)
      gl.uniform1i(count,plate.count)
      gl.uniform4fv(tile,plate[0]);gl.uniform4fv(other,plate[1])
      gl.uniform2f(range,tangent*aspect,tangent)
      gl.drawArrays(gl.TRIANGLES,0,3)
    },
    stop(){
      for(const tex of textures)gl.deleteTexture(tex)
      gl.deleteProgram(program)
      if(!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }
}

export function lightLens(canvas,gpu,lite,fetchTile,actors){
  // This viewer stops drawing when idle. In WebKit discarding the drawing
  // buffer can leave a black frame or the preview on screen until the next
  // gesture, even when the sharp frame has been rendered. Limit its size below.
  const gl=gpu&&canvas.getContext('webgl2',{alpha:false,depth:false,stencil:false,
    antialias:false,preserveDrawingBuffer:true,powerPreference:'low-power'})
  const driver=gl?hardware(canvas,gl):software(canvas)
  canvas.dataset.projector=gl?'webgl2':'canvas'
  let frame,settle,point,loading,refineTimer,neighbourTimer
  const plate=[basis(0,0),basis(0,0)],slots=[]
  function refine(tile,img,record){
    if(!img||slots.includes(tile)||!point)return
    // Keep the nearer neighbour around the seam. A turn must never throw
    // away the plate still covering the other half of the screen.
    const yaw=frame?.yaw||0
    const index=slots.length<2?slots.length:Math.cos(yaw-slots[1].h)>Math.cos(yaw-slots[0].h)?0:1
    actors?.refine(tile,record,slots[index])
    slots[index]=tile;plate[index]=basis(tile.h,tile.v);plate.count=slots.length
    driver.upload(img,index)
    canvas.dataset.detail=slots.map(x=>x.key).join(' ')
  }
  function select(tile){
    if(!tile||slots.includes(tile)||loading===tile)return
    const record=fetchTile(tile)
    if(!record)return
    if(record.tile){refine(tile,record.tile,record);return}
    loading=tile
    record.ready.then(img=>{
      if(loading!==tile)return
      loading=null
      if(img&&point&&tile===closestPlate(point,frame?.yaw||0)){
        refine(tile,img,record);redraw(false)
      }
    })
  }
  // A cold link near the seam can frame the shopkeeper while its closest
  // plate is the one facing west. Keep the north plate present as well.
  function neighbour(){
    if(!actors||!point||!frame||loading)return
    const yaw=frame.yaw
    if(Math.cos(yaw)<.25)return
    const north=plates[point]?.find(p=>p.h===0)
    if(!north||slots.includes(north))return
    const record=fetchTile(north)
    if(!record)return
    const id=point
    record.ready.then(img=>{
      if(!img||point!==id||Math.cos(frame.yaw)<.25||slots.includes(north))return
      refine(north,img,record);redraw(false)
    })
  }
  function redraw(fast){
    const W=canvas.clientWidth,H=canvas.clientHeight
    if(!W||!H||!frame||!point)return
    const budget=gl?(lite?880000:2240000):fast?(lite?134000:290000):(lite?880000:1880000)
    const r=Math.min(devicePixelRatio,1.8,Math.sqrt(budget/(W*H)))
    const w=Math.ceil(W*r),h=Math.ceil(H*r)
    driver.draw(w,h,frame,plate,fast)
    canvas.dataset.ready='true'
  }
  return {
    install(id,base,yaw){
      actors?.install(id)
      point=id
      slots.length=0;plate.count=0;loading=null
      clearTimeout(refineTimer)
      delete canvas.dataset.detail
      driver.upload(base)
      select(closestPlate(id,yaw))
    },
    aim(pose,travel,still=false){
      actors?.aim(pose,travel)
      frame=surfaceFrame(canvas.clientWidth,canvas.clientHeight,pose,travel)
      frame.yaw=pose.heading
      const tile=closestPlate(point,pose.heading)
      clearTimeout(refineTimer)
      if(tile&&!slots.includes(tile)&&loading!==tile)
        refineTimer=setTimeout(()=>{select(tile);if(slots.includes(tile))redraw(false)},65)
      clearTimeout(neighbourTimer)
      if(tile&&tile.h!==0)neighbourTimer=setTimeout(neighbour,210)
      clearTimeout(settle)
      redraw(!gl&&!still)
      if(!gl&&!still)settle=setTimeout(()=>redraw(false),105)
    },
    snapshot(){
      if(!actors)return
      const photos=slots.map(tile=>actors.portrait(tile))
      if(!photos.some(Boolean))return
      photos.forEach((p,i)=>{if(p)driver.upload(p.copy,i)})
      redraw(false)
      photos.forEach((p,i)=>{if(p)driver.upload(p.tile,i)})
    },
    stop(){
      clearTimeout(settle);clearTimeout(refineTimer);clearTimeout(neighbourTimer)
      point=null;actors?.stop();driver.stop()
    }
  }
}
