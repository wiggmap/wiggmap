// Fictional interiors. The source plates are an imagined rear wall, a case
// and a transparent figure. Furniture, sightlines and access are metric.
'use strict'
const sharp=require('sharp')
const {abs,sin,cos,exp,min,PI}=Math

module.exports=async function build({scene,spec,input,encode,geometry,svg,material,raster,noise}){
  const {x,s,width:w,height:h}=spec.store
  const cafe=spec.id==='lisbon',deli=spec.id==='new-york',noodles=spec.id==='bangkok'
  const half=w/2,deep=6.8,top=min(3.12,h-.03)
  scene.rooms=[{id:'shop',threshold:x,height:.04,
    bounds:[[x-1.35,spec.bounds.x[0],s-.78,s+.78],[x-4.25,x-1.24,s-.88,s+.88]],
    target:[x-3.25,s,-PI/2]}]
  if(noodles)scene.rooms[0].steam=[x-5.31,.92,s+.055]
  if(cafe)scene.rooms[0].steam=[x-4.86,1,s-.49]

  const t={}
  async function add(name,source){
    t[name]=await encode('shop-'+name,source)
  }
  await add('wall',sharp(input.shop))
  await add('display',sharp(input.shopGoods))
  const {width:caseW,height:caseH}=await sharp(input.shopGoods).metadata()
  await add('return',sharp(input.shopGoods).extract({left:38,top:0,width:Math.floor(caseW*.44),height:caseH}))
  await add('host',sharp(input.shopHost))
  const [u,v,U,V]=cafe?[84,220,343,29]:deli?[50,258,379,14]:[170,33,213,27]
  await add('wood',sharp(input.shop).extract({left:Math.round(u*2.28),top:Math.round(v*2.28),width:Math.round(U*2.28),height:Math.round(V*2.28)}).modulate({brightness:.72}))
  await add('frame',material(cafe?[20,48,69]:deli?[16,51,43]:[30,81,69]))
  await add('trim',material(cafe?[210,145,67]:[154,143,128]))
  await add('stone',material(cafe?[166,139,112]:deli?[134,131,117]:[149,132,113]))
  await add('worktop',raster(1536,256,(u,v)=>{
    const b=w*(u/1536-.5),f=(noise(u,v)-.5)*18
    const veins=abs(sin(v*.037+u*.021+.38*sin(v*.05)+.6*cos(u*.014)+f*.014))
    const grime=9*sin(v*1.74+cos(u*.067))+f
    const p=(cafe?167+f+18*veins-24*exp(-veins*16):136+grime+19*cos(u*.03))
    const g=.71+.3*exp(-b*b*.95)-.27*exp(-((abs(b)-1.5)**2)*2.1)-.29*exp(-((v-256)**2)*.0004)
    return [p*g*1.09,p*g,p*g*.89]
  }))
  await add('dark',material([36,27,22]))
  // Spun brass, warm glass and a fine diffuse reflection behind the diffuser.
  await add('bulb',svg(256,256,`<defs>
    <linearGradient id="metal"><stop stop-color="#332722"/><stop offset=".18" stop-color="#895538"/>
    <stop offset=".29" stop-color="#ffd494"/><stop offset=".42" stop-color="#c88a50"/>
    <stop offset=".85" stop-color="#512f1b"/><stop offset="1" stop-color="#8f6544"/></linearGradient>
    <radialGradient id="light"><stop stop-color="#fff"/><stop offset=".65" stop-color="#fffde1"/><stop offset="1" stop-color="#ffc16a"/></radialGradient>
    <radialGradient id="halo"><stop stop-color="#ffd99d" stop-opacity=".85"/><stop offset="1" stop-color="#ffae49" stop-opacity="0"/></radialGradient>
    </defs><circle cx="128" cy="128" r="119" fill="url(#halo)"/>
    <circle cx="128" cy="135" r="26" fill="url(#light)"/><rect x="114" y="71" width="28" height="23" rx="4" fill="url(#metal)"/>
    <path d="M75 125Q78 116 93 111Q106 108 112 90H144Q150 108 163 111Q178 116 181 125Z" fill="url(#metal)"/>
    <ellipse cx="128" cy="125" rx="53" ry="5" fill="#ffe8b9"/>`))
  t.plant=scene.textures.indexOf('plant.webp')
  if(t.plant<2)throw Error('Missing shop prop plant')
  if(!noodles){
    const mask=svg(184,130,'<path fill="white" fill-rule="evenodd" d="M55 24C55 10 126 10 130 23L130 31C161 17 158 57 123 67L120 75Q168 78 145 88Q113 111 75 102Q49 98 37 84L61 75ZM130 41Q153 24 141 47L124 58Z"/>')
    await add('cup',sharp(input.beans).extract({left:499,top:717,width:184,height:130})
      .composite([{input:await mask.png().toBuffer(),blend:'dest-in'}]))
  }
  await add('ceiling',material(cafe?[97,68,43]:deli?[128,93,76]:[140,110,66]))
  // Soft falloff from the shopfront, grouted tiles and contact under cabinets.
  await add('tile',raster(1024,1024,(u,v)=>{
    const a=deep*v/1024,b=w*(u/1024-.5),i=u>>6,j=v>>6
    const l=.47+.52*exp(-a*a*.2)+.18*exp(-((a-3.5)**2))
    const grain=(noise(u,v)-.5)*22+7*sin(.025*u+sin(.044*v))+(noise(i,j)-.5)*19
    const edge=min(u%64,v%64)
    const col=edge<2?70:((i+j)%2&&deli?82:cafe?189:noodles?146:211)+grain+(edge===2?18:0)
    const d=min(half-abs(b),abs(4.7-a),b>1.3||b< -1.3?.46:1)
    const f=l*(1-.5*exp(-4*d))*(a>4.7?.65:1)
    return [col*f*1.07,col*f*.96,col*f*.81]
  }))
  const cut=cafe?[232,19,128,113]:deli?[312,53,192,104]:[1,2,161,188]
  const [left,y,width,height]=cut.map(v=>Math.round(2.28*v))
  await add('side',sharp(input.shop).extract({left,top:y,width,height}))
  const title=cafe?'PASTELARIA':deli?'DELI  •  GROCERY':'NOODLES'
  const bg=cafe?'#173248':deli?'#144237':'#8c3121'
  await add('sign',svg(1536,180,`<rect width="100%" height="100%" fill="${bg}"/>
    <path d="M24 13H1512V167H24Z M96 90H280 M1256 90H1440" stroke="#dcaf6c" stroke-width="4" fill="none"/>
    <text x="768" y="126" font-family="DejaVu Serif" font-size="96" font-weight="bold" letter-spacing="12" text-anchor="middle" fill="#ffebba">${title}</text>`))
  await add('shade',svg(256,256,`<defs><radialGradient id="v">
    <stop stop-color="#1f0f08" stop-opacity=".85"/><stop offset="1" stop-color="#1f0f08" stop-opacity="0"/>
    </radialGradient></defs><rect width="256" height="256" fill="url(#v)"/>`))

  const {face,box,light}=geometry(scene,t)
  // a = distance from the entrance, b = offset to the right as you enter.
  const block=(m,a,b,Y,D,W,H,k)=>box(m,x-a,s+b,Y,D,W,H,k)
  const front=(m,a,b,Y,W,H,k,ty)=>face(m,[x-a,Y+H,s+b-W/2],[0,0,W],[0,-H,0],k,ty)
  const side=(m,a,b,Y,D,H,k)=>face(m,[x-a-D/2,Y+H,s+b],[D,0,0],[0,-H,0],k)
  const plane=(m,a,b,Y,D,W,k,ty)=>face(m,[x-a+D/2,Y,s+b-W/2],[0,0,W],[-D,0,0],k,ty)
  const shadow=(a,b,D,W,Y=.046)=>plane('shade',a,b,Y,D,W,1,4)
  plane('tile',deep/2,0,.04,deep,w)
  for(let i=0;i<16;i++)plane('ceiling',deep*(i+.5)/16,0,top,deep/16,w,.63)
  block('trim',0,0,0,.095,w,.04)
  front('wall',deep,0,.57,w,top-.57,1.04)
  front('dark',deep,0,0,w,.57)
  block('wood',6.55,0,.77,.53,w,.095)
  for(const a of [.12,2.38,4.44,6.65])block('dark',a,0,top-.145,.14,w,.144)
  for(const dir of [-1,1]){
    const b=dir*half
    side('wood',deep/2,b,0,deep,top,.69)
    for(let i=0;i<4;i++){
      const a=(i+.5)*deep/4
      side('side',a,b-dir*.012,.72,deep/4,top-.74,i===3?.67:.82)
      block('wood',a-.828,b-dir*.05,0,.106,.108,top)
    }
    block('trim',deep/2,b-dir*.066,.7,deep,.082,.065)
    block('wood',deep/2,b-dir*.065,top-.18,deep,.14,.18)
    // Window seats and a waist-height shelf to either side of the entrance.
    const wing=half-1.13
    block('frame',.075,b-dir*wing/2,0,.17,wing,.84)
    block('trim',.1,b-dir*wing/2,.84,.285,wing,.052)
    const sill=b-dir*(dir<0?.42:.65)
    shadow(.12,sill,.29,.46,.894)
    front('plant',.12,sill,.893,.42,.421,.5,3)
    for(const z of [1.1,half-.1])block('frame',.065,dir*z,0,.2,.17,h)
    block('trim',-.04,dir*1.1,.05,.023,.052,2.125)
    const z=dir*(half-.4)
    if(deli){
      // Aisles extend into the room, not onto the walkable centre strip.
      block('wood',2.45,z,.04,3.8,.66,2.24)
      shadow(2.46,z-dir*.236,4.23,1.56)
      for(let i=0;i<2;i++)
        side('wall',1.5+i*1.9,z-dir*.335,.22,1.9,1.98,.93)
      for(const Y of [.14,.58,.96,1.33,1.68,2.18])
        block('trim',2.45,z-dir*.36,Y,3.8,.12,.038)
    }else{
      block('wood',2.31,z,.04,3.58,.65,.43,.81)
      block('frame',2.31,z,.47,3.6,.68,.095)
      block('frame',2.31,z+dir*.27,.566,3.6,.143,.4)
      for(const a of [1.38,3.38]){
        const seat=dir*1.81
        shadow(a,seat,1.67,1.42)
        block('dark',a,seat,.047,.45,.45,.06)
        block('trim',a,seat,.107,.081,.081,.62)
        block('wood',a,seat,.727,.87,.82,.057)
        block(cafe?'stone':'wood',a,seat,.784,.91,.86,.036,.83)
        if(cafe){
          const offset=(a>2?1:-1)*dir*.12
          shadow(a+offset,seat,.28,.266,.822)
          front('cup',a+offset,seat,.787,.21,.157,.5,3)
        }
      }
    }
  }
  block('frame',.06,0,2.165,.2,w,h-2.165)
  front('sign',-.047,0,2.18,w-.19,min(.65,h-2.21))
  block('trim',.055,0,2.123,.29,w,.045)
  // Service bar. Clear the host's hands between two refrigerated cabinets.
  block('wood',5.04,0,.04,.62,w-.03,.79)
  block('stone',5,0,.83,.77,w,.06,.81)
  plane('worktop',5,0,.892,.77,w)
  block('trim',4.601,0,.806,.035,w,.03)
  block('trim',4.71,0,.16,.052,w,.034)
  if(!cafe)front('frame',4.724,0,.21,w,.54,.73)
  for(let i=-3;i<=3;i++){
    if(cafe)front('side',4.719,i*.78,.235,.692,.485,.79)
    else block('wood',4.707,i*.78,.204,.043,.044,.55)
  }
  const hostHeight=noodles?1.01:cafe?1.012:1.04
  front('host',5.44,0,noodles?.863:cafe?.876:.808,hostHeight*(noodles?.785:cafe?.638:.745),hostHeight,.5,3)
  if(!deli){
    block(noodles?'dark':'trim',5.405,0,.808,.56,.84,.067,.78)
    shadow(5.1,.01,.42,1.26,.898)
  }
  if(cafe||deli){
    shadow(4.86,-.49,.294,.288,.895)
    front('cup',4.86,-.49,.86,.218,.16,.5,3)
  }
  for(const dir of [-1,1]){
    const z=dir*1.58,W=dir===1?1.3:1.61,H=noodles?.944:deli?.876:cafe&&dir===1?.93:1.062
    const base=.893
    const a=dir===1?4.619:4.73
    block('dark',a+.31,z,base,.612,W,H,.95)
    front('display',a,z,base,W,H,dir===1?.92:1.06)
    block('trim',a+.307,z,H+base,.655,W+.025,.031)
    for(const f of [-1,1]){
      block('trim',a+.005,z+f*W/2,base,.034,.022,H)
      side('return',a+.307,z+f*(W/2+.004),base,.62,H,.56)
    }
  }
  // Individually suspended lights. Different depth planes are visible on
  // approach and when turning back to the street.
  for(const [a,b,Y] of [[1.63,-1.69,2.08],[1.63,1.69,2.08],[4.29,0,2.27],[4.29,-1.67,2.21],[4.29,1.67,2.21]]){
    block('dark',a,b,Y,.018,.018,top-Y)
    light(x-a,s+b,Y-.045,.79)
  }
}
