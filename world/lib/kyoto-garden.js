// Fictional garden. AI botanical cutouts, never presented as local photographs.
// CC0: ambientCG Moss002 (ambientcg.com/a/Moss002), Poly Haven mossy_rock
// (Rob Tuytel) and japanese_stone_wall (Charlotte Baglioni, Dario Barresi,
// Rico Cilliers). See world/media/kyoto/garden-credits.txt.
export function buildGarden({THREE:T,scene,texture}){
  const garden=new T.Group()
  garden.name='Kyoto · garden'
  scene.add(garden)
  const {sin,cos,PI,max,min}=Math
  const tau=PI*2
  // Deterministic positions. The scene must not change on re-entering the lane.
  let seed=1274
  function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  const jitter=amount=>amount*(2*rand()-1)
  const surface=(name,settings={})=>{
    const map=texture('garden-'+name)
    if(!settings.alphaTest){
      map.wrapS=map.wrapT=T.RepeatWrapping
      map.anisotropy=4
    }
    return new T.MeshBasicMaterial({map,vertexColors:true,...settings})
  }
  const moss=surface('moss'),rock=surface('stone'),wall=surface('wall')
  const solid=new T.MeshBasicMaterial({vertexColors:true})
  const botany=['maple','pine'].map(name=>surface(name,{side:T.DoubleSide,alphaTest:.43}))
  const azalea=surface('azalea',{side:T.DoubleSide,alphaTest:.36})
  const light=new T.Vector3(.49,.74,-.94).normalize()
  // Thin out only the trunks/branches seen edge-on. World-position
  // derivatives work after batching, when basic materials have no normals.
  for(const mat of botany){
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 gardenView;\n'+shader.vertexShader.replace(
        '#include <project_vertex>','#include <project_vertex>\n gardenView=mvPosition.xyz;')
      shader.fragmentShader='varying vec3 gardenView;\n'+shader.fragmentShader.replace(
        '#include <alphatest_fragment>',`
          vec3 n=normalize(cross(dFdx(gardenView),dFdy(gardenView)));
          float facing=abs(dot(n,normalize(gardenView)));
          diffuseColor.a*=smoothstep(.13,.5,facing);
          #include <alphatest_fragment>
        `)
    }
  }
  const color=new T.Color(),normal=new T.Vector3()
  function mesh(geo,material,x,y,z,container=garden){
    const object=new T.Mesh(geo,material)
    object.position.set(x,y,z)
    object.receiveShadow=false
    container.add(object)
    return object
  }
  // Diffuse shading is baked into the vertex colors, including under eaves.
  function shade(geo,base=0xffffff,modifier=()=>1){
    const {position,normal:n}=geo.attributes,colors=new Float32Array(position.count*3)
    for(let i=0;i<position.count;i++){
      const d=normal.fromBufferAttribute(n,i).dot(light)
      const value=(.54+.53*max(d,0)+.17*min(d,0))*modifier(position.getX(i),position.getY(i),position.getZ(i),i)
      color.set(base).multiplyScalar(value).toArray(colors,i*3)
    }
    geo.setAttribute('color',new T.BufferAttribute(colors,3))
    return geo
  }
  function block(x,y,z,w,h,d,material=rock,tint=0xbeb9ac,scale=1){
    const geo=new T.BoxGeometry(w,h,d)
    const {normal:n,uv}=geo.attributes
    for(let i=0;i<uv.count;i++){
      const sx=(n.getX(i)?d:w)/scale,sy=(n.getY(i)?d:h)/scale
      uv.setXY(i,uv.getX(i)*sx,uv.getY(i)*sy)
    }
    return mesh(shade(geo,tint),material,x,y,z)
  }

  // A soft contact patch, shared by every plant, rock and lantern.
  const pixels=new Uint8Array(64*64*4)
  for(let i=0;i<4096;i++){
    const r=Math.hypot((i%64)-31.5,Math.floor(i/64)-31.5)/32
    pixels.set([18,25,11,190*max(0,1-r*r)**2],i*4)
  }
  const penumbra=new T.DataTexture(pixels,64,64)
  penumbra.magFilter=T.LinearFilter
  penumbra.minFilter=T.LinearFilter
  penumbra.needsUpdate=true
  const dark=new T.MeshBasicMaterial({map:penumbra,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  const shadowGeo=new T.PlaneGeometry(1,1).rotateX(-PI/2)
  function shadow(x,z,width,depth,y=.009){
    const s=mesh(shadowGeo,dark,x,y,z)
    s.scale.set(width,1,depth)
  }

  // Four moss banks with a continuous 3 m clear cross at y = 0.
  // Distances are local to the garden; street helpers below use world x,z.
  const beds=[]
  const center=-20
  function hill(u,v){
    const edge=min(u-1.5,8-u,v-1.5,11-v)
    return max(0,min(1,edge*2))*(.11+.12*sin(u*.81+v*.49)**2+.09*cos(v*1.41-u*.23)**2)
  }
  for(const a of [-1,1])for(const b of [-1,1]){
    const x=center+a*4.75,z=b*6.25
    const geo=new T.PlaneGeometry(6.5,9.5,16,24).rotateX(-PI/2)
    const {position:q,uv}=geo.attributes
    for(let i=0;i<q.count;i++){
      const u=Math.abs(x-center+q.getX(i)),v=Math.abs(z+q.getZ(i))
      q.setY(i,hill(u,v)+.007)
      uv.setXY(i,(x+q.getX(i))/2.1,(z+q.getZ(i))/2.1)
    }
    geo.computeVertexNormals()
    const bed=mesh(geo,moss,x,0,z)
    beds.push(bed)
    // Boundary walls stop short of every opening.
    const corners=[[center+a*7.82,b*6.33,.32,9.3],[center+a*4.65,b*10.79,6.17,.35]]
    for(const [xx,zz,w,d] of corners){
      const high=.74
      block(xx,high/2,zz,w,high,d,wall,0xd3cdbf,1.9)
      block(xx,high+.04,zz,w+.04,.08,d+.04,rock,0xb4b290,1.6)
    }
    // A slim line of dressed kerbstones, including transverse joints.
    for(const [along,length,count] of [[true,9.42,11],[false,6.35,8]]){
      const increment=length/count
      for(let j=0;j<count;j++){
        const distance=1.55+(j+.5)*increment
        const height=.108+jitter(.011)
        block(center+a*(along?1.59:distance),height/2,b*(along?distance:1.59),
          along?.17:increment-.009,height,along?increment-.009:.17,rock,0xcac5ad,.9)
      }
    }
  }

  const occluders=[]
  const ground=(x,z)=>hill(Math.abs(x-center),Math.abs(z))
  function stone(x,z,w,h,d){
    const geo=new T.IcosahedronGeometry(1,1)
    const {position:q,uv}=geo.attributes
    const phase=rand()*tau
    for(let i=0;i<q.count;i++){
      const a=q.getX(i),b=q.getY(i),c=q.getZ(i)
      const irregular=1+.1*sin(a*7+b*9+c*4+phase)
      q.setXYZ(i,a*irregular*w*.5,min(.78,b)*h*.68,c*irregular*d*.5)
      uv.setXY(i,uv.getX(i)*1.6,uv.getY(i))
    }
    geo.computeVertexNormals()
    const geoColor=rand()<.52?0xb7b0a2:0xe6e1d4
    const base=ground(x,z)
    const obj=mesh(shade(geo,geoColor,(a,b)=>.8+.38*b/h),rock,x,base+.24*h,z)
    obj.rotation.y=phase
    obj.rotation.z=jitter(.24)
    occluders.push([x,z,.88*max(w,d),.8])
    return obj
  }
  // Cards are rooted where each source trunk touches the ground. Crossing
  // them at the image centre would produce two separate trees.
  function crown(group,kind,w,h,pivot,angle,shift,base,tint){
    const geo=new T.PlaneGeometry(w,h)
    geo.translate((.5-pivot)*w,h*.5,0)
    const {position:q}=geo.attributes
    const colors=new Float32Array(q.count*3)
    for(let i=0;i<q.count;i++){
      color.set(tint).multiplyScalar(.42+.64*q.getY(i)/h).toArray(colors,3*i)
    }
    geo.setAttribute('color',new T.BufferAttribute(colors,3))
    const part=mesh(geo,botany[kind],0,base,shift,group)
    part.rotation.y=angle
    return part
  }
  function tree(x,z,height,style=0){
    const kind=style===1?1:0
    const pivot=kind?.724:.324
    const group=new T.Group()
    group.position.set(x,-.025,z)
    garden.add(group)
    const w=height*(kind?1.12:1.28)
    const tint=kind?0xcad4c4:rand()<.28?0xffbe83:0xd9e5ca
    group.rotation.y=rand()*tau
    crown(group,kind,w,height,pivot,0,0,0,tint)
    crown(group,kind,w*.83,height*.97,pivot,PI*.48,0,0,tint)
    shadow(x,z,height*.24,height*.29)
    occluders.push([x,z,height*.44,.65])
    return group
  }
  function shrub(tint){
    // A closed centre with layers of foliage around the perimeter.
    // Project the cap from above and the sides outwards.
    const geo=new T.SphereGeometry(1,12,4,0,tau,0,PI*.75).toNonIndexed()
    const {position:q,uv}=geo.attributes
    for(let i=0;i<q.count;i++){
      const u=q.getX(i),v=q.getY(i),w=q.getZ(i)
      const factor=1+.1*sin(4*u-4*v+3*w)
      const top=q.getY(i-i%3+2)>.55
      const arc=uv.getX(i)*2
      uv.setXY(i,top?.5+.28*u:.204+.594*Math.abs((arc%1)*2-1),top?.42+.28*w:.43+.33*v)
      q.setXYZ(i,.358*u*factor,.255*v*factor,.35*w*factor)
    }
    geo.computeVertexNormals()
    const group=new T.Mesh(shade(geo,tint,(_,h)=>.84+h),azalea)
    for(let i=0;i<14;i++){
      const top=i>=9,t=(top?(i-8.5)/5:i/9)*tau
      const radius=top?.14:.333
      const w=top?.46:.59
      const leaves=new T.PlaneGeometry(w,w*.48)
      leaves.rotateX(top?-1.03:-.47).rotateY(t)
      const layer=mesh(shade(leaves,tint,(_,h)=>1.07+h),azalea,radius*sin(t),top?.21:.018+.039*sin(i*8.15),radius*cos(t),group)
      layer.rotateZ(.18*cos(i*3.13))
    }
    return group
  }
  const shrubs=[shrub(0xc5d2b6),shrub(0xe7dcb6)]
  function bush(x,z,size,base=0){
    const group=shrubs[rand()<.5?0:1].clone()
    group.rotation.y=rand()*tau
    group.position.set(x,base+.148*size,z)
    group.scale.setScalar(size)
    garden.add(group)
    shadow(x,z,size*1.39,size*1.24)
    occluders.push([x,z,.69*size,.79])
    return group
  }

  // Surface of revolution for the stone lantern and wash basin.
  function turn(x,y,z,profile,segments=12,tint=0xdbd6c6,material=rock){
    const geo=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),segments)
    return mesh(shade(geo,tint),material,x,y,z)
  }
  function lantern(x,z){
    const base=ground(x,z)-.06
    turn(x,base,z,[[.43,0],[.44,.15],[.31,.24],[.24,.26],[.16,.33],[.13,.97],[.21,1.05],[.32,1.10],[.34,1.19],[0,1.19]],8)
    const glow=block(x,base+1.4,z,.34,.45,.34,solid,0xffd07b)
    const {color:rgb}=glow.geometry.attributes
    for(let i=0;i<rgb.count;i++)rgb.setXYZ(i,1.52,.62,.18)
    for(const dy of [-.126,.14])block(x,base+1.4+dy,z,.35,.021,.35,solid,0x68401d)
    for(const d of [-1,1]){
      block(x+.086*d,base+1.4,z,.015,.45,.35,solid,0x68401d)
      block(x,base+1.4,z+.086*d,.35,.45,.015,solid,0x68401d)
    }
    for(const a of [-1,1])for(const b of [-1,1])block(x+a*.211,base+1.42,z+b*.211,.1,.51,.1)
    const cap=turn(x,base+1.65,z,[[0,0],[.4,0],[.4,.046],[.61,.12],[.62,.17],[.48,.192],[.32,.24],[.14,.36],[0,.36]],6,0xc7c8aa)
    cap.rotation.y=.17
    turn(x,base+2,z,[[0,0],[.145,.012],[.147,.058],[.093,.085],[.14,.19],[.11,.255],[0,.373]],9)
    occluders.push([x,z,.8,.82])
  }
  lantern(-23.06,2.94)
  const waterTime={value:0}
  function fountain(x,z){
    const base=ground(x,z)-.06
    turn(x,base,z,[[.51,0],[.58,.1],[.66,.35],[.63,.48],[.54,.51],[.48,.48],[.38,.19],[0,.18]],16,0xb7b5a8)
    // Circular ripples radiate from the impact point of the bamboo spout.
    const water=new T.ShaderMaterial({
      uniforms:{time:waterTime},
      vertexShader:`varying vec2 p;
        void main(){
          p=vec2(position.x,-position.y);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec2 p;
        uniform float time;
        void main(){
          float r=length(p+vec2(0.,.181));
          float a=sin(104.*r-time*6.+.44*cos(41.*p.x+time*2.));
          float wave=(pow(.5+.5*a,10.)*.34+.069*a)*exp(-6.*r);
          float shadow=1.-.7*smoothstep(.22,.46,length(p));
          vec3 pool=mix(vec3(.042,.095,.07),vec3(.32,.43,.42),.42-p.y);
          gl_FragColor=vec4((pool+wave)*shadow,1.);
          #include <colorspace_fragment>
        }`
    })
    mesh(new T.CircleGeometry(.448,32),water,x,base+.403,z).rotation.x=-PI/2
    const sy=base+1.04
    for(const [y,r,h] of [[base,.066,1.14],[sy-.19,.077,.035],[sy-.53,.077,.03],[sy-.81,.072,.036]]){
      turn(x,y,z-.76,[[r,0],[r,h],[0,h]],8,0xbcc279,solid)
    }
    const pipe=turn(x,sy,z-.96,[[.05,0],[.055,.79],[.036,.79],[.036,.69]],10,0xcfbe82,solid)
    pipe.rotation.x=1.74
    block(x,sy-.08,z-.748,.145,.082,.14,solid,0x694e30)
    turn(x,base+.40,z-.181,[[.007,0],[.012,.48]],5,0xc3e6ee,solid)
    occluders.push([x,z,1.12,.8])
  }
  fountain(-17.05,-2.91)
  const locations=[
    [-15.2,6.8,6.45,0],[-13.53,9.22,7.8,1],[-13.54,5.1,4.4,1],[-17.18,8.94,4.6,0],
    [-16.38,-6.12,6.65,0],[-13.58,-8.84,8.75,1],[-17.08,-9.6,5.25,1],
    [-24.36,5.82,6.12,0],[-26.33,9.53,7.66,1],[-22.32,8.42,4.57,0],
    [-25.54,-4.32,7.3,1],[-23.2,-7.12,6.64,0],[-26.19,-9.42,6.46,0]
  ]
  for(const [x,z,height,kind] of locations)tree(x,z,height,kind)
  for(const [x,z,w,h,d] of [
    [-16.3,3.47,1.7,1.34,1.48],[-15.04,3.38,1.27,.64,.85],[-17.3,3.24,1.4,.81,.82],
    [-24.44,3.06,1.2,.95,.93],[-25.51,3.21,1.1,.69,.74],[-22.52,4.26,.91,.64,.82],
    [-23.08,-3.22,1.25,1.99,1.47],[-23.9,-3.73,1.22,1.32,.93],[-24.67,-3.12,1.66,.68,1.03],
    [-22.89,-4.62,1.47,.72,.86],[-22.56,-2.7,.92,.59,.63],
    [-16.04,-3.48,.96,.78,.96],[-17.82,-3.24,.85,.58,.64],[-15.46,-3.41,1.07,.54,.79],
  ])stone(x,z,w,h,d)
  for(const a of [-1,1])for(const b of [-1,1]){
    // Keep the eye-level sightlines across the central crossing unobstructed.
    for(let i=0;i<8;i++){
      const x=center+a*(2.61+rand()*4.18),z=b*(4.72+rand()*4.12)
      bush(x,z,1.35+rand()*1.35,ground(x,z)-.06)
    }
    for(let i=0;i<3;i++){
      const x=center+a*(2.25+i*1.96),z=b*(2.42+rand()*.31)
      bush(x,z,.82+rand()*.61,ground(x,z)-.03)
    }
    for(let i=0;i<6;i++)stone(center+a*(2.21+rand()*4.49),b*(2.15+rand()*.45),.28+rand()*.31,.26+rand()*.29,.41)
  }
  for(const bed of beds){
    const q=bed.geometry.attributes.position
    shade(bed.geometry,0xffecb2,(u,_,v,i)=>{
      const x=u+bed.position.x,z=v+bed.position.z
      let illumination=1.65+.37*sin(x*3.1+z*.55)*cos(z*2.7-x*.6)+.19*sin(i*1.83)
      for(const [cx,cz,r,falloff] of occluders){
        const dist=((x-cx)**2+(z-cz)**2)/(r*r)
        if(dist<1)illumination*=1-falloff*(1-dist)**2
      }
      return max(.16,illumination)
    })
  }
  function update(t){waterTime.value=t}
  return {tree,bush,update}
}
