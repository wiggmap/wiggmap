// Background performers for the fictional district. Dimensions in metres.
// Each figure has one skinned mesh and a soft ground shadow. The palette
// is baked in linear light, with no global illumination or texture requests.
const tau=2*Math.PI
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const styles=[
  {height:.954,width:.95,skin:0xc79577,hair:0x281e1a,coat:0xc8bb9e,legs:0x353a43,boots:0x392722,bag:0x67422b,style:'bun'},
  {height:1.027,width:1.08,skin:0xb58165,hair:0x453e39,coat:0x40525c,legs:0xb19471,boots:0x393532,bag:0x322c26,style:'crop'},
  {height:.99,width:1.01,skin:0x986346,hair:0x251d1b,coat:0x975947,legs:0x3f3936,boots:0xb7b4a2,bag:0x44332a,style:'bob'},
  {height:1.045,width:1.02,skin:0xd9a586,hair:0x242023,coat:0x6a705e,legs:0x303743,boots:0x473e36,bag:0xb49675,style:'cap'}
]

function makeActor(T,look){
  const {style,skin,hair,coat,legs,boots,bag}=look
  const bones=[],pos=[],rgb=[],joints=[],weights=[],indices=[]
  function bone(parent,x,y,z=0){
    const object=new T.Bone()
    object.position.set(x,y,z)
    object.userData.joint=bones.length
    bones.push(object)
    parent?.add(object)
    return object
  }
  const hip=bone(null,0,.89)
  const back=bone(hip,0,.075)
  const head=bone(back,0,.525)
  const limbs=[]
  const color=new T.Color()
  // Elliptical sections from bottom to top. A ring carries its own local
  // centre, width, second bone influence and ambient occlusion.
  function fabric(a,b,tint,rings,sides=12,fold=0){
    color.set(tint)
    const start=pos.length/3
    for(let k=0;k<rings.length;k++){
      const [y,rx,rz,x=0,z=0,mix=0,light=1,shape=1]=rings[k]
      for(let j=0;j<sides;j++){
        const angle=tau*j/sides
        const wrinkle=1+fold*Math.sin(5*angle+.7*k)
        const u=Math.cos(angle),v=Math.sin(angle)
        pos.push(x+rx*wrinkle*Math.sign(u)*Math.abs(u)**shape,y,z+rz*wrinkle*Math.sign(v)*Math.abs(v)**shape)
        rgb.push(light*color.r,light*color.g,light*color.b)
        joints.push(a.userData.joint,b.userData.joint,0,0)
        weights.push(1-mix,mix,0,0)
        if(k===0)continue
        const i=start+(k-1)*sides+j,n=start+(k-1)*sides+(j+1)%sides
        indices.push(i,i+sides,n,n,i+sides,n+sides)
      }
    }
  }
  function oval(joint,tint,x,y,z,rx,ry,rz,sides=10){
    const rings=[]
    for(let i=0;i<7;i++){
      const a=i*Math.PI/6
      rings.push([y-ry*Math.cos(a),rx*Math.sin(a),rz*Math.sin(a),x,z])
    }
    fabric(joint,joint,tint,rings,sides)
  }
  const long=style==='bun'||style==='bob'
  const shirt=style==='crop'?0x99978c:0xe9deca
  const hem=long?.771:.814
  // The shoulder seam and waist do not move in lockstep. The lower hem
  // follows the pelvis, the upper panel counter-rotates with the shoulders.
  fabric(hip,back,coat,[
    [hem,0,0,0,0,0,.47],[hem,.201,.153,0,0,0,.77,.69],
    [hem+.014,.203,.155,0,0,0,1.01,.69],[.871,.189,.132,0,-.004,.01,1,.75],
    [.95,.173,.129,0,-.004,.1,.91,.77],
    [1.01,.161,.112,0,0,.38,.84],[1.045,.16,.111,0,0,.52,.98],
    [1.17,.169,.118,0,.009,.87],[1.256,.183,.126,0,.017,1],
    [1.35,.188,.113,0,0,1],[1.382,.181,.097,0,0,1],
    [1.421,.11,.08,0,0,1],[1.43,.045,.053,0,0,1,.65]
  ],18,.026)
  fabric(back,head,skin,[[1.38,.064,.061],[1.46,.052,.054,0,.005,.58,.55],[1.538,.06,.062,0,.011,1,.76]])
  fabric(back,back,shirt,[[1.391,.095,.086],[1.433,.085,.075],[1.451,.071,.068]])
  if(style==='crop'||style==='bun'){
    // A folded fastening strip and dark buttons over the front seam.
    fabric(hip,back,new T.Color(coat).multiplyScalar(.69),[
      [.896,.008,.006,0,.132,0],[1.022,.008,.009,0,.112,.44],
      [1.207,.008,.008,0,.137,.97],[1.273,.008,.008,0,.145,1],
      [1.357,.008,.009,0,.109,1]
    ],6)
    for(const [y,z] of [[1.207,.143],[1.286,.145],[1.349,.122]])oval(back,0x423431,0,y,z,.008,.008,.006,6)
  }
  // Head, tapered jaw, ears and hairline. No facial texture or identity.
  fabric(head,head,skin,[
    [1.478,0,0,0,.071],[1.49,.044,.052,0,.045],[1.526,.072,.077,0,.027],
    [1.564,.081,.097,0,.017],[1.611,.081,.098,0,.012],[1.646,.077,.089,0,.01],
    [1.682,.057,.058,0,.006],[1.69,0,0]
  ],14)
  const shadow=new T.Color(skin).multiplyScalar(.42)
  fabric(head,head,skin,[
    [1.543,0,0,0,.102],[1.548,.014,.016,0,.111,0,.77],[1.556,.015,.018,0,.113],[1.591,.007,.008,0,.109]
  ],8)
  for(const s of [-1,1]){
    oval(head,hair,s*.033,1.596,.102,.017,.003,.006,8)
    oval(head,shadow,s*.032,1.579,.102,.012,.004,.006,8)
  }
  oval(head,shadow,0,1.524,.104,.018,.002,.003,8)
  for(const s of [-1,1])oval(head,skin,s*.079,1.56,.002,.013,.028,.018,8)
  fabric(head,head,hair,[
    [style==='bob'?1.435:1.52,.075,.042,0,-.051],
    [1.575,.089,.073,0,-.032],[1.625,.092,.093,0,-.014],
    [1.65,.088,.116,0,.004],[1.685,.076,.085],[1.705,.045,.059],
    [1.712,0,0]
  ],14,.023)
  if(style==='crop')oval(head,hair,-.032,1.634,.09,.045,.02,.018,10)
  if(style==='bun')oval(head,hair,0,1.642,-.111,.055,.05,.058)
  if(style==='cap'){
    oval(head,0x29302c,0,1.666,0,.102,.069,.118)
    oval(head,0x333932,0,1.636,.094,.084,.013,.095)
  }
  for(const s of [-1,1]){
    const x=.091*s
    const thigh=bone(hip,x,0)
    const calf=bone(thigh,0,-.422)
    const shoe=bone(calf,0,-.408)
    const arm=bone(back,.187*s,.391)
    const sleeve=bone(arm,0,-.305)
    const hand=bone(sleeve,0,-.25)
    limbs.push({thigh,calf,shoe,arm,sleeve,hand,s})
    const cut=style==='bob'?.079:.064
    fabric(thigh,calf,legs,[
      [.109,.046,.054,x,0,1,.67],[.117,cut,.069,x,0,1,1.07],
      [.154,cut+.003,.073,x,-.002,1,.83],[.179,cut,.07,x,0,1],
      [.302,.078,.081,x,-.009,1],[.362,.074,.078,x,-.01,1],
      [.432,.069,.073,x,-.002,.89,.77],[.467,.074,.081,x,.008,.47],
      [.505,.076,.079,x,.004,.12],[.594,.086,.093,x,0,0],
      [.701,.088,.101,x,-.004,0,.86],[.739,.079,.089,x,0,0,.75],
      [.788,.066,.071,x*.89,0,0,.7],[.865,.051,.056,x*.78,0,0,.54]
    ],12,.027)
    fabric(shoe,shoe,boots,[
      [.018,.062,.143,x,.048],[.042,.061,.14,x,.048],[.069,.055,.119,x,.025],
      [.09,.049,.079,x,-.005],[.138,.046,.054,x,-.004]
    ])
    fabric(shoe,shoe,style==='cap'?0xbeb39f:0x2a2320,[
      [.001,0,0,x,.044],[.001,.05,.129,x,.044],[.008,.062,.142,x,.048],[.027,.064,.145,x,.048]
    ])
    const ax=.212*s
    fabric(arm,sleeve,coat,[
      [.785,.042,.044,ax,0,1,.72],[.8,.046,.046,ax,0,1],
      [.837,.052,.055,ax,0,1],[.881,.05,.053,ax,0,1,.84],[.985,.062,.062,ax,0,1],
      [1.025,.057,.058,ax,0,.82,.79],[1.055,.058,.063,ax,-.005,.49],
      [1.093,.062,.063,ax,0,.13],[1.25,.066,.073,.193*s,0,0],
      [1.334,.066,.073,.192*s,0,0],[1.372,.055,.064,.175*s],[1.391,.029,.041,.161*s],[1.392,0,0,.14*s]
    ],10,.03)
    oval(hand,skin,ax,.732,.012,.029,.081,.046)
    oval(hand,skin,ax-.017*s,.746,.049,.014,.036,.023,7)
    if(s===1&&style==='cap'){
      // Canvas tote. The handle hangs from the wrist while the bag swings.
      for(const d of [-1,1])fabric(hand,hand,bag,[
        [.5,.012,.014,.24,d*.093],[.636,.009,.012,.236,d*.055],[.723,.009,.012,.228,d*.016]
      ],7)
      fabric(hand,hand,bag,[
        [.268,0,0,.258],[.274,.072,.149,.258],[.417,.075,.164,.258],
        [.534,.051,.157,.258],[.545,.043,.15,.258,0,0,.75]
      ])
    }
  }
  if(style==='crop'){
    fabric(back,back,bag,[
      [.981,0,0,0,-.154],[.992,.126,.068,0,-.167,0,.8,.68],[1.09,.157,.09,0,-.167,0,1,.65],
      [1.324,.151,.083,0,-.146,0,1,.68],[1.384,.104,.063,0,-.12],[1.399,0,0,0,-.118]
    ])
    fabric(back,back,0x4a403a,[
      [1.024,.103,.03,0,-.226],[1.05,.128,.045,0,-.228,0,1,.64],
      [1.176,.126,.041,0,-.228,0,1,.66],[1.188,.115,.029,0,-.228,0,.65],[1.194,0,0,0,-.226]
    ])
    for(const s of [-1,1])fabric(back,back,bag,[
      [1.032,.021,.023,.163*s],[1.188,.02,.025,.139*s,.095],
      [1.326,.024,.021,.13*s,.105],[1.406,.022,.034,.133*s,.03],
      [1.41,.016,.027,.136*s,-.056]
    ],8)
  }
  if(style==='bun'||style==='bob'){
    fabric(back,back,bag,[
      [.926,.017,.02,-.158,.085],[1.043,.014,.019,-.099,.098],
      [1.226,.016,.018,-.015,.145],[1.339,.016,.018,.072,.121],[1.419,.015,.025,.128,.03]
    ],8)
    fabric(back,back,bag,[
      [.842,0,0,-.119,.157],[.847,.097,.035,-.119,.157,0,.8,.65],
      [.949,.105,.044,-.119,.157,0,1,.66],[.959,.109,.048,-.119,.157,0,.76,.66],
      [1.012,.102,.038,-.119,.153,0,1,.71],[1.018,0,0,-.119,.15]
    ])
    oval(back,0xae8751,-.119,.965,.202,.012,.011,.007,7)
  }

  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const normal=geo.attributes.normal
  for(let i=0;i<normal.count;i++){
    const side=normal.getX(i),up=normal.getY(i),front=normal.getZ(i)
    const direct=Math.max(0,-.52*side+.64*up-.34*front)
    const ambient=.58+.21*up+.15*side
    const light=ambient+.85*direct
    rgb[i*3]=rgb[i*3]*light+.018*direct
    rgb[i*3+1]=rgb[i*3+1]*(ambient+.68*direct)+.011*direct
    rgb[i*3+2]=rgb[i*3+2]*(ambient+.46*direct)+.007*direct
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.deleteAttribute('normal')
  const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true})
  const mesh=new T.SkinnedMesh(geo,material)
  mesh.add(hip)
  mesh.bind(new T.Skeleton(bones))
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.88,0),1.1)
  const entity=new T.Group()
  entity.name='Pedestrian '+style
  entity.add(mesh)
  entity.scale.set(look.width,look.height,look.height)
  return {entity,mesh,hip,back,head,limbs}
}

// Separate foot patches fade as the sole lifts. Shared radial falloff
// stored in vertex alpha keeps these passes free of texture allocations.
function shadowGeometry(T){
  const vertices=[],rgb=[],indices=[]
  const rings=[[0,1],[.3,.77],[.6,.27],[.85,.055],[1,0]]
  for(let k=0;k<rings.length;k++){
    const [r,alpha]=rings[k]
    for(let i=0;i<16;i++){
      const a=i*tau/16
      vertices.push(Math.sin(a)*r,0,Math.cos(a)*r)
      rgb.push(1,1,1,alpha)
      if(!k)continue
      const m=(k-1)*16+i,n=(k-1)*16+(i+1)%16
      indices.push(m,m+16,n,n,m+16,n+16)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,4))
  geo.setIndex(indices)
  return geo
}
function shadow(T,entity,geo,x,z){
  const obj=new T.Mesh(geo,new T.MeshBasicMaterial({
    color:0x241709,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
  }))
  obj.scale.set(x,1,z)
  obj.renderOrder=-2
  entity.add(obj)
  return obj
}

// Heel contact occupies 59% of the cycle. During stance the contact point
// moves backwards by precisely the distance advanced by the torso. Roll
// about heel / toe in turn, then lift into swing and solve the two-bone IK.
function walk(actor,phase,stride,alpha,t){
  const {hip,back,head,limbs}=actor
  const w=tau*phase
  const sway=-.025*Math.sin(w-.41)
  hip.position.x=sway
  hip.position.y=.8675-.021*Math.cos(2*w)
  back.rotation.set(.047+.016*Math.sin(2*w),-.1*Math.cos(w),-.022*Math.sin(w))
  head.rotation.set(-.018+.013*Math.sin(2*w+.2),.079*Math.cos(w)+.23*Math.sin(.96*t+w*.02),.014*Math.sin(w))
  actor.shade.material.opacity=.49*alpha
  actor.tail.material.opacity=.21*alpha
  for(const limb of limbs){
    const {thigh,calf,shoe,arm,sleeve,hand,s,shade}=limb
    const p=(phase+(s>0?.5:0))%1
    const swing=clamp((p-.59)/.41)
    const roll=-.225*(1-smooth(p/.12))+.83*smooth((p-.408)/.2)-1.055*smooth((p-.61)/.315)
    const pivot=roll>0?.178:-.086
    const ground=(.249-p+smooth(swing))*stride
    const z=ground+pivot*(1-Math.cos(roll))+.06*Math.sin(roll)
    const y=.06*Math.cos(roll)+pivot*Math.sin(roll)+.067*Math.sin(swing*Math.PI)
    const down=hip.position.y-y
    const d=Math.min(.83,Math.hypot(down,z))
    const lean=-Math.atan2(z,down)
    const upper=lean-Math.acos(clamp((d*d+.422**2-.408**2)/(2*.422*d)))
    const knee=Math.acos(Math.max(-1,Math.min(1,(d*d-.422**2-.408**2)/(2*.422*.408))))
    thigh.rotation.x=upper
    calf.rotation.x=knee
    shoe.rotation.x=roll-upper-knee
    const armPhase=Math.cos(tau*p-.27)
    const tote=actor.carry&&s===1
    const upperArm=.126+(tote?.126:.306)*armPhase
    const forearm=tote?-.1:-.315+.111*armPhase
    arm.rotation.x=upperArm
    arm.rotation.z=s*(tote?.118:.055)
    sleeve.rotation.x=forearm
    hand.rotation.x=tote?-.73*(upperArm+forearm):.1
    shade.position.set(s*.091+sway,.005,z+.043)
    shade.material.opacity=alpha*.86*clamp(1.54-8*y)
  }
}

export function buildPeople({THREE:T,scene}){
  const group=new T.Group()
  group.name='Kyoto · passers-by'
  group.userData.dynamic=true
  scene.add(group)
  const contact=shadowGeometry(T)
  // Lanes, limits, direction, entry, lap duration, distance per two steps.
  // Stagger the four crossings so no pair ever occupies the same point.
  const routes=[
    [false,1.35,-35,35,1,-12,60,1.17],
    [false,-1.35,-35,35,-1,8,48,1.236],
    [true,-1.25,-30,20,1,-4,48,1.203],
    [true,1.25,-30,20,-1,12,40,1.25]
  ]
  const cast=styles.map((look,i)=>{
    const actor=makeActor(T,look)
    const {mesh,entity}=actor
    actor.carry=look.style==='cap'
    actor.shade=shadow(T,entity,contact,.43,.77)
    actor.shade.position.set(.03,.004,-.055)
    actor.shade.rotation.y=.27
    for(const limb of actor.limbs)limb.shade=shadow(T,entity,contact,.164,.338)
    mesh.geometry.addEventListener('dispose',()=>mesh.skeleton.dispose())
    group.add(entity)
    const [horizontal,lane,start,end,dir,entry,period,stride]=routes[i]
    const speed=(end-start)/period
    entity.rotation.y=horizontal?dir*Math.PI/2:dir<0?Math.PI:0
    // The district bakes static shadows once. Project a softer extension
    // along the inverse light vector without re-rendering its shadow map.
    actor.tail=shadow(T,entity,contact,.385,1.49)
    actor.tail.rotation.y=Math.atan2(-22,47)-entity.rotation.y
    actor.tail.position.set(1.08*Math.sin(actor.tail.rotation.y),.003,1.08*Math.cos(actor.tail.rotation.y))
    return (t,cx,cz)=>{
      const length=end-start
      const along=start+(((entry-start+t*speed*dir)%length)+length)%length
      const x=horizontal?along:lane,z=horizontal?lane:along
      const distance=Math.hypot(x-cx,z-cz)
      const visibility=smooth((distance-7)/2.75)*smooth(Math.min(along-start,end-along)/3)
      entity.visible=visibility>.006
      if(!entity.visible)return
      entity.position.set(x,0,z)
      mesh.material.opacity=visibility
      const cycle=t*speed/(stride*look.height)+i*.283
      walk(actor,cycle,stride,visibility,t)
    }
  })
  return (t,camX,camZ)=>{
    for(const update of cast)update(t,camX,camZ)
  }
}
