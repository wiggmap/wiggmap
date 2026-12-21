// One construction system for a sloping tram route or a multilane avenue.
// Neither the panorama nor any facade is a survey of a physical address.
'use strict'
const sharp=require('sharp')
const assert=require('node:assert/strict')
const {PI,abs,sin,cos,min,max,floor}=Math
const TAU=2*PI
const clip=x=>max(0,min(1,x))
const fract=x=>x-floor(x)
const mix=(a,b,t)=>a+(b-a)*t

// Sky at infinity. Rectilinear near each end of the walk, sampled as an
// equirectangular image. Roll off the top of the original into a common dome.
async function skyline(ctx){
  const {input,spec,raster,noise}=ctx
  const {horizon,heading,span,top,base}=spec.layout.skyline
  const {data,info}=await sharp(input.sky).removeAlpha().raw().toBuffer({resolveWithObject:true})
  const {width:w,height:h}=info
  const f=.5/Math.tan(span*PI/360)
  const W=3072,H=W/2
  return raster(W,H,(i,j)=>{
    const a=TAU*((i+.5)/W-.5)-heading
    const alt=PI*(.5-(j+.5)/H)
    const z=max(.001,abs(cos(a)))
    const u=.5+sin(a)*f/z
    const v=horizon-Math.tan(alt)*w*f/(h*z)
    const q=clip((alt+.04)/1.21)
    const weight=clip(min(u,1-u)*7)*clip(v*5)*clip((1-v)*9)
    const sx=(w-2)*clip(u),sy=(h-2)*clip(v)
    const l=floor(sx),t=floor(sy),i0=3*(l+t*w),fx=sx-l,fy=sy-t
    const color=[]
    for(let k=0;k<3;k++){
      const n=i0+k,m=n+3*w
      const p=mix(mix(data[n],data[n+3],fx),mix(data[m],data[m+3],fx),fy)
      const gradient=mix(base[k],top[k],q)*clip(1+alt*1.4)
      color.push(mix(gradient,p,weight)+(noise(i,j)-.5)*1.1)
    }
    return color
  })
}

// The paving sampler has a physical period supplied by each recipe. Paint
// the track grooves and the kerb in the same frame as the moving vehicles.
function ground(ctx){
  const {raster,spec,noise}=ctx
  const {surface,edges,rails}=spec.layout.street
  const [period,depth]=spec.repeat
  const [left,right]=edges
  const mosaic=surface==='mosaic'
  const W=1920,H=1024
  return raster(W,H,(px,py)=>{
    let x=((px+.5)/W-.5)*period
    if(x<spec.floor[0])x+=period
    const s=(py+.5)/H*depth
    const aggregate=noise(px,py)-.5
    const haze=noise(px>>3,py>>3)-.5
    const wear=sin(PI*x*2.7+sin(8*s*TAU/depth))+cos(7*x)*cos(3*s*TAU/depth)
    const d=min(x-left,right-x)
    if(d<-.17){
      const cuts=mosaic?127:8
      const u=(x-left)*(mosaic?13.5:.94)+(mosaic?.034:.001)*sin(18*s*TAU/depth)
      const v=s*cuts/depth-(mosaic?.018:.001)*cos(18*x)
      const a=noise(floor(u),floor(v))
      const fill=clip((min(fract(u),1-fract(u),fract(v),1-fract(v))-(mosaic?.028:.002)-abs(aggregate)*(mosaic?.064:.006))*(mosaic?13:86))
      const band=sin(x*4.2+.67*cos(s*TAU*4/depth))
      const key=mosaic&&(band>.66||abs(x+1.94)<.108)
      const stone=(key?32:mosaic?169:117)+(a-.4)*(mosaic?52:26)
      const c=mix(51,stone,fill)+wear*4+33*aggregate+6*haze
      return mosaic?[c*1.035,c,c*.91]:[c,c,c*1.03]
    }
    if(d<.02){
      const c=(d<-.02?171:68)+26*aggregate+(fract(s*12/depth)<.022?-73:0)
      return [c,c*.954,c*.89]
    }
    if(mosaic){
      for(const rail of rails){
        const r=abs(abs(x-rail)-.491)
        if(r<.068){
          const c=(r<.022?188:r<.048?34:99)+51*aggregate
          return [c,c*.969,c*.933]
        }
      }
      const row=s*52/depth
      const brick=x*4.7+floor(row)*.5
      const seam=min(fract(row),fract(brick))
      const tone=61+72*noise(floor(row),floor(brick))
      const c=mix(44,tone,clip((seam-.028)*16))+23*aggregate+4*wear
      return [c*1.06,c,c*.93]
    }
    const paint=abs((x-left)/(right-left)-.5)<.013
    const dash=paint&&fract(s*2/depth)<.57
    const c=65+47*aggregate+9*wear+9*haze
    if(dash&&noise(px>>1,py>>1)>.081)return [c*2.6,c*2.05,c*.71]
    return [c*.92,c*.96,c*1.08]
  })
}

async function textures(ctx){
  const {input,encode,spec,material,svg,bulb}=ctx
  const {palette,atlas,transit}=spec.layout
  const out={}
  async function add(name,img){out[name]=await encode(name,img)}
  await add('sky',await skyline(ctx))
  await add('pavement',ground(ctx))
  const {width,height}=await sharp(input.elevation).metadata()
  const x=v=>Math.round(v*width/atlas.width),y=v=>Math.round(v*height/atlas.height)
  for(let i=0;i<atlas.fronts.length-1;i++){
    const left=x(atlas.fronts[i]),w=x(atlas.fronts[i+1])-left
    const cut=y(atlas.seam)
    const img=()=>sharp(input.elevation)
    await add('shop-'+i,img().extract({left,top:cut,width:w,height:height-cut}).sharpen({sigma:.64}))
    await add('flat-'+i,img().extract({left,top:0,width:w,height:cut}))
  }
  for(const name of ['metal','accent','base','trim'])await add(name,material(palette[name]))
  const [dark,light]=palette.awning
  await add('cloth',svg(672,128,Array.from({length:24},(_,i)=>
    '<rect x="'+(28*i)+'" width="28" height="128" fill="'+(i%2?dark:light)+'"/>').join('')))
  await add('shutter',svg(768,672,Array.from({length:42},(_,i)=>
    '<rect x="0" y="'+(16*i)+'" width="768" height="16" fill="'+dark+'"/><rect x="0" y="'+(16*i)+'" width="768" height="3" fill="#141921"/><rect x="0" y="'+(16*i+3)+'" width="768" height="2" fill="#aba187"/>').join('')))
  const tray=Array.from({length:86},(_,i)=>
    '<rect x="'+(3+12*i)+'" width="2.8" height="155" fill="#211e22"/>').join('')
  await add('iron',svg(1024,156,'<rect width="1024" height="7" fill="#171c1f"/><rect y="136" width="1024" height="4" fill="#241f1d"/>'+tray))
  if(transit.kind==='subway'){
    // Neutral typographic sign, no operator logo or invented station.
    await add('sign',svg(720,184,'<rect width="720" height="184" fill="#161519"/><rect width="720" y="12" height="3" fill="white"/><text x="54" y="132" font-family="DejaVu Sans" font-size="108" font-weight="bold" fill="#fcf5dd">Subway</text><path d="M624 52V120M592 87L624 120 656 87" stroke="white" fill="none" stroke-width="14"/>'))
    await add('globe',svg(192,192,'<defs><radialGradient id="l"><stop stop-color="#ecfff4"/><stop offset="1" stop-color="#adb5ac"/></radialGradient></defs><circle cx="96" cy="96" r="95" fill="url(#l)"/><path d="M1 96A95 95 0 0 1 191 96Z" fill="#009364"/><ellipse cx="70" cy="38" rx="38" ry="17" opacity=".34" fill="#ddffeb"/>'))
    await add('stripes',material([193,189,169]))
  }else{
    await add('sign',svg(144,248,'<rect width="144" height="248" rx="12" fill="#ffc14a"/><rect x="11" y="11" width="122" height="226" rx="5" fill="#1a3842"/><path stroke="#fff9cd" stroke-width="8" fill="none" d="M36 197L59 159M109 197L85 159M47 64H97Q108 64 108 76V147H36V76Q36 64 47 64ZM36 110H108M65 64L85 37H54"/><circle cx="72" cy="129" r="9" fill="#fff9cd"/>'))
  }
  await furnish(add,ctx)
  await add('plant',sharp(input.plant).resize(512).modulate({brightness:.91,saturation:.9}))
  await add('bulb',bulb())
  const tree=sharp(input.tree).resize(960).modulate(transit.kind==='tram'?
    {hue:35,saturation:.56,brightness:.85}:{hue:4,saturation:.8,brightness:.82})
  await add('tree',tree)
  if(transit.kind==='tram'){
    await add('roof',sharp(input.sky).extract({left:684,top:590,width:672,height:180}))
    const tile=await sharp(input.elevation).extract({left:38,top:25,width:48,height:48}).png().toBuffer()
    await add('mural',sharp({create:{width:1200,height:104,channels:3,background:'#eedabe'}})
      .composite([{input:tile,tile:true}]))
  }else{
    await add('signal',svg(96,288,'<rect width="96" height="288" fill="#e39a2e"/><rect x="7" y="6" rx="8" width="82" height="274" fill="#25252b"/><circle cx="48" cy="50" r="29" fill="#ff503c"/><circle cx="48" cy="142" r="29" fill="#534731"/><circle cx="48" cy="232" r="29" fill="#184439"/>'))
  }
  return out
}

// Assemble independent blocks. The distance ordering, openings, hardware,
// awning projection, landings and posts remain fixed in street coordinates.
function block(g,scene,bank){
  const {face,box}=g
  const side=Math.sign(bank.x),balcony=scene.motion[0].kind==='tram'
  const {start,step,fronts,storeys,shade,canopies,screens}=bank
  const floorH=balcony?2.91:3.23,shopH=balcony?3.53:3.91
  const x=bank.x
  assert(fronts.length===storeys.length&&fronts.length>0&&step>3)
  function plane(m,u,s,y,w,h,light,type=0){
    face(m,[u,y+h,s+side*w/2],[0,0,-side*w],[0,-h,0],light,type)
  }
  for(const [j,id] of fronts.entries()){
    const s=start+step*(j+.5),end=s+step/2,n=storeys[j]-1
    assert(n>=1&&n<=12)
    const light=shade.includes(j)?.78:1
    const front=x+side*(j%3)*.125
    const lip=front-.26*side
    const z0=s-step/2
    const roof=n*floorH+shopH
    plane('shop-'+id,front,s,-.034,step,shopH+.034,light,1)
    if(screens.includes(j)){
      plane('shutter',front-side*.04,s,.066,step*.82,shopH*.763,.78*light,1)
      for(let i=0;i<=4;i++)plane('metal',front-side*.062,s+(i-2)*step*.211,.005,.041,shopH*.761,.83)
      box('metal',front-side*.07,s,.05,.083,step*.846,.129)
    }
    for(let i=0;i<n;i++){
      const high=shopH+i*floorH
      plane('flat-'+id,front,s,high,step,floorH,light*(1-.055*i),1)
      const reach=i===0?.37:.18
      plane('trim',front-side*reach,s,high-.083,step,.167,.88*light)
      face('base',[front,high-.083,z0],[0,0,step],[-side*reach,0,0],.65)
      if(i===0||i===2&&j%2){
        plane('iron',lip-side*.15,s,high+.022,step*.94,.99,.96)
        face('metal',[front,high+.017,z0],[0,0,step],[-side*.428,0,0],.45)
      }
    }
    // Deep returns also conceal the shell at the side of each intersection.
    for(const z of [z0,end]){
      const offset=z===end?.007:0
      for(let h=(j===0||j===fronts.length-1)?0:n-1;h<n+1;h++){
        const y=h===0?shopH:shopH+h*floorH
        face('flat-'+id,[front,y,z+offset],[side*6.05,0,0],[0,-(h===0?shopH:floorH),0],.55,1)
      }
      face('base',[front-side*.21,shopH+.065,z],[side*.54,0,0],[0,-shopH-.09,0],.7)
      plane('trim',front-side*.19,z,.014,.112,shopH,.93)
    }
    plane('base',lip,s,roof-.13,step,.25,.71)
    face('metal',[front,roof-.14,z0],[0,0,step],[-side*.26,0,0],.67)
    plane('base',front-side*.16,s,.01,step,.103,light)
    face('trim',[front,.11,z0],[0,0,step],[-side*.236,0,0],.85)
    if(canopies.includes(j)){
      const depth=1.46,at=front-side*depth
      const y=shopH-.319,w=step*.906
      face('cloth',[front,y,s-w/2],[0,0,w],[-side*depth,-.501,0],.96)
      plane('cloth',at,s,y-.753,w,.255,.81)
      box('metal',at,s,y-.56,.031,w,.06)
      for(const q of [-1,1]){
        const v=s+q*(w/2-.078)
        box('metal',front-side*.72,v,y-.57,depth,.052,.04)
        box('metal',front-side*.87,v,y-.699,.035,.035,.154)
        g.light(front-side*.87,v,y-.721,.5)
      }
    }
    if(!screens.includes(j)){
      scene.lights.push([front-side*.5,s-.831,.83],[front-side*.5,s+.78,.72])
    }
    scene.pools.push([front,z0,.87])
  }
}

function bistro(g,scene,x,z){
  const {face,box}=g
  // Curved café furniture. Seats and tops have the correct perspective
  // while openwork iron legs and bentwood backs use traced silhouette planes.
  const table=(m,c,h,r)=>face(m,[x-r,h,c-r],[r*2,0,0],[0,0,r*2])
  table('foot',z,.005,.26)
  box('metal',x,z,.02,.055,.055,.71)
  table('foot',z,.706,.383)
  table('bistro',z,.728,.399)
  face('cup',[x-.086,.934,z+.079],[.209,0,0],[0,-.209,0],.5,3)
  for(const d of [-1,1]){
    const c=z+d*.634
    for(const dir of [-1,1]){
      face('legs',[x+dir*.148,.452,c-.214],[0,0,.428],[0,-.452,0])
      face('legs',[x-.214,.452,c+dir*.148],[.428,0,0],[0,-.452,0])
    }
    face('back',[x-.209,.884,c+d*.178],[.418,0,0],[0,-.503,0])
    table('foot',c,.434,.208)
    table('seat',c,.452,.201)
    scene.pools.push([x,c,.227])
  }
  scene.pools.push([x,z,.288])
}

async function furnish(add,ctx){
  const {svg,input}=ctx
  await add('legs',svg(192,192,'<path stroke="#302220" fill="none" stroke-width="10" d="M37 0L14 192M155 0L178 192M31 89H161M37 0Q96 100 155 0"/>'))
  await add('back',svg(192,228,'<g fill="none" stroke="#432e22" stroke-width="13"><path d="M31 228C31 79 -32 11 96 11S161 90 161 228"/><ellipse cx="96" cy="93" rx="43" ry="64"/></g><path fill="none" stroke="#a8845c" stroke-width="3" d="M29 228C29 79 -34 9 96 9S159 90 159 228"/>'))
  await add('foot',svg(148,148,'<circle cx="74" cy="74" r="73" fill="#281e20"/>'))
  await add('seat',svg(148,148,'<circle cx="74" cy="74" r="70" fill="#a97e4a" stroke="#493121" stroke-width="8"/>'+Array.from({length:14},(_,i)=>'<path d="M'+(45-10*sin(PI*i/13))+' '+(23+i*7.9)+'h'+(58+20*sin(PI*i/13))+'" stroke="#473422" stroke-width="2"/>').join('')))
  const mask=svg(384,384,'<circle cx="192" cy="192" r="188" fill="white"/>')
  await add('bistro',sharp(input.beans).extract({left:393,top:581,width:233,height:52})
    .resize(384,384,{fit:'fill'}).modulate({brightness:1.04}).composite([
      {input:await mask.png().toBuffer(),blend:'dest-in'}]))
  const cup=svg(184,130,'<path fill="white" fill-rule="evenodd" d="M28 34Q31 3 97 6Q136 10 136 28Q164 19 161 42Q160 55 134 56L125 76Q190 82 169 105Q133 125 71 117Q-8 108 17 89L56 76Q36 61 28 34ZM136 44Q155 45 151 35L141 36Z"/>')
  await add('cup',sharp(input.beans).extract({left:499,top:717,width:184,height:130})
    .resize(184,130).composite([{input:await cup.png().toBuffer(),blend:'dest-in'}]))
}

function belvedere(g,scene,layout){
  const {face,box}=g
  const {s,left,right}=layout.landing
  const [rail]=layout.street.rails
  const w=right-left,x=(right+left)*.5
  const ledge=(x,z,a,b,n)=>{
    box('trim',x,z,.818,a,b,.124,1.05)
    box('mural',x,z,.076,a,b,.732)
    box('trim',x,z,.003,a,b,.101,.84)
    for(let i=0;i<=n;i++){
      const u=x+(a>.6?a:0)*(i/n-.5),t=z+(b>.6?b:0)*(i/n-.5)
      box('trim',u,t,.01,.367,.353,.981)
      box('trim',u,t,.984,.413,.414,.106,.85)
    }
  }
  ledge(x,s,w,.271,4)
  ledge(left,s-4.304,.276,8.608,3)
  ledge(left+1.62,s-8.608,3.241,.295,1)
  // A low edge along the tram line keeps the view of the Tagus clear.
  for(let j=0;j<4;j++){
    const t=s+3.1+j*6.2
    face('mural',[right,1.15,t-3.1],[0,0,6.2],[0,-1.16,0],.83)
    box('trim',right,t,1.112,.32,6.2,.117)
    if(j>=2){
      face('flat-'+j%3,[right,5.04,t-3.1],[0,0,6.2],[0,-5.06,0],.78)
      box('trim',right-.989,t,5.01,2.4,6.2,.164)
      if(j===2)face('flat-1',[right-2.2,5.04,t-3.1],[2.2,0,0],[0,-5.06,0],.88)
    }
  }
  // End the view with tiled roofs below the parapet. The track recedes
  // under the opening. The road surface cannot silhouette against the sky.
  for(let i=0;i<5;i++){
    const roofS=s+.154+i*4.408,h=.389+i*.15
    face('roof',[left,h,roofS],[7.94,0,0],[0,.76,2.21],.95)
    face('roof',[left,h+.76,roofS+2.21],[7.94,0,0],[0,-.76,2.21],.72)
  }
  face('flat-2',[1.86,8.35,55.231],[6.46,0,0],[0,-3.18,0],.93)
  face('metal',[1.848,5.189,55.219],[6.55,0,0],[0,-.343,0],.7)
  face('base',[1.841,4.873,55.221],[6.54,0,0],[0,0,2.06],.34)
  face('metal',[1.84,4.91,57.16],[6.55,0,0],[0,-4.944,0],.27)
  // Pole support over the open end. Wires remain attached as the camera moves.
  for(const z of [-12,-1,12,23,35,48]){
    const anchor=z>=35?1.86:-3.3
    if(z>=35){
      box('metal',anchor,z,.032,.106,.106,5.314)
      box('base',anchor,z,1.178,.181,.181,.399)
    }
    box('metal',(anchor+8.87)/2,z,5.219,8.87-anchor,.035,.041)
    box('metal',rail,z,4.846,.027,.027,.39)
  }
  box('metal',rail,17,4.833,.029,79,.029)
}

function crossing(g,scene,z,side){
  const {face,box}=g
  const x=side<0?2.961:10.33,s=z+side*2.612
  box('metal',x,s,.038,.145,.145,5.447)
  box('metal',x,s,.022,.271,.27,.54)
  box('metal',x-side*1.694,s,5.361,3.455,.091,.146)
  box('signal',x-side*3.23,s,4.188,.433,.398,1.234)
  box('metal',x-side*3.23,s,4.148,.483,.437,.087)
  for(const j of [0,1,2]){
    box('metal',x-side*3.23,s,4.496+.36*j,.332,.644,.036)
  }
  scene.pools.push([x,s,.36])
}

function avenue(g,scene,layout){
  const {face,box,light}=g
  const {street,transit:{kind,x,s}}=layout
  for(const bank of layout.banks)block(g,scene,bank)
  const [a,b]=street.edges
  for(const z of street.crossings){
    for(const side of [-1,1])crossing(g,scene,z,side)
    for(let i=0;i<9;i++){
      face('stripes',[mix(a,b,(i+.16)/9),.006,z-1.812],[(b-a)*.69/9,0,0],[0,0,3.624],.87)
    }
    for(const sign of [-1,1]){
      const w=a+.11
      face('stripes',[w,.012,z+sign*2.52],[b-w,0,0],[0,0,.148],.79)
    }
    // Short side returns into an adjoining block.
    for(const [side,u] of [[-1,-8.7],[1,18.028]]){
      face('metal',[u,.008,z-2.85],[-side*7.85,0,0],[0,0,5.7],1.6)
      face('flat-1',[u,8.62,z+side*4.08],[0,0,-side*8.16],[0,-9,0],.48)
      for(let i=0;i<4;i++)face('flat-1',[u,3.5*(i+1),z+side*2.57],[0,0,-side*5.14],[0,-3.5,0],.53,1)
    }
  }
  for(const [x,z,h] of layout.plants){
    face('plant',[x-.547*h,h,z],[h,0,0],[0,-h,0],.547,3)
    scene.pools.push([x,z,.213+h*.184])
  }
  for(const [x,z] of layout.tables)bistro(g,scene,x,z)
  for(const [x,z] of layout.lamps){
    const high=kind==='tram'?3.69:4.29
    box('metal',x,z,.003,.27,.27,.257)
    box('accent',x,z,.253,.189,.189,.42)
    box('metal',x,z,.663,.095,.095,high-.662)
    box('metal',x,z,high,.407,.4,.069)
    box('metal',x,z,high+.46,.49,.497,.103)
    for(const d of [-1,1])box('metal',x+d*.163,z,high+.055,.02,.023,.41)
    light(x,z,high+.274,1.347)
    scene.lights.push([x,z,.991]);scene.pools.push([x,z,.397])
  }
  // Planters outside the clear pedestrian envelope. Root contact points
  // are stable; only their textured profile turns towards the lens.
  for(const [x,z,height] of layout.trees||[]){
    const w=height*.81
    face('tree',[x-.454*w,height,z],[w,0,0],[0,-height,0],.454,3)
    box('base',x,z,.002,.765,.78,.111,.49)
    for(const dir of [-1,1]){
      box('trim',x+dir*.394,z,.056,.118,.872,.16,.66)
      box('trim',x,z+dir*.398,.056,.765,.124,.16,.73)
    }
    scene.pools.push([x,z,.733],[x-.29,z-.814,.78])
  }
  if(layout.landing)belvedere(g,scene,layout)
  if(kind==='tram'){
    box('metal',x,s,.021,.078,.073,3.08)
    box('metal',x,s,.003,.139,.129,.312)
    face('sign',[x-.253,3.086,s-.061],[.506,0,0],[0,-.842,0])
    face('sign',[x+.253,3.086,s+.061],[-.506,0,0],[0,-.842,0])
    scene.pools.push([x,s,.395])
  }else{
    // A subway stairwell behind a waist-high rail. Its footprint stays
    // outside the navigable sidewalk and clear of both traffic lanes.
    // Sidewalk edges disappear towards the photographic vanishing point.
    for(const [side,u] of [[-1,-3.2],[1,12.5]]){
      for(const depth of [61,67])for(let i=0;i<7;i++)
        face('flat-'+(i%3),[u,3.5*(i+1),depth+side*3],[0,0,-side*6],[0,-3.5,0],.74,1)
      for(const v of [3.01,10.26]){
        for(const z of side>0?[53,63]:[46,58]){
          const hx=v+.032
          face('metal',[hx,4,z],[.12,0,0],[0,-4,0])
          light(v,z,4.01,1.41)
          scene.lights.push([v,z,.76])
        }
      }
    }
    const amp=.66
    box('metal',x,s,.009,1.351,4.4,.109,.34)
    for(const sign of [-1,1]){
      const u=x+sign*amp
      box('accent',u,s,.038,.101,4.51,.263)
      box('accent',u,s,1.032,.098,4.51,.126)
      face('iron',[u,1.04,s-2.19],[0,0,4.38],[0,-.914,0],1.3)
      for(const j of [-2.15,0,2.15]){
        box('accent',u,s+j,.277,.121,.133,j===-2.15?2.05:.963)
      }
      face('globe',[u-.185,2.631,s-2.15],[.37,0,0],[0,-.37,0],.5,3)
    }
    box('accent',x,s-2.15,1.774,1.33,.12,.435)
    face('sign',[x-.608,2.149,s-2.215],[1.216,0,0],[0,-.318,0])
    face('sign',[x+.608,2.149,s-2.085],[-1.216,0,0],[0,-.318,0])
    for(let i=0;i<8;i++){
      box('trim',x,s-1.97+i*.255,.109,1.2,.154,.013,.73-.073*i)
    }
    scene.pools.push([x,s,1.096])
  }
}

module.exports=async function build(ctx){
  const {scene,spec,geometry}=ctx
  const t=await textures(ctx)
  avenue(geometry(scene,t),scene,spec.layout)
}
