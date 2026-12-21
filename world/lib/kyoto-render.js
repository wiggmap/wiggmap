import * as T from './three.module.min.js'
import {district} from './kyoto-block.js'
import {buildGarden} from './kyoto-garden.js'
import {buildRooms} from './kyoto-rooms.js'
import {buildPeople} from './kyoto-people.js'

// Bake all fixed transformations once. Combine solid-colour beams using linear
// vertex colours, keep transparency and textured surfaces in separate batches.
function assemble(root){
  const batches=new Map(),base=new T.MeshLambertMaterial({vertexColors:true})
  const discs=new Set(),mats=new Set()
  root.updateMatrixWorld(true)
  function visit(o){
    if(o.userData.dynamic||o.isSkinnedMesh||o.isInstancedMesh)return
    if(o.isMesh){
      const m=o.material
      if(m.isShaderMaterial||Array.isArray(m))return
      if(m.alphaTest>.15)o.castShadow=true
      const wood=m.isMeshLambertMaterial&&!m.map
      const mat=wood?base:m
      const tile=wood?':'+Math.floor(o.matrixWorld.elements[12]/11)+':'+Math.floor(o.matrixWorld.elements[14]/11):''
      const key=mat.id+':'+o.castShadow+':'+o.receiveShadow+tile
      if(!batches.has(key))batches.set(key,{list:[],mat,wood})
      batches.get(key).list.push(o)
    }
    for(const child of o.children)visit(child)
  }
  visit(root)
  for(const {list,mat,wood} of batches.values()){
    const n=list.reduce((s,o)=>s+o.geometry.attributes.position.count,0)
    const geo=new T.BufferGeometry(),pos=new Float32Array(3*n)
    const count=list.reduce((s,o)=>s+(o.geometry.index?.count??o.geometry.attributes.position.count),0)
    const idx=n>=65535?new Uint32Array(count):new Uint16Array(count)
    const uv=mat.map?new Float32Array(2*n):null,clr=mat.vertexColors?new Float32Array(3*n):null
    const norm=mat.isMeshLambertMaterial?new Float32Array(3*n):null
    let i=0,k=0
    const vector=new T.Vector3(),normalMatrix=new T.Matrix3()
    for(const o of list){
      const g=o.geometry,a=g.attributes,p=a.position
      normalMatrix.getNormalMatrix(o.matrixWorld)
      for(let j=0;j<p.count;j++){
        vector.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld).toArray(pos,3*(i+j))
        if(norm)vector.fromBufferAttribute(a.normal,j).applyMatrix3(normalMatrix).normalize().toArray(norm,3*(i+j))
        if(uv&&a.uv){uv[2*(i+j)]=a.uv.getX(j);uv[2*(i+j)+1]=a.uv.getY(j)}
        if(wood)o.material.color.toArray(clr,3*(i+j))
        else if(clr&&a.color)vector.fromBufferAttribute(a.color,j).toArray(clr,3*(i+j))
      }
      if(g.index)for(const v of g.index.array)idx[k++]=i+v
      else for(let j=0;j<p.count;j++)idx[k++]=i+j
      i+=p.count
      o.removeFromParent();discs.add(g)
      if(wood)mats.add(o.material)
    }
    geo.setIndex(new T.BufferAttribute(idx,1));geo.setAttribute('position',new T.BufferAttribute(pos,3))
    if(norm)geo.setAttribute('normal',new T.BufferAttribute(norm,3))
    if(uv)geo.setAttribute('uv',new T.BufferAttribute(uv,2))
    if(clr)geo.setAttribute('color',new T.BufferAttribute(clr,3))
    const batch=new T.Mesh(geo,mat)
    batch.castShadow=list[0].castShadow;batch.receiveShadow=list[0].receiveShadow
    batch.renderOrder=list[0].renderOrder
    root.add(batch)
  }
  for(const g of discs)g.dispose()
  for(const m of mats)m.dispose()
}

function heavens(scene,texture){
  const sky=new T.Mesh(new T.SphereGeometry(130,56,28),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{hills:{value:texture('back')}},
    vertexShader:`varying vec3 viewDir;
    void main(){viewDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D hills;
    varying vec3 viewDir;
    void main(){
      vec3 d=normalize(viewDir);
      vec2 uv=vec2(atan(d.x,-d.z)*.318309886+.5,asin(d.y)*1.13+.246);
      vec3 col=texture2D(hills,vec2(abs(mod(uv.x,2.)-1.),clamp(uv.y,.01,.99))).rgb;
      col=mix(col,vec3(.16,.36,.58),smoothstep(.88,1.45,uv.y));
      float a=length(d-normalize(vec3(.135,.276,-1.)));
      col+=vec3(1.,.75,.41)*(.27*exp(-a*3.)+.66*exp(-a*21.)+2.*exp(-a*95.));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
  }))
  sky.renderOrder=-2;scene.add(sky)
  return sky
}

function channel(scene){
  const rt=new T.WebGLRenderTarget(440,300)
  const uniforms={water:{value:rt.texture},size:{value:new T.Vector2()},time:{value:0}}
  const mirror=new T.PerspectiveCamera()
  const surface=new T.Mesh(new T.PlaneGeometry(5.2,84),new T.ShaderMaterial({
    uniforms,
    vertexShader:`varying vec3 world;
      void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`uniform sampler2D water;uniform vec2 size;uniform float time;
      varying vec3 world;
      void main(){
        vec2 uv=gl_FragCoord.xy/size;
        vec2 p=world.xz;float t=time;
        float a=sin(p.x*34.+sin(p.y*4.+t)*2.-t)*sin(p.y*36.-t*1.6)+.76*sin(p.x*14.+t*.34+cos(p.y*12.+t*.58))+.24*sin(p.y*89.-t*2.);
        vec3 refl=texture2D(water,clamp(vec2(uv.x+a*.007,1.-uv.y+a*.019),.002,.998)).rgb;
        float dotV=abs(normalize(cameraPosition-world).y);
        vec3 pool=mix(refl*vec3(.72,.83,.8),vec3(.044,.109,.105),.18+.61*dotV);
        pool+=vec3(.1,.081,.05)*smoothstep(1.44,1.9,a);
        gl_FragColor=vec4(pool,1.);
        #include <colorspace_fragment>
      }`
  }))
  surface.rotation.x=-Math.PI*.5;surface.position.set(24.75,-.42,0);scene.add(surface)
  let last=''
  function reflect(renderer,camera,t){
    uniforms.time.value=t
    const key=camera.matrixWorld.elements.join(',')+camera.aspect+':'+camera.fov
    renderer.getDrawingBufferSize(uniforms.size.value)
    if(camera.position.x<14||last===key)return
    last=key
    mirror.copy(camera)
    mirror.position.y=-.84-camera.position.y
    mirror.rotation.x=-camera.rotation.x
    surface.visible=false
    renderer.setRenderTarget(rt)
    renderer.render(scene,mirror)
    renderer.setRenderTarget(null);surface.visible=true
  }
  return {reflect,dispose:()=>rt.dispose()}
}
function wind(scene){
  const pos=new Float32Array(120*3),rgb=new Float32Array(120*3)
  for(let i=0;i<120;i++)new T.Color([0xfacb64,0xd18d22,0xffffd6,0xf5c580][i%4]).toArray(rgb,i*3)
  const g=new T.BufferGeometry(),points=new T.Points(g,new T.PointsMaterial({vertexColors:true,size:.029,transparent:true,opacity:.71,depthWrite:false}))
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(rgb,3))
  points.frustumCulled=false;scene.add(points)
  return t=>{
    for(let i=0;i<120;i++){
      const delta=t*.23+i*8.371
      const h=7-((i*3.761+t*(.24+.32*(1+Math.cos(i))))%7)
      pos[i*3]=(i%3?-2.3:-22)+Math.sin(delta)*1.3+(i*1.79)%4.8
      pos[i*3+1]=h;pos[i*3+2]=-23+(i*39.776)%46+Math.sin(i+t*.51)*.51
    }
    g.attributes.position.needsUpdate=true
  }
}
// Small, independent rising plumes over five cups and the kettle spout.
// World-space positions use the same local coordinates as the tea room.
function kettle(scene){
  const origins=[[-8.12,.88,14.48],[-7.958,.762,14.567],[-5.635,.762,14.567],
    ...[-1,0,1].map(i=>[-7.015+i*1.264,1.055,9.944])]
  const seeds=new Float32Array(24*origins.length),positions=new Float32Array(3*seeds.length)
  seeds.forEach((v,i)=>{seeds[i]=i*.618034;positions.set(origins[Math.floor(i/24)],3*i)})
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(positions,3))
  geometry.setAttribute('seed',new T.BufferAttribute(seeds,1))
  const uniforms={time:{value:0},pixels:{value:1}}
  const mist=new T.Points(geometry,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float time,pixels;
      attribute float seed;
      varying float strength;
      void main(){
        float life=fract(seed+time*(.21+.047*sin(seed)));
        float wave=position.z*.67+position.x*5.+time*1.18-life*3.;
        vec3 p=position;
        p.y+=life*.41;
        p.x+=life*.085*sin(wave)+.011*cos(seed*2.7);
        p.z+=life*.05*cos(wave*1.43)+.013*sin(seed*2.);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(pixels*(.039+.192*life)/max(.2,-mv.z),1.,96.);
        strength=.086*(1.-life)*smoothstep(0.,.26,life)*(.8+.2*sin(wave*2.38));
      }`,
    fragmentShader:`
      varying float strength;
      void main(){
        vec2 d=gl_PointCoord-.5;
        gl_FragColor=vec4(1.,.945,.84,strength*exp(-16.*dot(d,d)));
      }`
  }))
  scene.add(mist)
  return (t,camera,canvas)=>{
    mist.visible=camera.position.x<1.6&&Math.abs(camera.position.z-12)<5
    uniforms.time.value=t
    uniforms.pixels.value=camera.projectionMatrix.elements[5]*canvas.height*.5
  }
}
// Avoid a permanent spinner on stalled transfers. One failed request can be
// retried without rebuilding the entire scene or discarding decoded atlases.
async function loadMaps(textures,context,signal,progress){
  const pending=new Set()
  let done=0
  await new Promise((resolve,reject)=>{
    const lost=()=>reject(Error('WebGLContextLost'))
    const abort=()=>reject(signal.reason??new DOMException('Aborted','AbortError'))
    const canvas=context.canvas
    canvas.addEventListener('webglcontextlost',lost)
    signal?.addEventListener('abort',abort)
    pending.add(()=>{
      canvas.removeEventListener('webglcontextlost',lost)
      signal?.removeEventListener('abort',abort)
    })
    if(signal?.aborted)return abort()
    if(context.isContextLost())return lost()
    if(!textures.size)return resolve()
    // Bound the number of transfers. A timeout only starts when the atlas
    // is requested, not while it waits behind the other textures.
    const queue=textures.entries()
    function next(){
      const {value,done:empty}=queue.next()
      if(empty)return
      const [name,map]=value
      const img=new Image()
      const url=new URL('../media/kyoto/'+name+'.webp',import.meta.url)
      let timeout,retried=false
      function stop(){
        clearTimeout(timeout)
        img.onload=img.onerror=null
        img.removeAttribute('src')
      }
      function request(){
        timeout=setTimeout(failed,20000)
        img.src=url.href
      }
      function failed(){
        clearTimeout(timeout)
        if(retried)return reject(Error('Texture:'+name))
        retried=true
        url.searchParams.set('retry','1')
        request()
      }
      img.onload=()=>{
        clearTimeout(timeout)
        img.onload=img.onerror=null
        pending.delete(stop)
        map.image=img
        map.needsUpdate=true
        try{progress(++done/textures.size)}catch(e){return reject(e)}
        if(signal?.aborted)return abort()
        if(context.isContextLost())return lost()
        if(done===textures.size)resolve()
        else next()
      }
      img.onerror=failed
      pending.add(stop)
      request()
    }
    for(let i=0;i<4;i++)next()
  }).finally(()=>{for(const stop of pending)stop()})
  if(context.isContextLost())throw Error('WebGLContextLost')
}

export async function createView(canvas,{bake=false,low=false,progress=()=>{},signal}={}){
  if(signal?.aborted)throw signal.reason??new DOMException('Aborted','AbortError')
  const options={alpha:false,antialias:!low,powerPreference:'high-performance',preserveDrawingBuffer:bake}
  let context
  try{context=canvas.getContext('webgl2',options)}catch{}
  // A multisampled, high-power surface can be refused under GPU pressure.
  if(!context){
    low=true
    try{context=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:bake})}catch{}
  }
  if(!context)throw Error('WebGL2')
  let renderer
  try{renderer=new T.WebGLRenderer({canvas,context,alpha:false})}
  catch(e){context.getExtension('WEBGL_lose_context')?.loseContext();throw e}
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.04,170)
  const textures=new Map()
  function texture(name){
    if(!textures.has(name)){
      const map=new T.Texture()
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
      textures.set(name,map)
    }
    return textures.get(name)
  }
  scene.fog=new T.FogExp2(0xf6d9bb,.015)
  const light=new T.DirectionalLight(0xffd69a,5.9)
  light.position.set(11,28,-47)
  light.castShadow=true
  const shadow=light.shadow
  Object.assign(shadow.camera,{left:-36,right:36,top:32,bottom:-32,near:1,far:118})
  shadow.camera.updateProjectionMatrix()
  shadow.mapSize.setScalar(low?1024:2048)
  shadow.bias=-.00015;shadow.normalBias=.027;shadow.radius=2
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
  scene.add(light,new T.HemisphereLight(0xfff6f0,0xbca99d,1.81))
  let park,sky,water,people,dust,steam,disposed=false
  function dispose(){
    if(disposed)return
    disposed=true
    const objects=new Set(textures.values())
    scene.traverse(o=>{
      if(o.geometry)objects.add(o.geometry)
      if(o.material){objects.add(o.material);if(o.material.map)objects.add(o.material.map)}
    })
    for(const object of objects)object.dispose()
    water?.dispose();shadow.dispose();renderer.dispose()
    if(!context.isContextLost())renderer.forceContextLoss()
  }
  try{
    const env={THREE:T,scene,texture}
    park=buildGarden(env)
    district(env,park);buildRooms(env);assemble(scene)
    sky=heavens(scene,texture);water=channel(scene);people=buildPeople(env)
    dust=wind(scene);steam=bake?null:kettle(scene)
    await loadMaps(textures,context,signal,progress)
  }catch(e){dispose();throw e}
  function render({x,z,heading,pitch=0,fov=60,t=0,y=1.56}){
    if(disposed)return
    if(context.isContextLost())return
    const aspect=canvas.width/canvas.height
    renderer.setViewport(0,0,canvas.width,canvas.height)
    camera.aspect=aspect;camera.fov=fov;camera.updateProjectionMatrix()
    camera.rotation.set(pitch,-heading,0,'YXZ')
    camera.position.set(x,y,z);camera.updateMatrixWorld();sky.position.copy(camera.position)
    if(!bake){
      steam(t,camera,canvas)
      light.intensity=5.9+.38*Math.sin(t*.138)+.21*Math.sin(t*.246)
    }
    people(t,x,z);park.update(t);dust(t)
    water.reflect(renderer,camera,t)
    renderer.render(scene,camera)
    return renderer.info.render
  }
  return {render,dispose}
}
