// Material and architecture recipes, authored at human scale. All imagery is
// illustrative. Source coordinates in art() are on the 836 × 470 storyboard.
'use strict'
const sharp=require('sharp')
const {PI,cos,sin,abs,min,max,floor}=Math
const TAU=2*PI
const clip=x=>max(0,min(1,x))
const mix=(a,b,t)=>a+(b-a)*t
const noise=(x,y)=>{
  let n=Math.imul(x,75803)^Math.imul(y,291037)
  n=Math.imul(n^(n>>>16),0x45d9f3b)
  n=Math.imul(n^(n>>>16),0x45d9f3b)
  return ((n^(n>>>16))>>>0)/4294967296
}

function raster(width,height,pixel){
  const data=Buffer.alloc(width*height*3)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const color=pixel(x,y)
    for(let k=0;k<3;k++)data[(width*y+x)*3+k]=Math.round(255*clip(color[k]/255))
  }
  return sharp(data,{raw:{width,height,channels:3}})
}
function svg(width,height,s){
  return sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'">'+s+'</svg>'))
}
function art(source,x,y,w,h,brightness=1){
  return sharp(source).extract({left:x*2,top:y*2,width:w*2,height:h*2}).modulate({brightness})
}

// The skyline uses only the banks and water of the ferry plate. Remap its
// two shores into the field of view, leaving the channel clear for the
// independently positioned boat. Keep the existing Rio bay isolated.
async function backdrop(input,pier){
  async function sampler(img){
    const {data,info}=await img.removeAlpha().raw().toBuffer({resolveWithObject:true})
    const {width:w,height:h}=info
    return (u,v,k)=>{
      const sx=(w-2)*clip(u),sy=(h-2)*clip(v)
      const l=floor(sx),t=floor(sy),i=3*(l+t*w)+k,fx=sx-l,fy=sy-t
      const j=i+3*w
      return mix(mix(data[i],data[i+3],fx),mix(data[j],data[j+3],fx),fy)
    }
  }
  const front=await sampler(pier?art(input.sky,192,0,640,355):sharp(input.sky)
    .extract({left:145,top:0,width:1795,height:772}))
  const rear=pier?await sampler(art(input.city,283,3,308,148)):front
  const zenith=pier?[81,116,146]:[6,14,39]
  const bottom=pier?[74,67,48]:[7,13,16]
  const W=3072,H=W/2,offset=pier?0:44,arc=pier?103:180
  const vfov=arc*(pier?355/640:772/1795)
  function smooth(a,b,t){
    const f=clip((t-a)/(b-a))
    return f*f*(3-2*f)
  }
  return raster(W,H,(x,y)=>{
    const a=360*(x+.5)/W-180+offset,angle=a>180?a-360:a
    const u=.5+angle/arc
    const weight=smooth(pier?.098:.051,0,min(u,1-u))
    const v=(pier?.58:.775)+(180*(y+.5)/H-90)/vfov
    const rx=angle>0?angle-180:angle+180
    const back=.5-rx/(360-arc+36)
    const top=clip((v+.7)/.81),low=smooth(pier?1.31:1.088,.96,v)
    const below=max(0,v-.99)
    const sy=v-(pier?1.6:1.09)*below
    const sx=u+below*.041*(noise(x,y)-.5)
    const roll=sin(rx*.08)*.002
    const fade=smooth(0,.35,v)*smooth(1.04,.46,v)
    const color=[]
    for(let c=0;c<3;c++){
      let p=weight<1?front(sx,sy,c):0
      if(pier&&weight<1){
        const waterline=.619-.039*sin(PI*u)+.0018*(noise(x,41)-.5)
        // Keep the skyline at full width. Only the occupied strip below
        // the flag is replaced, using the two unobstructed sections of bank.
        // Keep verticals straight on both quays. Keep the wake of the
        // original bow out of the distance and soften only the waterline.
        const sideA=front(.442*sx,sy,c),sideB=front(.605+.39*sx,sy,c)
        const bank=mix(sideA,sideB,smooth(.46,.473,sx))
        const flag=smooth(.447,.465,sx)*smooth(.539,.516,sx)
        const shore=mix(p,bank,smooth(.429-flag*.109,.455-flag*.104,sy))
        const ripple=.004*sin(213*sy+4*sx)+.003*noise(x,y)
        const waves=front(.742+.25*sx+ripple,.64+.222*clip((sy-waterline)/.25),c)
        p=mix(shore,waves,smooth(waterline-.002,waterline+.004,sy))
      }
      if(weight>0){
        let q
        if(pier){
          const building=rear(back,sy*1.72-.11,c)
          const wave=front(.69+back*.30,max(.66,sy),c)
          q=mix(building,wave,smooth(.595,.609,sy))
        }else q=rear(.024+.63*back,sy+roll*fade,c)
        p=mix(p,q,weight)
      }
      if(pier){
        // The river source ends at the roof of a boat.
        p=mix([247,221,192][c],p,smooth(.12,.24,v))
      }
      color.push(mix(bottom[c],mix(zenith[c],p,top),low)+(noise(x,y)-.5)*1.5)
    }
    return color
  })
}
// Periodic tile coordinates, matched to the shader's 6.56 × 8.35 m repeat.
// Individual tesserae and seams are sampled in metres, not stretched bitmaps.
function paving(pier){
  const nx=pier?14:94,ny=pier?24:122
  return raster(800,1024,(x,y)=>{
    const v=ny*y/1024,j=floor(v)
    const u=nx*x/800+(pier?.5*(j%2):.28*sin(j*TAU*15/ny))
    const i=floor(u),f=u-i,g=v-j
    const a=noise((i+nx)%nx,j),b=noise(x,y)
    const s=min(f,g,1-f,1-g)
    const edge=clip((pier?77:14)*s-.36*b)
    const marble=sin(9*f+5*g+a*3)+cos(7*g+2*f+19*a)
    const crest=sin(TAU*(u/nx*3+.24*sin(v*TAU*3/ny)))
    const tile=pier?107+32*a+4*marble:crest>0?122+51*a:34+35*a
    const tone=mix(pier?53:43,tile,edge)+21*(b-.5)+(g<.034||f<.032?15:0)
    return pier?[tone*1.04,tone,tone*.94]:[tone*.94,tone*.94,tone*1.02]
  })
}

function material(palette){
  return raster(384,96,(x,y)=>{
    const grain=(sin(y*4+sin(x/36)+.3*cos(x/14))+cos(y*.44)+noise(x,y)*1.5)*.045
    return palette.map(c=>c*(.82+grain+.25*sin(PI*y/96)+(y<4?.36:0)))
  })
}
function bulb(){
  return svg(144,144,`<defs>
    <radialGradient id="a"><stop stop-color="#fff5c3"/><stop offset=".23" stop-color="#ffbf52" stop-opacity=".73"/><stop offset=".49" stop-color="#ff821c" stop-opacity=".158"/><stop offset="1" stop-color="#ff7825" stop-opacity="0"/></radialGradient>
    <radialGradient id="b"><stop stop-color="#fff"/><stop offset=".68" stop-color="#fffbe0"/><stop offset="1" stop-color="#ffd275"/></radialGradient>
  </defs><rect x="65" y="46" width="14" height="14" rx="3" fill="#573e2f"/><circle cx="72" cy="73" r="71" fill="url(#a)"/><circle cx="72" cy="73" r="17" fill="url(#b)"/>`)
}

function geometry(scene,t){
  const round=n=>Math.round(n*1e5)/1e5
  const face=(m,o,u,v,k=1,type=0)=>{
    if(!Number.isInteger(t[m]))throw Error('Missing material '+m)
    scene.panels.push([...o,...u,...v,t[m],type,k].map(round))
  }
  function box(m,x,z,y,w,d,h,k=1){
    const l=x-w/2,r=x+w/2,s=z-d/2,n=z+d/2
    face(m,[l,y+h,s],[ w,0,0],[0,-h,0],k)
    face(m,[r,y+h,n],[-w,0,0],[0,-h,0],.83*k)
    face(m,[r,y+h,s],[0,0,d],[0,-h,0],.91*k)
    face(m,[l,y+h,n],[0,0,-d],[0,-h,0],.79*k)
    face(m,[l,y+h,n],[w,0,0],[0,0,-d],1.22*k)
    if(y>.05)face(m,[l,y,s],[w,0,0],[0,0,d],.61*k)
  }
  function light(x,z,y,size){
    face('bulb',[x-size/2,y+size/2,z],[size,0,0],[0,-size,0],.5,3)
  }
  function rail(x0,z0,x1,z1){
    const w=abs(x1-x0),d=abs(z1-z0),n=Math.ceil((w+d)/1.44)
    for(const [y,h,material] of [[0,.14,'rail'],[.46,.036,'metal'],[.92,.092,'rail'],[1.012,.025,'brass']]){
      box(material,(x0+x1)/2,(z0+z1)/2,y,w||.115,d||.115,h)
    }
    for(let i=0;i<n;i++){
      const x=mix(x0,x1,i/n),z=mix(z0,z1,i/n)
      box('metal',x,z,.14,.08,.08,.78)
    }
  }
  function wire(x0,z0,x1,z1,y,sag,count){
    const p=f=>[mix(x0,x1,f),y-sag*4*f*(1-f),mix(z0,z1,f)]
    const n=count*2
    for(let i=0;i<n;i++){
      const a=p(i/n),b=p((i+1)/n),v=b.map((x,j)=>x-a[j])
      const normal=Math.abs(v[0])>Math.abs(v[2])?[-v[1]/v[0],1,0]:[0,1,-v[1]/v[2]]
      face('metal',a,v,normal.map(x=>-.016*x),.44)
      face('metal',a,v,[v[2]*.019,0,-v[0]*.019],.53)
      if(i%2===1){
        const [x,h,z]=a
        box('metal',x,z,h-.138,.033,.033,.14,.51)
        light(x,z,h-.215,.69)
      }
    }
  }
  return {face,box,light,rail,wire}
}

// A suspended belvedere. Its coordinates deliberately describe a stage,
// never a claim about a real rooftop or its availability to visitors.
function terrace(scene,g){
  const {face,box,rail,wire,light}=g
  rail(-2.84,-2.83,-2.84,3.8)
  rail(-2.84,8.44,-2.84,18.86)
  rail(2.84,18.86,2.84,-2.83)
  rail(-2.84,18.86,2.84,18.86)
  rail(2.84,-2.83,-2.84,-2.83)
  for(const side of [-1,1]){
    for(const z of [-2,3.8,9.6,15.4]){
      const x=side*2.56
      box('rail',x,z,0,.142,.142,3.96)
      box('brass',x,z,3.81,.171,.171,.054)
      box('metal',x,z,0,.205,.205,.32)
      scene.pools.push([x,z,.41])
      if(z<15)wire(x,z,x,z+5.8,3.79,.72,5)
    }
    for(const z of side>0?[1.6,8.1]:[11.8,15.1]){
      const x=side*2.32
      for(const depth of [-.9,.9]){
        box('metal',x,z+depth,.02,.56,.11,.41)
        box('metal',x+side*.28,z+depth,.04,.063,.071,.89)
      }
      for(let i=-1;i<=1;i++)box('wood',x+i*.172,z,.433,.15,2.27,.063)
      for(let i=0;i<2;i++)box('wood',x+side*.272,z,.623+i*.172,.093,2.27,.151)
      scene.pools.push([x,z,.56])
    }
    for(const z of side>0?[.1,5.3,11.9,16.9]:[-1.4,2.56,8.73,13.43,17.2]){
      const x=side*2.3,h=1.12+.31*sin(3*z)
      face('plant',[x-.547*h,h,z],[h,0,0],[0,-h,0],.547,3)
      scene.pools.push([x,z,.49])
    }
  }
  wire(-2.56,-2,2.56,3.8,3.74,.57,6)
  wire(2.56,3.8,-2.56,9.6,3.74,.57,6)
  for(const z of [-2,3.8,9.6])for(const x of [-2.32,2.32])scene.lights.push([x,z,1.04])
  // A timber kiosk projects beyond the rail. Counter and roof have real depth.
  face('juice',[-2.893,2.978,3.8],[0,0,2.32],[0,-2.974,0],.98,1)
  face('kiosk',[-2.893,2.978,6.12],[0,0,2.32],[0,-2.974,0],.88,1)
  box('wood',-2.683,6.12,.02,.47,.12,3,.72)
  box('rail',-2.729,6.12,.012,.247,4.64,.628)
  box('wood',-2.651,6.12,.632,.46,4.64,.072)
  box('brass',-2.417,6.12,.643,.034,4.66,.018)
  for(const z of [4.06,5.84,8.094]){
    const x=-2.625,h=.45
    face('plant',[x-.547*h,h+.711,z],[h,0,0],[0,-h,0],.547,3)
  }
  for(const z of [3.77,8.46]){
    box('wood',-2.85,z,0,.87,.13,3.31,.8)
    box('brass',-2.406,z,.1,.036,.142,2.96)
  }
  box('rail',-2.45,6.12,2.97,1.54,5.12,.19)
  box('brass',-1.663,6.12,2.983,.04,5.16,.045)
  for(const z of [4.57,6.14,7.71]){
    box('metal',-1.992,z,2.63,.042,.042,.34)
    light(-1.992,z,2.52,.98)
    scene.lights.push([-1.94,z,.96])
  }
}

// Between the main hall and the kitchens, the confined aisle opens into a
// sunlit landing. Lower benches, tensile awnings and a gap in the eaves frame
// both banks of the river, away from the vendor sight lines.
function pierTerrace(scene,g){
  const {face,box,light,wire}=g
  for(const side of [-1,1]){
    const x=side*2.424
    for(const z of side>0?[18.4,22.17,42.84]:[20.55,24.14,40.18,43.32]){
      for(const q of [-1,1]){
        box('rail',x,z+q*.846,.009,.468,.108,.445,.69)
        box('rail',x+side*.192,z+q*.846,.435,.099,.108,.528,.77)
      }
      for(let j=0;j<4;j++)box('rail',x+side*(j-1.5)*.123,z,.43,.105,2.38,.06,1.08)
      for(let j=0;j<2;j++)box('rail',x+side*.194,z,.639+j*.165,.081,2.38,.139,1.08)
      scene.pools.push([x,z,.76])
    }
    for(const z of [16.4,25.89,40.15]){
      box('metal',x,z,.003,.121,.121,3.396)
      box('rail',x,z,.003,.207,.207,.534)
      for(const h of [.458,3.292])box('brass',x,z,h,.228,.228,.056)
    }
  }
  // Individually tensioned cloth bands between transverse supports. Each
  // edge meets its support and the whole river stays visible underneath.
  for(const z of [16.4,25.89])box('rail',0,z,3.145,4.981,.129,.135)
  const h=f=>3.188-.457*4*f*(1-f)
  for(const [x,w] of [[-2.409,1.453],[-.743,1.221],[.796,1.593]]){
    for(let i=0;i<8;i++){
      const f=i/8,v=h(f)
      face('sail',[x,v,16.4+9.49*f],[w,0,0],[0,h(f+.125)-v,9.49/8],.91+.14*f)
    }
    for(const z of [16.4,25.89])face('stripe',[x,3.187,z],[w,0,0],[0,-.224,0],.99)
  }
  wire(-2.39,40.15,2.39,40.15,3.046,.438,5)
  for(const z of [26,30,34,38]){
    box('metal',0,z,3.13,5.25,.134,.167)
    for(const side of [-1,1]){
      const x=2.575*side
      box('metal',x,z,.032,.144,.123,3.132)
      box('rail',x,z,.065,.222,.237,.245)
      face('canvas',[side*3.09,2.985,z],[0,0,4],[-side*3.09,1.254,0],.93)
      face('stripe',[side*2.115,3.226,z],[0,0,4],[0,-.328,0],.84)
      face('rail',[x,3.15,z],[-side*2.575,1.062,0],[0,0,.142],.89)
      box('rail',side*1.074,z,2.888,.036,.086,.311)
      light(side*1.074,z,2.762,.912)
      scene.lights.push([side*1.074,z,.773])
      scene.pools.push([x,z,.56])
    }
  }
  box('rail',0,34,4.219,.211,16.16,.124,.92)
  // End the pitched roof on a visible rafter.
  for(const side of [-1,1])face('rail',[side*3.08,2.99,42],[-side*3.08,1.25,0],[0,0,.115])
}

function pier(scene,g,stalls){
  const {face,box,light,rail,wire}=g
  for(const side of [-1,1]){
    // Never draw the railing through a counter or a person.
    for(const [a,b] of side<0?[[5,6.12],[14,30],[38,48.9]]:[[1,2],[13,26],[34,36],[40,48.9]])rail(side*2.92,a,side*2.92,b)
    for(const z of side<0?[.46,5.37,12.82,16.35,22.38,29,39.12,45.21]:[1.52,7.86,14.57,19.93,24.24,34.77,41.28,44.82]){
      const x=side*2.46,h=1.05+.24*cos(z*2.11)
      face('plant',[x-.547*h,h,z],[h,0,0],[0,-h,0],.547,3)
      scene.pools.push([x,z,.44])
    }
    for(const z of [-2.88,1,5,9,13,17]){
      const x=side*2.396
      // The portal crosses two joist bays. Leave the post out at its centre.
      if(side>0||z!==9){
        box('metal',x,z,.005,.111,.111,3.07)
        box('rail',x,z,.005,.198,.198,.34)
        box('brass',x,z,2.57,.14,.14,.055)
        scene.pools.push([x,z,.35])
      }
      if(z<14){
        box('rail',x,z+2,2.913,.13,4,.196)
        box('metal',x-side*.43,z+2,3.245,.1,4,.115)
        face('canvas',[side*3.66,2.665,z],[0,0,4.01],[-side*2.58,1.04,0],.84)
        face('stripe',[side*1.08,3.705,z],[0,0,4],[0,-.213,0],.93)
      }
      if(side<0&&z<14){
        box('metal',0,z,2.827,4.88,.123,.123)
        box('metal',0,z,2.526,.038,.038,.325)
        box('rail',0,z,2.49,.32,.32,.081)
        light(0,z,2.388,.78)
        scene.lights.push([0,z,.51])
      }
    }
  }
  wire(-2.396,13,2.396,17,3.046,.438,5)
  // Horizontal water under the pier for parallax at walking distance.
  // The actual deck is the ground shader, so omit every water cell under it.
  // Alternating texture axes keep the lattice continuous at the borders.
  for(let i=-5;i<5;i++){
    const u=i<0?-3+10*i:3+10*i,dx=(i<0?i:i+1)%2?-10:10
    for(let j=-4;j<4;j++){
      const dz=j%2?13:-13
      face('water',[u+(dx<0?10:0),-.714,49+13*j+(dz<0?13:0)],[dx,0,0],[0,0,dz],.89)
    }
  }
  for(let j=0;j<4;j++){
    const dz=j%2?13:-13
    face('water',[-3,-.714,49+13*j+(dz<0?13:0)],[6,0,0],[0,0,dz],.89)
  }
  for(const x of [-2.966,2.966]){
    for(let j=0;j<13;j++){
      face('rail',[x,.007,-3+4*j],[0,0,4],[0,-.55,0],.77)
      if(x>0||j!==3)box('rail',x,-2.889+4*j,-.973,.142,.137,1.002,.93)
    }
  }
  face('rail',[-3,.007,48.976],[6,0,0],[0,-.5,0],.78)
  pierTerrace(scene,g)
  rail(-2.92,48.9,2.92,48.9)
  for(const z of [-1.6,2.4,6.4,10.4]){
    wire(-2.39,z,2.39,z+1.6,3.015,.235,5)
  }
  // Trade at the edge, with drying cloth under the canopy and slatted
  // produce crates standing proud of the recessed kitchen windows.
  for(const [side,z] of [[-1,1.66],[1,5.25],[1,10.92],[-1,32.88],[1,38.91]]){
    const x=side*1.94
    box('rail',x,z,.02,.52,.86,.27,.68)
    box('weave',x,z,.31,.492,.814,.166,.83)
    for(const dy of [.074,.189,.302])box('rail',x-side*.258,z,dy,.021,.851,.053,1.18)
    face(z>6?'eggs':'greens',[x-.39,.786,z],[.78,0,0],[0,-.394,0],.5,3)
    scene.pools.push([x,z,.46])
  }
  for(const [side,a,b,material] of stalls){
    const width=b-a,z=a+width/2
    const vendor=!['tiles','shutters'].includes(material)
    if(vendor){
      // A recessed serving hatch. Keep the vendor on a second plane,
      // dispatch shelf at waist height and crates on the near lip.
      face(material,[side*2.916,2.426,side>0?b:a],[0,0,-side*width],[0,-2.163,0],.93,1)
      for(const end of [a,b])box('rail',side*2.64,end,.01,.59,.071,2.725,.77)
      box('rail',side*2.5,z,.002,.457,width-.16,.681)
      box('counter',side*2.476,z,.69,.694,width-.045,.084)
      box('brass',side*2.128,z,.717,.02,width-.12,.022)
      face('shutters',[side*2.25,2.865,side>0?b:a],[0,0,-side*width],[0,-.441,0],.73)
      box('metal',side*2.554,z,2.35,.76,width,.082)
      box('metal',side*2.886,z,.065,.044,width,.727,.62)
      for(let i=0;i<5;i++){
        const s=a+.4+i*.80
        face('weave',[side*2.257,.61,side>0?s+.354:s-.354],[0,0,-side*.708],[0,-.504,0],.62)
        box('rail',side*2.21,s,2.26,.158,.061,.266)
      }
      for(let i=0;i<3;i++){
        const s=a+.66+i*1.28
        box('metal',side*2.22,s,2.196,.026,.026,.166)
        light(side*2.22,s,2.125,.573)
        scene.lights.push([side*2.3,s,.88])
      }
      const props=material==='scale'?['greens',null,'eggs','greens']:
        material==='soup'?['greens',null,'bowls','spoons']:['bowls','spoons',null,'greens']
      for(const [i,name] of props.entries()){
        if(!name)continue
        const s=z+(i-1.5)*.79
        const w=name==='spoons'?.26:name==='bowls'?.43:.74
        const h=name==='spoons'?.39:name==='bowls'?.31:name==='greens'?.42:.617
        face(name,[side*2.41-w/2,h+.77,s],[w,0,0],[0,-h,0],.5,3)
      }
    }else{
      const k=material==='tiles'?4:6
      for(let j=0;j<k;j++){
        const za=a+(b-a)*j/k,zb=a+(b-a)*(j+1)/k
        face(material,[side*2.718,3.04,side>0?zb:za],[0,0,-side*(zb-za)],[0,-3.04,0],1,1)
      }
      box('rail',side*2.74,z,0,.131,width,.265)
      box('rail',side*2.72,z,2.485,.182,width,.215)
      const x=side*2.638
      for(const s of [a+.239,b-.239]){
        box('brass',x,s,.903,.078,.115,.182)
        box('metal',x-side*.038,s,.942,.019,.083,.101)
      }
    }
    for(const end of [a,b])box('rail',side*2.754,end,0,.49,.103,2.966)
    box('metal',side*2.62,z,2.73,.63,width,.125)
    face('stripe',[side*2.053,2.865,side>0?b:a],[0,0,-side*width],[0,-.239,0],.84)
  }
  for(const side of [-1,1]){
    const x=side*2.48
    for(const z of [46.12,48.55]){
      box('rail',x,z,.005,.173,.179,1.27)
      box('metal',x,z,1.18,.21,.21,.166)
      box('brass',x,z,1.13,.185,.185,.046)
      scene.pools.push([x,z,.285])
    }
    for(let i=0;i<5;i++){
      const s=43.1+i*.747
      box('rail',x,s,.021,.282,.088,.32)
    }
  }
  face('market',[3.31,4.08,-2.99],[-6.62,0,0],[0,-4.08,0],1.04,1)
  box('rail',0,-2.86,2.987,6,.22,.21)
}

// Fixed shelf props. Alpha contours are traced in the same storyboard units
// as art(). The dispatch shelves are geometry in front of the vendor.
async function goods(input,add){
  async function cut(name,key,x,y,w,h,shape){
    const mask=svg(w*2,h*2,'<g transform="scale(2) translate('+(-x)+','+(-y)+')"><path d="'+shape+'" fill="#fff"/></g>')
    const image=art(input[key],x,y,w,h,.89)
    await add(name,image.composite([{input:await mask.png().toBuffer(),blend:'dest-in'}]))
  }
  await cut('greens','scale',97,258,420,211,
    'M106 376L119 356L155 342L178 320L214 307L224 311L228 298L248 310L254 282L278 296L299 265L301 277L313 261L326 284L341 289L330 307L359 300L362 311Q550 319 497 377L450 428L435 470H162Z')
  await cut('eggs','scale',0,193,192,185,
    'M0 204H113L131 241H155L164 250L188 256L176 278L186 301L177 320L172 376H0Z')
  await cut('bowls','soup',356,160,79,61,
    'M358 216L357 183H362L362 163L395 163L399 177L428 177L433 184L426 218Z')
  await cut('spoons','soup',731,120,70,111,
    'M755 229L750 178L736 151L741 149L752 167L744 136L749 132L748 118L762 118L772 164L781 162L783 175L792 177L787 229Z')
}

module.exports=async function build({scene,input,encode,spec}){
  if(scene.edition==='avenue')return require('./cinema-avenue.cjs')({scene,input,encode,spec,geometry,material,bulb,raster,svg,noise})
  const isPier=scene.edition==='pier'
  if(!isPier&&scene.edition!=='terrace')throw Error('Unknown set recipe')
  const t={}
  async function add(name,source){t[name]=await encode(name,source)}
  await add('sky',await backdrop(input,isPier))
  await add('pavement',paving(isPier))
  await add('rail',material(isPier?[111,68,42]:[48,34,32]))
  await add('metal',material(isPier?[67,67,63]:[28,30,39]))
  await add('brass',material([209,138,63]))

  if(isPier){
    await goods(input,add)
    await add('plant',sharp(input.plant).resize(512).modulate({brightness:.85,saturation:.9}))
    await add('counter',art(input.soup,375,367,43,78,.75))
    await add('weave',art(input.scale,88,77,49,94))
    await add('scale',art(input.scale,0,0,622,452))
    await add('soup',art(input.soup,305,0,482,301))
    await add('cook',art(input.cook,106,43,403,369))
    await add('dining',art(input.cook,500,118,335,311,1.07))
    await add('sail',material([224,187,115]))
    // Lower right-hand strip of the river plate, clear of the vessel, rail
    // and wake. An elevated sampling ratio counters the foreshortening.
    await add('water',art(input.sky,603,222,231,141,.929).resize(568,560,{fit:'fill'}))
    await add('market',art(input.scale,339,0,494,304,.78))
    await add('shutters',art(input.cook,754,82,82,168,.91))
    await add('tiles',art(input.cook,604,104,75,139,.81))
    await add('canvas',art(input.soup,364,0,257,49,1.32))
    await add('stripe',svg(720,42,Array.from({length:24},(_,i)=>
      '<rect x="'+(30*i)+'" y="-10" width="30" height="51" rx="8" fill="'+(i%2?'#e7c792':'#275753')+'"/>').join('')))
    await add('bulb',bulb())
    pier(scene,geometry(scene,t),spec.stalls)
  }else{
    await add('wood',art(input.wood,208,292,109,26,.76))
    await add('plant',sharp(input.plant).resize(512).modulate({brightness:.57,saturation:.78}))
    await add('juice',art(input.juice,0,62,317,398,.66).linear([1.37,.91,.69],[0,0,3]))
    await add('kiosk',art(input.kiosk,22,83,292,374,1.06))
    await add('bulb',bulb())
    terrace(scene,geometry(scene,t))
  }
}

module.exports.helpers={geometry,svg,material,bulb,art,raster,noise}
