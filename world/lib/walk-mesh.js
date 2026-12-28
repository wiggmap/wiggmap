// Local artistic coordinates in metres. +Z is the initial direction of travel.
// Each district contributes one static mesh. No downloaded building or road data.
const {sin,cos,hypot,PI}=Math,turn=PI*2
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const unit=v=>{const n=hypot(...v)||1;return v.map(x=>x/n)}
const add=(a,b,s=1)=>a.map((v,i)=>v+b[i]*s)
const rgb=c=>[c>>16,(c>>8)&255,c&255].map(v=>v/255)
export function district(rio){
  let state=rio?7612:291
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const pick=list=>list[Math.floor(rand()*list.length)]
  const verts=[],indices=[],block=[]
  const colors=new Map()
  // Surface flags: 1 paving, 2 light, 3 sea, 4 mosaic, 5 sand, 6 timber,
  // 7 machiya lattice, 8 balconies, 9 slopes, 10 paper, 11 lacquered tile.
  function face(a,b,c,d,paint,type=0,light=1){
    const norm=unit(cross(sub(b,a),sub(c,a)))
    const start=verts.length/10
    if(!colors.has(paint))colors.set(paint,rgb(paint))
    const [r,g,k]=colors.get(paint)
    for(const p of d?[a,b,c,d]:[a,b,c])verts.push(...p,...norm,r*light,g*light,k*light,type)
    indices.push(start,start+1,start+2)
    if(d)indices.push(start,start+2,start+3)
  }
  function box(x,y,z,w,h,d,c,t=0){
    const l=x-w/2,r=x+w/2,m=z-d/2,n=z+d/2,b=y+h
    face([l,y,m],[r,y,m],[r,y,n],[l,y,n],c,t,.64)
    face([l,b,m],[r,b,m],[r,b,n],[l,b,n],c,t,1.05)
    face([l,y,m],[l,b,m],[l,b,n],[l,y,n],c,t)
    face([r,y,m],[r,b,m],[r,b,n],[r,y,n],c,t)
    face([l,y,m],[l,b,m],[r,b,m],[r,y,m],c,t,.91)
    face([l,y,n],[l,b,n],[r,b,n],[r,y,n],c,t,.91)
  }
  function rod(a,b,width,c,end=width,t=0,n=5){
    const u=unit(sub(b,a)),v=unit(cross(u,Math.abs(u[1])>.9?[0,0,1]:[0,1,0])),w=cross(v,u)
    const circle=i=>add(v.map(q=>q*cos(i*turn/n)),w,sin(i*turn/n))
    for(let i=0;i<n;i++){
      const m=circle(i),p=circle(i+1)
      face(add(a,m,width),add(a,p,width),add(b,p,end),end?add(b,m,end):null,c,t)
      if(end>0&&n>=7)face(add(b,m,end),add(b,p,end),b,null,c,t)
    }
  }
  const pole=(x,y,z,h,w,c,end=w,t=0,n=6)=>rod([x,y,z],[x,y+h,z],w,c,end,t,n)
  function bud(x,y,z,r,c,h=r,t=0,n=5){
    const side=i=>[x+cos(i*turn/n)*r,y,z+sin(i*turn/n)*r]
    for(let i=0;i<n;i++){
      const a=side(i),b=side(i+1)
      face(a,b,[x,y+h,z],null,c,t,.88+rand()*.28)
      face(a,b,[x,y-h,z],null,c,t,.76+rand()*.21)
    }
  }
  function hill(x,z,w,h,c){
    for(let j=0;j<20;j++){
      const theta=j*turn/20
      const edge=(a,i)=>[x+w*cos(a)*(1-i*.19),-1+h*[0,.36,.78,.96,1][i]*(1+.045*cos(a*3+i)),z+w*sin(a)*(1-i*.24)]
      for(let i=0;i<4;i++)face(edge(theta,i),edge(theta,i+1),edge(theta+turn/20,i+1),edge(theta+turn/20,i),c,9,.84+rand()*.22)
    }
    bud(x,h*.92-1,z,w*.25,c,h*.11,9,10)
  }
  function pot(x,z,size){
    pole(x,0,z,.42*size,.19*size,pick([0x66544c,0x89796a,0xb96843]),.25*size,0,8)
    for(let k=0;k<15;k++){
      const a=k*2.39
      const leaf=d=>[x+cos(a+d)*.21*size,(.61+.28*rand())*size,z+sin(a+d)*.21*size]
      face([x,.32*size,z],leaf(.44),[x+cos(a)*.41*size,(.84+.4*rand())*size,z+sin(a)*.41*size],leaf(-.44),pick([0x42805e,0x246650,0x6a8848]))
    }
  }
  function tree(x,z,size,pink){
    const trunk=0x594338
    const base=[x,-.15,z],mid=[x+size*.1,size*.38,z]
    rod(base,mid,size*.065,trunk,size*.04,6,8)
    for(let j=0;j<6;j++){
      const a=j*2.4,r=size*(.18+rand()*.22)
      const elbow=[x+r*cos(a)*.72,size*(.47+.24*rand()),z+.6*r*sin(a)]
      const end=[x+r*cos(a),elbow[1]+.17*size,z+r*sin(a)]
      rod(mid,elbow,size*.035,trunk,size*.019)
      rod(elbow,end,size*.019,trunk,size*.008)
      for(let l=0;l<3;l++){
        let tip=add(end,[rand()-.5,rand()*.55,rand()-.5],size*.34)
        rod(elbow,tip,size*.014,trunk,size*.003)
        for(let i=0;i<(pink?13:5);i++){
          const [a,b,c]=add(tip,[rand()-.5,rand()*.57-.29,rand()-.5],.34*size)
          const s=size*(i===0?.15:.033+rand()*.069)
          bud(a,b,c,s,pink?pick([0xf29a98,0xf6b4aa,0xf4c6bf,0xffd5c5,0xf2a2a3,0xe68c8a]):pick([0x437353,0x668745,0x2d5941]),s*.75,13)
        }
      }
    }
  }
  if(rio)beach()
  else lane()
  box(0,-153,0,374,343,374,0xffffff,12)
  function lane(){
    const wood=0x583228,timber=0x764732,slate=0x3e444e
    box(0,-.2,0,270,.14,282,0x787462)
    box(0,-.12,12,8,.12,87,0x9d8b7b,1)
    box(0,-.128,16,30,.12,8,0x9d8b7b,1)
    for(let i=0;i<24;i++){
      let a=i*turn/24
      hill(178*sin(a),178*cos(a),56,20+rand()*39,0x3b5955)
    }
    function lantern(x,y,z,r,cream=false){
      const paper=cream?0xffbe6a:0xeb5826
      pole(x,y-r*.88,z,r*1.76,r,paper,r,2,10)
      for(const s of [-1,1]){
        pole(x,y+s*r*.98-.12*r,z,.24*r,r*.59,0x33262a)
        pole(x,y+s*r*.68,z,.055*r,r*1.02,wood)
      }
    }
    function teaRoom(z){
      box(7,0,z,6,.035,7.85,0xb29571)
      for(let i=0;i<3;i++)box(5.2+1.9*i,.036,z,.04,.008,7.6,wood)
      for(let s of [-1,1]){
        box(7,0,z+s*3.82,6,3,.18,0xedc595)
        for(let i=0;i<6;i++)box(4.5+i,0,z+s*3.69,.13,3,.12,timber,6)
      }
      box(10,0,z,.2,3,7.84,0xddb388)
      box(9.86,.68,z,.06,1.87,1.13,0x64473b)
      box(9.81,.73,z,.04,1.74,1.01,0xeed6aa)
      // Narrow hanging scroll with a vermilion sun and successive ridgelines.
      for(const h of [.72,2.52])box(9.78,h,z,.075,.05,1.26,0x32232a)
      for(let j=0;j<20;j++){
        const a=j*turn/20
        const disc=b=>[9.78,1.92+cos(b)*.23,z+.09+sin(b)*.23]
        face([9.78,1.92,z+.09],disc(a),disc(a+turn/20),null,0xd64623)
      }
      for(let j=0;j<4;j++){
        const ridge=i=>[9.762-j*.004,1.73-j*.187+.112*sin(i*.27+j*2)+.051*cos(i*.49+j)+.024*sin(i*1.72),z-.5+i/40]
        for(let i=0;i<40;i++){
          const a=ridge(i),b=ridge(i+1)
          face(a,b,[b[0],.83,b[2]],[a[0],.83,a[2]],[0xb08863,0x85695b,0x474852,0x232934][j])
        }
      }
      // A low shelf, paper screens and a branch cutting across the light.
      box(9.55,.05,z,.64,.34,7.36,wood,6)
      for(let i=0;i<6;i++)box(4.5+i,2.72,z,.12,.19,7.5,timber,6)
      for(const s of [-1,1]){
        box(9.83,.41,z+s*2.35,.07,2.22,2.36,0xe29b54,14)
        for(let j=0;j<=8;j++)box(9.74,.4,z+s*(1.17+j*.295),.08,2.28,j%4?.023:.076,wood,6)
        for(let j=0;j<=9;j++)box(9.73,.4+j*.25,z+s*2.35,.09,.024,2.4,wood)
        box(9.61,.39,z+s*.91,.38,2.5,.12,timber,6)
        box(9.6,2.54,z+s*1.88,.27,.25,3.8,wood,6)
        pole(8,2.6,z+s*2.57,.31,.022,wood)
      }
      const vase=z-1.42
      pole(9.4,.4,vase,.35,.13,0x1d5158,.22,0,13)
      pole(9.4,.75,vase,.17,.22,0x528586,.082,0,13)
      for(let i=0;i<7;i++){
        const tip=[9.33+.13*sin(i),1.2+.49*Math.abs(cos(i)),vase+.71*sin(i*4.38)]
        rod([9.4,.89,vase],tip,.017,0x412b24,.007)
        for(let j=0;j<5;j++){
          const stem=add(tip,[.06*sin(j),.073*j,.062*cos(i+j)],1)
          rod(tip,stem,.008,0x472922,.003)
          pole(stem[0],stem[1],stem[2],.067,.049,j%2?0xf5cdbf:0xbd505e,.071)
        }
      }
      box(8.52,.04,z,1.31,.16,2.1,wood,6)
      pole(8.47,.2,z,.2,.29,0x446769,.15,0,9)
      for(const s of [-1,1]){
        pole(8.14,.2,z+s*.57,.029,.16,0x241d23,.16,0,11)
        pole(8.14,.23,z+s*.57,.129,.072,0xe1c38f,.109,0,11)
        pole(8.14,.355,z+s*.57,.009,.093,0x486541,.093,0,11)
        box(7.21,.04,z+s*.67,.61,.09,.61,0x41586b)
      }
      for(let s of [-1,1]){
        box(8.35,0,z+s*2.52,2.1,.37,1.05,wood,6)
        for(let i=0;i<3;i++)pole(7.84+i*.47,.37,z+s*2.5,.15,.09,0x8ac6bc,.12,0,8)
        lantern(8,2.29,z+s*2.57,.32,true)
        box(4.01,0,z+s*2.93,.11,2.73,2,0x764232,7)
      }
      box(7,2.91,z,6,.12,7.83,wood)
    }
    function house(s,z,i){
      const inner=s===1&&i===1
      const h=5.28+rand()*1.34
      const plaster=pick([0xe5caad,0xd4a175,0xe6be8f,0xbd966c,0xdbbc91])
      const panel=pick([0x245364,0x885341,0x9a3931,0x3a6460,0xc3aa73,0x2b4056])
      const stall=(i+s)%3===0&&!inner
      const r=rand()
      const boxS=(a,y,d,w,b,l,c,t)=>box(a*s,y,z+d,w,b,l,c,t)
      boxS(7,h*.0+3,0,6,h-3,7.94,plaster)
      if(inner)teaRoom(z)
      else{
        boxS(7,0,0,6,3,7.95,timber,6)
        boxS(3.98,.32,0,.1,2.32,7.43,0xa25b2c,7)
        boxS(3.88,.18,.27,.15,2.26,1.98,0x392824,6)
        boxS(3.81,.26,.27,.07,1.75,1.72,0xc4915a,7)
        boxS(3.62,.02,.25,.71,.12,2.35,0x897866)
        boxS(3.83,.07,0,.22,.46,7.64,wood,6)
        pot(3.23*s,z-2.52,.68+r*.6)
      }
      boxS(3.94,3.55,0,.15,1.46,6.6,0xc3a475,7)
      for(const f of [-3.88,-1.05,1.43,3.88])boxS(3.87,0,f,.19,h,.19,wood,6)
      for(const a of [2.4,3.2,3.55,5.02,h-.23])boxS(3.91,a,0,.34,.15,8,wood,6)
      for(let j=0;j<4;j++)boxS(3.63,1.98+rand()*.054,-.52+j*.49,.04,.55,.47,panel)
      boxS(3.63,2.51,.22,.09,.07,2.34,wood)
      if(stall){
        boxS(3.44,0,.18,.88,.84,3.8,0x56372e,6)
        boxS(3.38,.83,.18,.98,.12,3.94,0x996c49,6)
        for(let j=0;j<12;j++)pole(3.3*s,.95,z-1.42+j*.29,.17+.16*(j%3),.12,j%3?0x5d927e:0xfab577,.11,0,8)
      }else if(!inner){
        for(let j=0;j<8;j++)boxS(3.76,.42,.26+(j-3.5)*.216,.12,1.8,.044,timber)
      }
      for(let j=0;j<4;j++)boxS(3.6,2.21,-.52+j*.49,.024,.044,.23,0xe7d9bb)
      for(const y of [2.87,h]){
        const end=y===h?7:4.18,f=y===h?1.64:.53
        const ridge=(x,b,k)=>[x*s,b,z+k*4.05]
        face(ridge(2.84,y,-1),ridge(end,y+f,-1),ridge(end,y+f,1),ridge(2.84,y,1),slate,11)
        boxS(2.89,y-.12,0,.15,.19,8.04,slate)
        boxS(3.31,y-.16,0,.77,.13,8,wood,6)
        for(let k=-3.9;k<4;k+=.37)boxS(3.39,y-.23,k,.87,.13,.076,timber)
        if(y===h)boxS(5.66,h-.23,0,3.16,1.13,8,wood)
      }
      boxS(3.17,2.64,-1.67,.07,.29,.07,wood)
      lantern(s*3.17,2.21,z-1.67,.273,r>.58)
      boxS(3.58,1.1,2.5,.55,1.16,.13,panel)
      for(let j=0;j<3;j++)boxS(3.55,1.32+.29*j,2.42,.25,.04,.18,0xe7d5b9)
      boxS(3.37,5.13,0,.75,.05,7,timber)
      for(let j=0;j<3;j++)boxS(3.28,3.4+j*.21,0,.088,.07,6.84,timber)
    }
    for(const s of [-1,1]){
      for(let i=-2;i<5;i++)if(i!==2)house(s,i*8,i)
      for(const z of [-8,8,24])box(3.54*s,.01,z,.3,.04,7.91,0x514f53,1)
      for(const z of [-4,20,36]){
        box(8.2*s,0,z,8,5.4,.15,wood,6)
        box(8.2*s,3,z,8,1.8,.18,0xccab84,7)
      }
      tree(6.7*s,14,8,true)
      tree(4.8*s,18,6.3,false)
      tree(6.6*s,37,7.2,true)
      for(const a of [14,18])lantern(5.45*s,2.65,a,.21)
      box(12*s,0,16,.22,2.1,9.3,wood,6)
      box(12*s,2,16,.52,.21,9.4,slate)
    }
    // A small bend, a stone plinth and the five roofs of the skyline.
    const cx=.6,cz=49
    for(let k=0;k<5;k++)box(cx,k*.24,cz,17-k,.25,17-k,0x777372,1)
    for(let i=0;i<5;i++){
      const y=1+i*3.16,w=6.9-i*.55
      box(cx,y,cz,w*1.15,2.67,w*1.15,0xb0926b,7)
      for(let j=0;j<4;j++){
        const point=(d,r,u)=>[cx+r*(cos(j*PI/2)+d*sin(j*PI/2)),y+u,cz+r*(sin(j*PI/2)-d*cos(j*PI/2))]
        for(let k=-8;k<8;k++){
          const rim=(k,a,b)=>point(k/8,w*a,b+k*k*.0105)
          face(rim(k,1,2.31),rim(k+1,1,2.31),rim(k+1,.48,3.37),rim(k,.48,3.37),slate,11)
          face(rim(k,1,2.31),rim(k+1,1,2.31),rim(k+1,1,2.08),rim(k,1,2.08),0x302935)
          rod(point(k/8,w*.64,2),rim(k,.98,2.15),.085,0x88442c,.092,0,4)
        }
        for(const a of [-1,-.5,0,.5,1]){
          const [x,b,z]=point(a,.59*w,0)
          pole(x,b,z,2.45,.14,0x8d402c)
        }
        for(const h of [.48,.91])rod(point(-1,.72*w,h),point(1,.72*w,h),.09,0x9f4b34)
      }
    }
    pole(cx,16,cz,4.7,.15,0x382a23,.026)
    for(let i=0;i<9;i++)pole(cx,16.75+i*.32,cz,.13,.57-.04*i,0x473b32,.37)
    tree(-4.3,1,8.6,true)
    tree(4.6,6,9,true)
    tree(4,-11,8.3,true)
    tree(.5,-23,10,false)
    box(0,0,-23,33,3,3,0x6c4a36,6)
    for(let k=0;k<55;k++){
      let a=rand()*turn,r=rand()*3.2
      bud(cos(a)*r,.015,rand()*35,.044,0xfac7bc,.008,0,3)
    }
  }
  function beach(){
    const cream=0xf5ebd6
    // Seaward side on the left looking west. Broad headland, not surveyed coastline.
    box(-110,-.5,0,180,.32,590,0x166a80,3)
    box(-5,-.4,19,32,.34,238,0xedc488,5)
    box(.5,-.17,20,7,.17,210,0xf6e9cc,4)
    box(9,-.08,20,10,.08,210,0x575560)
    box(16,-.02,20,4,.09,210,0xb7a58d,1)
    box(3.92,.005,20,.26,.12,210,cream)
    for(let i=-9;i<23;i++)box(9,.009,i*5,.11,.015,2.4,cream)
    for(let i=-4;i<=8;i++){
      const floors=4+Math.floor(rand()*7)
      const z=11*i,tint=pick([0xecdacc,0xaecaca,0xc38965,0xf5d9b3,0xe3e6dc])
      box(23,0,z,9,3+floors*2.83,10.22,tint)
      box(18.5,0,z,.1,3.8,9.3,0x45596b,7)
      for(let f=0;f<floors;f++){
        const y=3+2.83*f
        box(18.3,y,z,.48,2.49,9.2,0x6a8292,8)
        box(17.33,y,z,2.68,.39,10.42,tint)
        box(16.24,y+.39,z,.17,.72,9.97,0xbab4ac)
        box(16.24,y+1.23,z,.09,.07,10.04,cream)
      }
      box(17.37,3+floors*2.83,z,3,.37,10.4,tint)
      box(18.25,.04,z,3,.11,10.5,0x99523a)
      tree(15,z,5+3*rand(),false)
      pole(4.29,0,z,6,.086,0x343e45,.039)
      box(4.59,6,z,.82,.18,.31,0xffcf9e,2)
    }
    function palm(x,z,height){
      const offset=rand()*2.8-1.6
      const top=[x+offset,height,z]
      pole(x,-.1,z,.9,.29,0x795742,.2)
      rod([x,.32,z],top,.2,0x89664d,.135,6,9)
      block.push([x,z,.44])
      for(let l=0;l<14;l++){
        const a=l*2.387
        const reach=2.2+rand()*1.97,k=l/14
        const spot=(r,d,f)=>[top[0]+reach*cos(a)*r-sin(a)*d,height+(.3+k)*sin(r*2.8)*1.3+r*(k*2.3-1.74)+f,z+reach*sin(a)*r+cos(a)*d]
        const leaf=pick([0x3f7838,0x799646,0x2d683e,0x2a6238,0x87a355])
        for(let j=0;j<12;j++){
          const r=j/12,d=.1+.43*sin(r*PI)
          for(const s of [-1,1])face(spot(r,0,0),spot(r+.085,0,0),spot(r+.17,s*d,-d*.61),spot(r+.09,s*d,-d*.51),leaf,0,.8+.32*rand())
        }
      }
      for(let i=0;i<5;i++)bud(top[0]+rand()*.41-.2,height-.39+rand()*.26,z+rand()*.46-.23,.16,0x637437)
    }
    for(let j=-3;j<10;j++)palm(j%2?-2.25:3.18,j*7.2+.65,5+rand()*3.43)
    function umbrella(x,z,r){
      pole(x,0,z,r*1.72,.035,0x955a41)
      const c=pick([0xe95235,0xf09a1e,0x04a8ad,0x245590,0xe07448])
      const at=(i,y)=>[x+cos(i*turn/12)*r,r*y,z+sin(i*turn/12)*r]
      for(let i=0;i<12;i++){
        face(at(i,1.43),at(i+1,1.43),[x,r*1.89,z],null,i%2?c:cream)
        face(at(i,1.43),at(i+1,1.43),at(i+1,1.32),at(i,1.32),i%2?c:cream)
      }
      block.push([x,z,.27])
      box(x-.45,.005,z,.74,.018,1.65,c)
    }
    for(let i=0;i<36;i++)umbrella(-8-rand()*10,(i-10)*2.5+rand()*1.32,.93+.42*rand())
    for(const z of [-18,4,27,51]){
      const x=-4.44
      box(x,0,z,3.4,1.03,4.71,0x189292)
      box(x,1,z,3.62,.12,4.84,0xf5df9e)
      for(const s of [-1,1])for(const k of [-1,1])pole(x+s*1.52,1,z+k*2.1,2,.079,0x965039)
      for(let i=0;i<10;i++)bud(x+1.29,1.27,z-1.8+i*.37,.16,0x9cad34)
      box(x,2.62,z,4.01,.31,5.25,cream)
      box(x,2.52,z,3.89,.12,5.09,0xed8442)
      for(let k=0;k<5;k++)pole(x+1.81,2.32,z-1.8+k*.9,.12,.08,0xffc167,.096,2)
    }
    for(let i=0;i<29;i++){
      const a=i/28*3.1
      hill(171*sin(a),171*cos(a),43,15+rand()*45,0x54796b)
    }
    hill(-20,110,34,32,0x3e5b64)
    hill(-11,106,28,40,0x364c59)
    for(let i=0;i<14;i++){
      const z=rand()*208-104,x=-55-55*rand()
      box(x,-.11,z,1.04,.35,2.1,0x765848)
      face([x,.2,z-1],[x,4.3,z],[x,.22,z+1.44],null,cream)
    }
  }
  return {vertices:new Float32Array(verts),indices:new Uint32Array(indices),block}
}

// Union of walkable rectangles and small contact obstacles. X and Z checked
// separately by the controller so a diagonal movement slides along the walls.
export function clear(rio,x,z,block){
  if(!rio){
    if(z< -11||z>32)return false
    if(Math.abs(x)<2.78)return true
    if(Math.abs(x)<11.46&&z>12.54&&z<19.46){
      return ![[6.7,14],[4.8,18]].some(([cx,cz])=>hypot(Math.abs(x)-cx,z-cz)<.85)
    }
    return x>0&&x<7.58&&(Math.abs(z-8)<1.53||x>4.35&&x<6.57&&Math.abs(z-8)<3.15)
  }
  if(x>3.47||x< -20.6||z< -13||z>44)return false
  if(x< -2.37&&x> -6.52&&[4,27].some(c=>Math.abs(c-z)<2.78))return false
  return !block.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r)
}
