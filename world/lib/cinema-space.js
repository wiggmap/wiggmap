// Real-time textured sets. World axes x east, y up, s north, metres.
// The static scenery, its mirror pass and the dynamic performers share one
// pinhole and one depth field. An idle camera never redraws the architecture.
const head=`#version 300 es
precision highp float;
`
const view=`
uniform vec3 eye;
uniform vec4 aim,sun;
uniform vec2 lens;
uniform float mirror;
uniform float slope;
uniform float dusk;
vec3 ray(vec2 uv) {
  vec2 p=uv*lens;
  float z=aim.z-p.y*aim.w;
  return vec3(aim.x*p.x+aim.y*z,aim.w+p.y*aim.z,aim.x*z-aim.y*p.x);
}
vec4 project(vec3 r){
  float z=dot(r.xz,aim.yx);
  float d=z*aim.z+r.y*aim.w;
  return vec4(dot(r.xz,vec2(aim.x,-aim.y))/lens.x,
              (r.y*aim.z-z*aim.w)/lens.y,d-.08,d);
}
vec3 develop(vec3 c,vec3 r){
  float d=1.-dot(sun.xyz,r);
  vec3 glow=vec3(30,16,6)*(.0028*sun.w/(.003+max(0.,d)));
  vec3 lit=(c*vec3(1.04,1.055,1.09)+vec3(1,1,2)+glow)/255.;
  if(dusk>0.){
    float lamp=smoothstep(.04,.31,lit.r-lit.b)*smoothstep(.48,1.,lit.r);
    vec3 night=lit*vec3(.23,.325,.51)+vec3(.015,.018,.035);
    lit=mix(lit,mix(night,lit*vec3(1.14,.91,.69),lamp),dusk);
  }
  return lit;
}
`
const wallV=head+view+`
layout(location=0) in vec3 origin;
layout(location=1) in vec3 span;
layout(location=2) in vec3 drop;
layout(location=3) in vec2 st;
layout(location=4) in vec2 material;
out vec3 local;
out vec2 uv;
flat out vec2 surface;
void main(){
  vec3 p=origin+span*st.x+drop*st.y;
  if(material.x==3.){
    vec3 anchor=origin+material.y*span;
    vec2 delta=anchor.xz-eye.xz;
    p.xz=anchor.xz+normalize(vec2(delta.y,-delta.x))*(st.x-material.y)*length(span);
  }
  uv=st;
  surface=material;
  p.y=p.y*mirror+p.z*slope;
  local=p-eye;
  gl_Position=project(local);
}
`
const wallF=head+view+`
in vec3 local;
in vec2 uv;
flat in vec2 surface;
uniform sampler2D sheet;
out vec4 color;
void main(){
  float type=surface.x;
  vec4 texel=texture(sheet,uv);
  vec3 rgb=255.*texel.rgb*(type==3.?1.:surface.y);
  float a=texel.a;
  vec2 edge=min(uv,1.-uv);
  if(type==4.)a*=min(1.,min(edge.y*10.,edge.x*5.));
  if(type==2.)a*=smoothstep(0.,1.,min(min(uv.y*3.35,(1.-uv.y)*10.),edge.x*6.));
  if(a<((type>=2.&&type<=4.)?.006:.14))discard;
  if(type==1.||type==5.){
    float s=eye.z+local.z;
    float light=.92+.08*sin(s*1.1+.5*uv.y)+.065*sin(s*.63+uv.y*1.7);
    light*=.6+.4*min(1.,edge.x*40.);
    light*=.62+.38*min(1.,uv.y*6.);
    light*=.56+.44*min(1.,(1.-uv.y)*10.);
    rgb*=light;
  }
  float dist=length(local);
  rgb=mix(rgb,vec3(175,149,136),clamp((dist-4.)*.0031,0.,.62));
  color=vec4(develop(rgb,normalize(local)),a);
}
`
const full=head+`
out vec2 uv;
void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,1.,1.);
}
`
const horizon=head+view+`
uniform sampler2D sky,paving,shine,shade;
uniform vec4 extent;
uniform vec2 pavingScale;
in vec2 uv;
out vec4 color;
float noiseAt(vec2 grid){
  vec3 a=fract(vec3(floor(grid).xyx)*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z)-.5;
}
void main(){
  vec3 r=normalize(ray(2.*uv-1.));
  float down=r.y-r.z*slope;
  vec2 p=eye.xz-r.xz*((eye.y-eye.z*slope)/min(-.0001,down));
  bool road=mirror>0. && down<-.001 && p.x>=extent.x && p.x<=extent.y && p.y>=extent.z && p.y<=extent.w;
  vec3 rgb;
  if(road){
    vec2 stone=p/pavingScale+vec2(.5,.884);
    vec3 base=texture(paving,stone).rgb*255.;
    float grain=base.g/88.;
    float n=.45*noiseAt(p*vec2(70,146))+.21*noiseAt(p*vec2(21,56));
    vec4 lighting=texture(shade,(p-extent.xz)/(extent.yw-extent.xz));
    vec3 wet=base*vec3(.86,.86,.93)*lighting.r;
    vec2 delta=vec2(n*.029+.007*(grain-1.),n*.02);
    vec3 refl=texture(shine,uv+delta).rgb;
    float spec=clamp(.105+.29*pow(1.+r.y,2.)+.087*n,0.,.58)*min(1.,grain*1.4);
    wet=mix(wet,refl*284.,spec);
    vec2 sunP=(r.xy-vec2(sun.x-delta.x,-sun.y))*vec2(7.5,4.6);
    float ridge=exp(-dot(sunP,sunP))*sun.w;
    wet+=vec3(94,66,34)*ridge*pow(min(1.6,grain),2.)*(1.+1.1*n);
    wet+=vec3(72,38,10)*min(2.,grain)*lighting.g*4.;
    rgb=wet*lighting.b;
  }else{
    vec2 st=vec2(atan(r.x,r.z)*.159154943,-asin(clamp(r.y*mirror,-1.,1.))*.318309886)+.5;
    rgb=textureLod(sky,st,0.).rgb*255.;
  }
  color=vec4(develop(rgb,r),1.);
}
`
const copy=head+`
uniform sampler2D backdrop;
in vec2 uv;
out vec4 color;
void main(){color=texture(backdrop,uv);}
`
const personV=head+`
uniform mat4 matrix;
uniform vec4 size;
uniform mat3 faceUV;
out vec2 uv;
out vec2 face;
void main(){
  uv=vec2(gl_VertexID&1,gl_VertexID>>1);
  face=(faceUV*vec3(uv*size.xy,1.)).xy;
  vec4 p=matrix*vec4(uv*size.xy,0.,1.);
  gl_Position=vec4(p.x*2./size.z-p.w,p.w-p.y*2./size.w,p.w-.08,p.w);
}
`
const personF=head+`
in vec2 uv;
in vec2 face;
uniform highp sampler2D depth;
uniform sampler2D figure,portrait;
uniform float detail;
uniform float opacity;
uniform float dusk;
out vec4 color;
void main(){
  float scene=texelFetch(depth,ivec2(gl_FragCoord.xy),0).r;
  if(scene+.000028<gl_FragCoord.z)discard;
  vec4 texel=texture(figure,uv);
  if(detail>0. && all(greaterThan(face,vec2(0.))) && all(lessThan(face,vec2(1.)))){
    vec4 skin=textureLod(portrait,face,0.);
    float k=skin.a*detail*(1.-smoothstep(.72,.86,face.y));
    texel.rgb=mix(texel.rgb,skin.rgb*texel.a,k);
  }
  texel.rgb*=mix(vec3(1.),vec3(.52,.56,.67),dusk);
  color=texel*opacity;
}
`
// One small irradiance field per set. Lamps and contact shadows stay put
// under all camera angles. This avoids 56 distance tests per pavement pixel.
function irradiance(set,extent){
  const [x0,x1,s0,s1]=extent
  const w=160,h=768,data=new Uint8ClampedArray(4*w*h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=x0+(i+.5)*(x1-x0)/w,s=s0+(j+.5)*(s1-s0)/h
    let a=(.85+.07*Math.sin(s*1.48+2*x)+.05*Math.sin(s*.64-x))*
      (1-.26*Math.min(1,Math.max(0,(Math.abs(x)-1.9)/1.35))),b=0,c=1
    for(const [u,v,r] of set.lights){
      if(Math.abs(s-v)<4)b+=r/(1+((x-u*.86)*2.9)**2+((s-v)*.88)**2)
    }
    for(const [u,v,r] of set.pools){
      const d=((x-u)**2+(s-v)**2)/(r*r)
      if(d<6)c*=1-.88/(1+d)**2
    }
    const k=(i+j*w)*4
    data[k]=a*255;data[k+1]=b*63.75;data[k+2]=c*255;data[k+3]=255
  }
  return {w,h,data}
}

export async function streetSpace(canvas,url,{low=false,onLoad,signal,software=false,performers=[],set:provided,quality}={}){
  const gl=canvas.getContext('webgl2',{alpha:false,depth:false,stencil:false,antialias:false,
    preserveDrawingBuffer:true,powerPreference:'low-power'})
  if(!gl)throw Error('WebGL2')
  const base=new URL(url,document.baseURI)
  const dispose=[]
  let closed=false
  function allocate(name){
    const object=gl['create'+name]()
    dispose.push(()=>gl['delete'+name](object))
    return object
  }
  function stop(){
    closed=true
    for(const fn of dispose.splice(0))fn()
  }
  function shader(v,f){
    const program=allocate('Program')
    for(const [source,type] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
      const s=gl.createShader(type)
      gl.shaderSource(s,source);gl.compileShader(s)
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
      gl.attachShader(program,s);gl.deleteShader(s)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    const vars=new Map()
    return {use:()=>gl.useProgram(program),u:name=>{
      if(!vars.has(name))vars.set(name,gl.getUniformLocation(program,name))
      return vars.get(name)
    }}
  }
  const tex=gl.TEXTURE_2D
  function texture(wrap=false,point=false){
    const t=allocate('Texture')
    gl.bindTexture(tex,t)
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(tex,key,point?gl.NEAREST:gl.LINEAR)
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(tex,key,wrap?gl.REPEAT:gl.CLAMP_TO_EDGE)
    return t
  }
  function sampler(program,name,id,t){
    gl.activeTexture(gl.TEXTURE0+id);gl.bindTexture(tex,t)
    gl.uniform1i(program.u(name),id)
  }
  function framebuffer(){
    const buffer=allocate('Framebuffer')
    const rgb=texture(),depth=texture(false,true)
    let w,h
    return {rgb,depth,bind(width,height){
      gl.bindFramebuffer(gl.FRAMEBUFFER,buffer)
      if(w!==width||h!==height){
        w=width;h=height
        gl.bindTexture(tex,rgb)
        gl.texImage2D(tex,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,tex,rgb,0)
        gl.bindTexture(tex,depth)
        gl.texImage2D(tex,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,tex,depth,0)
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer')
      }
      gl.viewport(0,0,w,h)
    }}
  }
  try{
    if(base.origin!==location.origin)throw Error('Set origin')
    const set=provided??await fetch(base,{signal}).then(response=>{
      if(!response.ok)throw Error('Missing set')
      return response.json()
    })
    if(provided&&(!/^[a-z][a-z0-9-]*$/.test(set.id)||!base.pathname.endsWith('/'+set.id+'/set.json')))
      throw Error('Set mismatch')
    low||=gl.getParameter(gl.MAX_TEXTURE_SIZE)<3072
    if(quality&&!software){
      const debug=gl.getExtension('WEBGL_debug_renderer_info')
      software=!!debug&&/swiftshader|llvmpipe|softpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
    }
    const {panels,textures,sun=[.174,.32,.931,1],floor=[-6,6,-6,49]}=set
    const facade=shader(wallV,wallF),earth=shader(full,horizon),blit=shader(full,copy),people=shader(personV,personF)
    const scenery=framebuffer(),reflection=framebuffer()
    const illum=texture(),field=irradiance(set,floor)
    gl.texImage2D(tex,0,gl.RGBA,field.w,field.h,0,gl.RGBA,gl.UNSIGNED_BYTE,field.data)
    const aniso=gl.getExtension('EXT_texture_filter_anisotropic')
    const maps=new Array(textures.length),cast=new Map()
    let next=0,done=0
    async function read(){
      while(!closed&&next<textures.length){
        signal?.throwIfAborted()
        const i=next++
        const closeUp=performers.includes(textures[i])||quality==='medium'&&/^(?:pavement|sky)\.webp$/.test(textures[i])
        const compact=low&&(!closeUp||gl.getParameter(gl.MAX_TEXTURE_SIZE)<3072)
        const file=compact?(set.lowTextures?.[i]||'low/'+textures[i]):textures[i]
        const src=new URL(file,base)
        if(src.origin!==location.origin)throw Error('Texture:origin')
        const img=await loadMaterial(src,signal)
        if(closed)return
        signal?.throwIfAborted()
        if(gl.isContextLost())throw Error('WebGLContextLost')
        if(performers.includes(textures[i])){
          const plane=panels.find(p=>p[9]===i)
          if(plane)cast.set(textures[i],{img,plane})
        }
        const t=maps[i]=texture(i===1)
        gl.texImage2D(tex,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
        gl.generateMipmap(tex)
        gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
        if(aniso&&!low&&!software)gl.texParameterf(tex,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
        onLoad?.(++done/textures.length)
      }
    }
    await Promise.all(Array.from({length:low?2:4},read))
    let life,traffic,walkers,time=0,lastPose,steam
    const source=set.store&&set.rooms[0].steam
    if(source){
      const {vapor}=await import('./cinema-steam.js')
      steam=vapor({gl,shader,common:head+view,point:source})
    }
    if(set.motion?.length){
      const {transit,soundstage}=await import('./cinema-traffic.js')
      traffic=await transit({gl,set,shader,common:head+view,allocate,texture,load:loadMaterial,low,sampler,signal})
      life=soundstage(set.motion,set.store,set.id)
      dispose.push(()=>life.close())
    }
    if(quality&&set.people?.length){
      const {extras}=await import('./cinema-extras.js')
      walkers=await extras(canvas,set,low,signal)
    }
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Texture memory')
    const vao=allocate('VertexArray')
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER,allocate('Buffer'))
    const vertices=[],batch=[]
    for(let i=2;i<maps.length;i++){
      if(cast.has(textures[i]))continue
      const start=vertices.length/13
      for(const row of panels){
        if(row[9]!==i)continue
        for(const v of [0,1,2,2,1,3])vertices.push(...row.slice(0,9),v&1,v>>1,row[10],row[11])
      }
      if(start!==vertices.length/13)batch.push([i,start,vertices.length/13-start])
    }
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW)
    let off=0
    for(const [i,n] of [3,3,3,2,2].entries()){
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i,n,gl.FLOAT,false,52,off)
      off+=n*4
    }
    gl.bindVertexArray(null)
    let width=0,height=0,dusk=0
    const slope=set.slope||0,[tileX,tileS]=set.repeat||[6.56,8.35]
    function draw(view,width,height,flip){
      const {x,s,y=1.56,heading,pitch,fov}=view
      function aim(p){
        p.use()
        const scale=Math.tan(fov*Math.PI/360)
        gl.uniform2f(p.u('lens'),scale*width/height,scale)
        gl.uniform4f(p.u('aim'),Math.cos(heading),Math.sin(heading),Math.cos(pitch),Math.sin(pitch))
        gl.uniform3f(p.u('eye'),x,y+s*slope,s)
        gl.uniform1f(p.u('slope'),slope)
        gl.uniform1f(p.u('dusk'),dusk)
        gl.uniform4fv(p.u('sun'),sun)
        gl.uniform1f(p.u('mirror'),flip?-1:1)
      }
      gl.clearDepth(1)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.BLEND)
      aim(earth)
      gl.uniform2f(earth.u('pavingScale'),tileX,-tileS)
      gl.uniform4fv(earth.u('extent'),floor)
      sampler(earth,'sky',0,maps[0]);sampler(earth,'paving',1,maps[1])
      sampler(earth,'shine',2,flip?maps[0]:reflection.rgb)
      sampler(earth,'shade',3,illum)
      gl.drawArrays(gl.TRIANGLES,0,3)
      gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND)
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
      aim(facade)
      gl.bindVertexArray(vao)
      for(const [i,start,count] of batch){
        sampler(facade,'sheet',0,maps[i])
        gl.drawArrays(gl.TRIANGLES,start,count)
      }
      gl.bindVertexArray(null)
      traffic?.(aim,time)
      if(steam&&!flip&&Math.abs(s-source[2])<12)steam(aim,time)
    }
    const sheets=new Map()
    function compose(layers=walkers?.(lastPose,time)||[]){
      if(!width||gl.isContextLost())return
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,width,height)
      gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND)
      blit.use();sampler(blit,'backdrop',0,scenery.rgb)
      gl.drawArrays(gl.TRIANGLES,0,3)
      if(!layers.length)return
      people.use()
      gl.uniform1f(people.u('dusk'),dusk)
      gl.enable(gl.BLEND)
      // Canvas sources are premultiplied. Keep them so, including along
      // sub-pixel hair and wheel spokes, and reuse each upload allocation.
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
      sampler(people,'depth',1,scenery.depth)
      gl.activeTexture(gl.TEXTURE0)
      for(const {matrix,ctx,canvas:display,portrait,distance} of layers){
        const source=ctx.canvas,id=display.dataset.actor+'-'+source.width
        let image=sheets.get(id)
        if(!image){
          image=texture();sheets.set(id,image)
          gl.texStorage2D(tex,1,gl.RGBA8,source.width,source.height)
        }
        sampler(people,'figure',0,image)
        gl.texSubImage2D(tex,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,source)
        const weight=portrait?Math.max(0,Math.min(.94,1.15*(3.25-distance))):0
        gl.uniform1f(people.u('detail'),weight)
        if(weight>0){
          const {canvas:face,inverse:m}=portrait
          const w=face.width,h=face.height
          gl.activeTexture(gl.TEXTURE2)
          let skin=sheets.get(id+'-head')
          if(!skin){
            skin=texture();sheets.set(id+'-head',skin)
            gl.texStorage2D(tex,1,gl.RGBA8,w,h)
          }
          sampler(people,'portrait',2,skin)
          gl.texSubImage2D(tex,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,face)
          gl.uniformMatrix3fv(people.u('faceUV'),false,[m.a/w,m.b/h,0,m.c/w,m.d/h,0,m.e/w,m.f/h,1])
          gl.activeTexture(gl.TEXTURE0)
        }else sampler(people,'portrait',0,image)
        gl.uniform1f(people.u('opacity'),Number(display.style.opacity||1))
        gl.uniform4f(people.u('size'),source.width,source.height,canvas.clientWidth,canvas.clientHeight)
        gl.uniformMatrix4fv(people.u('matrix'),false,matrix)
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
      }
    }
    const world={set,compose,stop,cast,software,crowd:walkers?.crowd,light(n){dusk=Math.max(0,Math.min(1,n))},
      view(pose,w,h){
        lastPose=pose
        if(w!==width||h!==height){canvas.width=width=w;canvas.height=height=h}
        reflection.bind(Math.max(1,w>>2),Math.max(1,h>>2))
        draw(pose,w,h,true)
        scenery.bind(w,h)
        draw(pose,w,h,false)
      }
    }
    if(traffic||walkers){
      if(life)world.audio=life.toggle
      world.animate=(pose,t,w=width,h=height)=>{
        time=t
        world.view(pose,w,h)
        compose()
        life?.update(pose,t)
        return true
      }
    }
    return world
  }catch(e){stop();throw e}
}

async function loadMaterial(url,signal){
  for(let attempt=0;attempt<2;attempt++){
    signal?.throwIfAborted()
    const img=new Image()
    const stop=()=>img.removeAttribute('src')
    const timer=setTimeout(stop,15000)
    signal?.addEventListener('abort',stop,{once:true})
    try{
      img.src=url.href
      await img.decode()
      return img
    }catch{
      signal?.throwIfAborted()
      if(attempt)throw Error('Texture:'+url.pathname)
      await new Promise(resolve=>setTimeout(resolve,200))
    }finally{
      clearTimeout(timer)
      signal?.removeEventListener('abort',stop)
    }
  }
}
