// Coordinates are in metres, relative to the centre of the moving vehicle.
// The profile and end views meet on a common hull. Signed travel is along +z.
// Front/back limits, half beam and roof are sampled from the art sheets.
const fleets={
  tram:{
    dimensions:[2.26,3.54,8.48],image:[2163,727],
    side:[1651,20,45,715],nose:[1736,15,2138,714],tail:[2140,15,1736,714],
    levels:[[0,.012,.99,.96],[.18,.012,.99,.96],[.24,.012,.99,.98],
      [.79,.012,.99,1],[.89,.025,.97,.98],[.932,.06,.94,.79],[.94,.09,.91,.1]],
    bevel:.19,finish:.07
  },
  taxi:{
    dimensions:[1.84,1.53,4.78],image:[1774,887],
    side:[201,0,1576,451],nose:[222,453,749,882],tail:[1026,453,1569,882],
    levels:[[0,.005,.998,1],[.2,.005,.998,1],[.35,.007,.995,1],[.5,.018,.98,1],
      [.59,.046,.967,.98],[.64,.12,.95,.965],[.684,.285,.861,.948],
      [.855,.406,.733,.853],[.89,.456,.7,.793],[.904,.51,.663,.6]],
    bevel:.13,finish:.28
  },
  boat:{dimensions:[2.5,2.77,14.2],image:[2172,724],side:[2158,153,13,579]}
}
const cap=(x,a,b)=>Math.max(a,Math.min(x,b))
export function position(lane,t){
  const mid=lane.ds?15:0
  const forward=lane.s*lane.ds+lane.x*lane.dx-mid*lane.ds
  const dist=t*lane.speed
  // Keep the discontinuity outside the walking envelope. Fade in beyond
  // both ends of a road to avoid a car materialising at the horizon.
  const wraps=Math.floor((forward+dist)/lane.span+.5)
  const d=dist-wraps*lane.span
  return {x:lane.x+d*lane.dx,s:lane.s+d*lane.ds,y:(lane.y||0)+(lane.kind==='boat'?.04*Math.sin(t*1.55):0),
    alpha:cap((lane.span/2-Math.abs(forward+d))*.115,0,1)}
}
export function hull(kind){
  const {dimensions:[width,height,len],image,side,nose,tail,levels,bevel}=fleets[kind]
  const vertices=[]
  function quad(a,b,c,d,uv,light=1,part=0){
    for(const [x,y,z,u,v] of [a,b,c,c,b,d]){
      vertices.push(x*width*.5,y*height,(.5-z)*len,
        (uv[0]+u*(uv[2]-uv[0]))/image[0],(uv[3]+v*(uv[1]-uv[3]))/image[1],light,part)
    }
  }
  if(kind==='boat'){
    quad([0,0,0,0,0],[0,0,1,1,0],[0,1,0,0,1],[0,1,1,1,1],side)
    quad([0,0,0,0,0],[0,0,1,1,0],[0,-.55,0,0,.55],[0,-.55,1,1,.55],side,.6,3)
    return vertices
  }
  function shell([h,start,end,r],i,sign){
    const a=sign*start+(1-sign)*end,extent=sign?1:-1
    return [i*r,h,a+extent*bevel*.8*width/len*(Math.max(0,Math.abs(i)-.61)/.39)**2]
  }
  const along=([x,y,z])=>[x,y,z,z,y]
  const across=([x,y,z],sign)=>[x,y,z,(1+x*(sign?-1:1))*.5,y]
  const rows=[-1,-.925,-.8,-.6,0,.6,.8,.925,1]
  for(let n=1;n<levels.length;n++){
    const a=levels[n-1],b=levels[n]
    for(const i of [-1,1]){
      quad(along(shell(a,i,1)),along(shell(a,i,0)),along(shell(b,i,1)),along(shell(b,i,0)),side,i>0?.96:.92)
    }
    for(const sign of [0,1])for(let i=1;i<rows.length;i++){
      const point=(v,k)=>across(shell(v,rows[k],sign),sign)
      quad(point(a,i-1),point(a,i),point(b,i-1),point(b,i),sign?nose:tail,
        .97-.18*Math.abs(rows[i]+rows[i-1])*.5)
    }
  }
  // Body-coloured roof and the small taxi beacon.
  const roof=levels.at(-1), [h,l,r]=roof
  quad([-roof[3],h,l,0,0],[roof[3],h,l,1,0],[-roof[3],h,r,0,1],[roof[3],h,r,1,1],
    kind==='tram'?[390,71,715,135]:[292,720,325,757],1,2)
  if(kind==='taxi'){
    quad([0,.899,.47,.47,.899],[0,.899,.59,.59,.899],[0,1,.47,.47,1],[0,1,.59,.59,1],side)
    quad([-.24,.899,.53,.62,.899],[.24,.899,.53,.38,.899],[-.24,1,.53,.62,1],[.24,1,.53,.38,1],nose)
  }
  const shadow=[0,0,image[0],image[1]]
  quad([-1.43,.006,-.08,0,0],[1.43,.006,-.08,1,0],[-1.43,.006,1.08,0,1],[1.43,.006,1.08,1,1],shadow,1,1)
  return vertices
}

export async function transit({gl,set,shader,common,allocate,texture,load,low,sampler,signal}){
  const program=shader(common+`
    layout(location=0) in vec3 local;
    layout(location=1) in vec2 st;
    layout(location=2) in vec2 material;
    uniform vec3 at;
    uniform vec2 tangent;
    out vec2 uv;
    out vec3 pos;
    flat out vec2 surface;
    void main(){
      vec3 p=local;
      p.xz=vec2(tangent.y,-tangent.x)*local.x+tangent*local.z;
      p+=at;
      p.y=p.y*mirror+p.z*slope;
      pos=p-eye;
      gl_Position=project(pos);
      uv=st;
      surface=material;
    }`,common+`
    uniform sampler2D skin;
    uniform float alpha,gloss,clock;
    in vec2 uv;
    in vec3 pos;
    flat in vec2 surface;
    out vec4 color;
    void main(){
      if(surface.y==1.){
        vec2 q=abs(2.*uv-1.);
        float d=max(q.x,q.y);
        float a=1.-smoothstep(.59,1.,d);
        if(mirror<0.||a<.01)discard;
        color=vec4(.023,.018,.022,.7*a*alpha);
        return;
      }
      vec2 u=uv;
      if(surface.y==3.)u.x+=.014*sin(pos.y*72.+clock*2.7)+.008*sin(pos.y*176.-clock*4.);
      vec4 c=texture(skin,u);
      if(c.a<.32)discard;
      vec3 r=normalize(pos);
      vec3 tint=develop(c.rgb*255.*surface.x,r);
      float headlamp=smoothstep(.86,1.,c.r)*smoothstep(.7,1.,c.b);
      tint+=gloss*vec3(.11,.15,.25)*(.5+.5*sin(u.x*15.+pos.z*.29));
      tint+=headlamp*dusk*.64;
      color=vec4(tint,alpha*c.a*(surface.y==3.?.44:1.));
    }`)
  const models={}
  for(const kind of new Set(set.motion.map(v=>v.kind))){
    if(!Object.hasOwn(fleets,kind))throw Error('Unknown vehicle')
    const data=new Float32Array(hull(kind))
    const path=new URL('../media/transit/'+(low?'low/':'')+kind+'.webp',import.meta.url)
    const source=await load(path,signal)
    signal?.throwIfAborted()
    const skin=texture()
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    const vao=allocate('VertexArray')
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER,allocate('Buffer'))
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
    for(const [index,count,offset] of [[0,3,0],[1,2,12],[2,2,20]]){
      gl.enableVertexAttribArray(index)
      gl.vertexAttribPointer(index,count,gl.FLOAT,false,28,offset)
    }
    gl.bindVertexArray(null)
    models[kind]={skin,vao,count:data.length/7}
  }
  return (aim,t)=>{
    aim(program)
    gl.uniform1f(program.u('clock'),t)
    for(const lane of set.motion){
      const {x,s,y,alpha}=position(lane,t)
      if(!alpha)continue
      const {skin,vao,count}=models[lane.kind]
      gl.uniform3f(program.u('at'),x,y,s)
      gl.uniform2f(program.u('tangent'),lane.dx,lane.ds)
      gl.uniform1f(program.u('alpha'),alpha)
      gl.uniform1f(program.u('gloss'),fleets[lane.kind].finish||0)
      sampler(program,'skin',0,skin)
      gl.bindVertexArray(vao)
      gl.drawArrays(gl.TRIANGLES,0,count)
    }
    gl.bindVertexArray(null)
  }
}

// A short room response. Four early reflections precede a diffuse tail.
// The two channels have different paths. The dry sound stays directional.
function reflections(c){
  const rate=c.sampleRate
  const impulse=c.createBuffer(2,Math.ceil(rate*.31),rate)
  for(let side=0;side<2;side++){
    const data=impulse.getChannelData(side)
    for(let i=Math.round(rate*.019);i<data.length;i++){
      data[i]=(Math.random()-.5)*8/Math.sqrt(rate)*Math.exp(-19*(i/rate-.019))
    }
    for(const [j,ms] of [6,12,17,26].entries()){
      data[Math.round(rate*.001*(ms+side*(j%2?-1.9:2.6)))]+=[.36,-.24,.19,.12][j]
    }
  }
  const reverb=c.createConvolver()
  reverb.normalize=false
  reverb.buffer=impulse
  return reverb
}

// Brief, irregular gestures at the counter. Each puff uses a different part
// of the street's noise buffer. The ceramic resonances die away independently.
function counter(c,buffer,dest,city,now){
  const vary=(a,b)=>a+(b-a)*Math.random()
  function rustle(offset,duration,frequency,level){
    const t=now+offset
    const n=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain()
    n.buffer=buffer
    f.type='bandpass';f.Q.value=.82
    f.frequency.setValueAtTime(frequency,t)
    f.frequency.exponentialRampToValueAtTime(frequency*vary(.58,1.42),t+duration)
    v.gain.setValueAtTime(0,t)
    v.gain.linearRampToValueAtTime(level,t+duration*.17)
    v.gain.exponentialRampToValueAtTime(.0001,t+duration)
    n.connect(f).connect(v).connect(dest)
    n.start(t,vary(0,buffer.duration-duration),duration)
  }
  function tap(offset,pitch,strength){
    rustle(offset,.066,614,strength*2.6)
    for(const [factor,level,decay] of [[1,1,.21],[1.84,.6,.133],[3.26,.24,.082]]){
      const t=now+offset
      const tone=c.createOscillator(),v=c.createGain()
      tone.frequency.value=pitch*factor
      v.gain.setValueAtTime(0,t)
      v.gain.linearRampToValueAtTime(level*strength,t+.002)
      v.gain.exponentialRampToValueAtTime(.00001,t+decay)
      tone.connect(v).connect(dest);tone.start(t);tone.stop(t+decay)
    }
  }
  if(city==='lisbon'){
    // Steam wand releasing pressure or a cup settling on a saucer.
    if(Math.random()<.54){
      rustle(0,vary(1.1,1.8),2450,.113)
      rustle(.21,.82,4680,.047)
    }else{
      tap(0,1830,.014);tap(vary(.053,.102),1790,.006)
    }
  }else if(city==='new-york'){
    // Wax paper folded over a sandwich, then a soft knock on the counter.
    let t=0
    for(let i=0;i<5;i++){
      rustle(t,vary(.07,.26),vary(2100,4900),vary(.044,.094))
      t+=vary(.043,.16)
    }
    rustle(t+.14,.14,265,.19)
  }else{
    // Simmering broth, a utensil touching a bowl.
    const t=vary(.53,1.14)
    rustle(0,1.42,1120,.103)
    tap(t,1235,.011)
    if(Math.random()<.56)tap(t+vary(.13,.33),1260,.007)
  }
}

function doorway(c,store,city,buffer,noise){
  const street=c.createBiquadFilter(),outside=c.createGain()
  const room=c.createGain(),pan=c.createStereoPanner()
  const send=c.createGain()
  street.type='lowpass';street.Q.value=-3
  street.frequency.value=15000
  room.gain.value=0;send.gain.value=0
  street.connect(outside).connect(c.destination)
  pan.connect(room).connect(c.destination)
  outside.connect(send);room.connect(send)
  send.connect(reflections(c)).connect(c.destination)
  // A low fan, kept apart from the individual noises at the counter.
  const air=noise(city==='new-york'?290:580,.126,room)
  let next=0,atCounter=false
  function listen(pose,now){
    const x=store.x-pose.x,s=store.s-pose.s
    const u=cap((x+.38)/3.08,0,1)
    const inside=u*u*(3-2*u)
    // The opening becomes the apparent origin of outside sound. A turn
    // in the room still places the street on the correct side.
    const bearing=(dx,ds)=>(dx*Math.cos(pose.heading)-ds*Math.sin(pose.heading))/Math.max(1,Math.hypot(dx,ds))
    street.frequency.setTargetAtTime(15000*Math.exp(-3.23*inside),now,.1)
    outside.gain.setTargetAtTime(1-.74*inside,now,.13)
    send.gain.setTargetAtTime(.04+.34*inside,now,.15)
    pan.pan.setTargetAtTime(.63*bearing(x-3.8,s+.89),now,.21)
    room.gain.setTargetAtTime(inside,now,.11)
    // Let the first gesture play after the crossing even if reduced motion
    // stops the animation clock. Exiting still fades its whole audio bus.
    if(inside>.28&&now>=next){
      const start=now+(atCounter?.03:.58+Math.random()*.4)
      counter(c,buffer,pan,city,start)
      air.playbackRate.setTargetAtTime(.93+Math.random()*.17,now,1.5)
      next=start+6+Math.random()*11
    }
    atCounter=inside>.28
    return {inside,door:bearing(x,s)}
  }
  return {street,listen}
}

// Synthetic sound only. Each motor follows the same clock, line of travel and
// listener as the visible vehicle. No remote recording or autoplay.
export function soundstage(lanes,store,city){
  let context,shop,buses=[],closed=false
  function close(){
    closed=true
    const ctx=context
    context=null;shop=null;buses=[]
    ctx?.close().catch(()=>{})
  }
  async function toggle(enabled){
    if(closed||!window.AudioContext)return false
    if(!enabled){
      if(context)await context.suspend().catch(()=>{})
      return false
    }
    try{
      if(!context){
        const c=context=new AudioContext()
        const buffer=c.createBuffer(1,c.sampleRate*3,c.sampleRate)
        const channel=buffer.getChannelData(0)
        for(let i=0;i<channel.length;i++)channel[i]=Math.random()-.5
        function noise(freq,level,dest){
          const n=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain()
          f.type='lowpass';f.frequency.value=freq
          v.gain.value=level;n.buffer=buffer;n.loop=true
          n.connect(f).connect(v).connect(dest)
          n.start(0,Math.random()*buffer.duration)
          return n
        }
        if(Number.isFinite(store?.x)&&Number.isFinite(store.s)&&['lisbon','new-york','bangkok'].includes(city)){
          shop=doorway(c,store,city,buffer,noise)
        }
        const street=shop?.street||c.destination
        noise(lanes[0].kind==='boat'?920:420,.109,street)
        buses=lanes.map(lane=>{
          const p=c.createStereoPanner(),bus=c.createGain()
          const f=lane.kind==='tram'?96:lane.kind==='taxi'?52:43
          bus.gain.value=0;bus.connect(p).connect(street)
          const motor=c.createOscillator(),v=c.createGain()
          motor.frequency.value=f;motor.type='triangle';v.gain.value=.29
          motor.connect(v).connect(bus);motor.start()
          noise(lane.kind==='tram'?1150:520,1.3,bus)
          return {p,bus,motor,f,lane,last:-10}
        })
      }
      await context.resume()
      return context?.state==='running'
    }catch{context?.close().catch(()=>{});context=null;shop=null;buses=[];return false}
  }
  function update(pose,time){
    if(context?.state!=='running')return
    const c=context,now=c.currentTime
    const room=shop?.listen(pose,now)
    for(const obj of buses){
      const {lane,p,bus,motor,f}=obj,{x,s,alpha}=position(lane,time)
      const dx=x-pose.x,ds=s-pose.s,d=Math.hypot(dx,ds)
      const side=Math.sin(Math.atan2(dx,ds)-pose.heading)
      const origin=room?side+room.inside*(room.door-side):side
      p.pan.setTargetAtTime(origin*.82,now,.14)
      motor.frequency.setTargetAtTime(f*(1-.056*(dx*lane.dx+ds*lane.ds)/Math.max(d,1))+.7*Math.sin(now*6),now,.1)
      bus.gain.setTargetAtTime(.32*alpha/(1+d*d*.037),now,.14)
      if(lane.kind==='tram'&&ds>2&&ds<9&&time-obj.last>12){
        obj.last=time
        for(const [index,freq] of [813,1644,2314].entries()){
          const bell=c.createOscillator(),v=c.createGain()
          bell.frequency.value=freq
          v.gain.setValueAtTime(.25/(index+1),now)
          v.gain.exponentialRampToValueAtTime(.0001,now+1.6)
          bell.connect(v).connect(bus);bell.start(now);bell.stop(now+1.62)
        }
      }
    }
  }
  return {toggle,update,close}
}
