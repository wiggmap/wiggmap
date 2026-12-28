// The same geometry is viewed from the street, both cross streets and the doors.
// Standard units, x east, -z north. Every building is part of an invented set.
export function district({THREE:T,scene,texture},park){
  const PI=Math.PI,half=PI/2,street=new T.Group()
  scene.add(street)
  let state=23672
  const rnd=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  const base=(color,params={})=>new T.MeshBasicMaterial({color,...params})
  const surfaces=new Map()
  function material(value){
    if(value.isMaterial)return value
    if(!surfaces.has(value)){
      const opt=typeof value==='number'?{color:value}:{map:texture(value)}
      surfaces.set(value,new T.MeshLambertMaterial(opt))
    }
    return surfaces.get(value)
  }
  function model(p,geo,m,x,y,z,rx=0,ry=0){
    const obj=new T.Mesh(geo,material(m))
    obj.position.set(x,y,z);obj.rotation.set(rx,ry,0);p.add(obj)
    obj.castShadow=true;obj.receiveShadow=true
    return obj
  }
  // Thousands of beams and panels share these unit meshes until assemble()
  // bakes their transforms into the final street batches.
  const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry()
  function block(p,c,x,y,z,w,h,d,r=0){
    const o=model(p,cube,c,x,y,z,r)
    o.scale.set(w,h,d)
    return o
  }
  function face(p,c,x,y,z,w,h,ang=0){
    const o=model(p,plane,c,x,y,z,0,ang)
    o.scale.set(w,h,1)
    return o
  }
  function beam(p,a,b,r,c,round=7){
    const delta=b.clone().sub(a)
    const o=model(p,new T.CylinderGeometry(r,r,delta.length(),round),c,...a.clone().lerp(b,.5).toArray())
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())
    return o
  }
  const V=(...a)=>new T.Vector3(...a)
  function canvasMap(w,h,paint){
    const el=document.createElement('canvas')
    el.width=w;el.height=h;paint(el.getContext('2d'),w,h)
    const map=new T.CanvasTexture(el)
    map.colorSpace=T.SRGBColorSpace
    return map
  }
  // Rimmed paper lanterns with a visible ribbed frame and interior light.
  const lanterns=[['#641309','#ff7951','#ba2410'],['#7d4421','#ffedbe','#ffad45']].map(([a,b,c])=>base(0xffffff,{map:canvasMap(64,256,(g,w,h)=>{
    const glow=g.createLinearGradient(0,0,0,h)
    for(const [t,col] of [[0,a],[.16,c],[.46,b],[.84,c],[1,a]])glow.addColorStop(t,col)
    g.fillStyle=glow;g.fillRect(0,0,w,h)
    g.fillStyle='#4b20087a'
    for(let i=0;i<32;i++)g.fillRect(0,i*8,64,1.8)
    g.fillStyle='#fff7';g.fillRect(0,0,1,h)
  })}))
  const lightmap=canvasMap(128,128,g=>{
    const f=g.createRadialGradient(64,64,0,64,64,64)
    f.addColorStop(0,'rgba(255,182,56,.48)');f.addColorStop(.24,'rgba(255,145,30,.19)');f.addColorStop(1,'rgba(210,69,2,0)')
    g.fillStyle=f;g.fillRect(0,0,128,128)
  })
  function light(p,x,y,z,color=0,r=.21){
    const end=0x291e18
    block(p,end,x,y+.5,z,.025,.51,.025)
    for(const s of [-1,1])block(p,end,x,y+s*.27,z,.235,.059,.235)
    const geo=new T.LatheGeometry([[-.26,.105],[-.24,.148],[-.19,.18],[-.11,.202],[0,.214],[.13,.205],[.22,.177],[.26,.105]].map(([dy,radius])=>new T.Vector2(radius*r/.21,dy)),16)
    const lamp=model(p,geo,lanterns[color],x,y,z)
    lamp.castShadow=false
    const l=new T.Sprite(new T.SpriteMaterial({map:lightmap,transparent:true,opacity:.48,depthWrite:false,blending:T.AdditiveBlending}))
    l.scale.set(1.8,1.8,1);l.position.set(x,y,z);p.add(l)
  }
  // Shadows under the eaves and in the drainage channels.
  const fade=new T.MeshBasicMaterial({map:canvasMap(16,256,(g,w,h)=>{
    for(let i=0;i<h;i++){g.fillStyle='rgba(11,14,24,'+.84*Math.pow(i/h,2)+')';g.fillRect(0,i,w,1)}
  }),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  const stone=texture('ground')
  stone.wrapS=stone.wrapT=T.RepeatWrapping
  stone.repeat.set(16,19);stone.anisotropy=6
  const paving=new T.MeshLambertMaterial({map:stone,color:0xdfdbd9})
  const slab=model(street,new T.PlaneGeometry(72,92),paving,-13.75,-.012,0,-half)
  slab.castShadow=false
  const woods=[0x4c3021,0x51311c,0x38221a,0x442d1f],tile=0x464649
  function eaves(p,w,y,depth,top){
    const r=top?.39:.245
    block(p,0x33231d,0,y+.04,depth*.42,w+.08,.14,depth*1.24,r)
    block(p,tile,0,y+.125,depth*.45,w+.11,.084,depth*1.2,r)
    const m=Math.ceil(w/.31)
    for(let i=0;i<m;i++){
      const x=w*((i+.5)/m-.5)
      block(p,0x5f5c5a,x,y+.16,depth*.44,.066,.059,depth*1.23,r)
      if(!top&&i%2===0)block(p,0x3c2a22,x,y-.067,depth*.42,.084,.093,depth*1.15,r)
    }
    block(p,0x2a2520,0,y-depth*Math.sin(r)*.52+.018,depth*.99,w+.11,.093,.09)
  }
  const frontMaterials={}
  function facade(name,low){
    const key=name+(low?'1':'0')
    // Elevations include baked light from inside. Only a modest part of the
    // facade light changes with the simulated sunlight.
    return frontMaterials[key]??=new T.MeshLambertMaterial({
      map:texture(name),color:low?0xb5b3b0:0xc9c6c3,emissiveMap:texture(name),
      emissive:low?0x675651:0x9b8973
    })
  }
  const hang=[]
  const driftwood=0x503225
  function house(x,z,dir,w,kind,variant=0){
    const p=new T.Group();p.position.set(x,0,z);p.rotation.y=dir;street.add(p)
    const wood=woods[Math.floor(rnd()*4)]
    const room=kind==='room',fence=kind==='wall',upper=!(fence||variant===2)
    const h=upper?4.92+rnd()*.82:fence?2.45:3.1
    if(!room){
      const depth=fence?.57:1.26
      block(p,wood,0,h/2-.02,-.03-depth/2,w,h,depth)
      for(const s of [-1,1])face(p,facade('wall',true),s*(w*.5+.002),Math.min(3,h)/2,-.03-depth/2,depth,Math.min(3,h),s*half)
      face(p,facade(kind,variant===1),0,(fence?h:3)/2,-.01,w,fence?h:3)
      block(p,0x62584d,0,.097,.012,w,.192,.13)
      for(const sign of [-1,1])block(p,wood,sign*(w/2-.076),1.42,.022,.145,2.83,.135)
      block(p,wood,0,2.64,.04,w,.14,.12)
      if(kind==='front'&&variant!==2){
        for(let l=0;l<=18;l++)block(p,wood,w*(-.159+.034*l),1.335,.033,.031,2.25,.04)
        block(p,wood,.144*w,.45,.05,.67*w,.069,.104)
      }
      if(kind!=='wall'&&variant!==1&&rnd()<.7){
        light(p,-w*.35,2.08,.61,kind==='front'?1:0)
      }
    }
    if(upper){
      block(p,wood,0,(3+h)/2,-1.63,w,h-3,3.04)
      face(p,facade(rnd()<.7?'upper':'front',variant===1),0,(h+3)/2,-.095,w,h-3)
      for(let j=-2;j<=2;j++)block(p,wood,j*(w-.094)/4,(h+3)/2,-.04,.11,h-3,.12)
      eaves(p,w,h,1.02,true)
      // Fill the gable up to the underside of the roof, even from the alleys.
      block(p,0x34251e,0,h+.08,-1.61,w,.32,3.18)
      block(p,0x211c1c,0,h+.49,-1.59,w+.02,.14,3.32,.29)
      for(const s of [-1,1]){
        const g=new T.BufferGeometry()
        g.setAttribute('position',new T.Float32BufferAttribute([0,0,-3.18,0,.98,-3.18,0,0,0],3))
        g.setIndex(s>0?[0,1,2]:[0,2,1]);g.computeVertexNormals()
        model(p,g,wood,s*w*.5,h,0)
        face(p,facade('upper',true),s*(w*.5+.004),(h+3)/2,-1.63,3.04,h-3,s*half)
      }
    }
    eaves(p,w,fence?2.54:2.96,fence?.53:.9,false)
    const drain=w*.5-.122
    block(p,0x332c26,drain,1.395,.16,.062,2.78,.057)
    for(const y of [.23,1.16,2.54])block(p,0x796450,drain,y,.16,.073,.036,.092)
    block(p,0x554d46,0,.028,.14,w-.015,.067,.4)
    block(p,0x252327,0,-.005,.415,w,.022,.129)
    const pool=face(p,fade,0,.004,.52,w,1.25)
    pool.rotation.x=-half;pool.rotation.z=PI;pool.castShadow=false
    if(kind!=='wall'&&!room){
      const cover=face(p,fade,0,2.44,.075,w,.76)
      cover.rotation.z=PI;cover.castShadow=false
      if(rnd()<.45){
        const bx=w*.36
        block(p,driftwood,bx,.233,.45,.77,.45,.42)
        block(p,0x3a2920,bx,.44,.45,.81,.065,.445)
        hang.push([x+bx*Math.cos(dir)+.48*Math.sin(dir),z-bx*Math.sin(dir)+.48*Math.cos(dir)])
      }
    }
  }
  for(const s of [-1,1]){
    for(const sign of [-1,1]){
      const door=sign*s<0
      const dir=-s*half
      house(3.5*s,5.25*sign,dir,5.5,sign===1?s<0?'noren':'front':s<0?'front':'shop',sign===1?0:1)
      house(3.5*s,12*sign,dir,8,door?'room':s===1?'shop':'wall',s<0?0:2)
      house(3.5*s,16.75*sign,dir,1.5,'front',1)
      for(let j=0;j<3;j++)house(3.5*s,(25.65+j*6.3)*sign,dir,6.3,j===0?'wall':j===1?'front':'shop',1)
      // four urban blocks, connected by two alleys to the garden and the embankment
      const row=(x,w,kind,variant=0)=>{
        house(s*x,2.5*sign,sign>0?PI:0,w,kind,variant)
        house(s*x,17.5*sign,sign>0?0:PI,w,kind==='shop'?'front':'wall',1)
      }
      row(7.7,8.35,s<0?'wall':sign>0?'noren':'shop',sign>0?0:1)
      if(s>0)row(14.55,5.5,'front',1)
      for(let j=0;j<3;j++)house(s<0?-11.91:17.45,sign*(5+j*5),s<0?-half:half,5,s<0?'wall':['noren','wall','front'][j],j===2?1:0)
      for(let j=0;j<3;j++)house(s*(6+j*5.2),sign*22.5,sign>0?PI:0,5.2,j===1?'front':j===0?'shop':'wall',j)
      house(s*17.64,sign*22.5,sign>0?PI:0,3.03,'front',2)
      if(s<0){
        house(-15,sign*11.42,sign===1?PI:0,6,'wall')
        house(-17.7,sign*14.5,-half,5.95,'front',1)
      }
    }
    for(let j=0;j<6;j++){
      house(-22.8,s*(13.9+j*5.06),half,5.08,j===1?'front':'wall',1)
      house(-27.9,s*(2.76+j*5.5),half,5.51,'wall')
    }
    for(let j=0;j<3;j++)house(-31.8,(j-1)*5.5,half,5.51,j===1?'front':'wall')
    house(0,s*39,s<0?0:PI,10,'wall',1)
  }
  // North and south sides of the garden. An inner lane stays open along x=-20.
  for(const side of [-1,1])house(-25,11.43*side,side>0?PI:0,5.8,'wall')
  for(let i=0;i<12;i++)house(29.8,i*6-33,-half,6,i%3===0?'front':i%3===1?'wall':'shop',i%3)
  for(const [x,z] of hang)park.bush(x,z,.95,.405)
  // Trees are planted in open corners, never in the middle of a path.
  const rows=[[-2.8,17.5,6.52],[2.98,7.86,5.1],[-3.13,-2.36,6.56],[2.82,-17.29,5.5],[-3.02,-23.9,8.6],[3.58,-30.8,7.1],[2.7,23.1,7.6],
    [-12.7,-13.5,7],[-15,15,8.55],[-23,-24,8],[-29,3.11,7],[-29,-3.11,8],[-18,23.8,8],[5.3,-24.4,8],[16,23.8,7],[15,-24,7]]
  rows.forEach(([x,z,h],i)=>{park.tree(x,z,h,i%3===1?1:0);park.bush(x,z,1.18)})
  for(let i=-5;i<=5;i++){
    park.tree(28,i*6.85,5.5+rnd()*3,i%2?0:1)
    if(i%2!==0)park.tree(21.79,i*6.7,6.7,0)
    park.bush(21.91,i*4.68,1.72)
  }
  // Overhead drops and power lines, with a parabolic sag.
  for(const s of [-1,1]){
    const x=s*2.83
    for(const z of [-25,-6,6,25]){
      beam(street,V(x,0,z),V(x,7.36,z),.086,0x42332a,10)
      block(street,0x322827,x-.15*s,6.99,z,.64,.06,.09)
      block(street,0x7d7772,x-.35*s,7.07,z,.085,.12,.08)
    }
    for(const [a,b] of [[-25,-6],[-6,6],[6,25]]){
      const joint=j=>V(x-.35*s,7.12-.46*Math.sin(PI*j/12),a+(b-a)*j/12)
      for(let j=0;j<12;j++)beam(street,joint(j),joint(j+1),.018,0x484148,5)
    }
  }
  // A distant masked skyline landmark, beyond the playable area.
  const tower=face(street,base(0xffefd7,{map:texture('tower'),alphaTest:.5,side:T.DoubleSide,fog:false}),-1.42,13.4,-61.5,18.75,28.125)
  tower.castShadow=false
  // Canal walls, lamps, rail and the parapet of a footbridge.
  for(const x of [22.2,27.23]){
    block(street,0x716359,x,-.49,0,.34,1,87)
    for(let j=-11;j<=11;j++){
      block(street,0x4a3731,x,.445,j*3,.116,.92,.116)
      block(street,0x251d1a,x,.917,j*3,.157,.053,.157)
      if(j%4===0){
        block(street,0x3a2621,x,1.33,j*3,.115,1,.115)
        block(street,0x362622,x,1.785,j*3,.33,.06,.33)
        block(street,base(0xffdfa6),x,1.55,j*3,.25,.37,.25)
      }
    }
    for(const h of [.3,.83])block(street,0x4e3b2e,x,h,0,.072,.077,70)
  }
  for(const z of [-24,24]){
    block(street,0x593322,24.8,.17,z,5.9,.37,2.1)
    for(const s of [-1,1])block(street,0x812d16,24.8,.95,z+s,5.9,.1,.09)
    for(let i=-3;i<=3;i++)for(const s of [-1,1])block(street,0x702716,24.8,.64,z+s,.083,.9,.085)
  }
  block(street,0x555345,38,-.035,0,22,.036,80)
  for(const s of [-1,1])for(let i=-2;i<=2;i++)park.tree(i*10+2,41*s,7+rnd()*5,0)
}
