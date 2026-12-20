// Two imaginary shopfronts in Kyoto. Room coordinates are metres, looking
// down -Z from the lintel. The baked colours are local to the architecture.
export function buildRooms({THREE:T,scene,texture}){
  const PI=Math.PI,half=PI/2
  const mats=[null,texture('room-tea'),texture('room-shop')].map(map=>
    new T.MeshBasicMaterial({map,vertexColors:true}))
  // UV crops use top-left pixel coordinates in the two 1536 × 1024 atlases.
  const garden=[1,4,3,1532,506],shelves=[2,4,3,1532,507]
  const paper=[1,1028,517,1530,1018],lattice=[2,1028,520,1530,1018]
  const clay=[1,520,521,1014,1014],indigo=[2,520,521,1014,1014]
  const washi=[1,1047,643,1125,733]
  const brown=[2,8,521,502,1014],cedar=[1,8,521,502,1014]
  const cream=0xffeed9,black=0x291716,brass=0xb48c59
  const soft=new Uint8Array(64*64*4)
  for(let i=0;i<4096;i++){
    const d=Math.hypot((i%64-31.5)/32,((i>>6)-31.5)/32)
    const falloff=Math.max(0,Math.min(1,10*(1-d)))
    soft.set([255,255,255,Math.round(255*Math.exp(-4*d*d)*falloff)],i*4)
  }
  const ao=new T.DataTexture(soft,64,64)
  ao.magFilter=T.LinearFilter
  ao.minFilter=T.LinearFilter
  ao.needsUpdate=true
  const shadowMat=new T.MeshBasicMaterial({map:ao,color:0x100705,transparent:true,opacity:.83,depthWrite:false})
  const glowMat=new T.MeshBasicMaterial({
    map:ao,color:0xffae5f,blending:T.AdditiveBlending,transparent:true,opacity:.19,depthWrite:false
  })
  // Fine bamboo hoops on backlit paper. A mipmapped 32 KiB strip preserves
  // detail up close without ringing in peripheral views from the lane.
  const lampshade=new Uint8Array(32*256*4)
  for(let i=0;i<32*256;i++){
    const row=(i>>5)%12
    const rib=(row===0?.73:row===1?.79:.98)
    const light=rib*(.95+.045*Math.sin(i*3.851))
    lampshade.set([255*light,230*light,194*light,255],i*4)
  }
  const meshPaper=new T.DataTexture(lampshade,32,256)
  meshPaper.magFilter=T.LinearFilter
  meshPaper.minFilter=T.LinearMipmapLinearFilter
  meshPaper.generateMipmaps=true
  meshPaper.needsUpdate=true
  const hoops=[3,0,0,1536,1024]
  mats.push(new T.MeshBasicMaterial({map:meshPaper,vertexColors:true}))
  const side=[-1,1]
  function room(shop){
    const group=new T.Group()
    group.name=shop?'shop':'tea'
    group.position.set(shop?7:-7,0,shop?-12:12)
    group.rotation.y=shop?-half:half
    scene.add(group)
    let seed=shop?9373:117
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const timber=shop?brown:cedar
    const lamps=shop?[[2.4,-1.23],[-2.63,1.1]]:[[1.99,1.22],[1.99,-1.22],[-2.51,.1]]
    const bell=(a,b)=>Math.exp(-a*a-b*b)
    // Pool of light beneath each shade, plus a long shaft from the garden.
    function pool(x,z){
      let lamp=0
      for(const [a,b] of lamps)lamp+=bell((x-a)*.86,(z-b)*.83)
      return .42+lamp*.82+(shop?.31:.58)*bell(.24*x,.64*(z+3))
        +.28*bell(.36*x,.88*(z-3.5))
    }
    const normal=new T.Vector3(),v=new T.Vector3(),color=new T.Color()
    const direct=(x,y,z,n)=>Math.max(.26,.65+n.y*.31+n.z*.13-n.x*.12)*pool(x,z)
    function add(g,swatch,tint=0xffffff,lighting=direct,vertical=false){
      const a=g.attributes,uv=a.uv,colors=new Float32Array(a.position.count*3)
      color.set(tint)
      for(let i=0;i<a.position.count;i++){
        v.fromBufferAttribute(a.position,i)
        normal.fromBufferAttribute(a.normal,i)
        const u=uv.getX(i),r=uv.getY(i)
        const f=typeof lighting==='function'?lighting(v.x,v.y,v.z,normal,u,r,color):lighting
        colors[i*3]=f*color.r
        colors[i*3+1]=f*color.g
        colors[i*3+2]=f*color.b
        if(swatch){
          const [,x0,y0,x1,y1]=swatch
          uv.setXY(i,(x0+(x1-x0)*(vertical?r:u))/1536,1-(y0+(y1-y0)*(vertical?u:1-r))/1024)
        }
      }
      g.setAttribute('color',new T.BufferAttribute(colors,3))
      group.add(new T.Mesh(g,mats[swatch?.[0]||0]))
    }
    function box(x,y,z,w,h,d,tex=timber,tint=0xffffff,turn=0,light=direct){
      const g=new T.BoxGeometry(w,h,d)
      if(turn)g.rotateY(turn)
      add(g.translate(x,y,z),tex,tint,light,h>w&&h>d&&[cedar,brown].includes(tex))
    }
    function panel(x,y,z,w,h,angle,tex,tint,light,sx=1,sy=1){
      add(new T.PlaneGeometry(w,h,sx,sy).rotateY(angle).translate(x,y,z),tex,tint,light)
    }
    function shadow(x,y,z,w,d){
      const shade=new T.Mesh(new T.PlaneGeometry(w,d),shadowMat)
      shade.rotation.x=-half
      shade.position.set(x,y+.002,z)
      group.add(shade)
    }
    function glow(x,y,z,w,h,ang=0){
      const shine=new T.Mesh(new T.PlaneGeometry(w,h),glowMat)
      shine.rotation.y=ang
      shine.position.set(x,y,z)
      group.add(shine)
    }
    function lathe(x,y,z,profile,steps,tex,tint,light){
      const shape=profile.map(([r,h])=>new T.Vector2(r,h))
      add(new T.LatheGeometry(shape,steps).translate(x,y,z),tex,tint,light)
    }
    function stem(a,b,r,shade=black){
      const u=new T.Vector3(...a),d=new T.Vector3(...b).sub(u)
      const g=new T.CylinderGeometry(r*.65,r,d.length(),5,1,true)
      u.addScaledVector(d,.5)
      const turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())
      add(g.applyQuaternion(turn).translate(...u.toArray()),null,shade,direct)
    }
    // The opening, inner lip and clay foot are all part of each turned form.
    function vessel(x,y,z,h,r,style,tint,steps=16,band=false){
      const lines=steps<=11?[
        [[.46,0],[.94,.28],[1,.98],[.89,1],[0,.12]],
        [[.52,0],[1,.42],[.44,.78],[.38,1],[0,.92]],
        [[.54,0],[1,.17],[.91,.73],[.22,.92],[.23,1],[0,.92]]
      ]:[
        [[.46,0],[.47,.07],[.67,.12],[.92,.38],[1,.99],[.92,1],[.79,.4],[0,.25]],
        [[.52,0],[.78,.09],[1,.37],[.94,.58],[.45,.78],[.32,.93],[.38,1],[.25,1],[.19,.76]],
        [[.45,0],[.68,.04],[.92,.21],[1,.68],[.82,.81],[.22,.92],[.23,1],[.14,1],[.11,.7]],
        [[.54,0],[.59,.08],[.98,.17],[1,.83],[.84,.98],[.68,1],[.53,.81],[0,.6]],
      ]
      const glaze=(px,py,pz,n,u,t,albedo)=>{
        // Angled softboxes at either side of the display. White-balance
        // the backlit paper grain to reuse it as a faint ceramic speckle.
        const gloss=Math.max(0,Math.sin(-Math.sign(x)*PI*2*u+.19))**45
        const ribbon=Math.max(0,Math.cos(PI*2*u-.22))**17
        const inside=t>(style===0?.78:.86)
        const yRel=(py-y)/h
        const highlight=inside?0:(gloss+.31*ribbon)*bell((yRel-.69)*5,0)
        albedo.set(tint).addScalar(.52*highlight)
        albedo.g*=1.33
        albedo.b*=2.83
        const shade=direct(px,py,pz,n)+.12
        return (inside?.26:.38+.42*n.y+.67*yRel)*shade*(t<.08?.4:1)
          *(t>.68&&t<.78?1.55:1)
      }
      lathe(x,y,z,lines[style].map(([a,b])=>[a*r,b*h]),steps,washi,tint,glaze)
      if(band){
        const [start,end]=style===0?[[.92,.38],[1,.99]]:[[.92,.21],[1,.68]]
        const stripe=[.31,.61].map(t=>[
          r*(start[0]*(1-t)+end[0]*t+.005),h*(start[1]*(1-t)+end[1]*t)
        ])
        lathe(x,y,z,stripe,steps,[2,520,521,1014,550],cream,direct)
      }
      shadow(x,y,z,3.8*r,3.25*r)
    }
    function lamp(x,z,y,r){
      const cable=3-y-r*.79
      box(x,3-cable/2,z,.012,cable,.012,null,black)
      box(x,y+r*.82,z,.126,.069,.126,null,brass)
      const shape=[[.26,-.77],[.6,-.65],[.88,-.43],[1,.02],[.91,.37],[.72,.59],[.28,.8],[0,.8]]
      lathe(x,y,z,shape.map(([w,h])=>[w*r,h*r]),20,hoops,0xffcf96,
        (a,b,c,n,u,t)=>.63+.99*Math.sin(t*PI)**1.8)
      for(const s of side)glow(x-.77*r*Math.sign(x),y,z+.77*r*s,r*5.2,r*5.2,s>0?0:PI)
      add(new T.CircleGeometry(r*.26,12).rotateX(half).translate(x,y-r*.77,z),null,0xffe6ae,1.37)
      for(const k of [-.78,.8]){
        const edge=k*r
        lathe(x,y,z,[[r*.3,edge-.012],[r*.3,edge+.012]],14,null,black,direct)
      }
    }
    function branch(x,y,z,h){
      const from=[x,y,z]
      const leaves=[]
      for(let i=0;i<5;i++){
        const angle=i*2.39
        let last=from
        for(let j=0;j<3;j++){
          const length=(.17+i*.06)*h*(j+1)/3
          const v=[x+length*Math.cos(angle),y+h*(j+1)*(.18+.17*random()),z+length*Math.sin(angle)]
          stem(last,v,.009-j*.002,0x714425)
          last=v
          for(let k=0;k<4;k++){
            const a=angle+k*1.57+random()*.72
            const r=h*(.087+random()*.066)
            const [px,py,pz]=v,q=[px+r*Math.cos(a),py+r*(random()*.7-.25),pz+r*Math.sin(a)]
            const m=[px+r*.53*Math.cos(a),(py+q[1])/2+r*.17,pz+r*.53*Math.sin(a)]
            const left=[m[0]+r*.16*Math.sin(a),m[1],m[2]-r*.16*Math.cos(a)]
            const right=[m[0]-r*.16*Math.sin(a),m[1],m[2]+r*.16*Math.cos(a)]
            for(const l of [left,right])leaves.push(...v,...q,...l,...v,...l,...q)
          }
        }
      }
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(leaves,3))
      g.setAttribute('uv',new T.BufferAttribute(new Float32Array(leaves.length/3*2),2))
      g.computeVertexNormals()
      add(g,null,0x708d39,(x,y,z,n)=>.49+.32*n.y+.62*random())
    }
    function envelope(){
      // Floorboards run into the room. Map a distinct narrow cut per board.
      const widths=30,step=8/widths
      const floorLight=(x,y,z)=>{
        const island=shop?bell((Math.abs(x)-2.15)*1.8,z*.74):
          bell((x-2.27)*1.6,z*.54)+bell((x+2.56),z*.49)
        const window=(!shop?1.63:.51)*bell(x*.47,.87*(z+2.82))
        const shaft=.84*bell(.8*x,.8*(z-2.88))
        return (.28+random()*.05+window+shaft+.17*pool(x,z))*
          (1-.76*island)*Math.min(1,1.08*(4-Math.abs(x))+.18)
      }
      const flooring=shop?brown:cedar
      box(0,-.021,0,8,.04,7,null,black)
      for(let i=0;i<widths;i++){
        const x=-4+(i+.5)*step,start=522+random()*390
        const rect=[flooring[0],10,start,497,start+71]
        const tone=shop?0xeedccb:0xb5bdda
        const plank=new T.PlaneGeometry(7,step-.005,11,1)
        plank.rotateX(-half).rotateY(half).translate(x,0,0)
        add(plank,rect,tone,floorLight)
      }
      // A blackened timber ceiling and the supporting beams.
      for(let j=0;j<10;j++){
        const g=new T.PlaneGeometry(8,.706)
        add(g.rotateX(half).translate(0,2.994,-3.15+.7*j),brown,0xf5c7a6,.67)
      }
      for(let j=0;j<6;j++){
        box(0,2.905,-3.295+j*1.315,7.99,.18,.16,brown,0xd3c0ac)
      }
      for(const s of side){
        box(1.58*s,2.931,0,7,.124,.088,brown,0xc0ad96,half)
        // The side room openings are partially screened by real posts.
        box(3.964*s,1.5,0,.066,3,7,brown,cream)
        const screen=shop?lattice:paper
        for(let i=0;i<4;i++){
          const z=(i-1.5)*1.73
          const bay=shop||s===-1?screen:i===2?lattice:clay
          panel(3.921*s,1.635,z,1.71,2.22,-s*half,bay,
            bay===clay?0xd4dddf:cream,bay===clay?.55:shop?.54:.88)
          if(bay===clay)box(3.892*s,1.45,z,.05,.077,1.73,brown)
        }
        for(const z of [-3.4,-1.73,0,1.73,3.4])box(s*3.86,1.46,z,.18,2.91,.132,brown)
        for(const h of [.11,.48,2.74])box(3.86*s,h,0,6.99,.136,.168,brown,cream,half)
      }
      // Only a few millimetres of recess are needed for parallax on the
      // rear frame. The garden is an illustration, not a navigable garden.
      box(0,1.5,-3.481,8,3,.038,brown)
      if(!shop){
        panel(0,1.59,-3.455,7.86,2.65,0,garden,0xffffff,1.14)
        box(0,.162,-3.325,7.86,.3,.265,brown)
        box(0,.313,-3.25,7.86,.043,.402,cedar)
        for(const s of side)box(s*2.554,1.55,-3.384,.105,2.76,.126,brown)
      }else{
        panel(0,1.49,-3.455,7.88,2.77,0,shelves,0xffffff,1.34)
        for(const s of side)box(s*1.264,1.49,-3.389,.088,2.77,.121,brown)
        for(const h of [.126,.78,1.44,2.07,2.85])box(0,h,-3.37,7.86,.046,.2,brown)
      }
      for(const [x,z] of lamps)lamp(x,z,2.19,shop?.239:x>0?.219:.31)
    }
    function facade(){
      const wood=shop?brown:cedar
      const burnt=shop?0xd9c4a4:0x958782
      const front=(x,y,z,n)=>Math.max(.38,.93+n.y*.28+n.z*.09-.5*Math.abs(n.x))
      // Recessed glazing and a deep timber lattice. The middle of each
      // window is open so visitors in the lane can see the counter inside.
      for(const s of side){
        const x=s*2.6
        box(x,.49,3.444,2.8,.98,.109,brown,0xffffff,0,front)
        box(x,2.701,3.446,2.8,.595,.107,brown,cream,0,front)
        panel(x,2.46,3.442,2.56,.401,PI,lattice,cream,.7)
        panel(x,2.46,3.513,2.56,.401,0,lattice,cream,.94)
        const panelWidth=.521
        for(let i=0;i<5;i++){
          const X=x+(i-2)*panelWidth
          panel(X,.53,3.502,panelWidth-.025,.728,0,brown,cream,(i%3)*.14+.68)
        }
        for(const h of [.12,.93,2.26,2.65]){
          box(x,h,3.516,2.77,.087,.197,wood,burnt,0,front)
        }
        for(const upper of [1.29,3.91])box(upper*s,1.49,3.497,.18,2.98,.241,brown,0xffffff,0,front)
        for(let i=0;i<19;i++){
          if(i>4&&i<14)continue
          box(x+(i-9)*.136,1.59,3.48,.038,1.32,.068,brown,cream,0,front)
        }
        // Perimeter screens flank the clear opening.
        for(const j of side){
          const X=x+j*.942
          panel(X,1.601,3.423,.636,1.28,0,shop?lattice:paper,cream,.84)
          panel(X,1.601,3.42,.636,1.28,PI,shop?lattice:paper,cream,.63)
        }
        box(x,.996,3.46,2.58,.055,.345,wood,cream,0,front)
        // A display on the sill.
        for(let k=0;k<2;k++){
          const radius=k===0?.104:.129
          vessel(x+(.19-.34*k)*s,1.024,3.421,.21+.116*k,radius,k+1,k?0xa9d0ce:0xf8ecd2,13)
        }
        box(1.462*s,2.694,3.694,.118,.123,.497,brown,cream,0,front)
        box(1.407*s,2.23,3.663,.054,.59,.22,brown,cream,0,front)
        const lx=1.407*s,lz=3.79
        box(lx,2.267,lz,.222,.483,.191,null,0xffd49b,0,1)
        glow(lx,2.267,lz+.12,1,1.3)
        for(const edge of side){
          box(lx,2.264+.247*edge,lz,.257,.047,.236,brown,cream,0,front)
          box(lx+edge*.105,2.265,lz+.093,.019,.459,.018,brown,cream,0,front)
        }
        for(const h of [-.135,0,.135])box(lx,2.266+h,lz+.098,.206,.014,.015,brown,cream,0,front)
      }
      box(0,2.752,3.456,2.42,.5,.136,brown,cream,0,front)
      box(0,2.886,3.656,7.996,.153,.669,brown,cream,0,front)
      box(0,2.919,3.954,7.994,.055,.072,wood,burnt,0,front)
      // The entrance clear volume is 2.40 × 2.50 m.
      for(let i=0;i<6;i++){
        const X=(i-2.5)*.454
        const cloth=new T.PlaneGeometry(.448,.281,6)
        const positions=cloth.attributes.position
        for(let j=0;j<positions.count;j++){
          positions.setZ(j,.032*Math.sin(positions.getX(j)*24))
        }
        cloth.computeVertexNormals()
        add(cloth.translate(X,2.656,3.762),shop?indigo:clay,shop?0xffffff:0xbc867a,front)
      }
    }
    function teaService(x,y,z,turn=false){
      const size=.41
      const orient=turn?0:half
      const q=delta=>turn?[x+delta,z]:[x,z+delta]
      shadow(x,y,z,turn?.65:.41,turn?.42:.63)
      box(x,y+.008,z,size,.015,.242,brown,cream,orient)
      for(const s of side){
        const [u,v]=q(s*(size/2-.012))
        box(u,y+.016,v,.017,.024,.249,brown,cream,orient)
      }
      const [a,b]=q(-.085),[c,d]=q(.091)
      const h=y+.015
      vessel(a,h,b,.081,.072,0,0xacc5b3,16)
      add(new T.CircleGeometry(.058,16).rotateX(-half).translate(a,h+.061,b),null,0x74862c,1.22)
      lathe(c,h,d,[[.02,0],[.055,.006],[.068,.022],[.057,.015],[0,.008]],10,null,0xe9ded2,direct)
      box(c,h+.033,d,.057,.044,.058,null,0xb45658,.21)
      box(c,h+.056,d,.015,.002,.024,null,0xe9b58e,.21)
    }
    function kettle(x,y,z){
      vessel(x,y,z,.265,.162,1,0x453132,18)
      const knob=[[0,.006],[.082,.005],[.076,.021],[.025,.028],[.022,.052],[0,.054]]
      lathe(x,y+.262,z,knob,14,brown,cream)
      const spout=new T.CylinderGeometry(.021,.055,.156,9,1,true)
      add(spout.rotateX(.8).translate(x,y+.151,z+.171),null,0x462e23)
      const handle=new T.TorusGeometry(.142,.013,6,14,PI)
      add(handle.rotateY(half).translate(x,y+.149,z),null,brass)
    }
    function teaHouse(){
      // A hinoki counter with a deep apron and a brass foot rail.
      const crest=.976
      const top=0xeccfb6
      box(2.404,.445,0,4.145,.89,.798,brown,cream,half)
      for(let i=0;i<20;i++)box(2,.448,(i-9.5)*.198,.053,.82,.176,brown,0xd7b7a5)
      box(1.973,.139,0,4.12,.044,.039,cedar,cream,half)
      box(2.294,.915,0,4.364,.122,1.056,cedar,top,half)
      box(1.767,.875,0,4.368,.038,.019,brown,cream,half)
      box(1.85,.218,0,4.144,.023,.022,null,brass,half)
      for(let i=-1;i<=1;i++){
        const z=i*1.264
        box(1.93,.222,z,.22,.025,.022,null,brass)
        teaService(2.056,crest,z+.07)
        // Four pegged feet, a dark crossbar and a hand turned seat.
        const x=1.42
        shadow(x,0,z,.991,.985)
        for(const a of side){
          for(const b of side){
            const u=x+a*.123,v=z+b*.123
            box(u,.32,v,.047,.639,.047,brown,cream)
            shadow(u,0,v,.143,.162)
          }
          box(x,.227,z+a*.123,.247,.037,.039,brown)
          box(x+a*.123,.239,z,.038,.037,.247,brown)
        }
        lathe(x,0,z,[[0,.604],[.201,.61],[.206,.651],[.193,.663],[0,.662]],20,cedar,cream)
        const cushion=new T.SphereGeometry(1,16,6)
        fabric(cushion)
        add(cushion.scale(.179,.043,.179).translate(x,.698,z),indigo,cream)
      }
      kettle(2.267,crest,-.56)
      vessel(2.446,crest,1.839,.29,.098,2,0xa6c3be,16)
      branch(2.446,crest+.268,1.839,.57)
      // The service cabinet is on the other side of a second aisle.
      box(3.627,.489,0,4.75,.966,.541,brown,cream,half)
      panel(3.344,.563,0,4.61,.798,-half,[2,22,395,1516,495],cream,1.12)
      box(3.598,.99,0,4.83,.077,.686,cedar,cream,half)
      for(const h of [1.579,2.067])box(3.724,h,.45,3.98,.049,.424,brown,cream,half)
      const jar=(z,y,r,h,clr)=>{
        lathe(3.717,y,z,[[r,0],[r,h],[0,h]],9,null,clr)
        lathe(3.717,y,z,[[r+.004,h*.92],[r+.004,h+.016],[0,h+.016]],9,null,brass)
        shadow(3.717,y,z,.312,.362)
      }
      for(let j=0;j<6;j++){
        jar(.13+.281*j,1.604,.109,.281,j%2?0x55452c:0x626e53)
        jar(-1.125+.275*j,2.093,.10,.197,j%3?0x591e15:0x775745)
      }
      for(const z of [-1.17,-.794,-.512])vessel(3.682,1.607,z,.126,.112,0,0xffdcb9,9)
      vessel(3.563,1.033,-1.882,.354,.10,2,0xffdfae)
      // A raised, quiet seating bay by the shoji.
      box(-2.575,.133,0,5.55,.265,2.621,brown,cream,half)
      for(let i=0;i<4;i++){
        const z=(i-1.5)*1.363
        box(-2.575,.274,z,2.528,.04,1.318,washi,0xccdbb1,0,
          (x,y,z,n)=>.42+.4*pool(x,z)+.29*n.y)
        box(-2.575,.282,z+.662,2.556,.025,.044,brown)
      }
      for(const z of [-1.189,1.134]){
        const x=-2.482
        shadow(x,.294,z,2.789,1.81)
        for(const a of side){
          for(const b of side)box(x+.544*a,.464,z+.308*b,.067,.328,.068,brown)
          const seat=new T.SphereGeometry(1,12,6)
          fabric(seat)
          seat.scale(.331,.064,.291).translate(x,.359,z+a*.744)
          add(seat,indigo,0xe6d6c5)
          shadow(x,.294,z+a*.744,.944,.88)
        }
        box(x,.632,z,1.346,.077,.854,brown,0xffedce)
        box(x,.677,z,.34,.012,.88,indigo,cream)
        teaService(x,.683,z+.231,true)
        if(z<0)kettle(x,.669,z-.154)
      }
      vessel(-1.574,.294,.009,.456,.201,1,0x5d7481,19)
      branch(-1.574,.69,.009,1.048)
    }
    // Keep the seigaiha pattern on the cushion continuous over the crown.
    function fabric(geometry){
      const {uv,position:p}=geometry.attributes
      for(let i=0;i<p.count;i++)uv.setXY(i,.5+.49*p.getX(i),.5+.49*p.getZ(i))
    }
    function workshop(){
      const palette=[0xfce6bf,0x556988,0x425753,0x884a28,0xffefe0,0xbfc6bf,0x364466]
      function stand(x,z,w,d,h,shade=0xffffff){
        shadow(x,0,z,w*1.78,d*1.69)
        box(x,.077,z,w*.94,.153,d*.94,brown)
        box(x,h/2,z,w,h-.092,d,washi,shade,0,(x,y,z,n)=>.798*direct(x,y,z,n))
        box(x,h-.026,z,w+.043,.052,d+.043,brown,cream)
      }
      // An asymmetrical row of plinths in front of the built-in cases.
      const shows=[
        [1.98,1.827,.91,1,.745,.58,.228,1,1],
        [2.41,.844,1.052,.73,.697,.255,.206,0,4],
        [1.741,.121,.762,.791,.97,.425,.232,2,5],
        [2.352,-.994,1.179,1.115,.997,.725,.248,1,3],
        [1.932,-2.14,.875,.861,.735,.242,.24,0,0],
        [-2.347,-1.974,1.535,.96,.93,.555,.267,2,2]
      ]
      for(const [x,z,w,d,h,v,b,i,c] of shows){
        stand(x,z,w,d,h,c===1?0x927c71:0xe9ede9)
        vessel(x,h,z,v,b,i,palette[c],24,i===2||i===0)
        if(c===2||c===1)branch(x,h+v-.04,z,.703)
        if(c===3||c===2)vessel(x-.431,h,z+.272,.184,.124,3,palette[4],18)
        if(c!==0){
          box(x-Math.sign(x)*(w*.5-.124),h+.012,z-.232,.098,.017,.135,null,cream)
        }
      }
      // Cabinet frames and discrete metal support brackets.
      for(const s of side){
        box(3.684*s,.434,0,5.61,.87,.496,brown,cream,half)
        panel(3.431*s,.439,0,5.581,.772,-s*half,[2,20,395,1516,492],cream,1.12)
        for(const h of [.88,1.459,2.016]){
          box(3.664*s,h,0,5.661,.065,.515,brown,cream,half)
          box(3.399*s,h-.011,0,5.679,.022,.023,null,brass,half)
          for(const z of [-2.455,-.735,.735,2.455]){
            box(3.698*s,h-.077,z,.361,.056,.036,null,black)
          }
        }
        for(let i=0;i<12;i++){
          const level=i%3,part=i%4
          const t=[.914,1.493,2.049][level]
          const z=(part-1.5)*1.235+random()*.193
          vessel(s*3.661,t,z,.167+random()*.22,.125+random()*.044,i%3,palette[(i+(s>0?1:3))%7],10)
        }
      }
      // A long sales table, dyed linen runner and a tightly spaced collection.
      const x=-2.18,z=.742
      const h=.875
      shadow(x,0,z,2.37,5.393)
      box(x,h-.05,z,3.346,.1,1.129,cedar,cream,half)
      for(const s of side){
        for(const b of side)box(x+s*.469,.397,z+b*1.474,.084,.79,.092,brown)
        box(x,.117,z+s*1.474,1.053,.066,.073,brown)
      }
      box(x,.116,z,.067,.069,2.981,brown)
      box(x,h+.002,z,1.129,.006,.518,indigo,cream)
      panel(x+.568,h-.331,z,.518,.669,half,indigo,cream,.92)
      for(let i=0;i<4;i++){
        vessel(x-.158,h,z-1.145+.728*i,.191+i*.048,.151,1,palette[i],16)
        vessel(x+.264,h,z-1.155+.728*i,.117,.163,0,palette[6-i],16,i===2)
      }
    }
    envelope()
    facade()
    if(shop)workshop()
    else teaHouse()
  }
  room(false)
  room(true)
}
