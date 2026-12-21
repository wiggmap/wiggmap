// The tearoom is a fictional stage, not a reconstruction of a Kyoto address.
// Build only. Original plates and the offline crossing remain untouched.
// Axes are those of cinema-space: +x east, +y up, +s north, metres.
'use strict'
const path=require('node:path')
const sharp=require('sharp')
const root=path.join(__dirname,'../media/kyoto')
const room={
  id:'tea',via:'door',street:'curtain',threshold:-3.25,height:.07,
  bounds:[[-4.4,-2,7.05,8.95],[-8.8,-4.3,7.3,8.6]]
}
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v))
const glow=(a,b)=>Math.exp(-a*a-b*b)
// Unproject the aisle between the mats and stools in the entrance study.
// The lip of the platform gives a pair of correspondences at both ends.
// Narrow bevels and contact light are evaluated on each board in metres.
async function floorMap(image,counter){
  const raw=await image('detail/door').removeAlpha().raw().toBuffer()
  const width=counter?264:488,height=counter?864:1040
  const out=Buffer.alloc(width*height*3)
  let seed=95421
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const u=(i+.5)/width,v=(j+.5)/height
    const t=v/(1.62-.62*v)
    const px=counter?546+243*v:333-59*t+u*(146+36*t)
    const py=counter?333+119*v-u*(9+49*v):386+107*t
    const x=Math.floor(2*px),y=Math.floor(2*py),dy=2*py-y,dx=2*px-x
    const seam=(u*(counter?4:13))%1
    const tint=(counter?.71:.8)+.065*Math.cos(Math.floor(u*13)*87)
    const glint=(counter?.39:.18)*(glow((v-.14)/.045,(u-.32)/.4)+glow((v-.75)/.035,(u-.42)/.51))
    let ao=clamp(Math.min(u,1-u)*7)*.38+.62
    if(!counter)ao*=1-.63*glow((u-.823)/.21,0)-.26*glow(u/.16,0)
    const joint=1-.63*glow(seam*28,0)+.16*glow((1-seam)*36,0)
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const grain=(seed/4294967296-.5)*8+3*Math.sin(u*704)
    for(let k=0;k<3;k++){
      const a=3*(y*1586+x)+k,b=a+3*1586
      const sample=(raw[a]*(1-dx)+raw[a+3]*dx)*(1-dy)+(raw[b]*(1-dx)+raw[b+3]*dx)*dy
      out[(j*width+i)*3+k]=clamp((sample*tint+glint*[213,150,86][k]+grain)*ao*joint,0,255)
    }
  }
  return sharp(out,{raw:{width,height,channels:3}})
}

// Bake the ambient occlusion for the entire dais at once. There are no
// overlapping alpha cards to fight for depth under the table legs.
async function tatami(image){
  const width=1152,height=348
  const weave=await image('detail/tea-south').extract({left:960,top:816,width:173,height:116})
    .removeAlpha().raw().toBuffer()
  const out=Buffer.alloc(width*height*3)
  let seed=625
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const x=-9.43+5.48*i/width,s=5.19+1.67*j/height
    const a=3*(Math.abs(172-((j+53)%344))+173*Math.abs(115-((i+122)%230)))
    const light=glow((x+8.29)/1,(s-6.57)/.61)+glow((x+4.18)/.5,(s-6.82)/.45)
    let k=.97-.19*glow(0,(s-5.22)/.17)
    for(const [u,v,w,d] of [[-5.45,6.12,.52,.33],[-6.74,6.1,.54,.35],[-8.23,5.97,.46,.37],
      [-4.41,5.69,.42,.3],[-6.1,6.1,.75,.49]]){
      k*=1-.93*glow((x-u)/w,(s-v)/d)
    }
    for(const u of [-6.46,-5.75])for(const v of [5.89,6.4])k*=1-.91*glow((x-u)/.093,(s-v)/.09)
    const t=((x+9.43)/1.096)%1,edge=Math.min(t,1-t)
    k*=.19+.81*clamp((edge-.012)*400)
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    k*=.958+.07*(i%2)+.038*Math.sin(j*2.7)+(seed/4294967296-.5)*.084
    for(let b=0;b<3;b++)
      out[(j*width+i)*3+b]=clamp((weave[a+b]+light*[53,36,22][b])*k,0,255)
  }
  return sharp(out,{raw:{width,height,channels:3}})
}

function contact(){
  const width=96,height=96,data=Buffer.alloc(width*height*4)
  for(let i=0;i<width*height;i++){
    const d=glow(((i%width)-47.5)/28,(Math.floor(i/width)-47.5)/28)
    data.set([21,8,2,Math.round(229*d)],i*4)
  }
  return sharp(data,{raw:{width,height,channels:4}})
}

module.exports=async function teaRoom({textures,panels}){
  const key=name=>textures.findIndex(t=>t.name===name)
  const timber=key('timber'),edge=key('ceiling'),leaf=key('branch'),pot=key('pot')
  const front=textures[key('curtain')]
  if(!front||[timber,edge,leaf,pot].includes(-1))throw Error('Missing tea house frontage')
  // Drill a real opening in the rectified frontage. The noren and posts
  // stay on both sides of the same plane. No replacement panorama on exit.
  for(let j=0;j<front.height;j++)for(let i=0;i<front.width;i++){
    const s=5+6*(i+.5)/front.width,y=3.3*(1-(j+.5)/front.height)
    if(s>6.75&&s<9.20&&y>room.height-.005&&y<2.12)
      front.data[(j*front.width+i)*4+3]=0
  }
  async function add(name,img){
    const {info,data}=await img.ensureAlpha().raw().toBuffer({resolveWithObject:true})
    return textures.push({name:'tea-'+name,data,width:info.width,height:info.height})-1
  }
  const image=file=>sharp(path.join(root,file+'.webp'))
  const rect=(left,top,width,height)=>({left,top,width,height})
  const wood=await add('oak',image('room-tea').extract(rect(4,518,501,499)))
  const dark=await add('walnut',image('room-shop').extract(rect(4,518,501,499)))
  const paper=await add('paper',image('room-tea').extract(rect(1035,517,490,493)))
  const wall=await add('plaster',image('room-tea').extract(rect(520,518,492,496)))
  const display=await add('shelves',image('room-shop').extract(rect(6,4,1524,499)))
  const garden=await add('garden',image('detail/tea-west').extract(rect(226,220,965,647)))
  const mats=await add('mat',await tatami(image))
  const moss=await add('moss',image('garden-moss').resize(360))
  const water=await add('pool',image('detail/tea-west').extract(rect(226,865,965,65)))
  const porcelain=await add('saucer',image('detail/tea').extract(rect(547,790,29,60)).resize(64,64)
    .ensureAlpha().composite([{input:Buffer.from('<svg width="64" height="64"><circle cx="32" cy="32" r="32" fill="white"/></svg>'),blend:'dest-in'}]))
  const boards=await add('floor',await floorMap(image,false))
  const lacquer=await add('counter',await floorMap(image,true))
  // Material coordinates below were authored on 793 × 496 proofs of the
  // 1586 × 992 paintings. Keep edge coverage for high-DPI and mip levels.
  async function card(name,source,[x,y,w,h],d){
    const shape=Buffer.from(`<svg width="${2*w}" height="${2*h}" viewBox="${x} ${y} ${w} ${h}"><path fill="white" fill-rule="evenodd" d="${d}"/></svg>`)
    return add(name,image(source==='room-tea'?source:'detail/'+source).extract(rect(2*x,2*y,2*w,2*h)).ensureAlpha()
      .composite([{input:shape,blend:'dest-in'}]))
  }
  const first=await card('guests','door-south',[458,166,165,280],
    'M479 378Q479 350 487 335Q474 333 481 319Q481 254 512 238L526 232 530 219Q511 222 512 206L524 197Q531 168 553 169Q577 168 585 194L581 204 577 207 581 219 574 219 567 235 556 233 547 243 562 280 581 260 585 255 611 259 607 269 610 272 599 280 582 287 574 307Q577 339 550 339L557 352Q633 381 618 417L599 438Q582 456 505 433Q442 415 469 383Z')
  const second=await card('friend','tea-south',[306,172,121,207],
    'M325 200Q315 181 343 175Q365 178 363 199Q377 213 357 215L361 222Q402 227 399 302L422 345Q431 376 362 375L364 324 335 315 319 291 317 266 308 262 309 250 324 248 334 230 333 225 329 222Z')
  const kettle=await card('kettle','door-south',[660,303,68,71],
    'M669 338L663 330 665 327 671 330C671 290 730 302 717 344Q731 371 693 370Q656 372 669 338Z M674 330L690 330 691 324 697 325 695 332 714 341C719 303 674 298 674 330Z')
  const vase=await card('vase','door-south',[357,296,40,89],
    'M369 304L384 304 382 314C399 332 393 373 386 382L368 382Q356 328 371 315Z')
  const jars=await card('canisters','door',[681,310,112,106],
    'M684 322L726 322 727 316 759 322 790 335 791 410 749 402 741 389 720 378 714 377 697 374 684 370Z')
  const rock=await card('boulder','room-tea',[146,165,184,78],
    'M146 240Q165 214 194 204Q236 169 263 174Q329 187 329 243H146Z')
  const shrub=await add('shrub',image('garden-azalea').resize(432))
  const cushion=await card('cushion','tea-south',[430,341,127,61],
    'M435 365Q446 338 507 344Q547 351 551 374Q550 404 485 398Q437 396 435 365Z')
  const host=await card('service','tea',[327,58,242,285],
    'M333 306L337 304 336 278 354 276 358 266 366 252 375 244 372 227 378 205 376 199 387 184Q398 174 453 208L480 183 459 182 443 167 432 154 419 127Q411 106 439 76Q482 39 509 100Q529 88 537 114Q532 139 514 145L545 158 543 178Q575 213 545 280L562 343 453 343 446 313 411 305 390 318 366 313 336 312Z M385 206Q392 195 403 207L455 242 455 290 388 284 386 279 429 259 434 245 413 215Z')
  const stool=await add('stool',image('detail/door').extract(rect(1096,842,118,55))
    .ensureAlpha().composite([{input:Buffer.from('<svg width="118" height="55"><ellipse cx="59" cy="27.5" rx="59" ry="27.5" fill="white"/></svg>'),blend:'dest-in'}]))
  const lamp=await card('washi','door',[78,118,109,80],
    'M81 148Q114 103 170 138Q205 175 162 191Q127 204 92 179Q79 169 81 148Z')
  const cup=await card('matcha','tea',[243,339,180,157],
    'M263 383Q260 362 291 349Q346 332 391 350Q407 354 397 380L376 458Q365 491 308 484L282 463Z')
  const sweets=await card('sweet','tea',[421,393,167,103],
    'M467 454Q464 410 499 414Q558 409 556 479Q539 497 477 490Z')

  const shadow=await add('shadow',contact())

  // Axis-aligned joinery. Surfaces are two-sided and depth tested.
  function plane(i,x,y,s,dx,dy,ds,ex,ey,es,gain=1,type=0){
    panels.push([x,y,s,dx,dy,ds,ex,ey,es,i,type,gain])
  }
  const along=(i,x,s,y,w,h,k)=>plane(i,x,y+h,s,w,0,0,0,-h,0,k)
  const across=(i,x,s,y,w,h,k)=>plane(i,x,y+h,s,0,0,w,0,-h,0,k)
  const flat=(i,x,s,y,w,d,k)=>plane(i,x,y,s,w,0,0,0,0,d,k)
  const shade=(x,s,y,w,d)=>plane(shadow,x-w/2,y,s-d/2,w,0,0,0,0,d,1,4)
  function figure(i,x,s,y,w,h,axis=.5){
    plane(i,x-w*axis,y+h,s,w,0,0,0,-h,0,axis,3)
  }
  function cylinder(x,s,y,r,h,tex,top,n=18){
    for(let i=0;i<n;i++){
      const t=2*Math.PI*i/n,u=t+2*Math.PI/n
      const a=r*Math.cos(t),b=r*Math.sin(t)
      plane(tex,x+a,y+h,s+b,r*Math.cos(u)-a,0,r*Math.sin(u)-b,0,-h,0,.68+.28*Math.sin(t))
    }
    flat(top,x-r,s-r,y+h,.002+r*2,.002+r*2,1.03)
  }
  function post(x,s,y,w,h,k=1){
    along(timber,x-w/2,s-w/2,y,w,h,k)
    along(timber,x-w/2,s+w/2,y,w,h,k*.88)
    across(timber,x-w/2,s-w/2,y,w,h,k*.8)
    across(timber,x+w/2,s-w/2,y,w,h,k*1.1)
  }
  function beam(x,s,y,w,h,d,k=1){
    along(edge,x,s,y,w,h,k);along(edge,x,s+d,y,w,h,k*.84)
    across(edge,x,s,y,d,h,k*.9);across(edge,x+w,s,y,d,h,k)
    flat(dark,x,s,y,w,d,k*.78);flat(wood,x,s,y+h,w,d,k*.93)
  }
  // Sunlit shoji opposite the long counter. Columns continue past the
  // lintel. The street-facing posts straddle the original threshold.
  flat(dark,-9.6,5.04,2.88,6.37,5.92,.76)
  flat(wood,-9.6,5.04,.07,6.35,5.92,.86)
  for(const s of [5.06,10.94])along(wall,-9.6,s,.05,6.35,2.86,.64)
  for(const s of [5.04,9.20])across(paper,-3.285,s,.085,1.71,2.77,.73)
  for(const s of [6.68,9.27])post(-3.33,s,.04,.14,2.87)
  across(dark,-3.27,5.04,2.68,5.92,.23,.7)
  beam(-3.46,5.03,2.72,.23,.16,5.94)
  for(let i=0;i<4;i++){
    const x=-9.56+i*1.57
    along(paper,x,5.09,.24,1.57,2.46,.95)
    post(x,5.14,.07,.11,2.81)
    beam(x,5.09,2.69,.13,.19,5.83)
  }
  plane(boards,-9.6,.072,6.84,0,0,2.67,6.35,0,0)
  along(dark,-9.5,5.13,.345,6.24,.088,.63)
  for(const s of [5.27,6.96,9.2,10.63])beam(-9.57,s,2.63,6.27,.20,.14,.85)
  for(const s of [5.06,9.58])across(paper,-9.55,s,.05,1.36,2.8,.89)
  for(const s of [6.36,9.65])post(-9.5,s,.05,.15,2.82)
  beam(-9.61,5.06,2.44,.26,.4,5.88)
  beam(-9.67,5.06,.02,.22,.12,5.88)
  // Garden behind the opening. The farther wall and side returns form
  // a shallow courtyard, so the frame occludes different views as we pass.
  across(garden,-11.76,4.78,-.46,6.44,4.27,1.06)
  for(const s of [5.07,10.94])along(garden,-11.78,s,-.83,2.24,4.65,.71)
  // Continue the cascade down a sloping apron. Its first row overlaps
  // the last two rows of the back cloth to keep the stream unbroken.
  flat(moss,-11.8,5,-.83,2.37,6,.33)
  plane(water,-11.765,-.451,4.78,0,0,6.44,.32,-.38,0,1.03)
  across(rock,-11.39,8.67,-1.13,2.92,2.13,.91)
  across(rock,-10.33,7.49,-1.07,-2.36,1.57,.79)
  for(const [x,s,w,h] of [[-10.55,10.11,2.51,1.34],[-10.05,5.96,2.46,.92],[-10.46,9.12,1.25,1.05],
    [-10.72,9.83,1.8,.99],[-10.56,5.73,1.3,.88],[-10.25,7.76,1.41,.63],[-10.1,8.52,1.2,.73]])
    across(shrub,x,s-w/2,-.96,w,h+.57,.82)
  for(const s of [5.88,10.5])
    plane(leaf,-9.86,3.54,s,0,0,s<8?2.45:-2.55,0,-1.7,0,1.1,4)
  // Raised tatami, layered with a narrow timber edge.
  beam(-9.47,5.16,.071,5.56,.31,1.75)
  flat(mats,-9.43,5.19,.385,5.48,1.67)
  for(let i=0;i<5;i++)along(dark,-9.43+i*1.1,6.915,.08,1.1,.2,.79)
  // Two guests seated on either side of the low table. Their silhouettes
  // have separate world anchors so the kettle passes between them.
  figure(first,-5.49,6.09,.375,.675,1.145)
  figure(second,-6.63,6.08,.369,.685,1.165,.59)
  for(const x of [-5.48,-6.69,-8.24])
    cylinder(x,x===-8.24?5.97:6.076,.386,.244,.029,dark,cushion)
  beam(-6.595,5.8,.663,.98,.057,.678,.94)
  for(const x of [-6.46,-5.75])for(const s of [5.89,6.40]){
    post(x,s,.386,.057,.29)
  }
  figure(kettle,-6.09,6.18,.717,.206,.21)
  shade(-6.09,6.18,.722,.47,.35)
  for(const x of [-6.31,-5.89]){
    cylinder(x,6.34,.722,.079,.011,dark,porcelain,12)
    figure(sweets,x,6.34,.728,.142,.077)
    shade(x,6.34,.722,.26,.18)
  }
  figure(vase,-6.33,5.89,.718,.11,.235)
  shade(-6.33,5.89,.722,.2,.17)
  // Service aisle, fitted shelving, copper-edged counter and stools.
  along(display,-9.43,10.87,.78,6.1,1.97,.94)
  for(const x of [-9.46,-7.42,-5.46,-3.38])post(x,10.79,.075,.09,2.73,.86)
  for(const y of [.82,1.26,1.68,2.10,2.68])beam(-9.45,10.66,y,6.08,.038,.20,.72)
  beam(-8.97,9.34,.075,4.98,.87,.62,.68)
  for(let i=0;i<9;i++)along(dark,-8.93+.548*i,9.33,.1,.521,.78,.85)
  beam(-9,9.22,.93,5.07,.1,.84,1.06)
  plane(lacquer,-9,1.031,9.22,0,0,.84,5.07,0,0)
  // kyoto-cast uses this fixed plane and the original 484 × 570 crop.
  // Its hand, spout and cup must remain registered at an oblique angle.
  along(host,-6.79,9.96,.946,.84,.99)
  shade(-6.48,9.92,1.032,.96,.29)
  along(jars,-8.17,9.65,.921,.441,.397)
  shade(-7.95,9.65,1.032,.86,.48)
  figure(vase,-8.45,9.75,1.026,.146,.325)
  shade(-8.45,9.75,1.032,.31,.25)
  // A low rail and four legs under each upholstered seat.
  for(const [x,s] of [[-5.22,9.04],[-7.87,9.04],[-8.45,9.04]]){
    shade(x,s,.076,.88,.84)
    cylinder(x,s,.674,.187,.066,dark,stool)
    for(const a of [-.107,.107]){
      for(const b of [-.107,.107]){
        post(x+a,s+b,.072,.036,.61,.82)
        shade(x+a,s+b,.077,.15,.15)
      }
      along(dark,x-.107,s+a,.285,.214,.037,.89)
      across(dark,x+a,s-.107,.285,.214,.037,.78)
    }
  }
  for(const x of [-4.6,-7.28,-8.59]){
    post(x,9.4,2.37,.017,.32,.6)
    plane(lamp,x-.231,2.4,9.4,.462,0,0,0,-.34,0,.5,3)
  }
  for(const x of [-5.15,-7.56]){
    post(x,6.53,2.28,.018,.57,.72)
    plane(lamp,x-.243,2.31,6.53,.486,0,0,0,-.355,0,.5,3)
  }
  for(const [i,x,w,h] of [[cup,-6.6,.172,.145],[sweets,-6.4,.153,.102]]){
    cylinder(x,9.45,1.033,.085,.011,dark,porcelain,12)
    figure(i,x,9.45,1.039,w,h)
    shade(x,9.45,1.033,.32,.21)
  }
  figure(pot,-4.41,5.69,.337,.79,.79)
  figure(pot,-9.23,9.84,.045,.66,.66)
  return [room]
}
