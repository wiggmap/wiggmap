// A changing travel print. The ridge lines are derived from elevation data.
// Architecture, sun scale, clouds, birds and water are illustrative.
import {seed} from './catalog.js'
import {elevation} from './rhythm.js'
const clamp=x=>Math.max(0,Math.min(1,x))
const mix=(a,b,t)=>a+(b-a)*t
function rand(initial){
  let x=initial
  return ()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
}
const colors=[
 [-16,'05102b 152a53 385573 293f62 1c3455 112541 0a1a31 061326 fbf3da'],
 [-6,'182749 8c6680 f79264 995973 704965 463956 192c44 0e1e33 f99060'],
 [0,'314c6b f99870 ffc688 bc6f6b 8f515e 5e3d53 352940 151e33 fff7ad'],
 [8,'247393 fcb287 ffe1aa ca8571 936773 5d5062 383949 132438 fff5bd'],
 [22,'4087a8 98c5c6 fdd9ad a0998a 60808a 485f74 293f54 122c42 fff7ce'],
 [60,'126695 71bfd2 e6f0dc 88a9a9 497d8d 376579 224858 102c39 fffced']
].map(([key,str])=>[key,str.split(' ').map(v=>v.match(/../g).map(n=>parseInt(n,16)))])
function palette(alt){
  const k=colors.findIndex(([a])=>alt<=a)
  const [a,lo]=colors[Math.max(0,k<0?colors.length-1:k-1)]
  const [b,hi]=colors[k<0?colors.length-1:k]
  return lo.map((color,i)=>'rgb('+color.map((x,j)=>Math.round(mix(x,hi[i][j],a===b?0:clamp((alt-a)/(b-a))))).join(',')+')')
}
const waterPlaces=new Set(('lisbon porto faro funchal new-york miami vancouver toronto montreal sydney chicago tokyo osaka fukuoka hong-kong perth melbourne bariloche rio-de-janeiro florianopolis salvador-de-bahia barcelona malaga valencia athens heraklion chania thessaloniki istanbul izmir antalya marseille nice bali phuket hua-hin da-nang hoi-an kota-kinabalu george-town cartagena dubai abu-dhabi ras-al-khaimah cancun santo-domingo jakarta buenos-aires paris lyon bangkok').split(' '))
const modern=new Set('new-york miami austin los-angeles sydney tokyo dubai montreal toronto vancouver calgary chicago kuala-lumpur bangkok abu-dhabi jakarta perth melbourne ho-chi-minh-city surabaya sao-paulo mexico-city monterrey medellin busan osaka frankfurt berlin'.split(' '))
const temples=new Set('kyoto chiang-mai bangkok fukuoka bali phuket yogyakarta hoi-an hanoi hua-hin'.split(' '))
function landmark(g,id,ink,glow){
  g.fillStyle=g.strokeStyle=ink
  g.lineJoin='round'
  const box=(...r)=>g.fillRect(...r)
  const shape=s=>g.fill(new Path2D(s))
  const line=(s,w=1)=>{g.lineWidth=w;g.stroke(new Path2D(s))}
  const windows=(x,y,n,w,h,dx)=>{
    g.fillStyle=glow
    for(let i=0;i<n;i++)box(x+i*dx,y,w,h)
    g.fillStyle=ink
  }
  if(temples.has(id)){
    if(id==='bali'){
      for(const x of [-43,15]){
        g.save();g.translate(x,0);if(x>0)g.translate(30,0)
        if(x>0)g.scale(-1,1)
        shape('M-29 0V-30H-20V-48H-13V-83H-4V-117H5V-141H11V-160H18V-185H26V0Z')
        for(let i=0;i<7;i++)box(-37+i*8,-23-i*24,64-i*8,6)
        windows(-18,-18,5,4,8,8);g.restore()
      }
      return
    }
    const japan=['kyoto','fukuoka'].includes(id)
    const levels=japan?5:3
    for(let i=0;i<levels;i++){
      const y=-32-i*29
      g.save();g.translate(0,y);g.scale(1-.065*i,1)
      box(-24,-3,48,36)
      box(-31,5,62,3)
      for(let j=-4;j<=4;j++)box(j*7-1,-1,2,9)
      windows(-20,11,6,5,11,7)
      shape('M-65 -17 Q-46 -11 -14 -29 L-8 -36 L8 -36 L14 -29 Q47 -11 65 -17 L57 -10 L44 -5 L32 -2 L32 1 L-32 1 L-32 -2 L-44 -5 L-57 -10Z')
      line('M-65 -21 Q-66 -13 -50 -15 M65 -21 Q66 -13 50 -15 M-57 -14 L-57 -7 M57 -14 L57 -7',1.6)
      for(let x=-46;x<=46;x+=6)box(x,-6,3,4)
      g.restore()
    }
    const peak=-32-levels*29
    g.translate(0,peak)
    shape('M-13 0 L0 -30 L13 0Z')
    box(-1,-63,2,63)
    for(let i=0;i<10;i++)box(-6+i*.34,-26-i*2.7,12-i*.68,1.3)
    shape('M-3 -57 L0 -68 L3 -57 L0 -54Z')
  }else if(id==='paris'||id==='tokyo'){
    if(id==='paris'){
      shape('M-59 0 Q-8 -55 -4 -207 L4 -207 Q8 -55 59 0 L40 0 Q0 -78 -40 0Z M-11 -64 L11 -64 L0 -119Z')
      box(-31,-53,62,8);box(-18,-92,36,6);box(-7,-210,14,9)
      line('M0 -209 L0 -234',2)
      windows(-23,-51,12,2,2,4)
    }else{
      line('M-52 0 Q-7 -74 -6 -165 L6 -165 Q7 -74 52 0 M-42 0 Q-8 -70 -1 -168 L1 -168 Q8 -70 42 0',4)
      line('M0 -144 L0 -212 M-3 -144 L-3 -194 M3 -144 L3 -194',3)
      for(let i=0;i<12;i++){
        const w=4+40*(i/12)**2,y=-148+12*i
        line('M'+(-w)+' '+y+'l'+2*w+' 12h'+(-2*w)+'l'+2*w+' -12',2)
      }
      box(-20,-112,40,13);box(-9,-171,18,8);box(-1,-245,2,44);windows(-16,-109,6,4,5,6)
    }
    g.fillStyle='#ffbaa0';box(-1.3,-235,2.6,2.6)
  }else if(['lisbon','porto','istanbul','sydney'].includes(id)){
    const arch=id==='porto'||id==='sydney'
    g.scale(1.3,1.3)
    box(-232,-42,419,5)
    if(arch){
      line('M-146 -4 Q-20 -190 106 -4 Q-20 -171 -146 -4',5)
      for(let i=-135;i<=95;i+=7){
        const y=-4-89*(1-((i+20)/126)**2)
        box(i,y,1,-42-y)
      }
      for(const x of [-159,108]){box(x,-62,15,67);box(x-1,-66,17,5)}
      return
    }
    for(const x of [-91,66]){
      box(x-5,-129,3,133);box(x+2,-129,3,133)
      for(let y=-122;y<0;y+=12)box(x-5,y,9,3)
    }
    line('M-234 -54 Q-164 -52 -91 -124 Q-12 5 66 -124 Q125 -62 187 -55',2.2)
    for(let i=0;i<=26;i++)box(-91+157*i/26,-124+254*i/26*(1-i/26),1,82-254*i/26*(1-i/26))
    windows(-198,-47,46,2,2,8)
  }else if(id==='barcelona'){
    for(const [x,h] of [[-47,120],[-32,149],[-18,109],[0,194],[18,109],[32,149],[47,120]]){
      shape('M'+(x-10)+' 0 Q'+(x-6)+' '+(-h)+' '+x+' '+(-h)+' Q'+(x+6)+' '+(-h)+' '+(x+10)+' 0Z')
      box(x-1.6,-h-9,3.2,12);box(x-4,-h-7,8,2)
      for(let j=25;j<h-50;j+=6)windows(x-2,-h+j,2,1.4,4,3)
    }
    shape('M-60 0 V-44 L-41 -53 L0 -90 L41 -53 L60 -44 V0Z')
  }else if(id==='rio-de-janeiro'){
    shape('M-180 0Q-72 -52 -58 -92Q-46 -138 -11 -143L17 -143 Q45 -124 47 -80Q75 -6 152 0Z')
    shape('M-9 -143 L-4 -182 L-33 -189 L-33 -193 L33 -193 L33 -189 L4 -182 L9 -143Z')
    g.beginPath();g.arc(0,-197,5,0,Math.PI*2);g.fill()
  }else if(id==='berlin'){
    shape('M-7 0L-3 -164H3L7 0Z')
    box(-1.8,-242,3.6,95);box(-4,-192,8,38)
    g.beginPath();g.arc(0,-153,16,0,Math.PI*2);g.fill()
    windows(-12,-155,6,3,5,4.2)
  }else if(['dubai','new-york','kuala-lumpur','toronto'].includes(id)){
    const twin=id==='kuala-lumpur',spire=id==='toronto'
    for(const x of twin?[-28,28]:[0]){
      const step=id==='dubai'?30:19
      for(let i=0;i<9;i++){
        const w=(spire?5:20)-i*(spire?.4:1.75)
        box(x-w,-step*(i+1),2*w,step+1)
        if(!spire)for(let y=1;y<step;y+=6)windows(x-w+1,y-step*(i+1),Math.floor((2*w-1)/5),1.5,2.5,5)
      }
      box(x-2,-step*9-18,4,21);box(x-1,-step*9-55,2,40)
    }
    if(twin)box(-30,-90,60,8)
    if(spire)shape('M-22 -118 L-12 -103 L12 -103 L22 -118 L15 -122 L-15 -122Z')
  }else if(id==='athens'){
    shape('M-140 0 Q-56 -54 -42 -60 L78 -60L135 0Z')
    box(-54,-104,110,7)
    for(let x=-48;x<=48;x+=12)box(x,-101,6,43)
    shape('M-58 -104 L0 -124L58 -104Z')
  }else if(!modern.has(id)){
    box(-28,-65,56,66);box(-34,-71,68,6)
    g.beginPath();g.arc(0,-75,29,Math.PI,0);g.fill()
    box(-5,-114,10,12);box(-1,-125,2,13)
    windows(-22,-59,5,5,14,10)
    if(['abu-dhabi','sharjah','ankara','izmir','ras-al-khaimah','antalya'].includes(id))for(const x of [-49,49]){
      box(x,-112,6,116)
      box(x-2,-111,10,3);box(x-1,-96,8,3)
      shape('M'+x+' -112 l3 -23 l3 23Z')
    }
  }else{
    for(const [x,h] of [[-30,134],[-5,174],[27,97]]){
      box(x,-h,24,h)
      for(let y=6;y<h;y+=7)if(y%3)windows(x+4,y-h,4,3,2,5)
    }
  }
}
export function painter(canvas,p,bands){
  const g=canvas.getContext('2d',{alpha:false})
  const salt=seed('sun/'+p.id),water=waterPlaces.has(p.id)
  const paper=document.createElement('canvas')
  paper.width=paper.height=150
  const pat=paper.getContext('2d'),noise=pat.createImageData(150,150)
  let r=rand(salt)
  for(let i=0;i<noise.data.length;i+=4){
    noise.data[i]=noise.data[i+1]=noise.data[i+2]=r()>.5?255:0
    noise.data[i+3]=12*r()
  }
  pat.putImageData(noise,0,0)
  const texture=g.createPattern(paper,'repeat')
  const box=(...r)=>g.fillRect(...r)
  const circle=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()}
  const wash=(x,y,rad,tint)=>{
    const l=g.createRadialGradient(x,y,0,x,y,rad)
    l.addColorStop(0,tint);l.addColorStop(1,'#ffd3a600')
    g.fillStyle=l;box(x-rad,y-rad,2*rad,2*rad)
  }
  return (frame,when,print=false)=>{
    const cw=print?1520:canvas.clientWidth,ch=print?780:canvas.clientHeight
    if(!cw||!ch)return
    const aspect=cw/ch
    const h=aspect<1.2?760:520,w=aspect*h
    const scale=print?1:Math.min(2,window.devicePixelRatio,2200/cw,1350/ch)
    const width=Math.round(cw*scale),height=Math.round(ch*scale)
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
    g.setTransform(width/w,0,0,height/h,0,0)
    const at=elevation(frame.sun,when),lights=clamp((12-at)/21)
    const [top,sky,air,far,mid,near,town,ink,sun]=palette(at)
    const shine='rgba(255,215,132,'+(.09+.79*lights)+')'
    const t=clamp((when-frame.sun.rise)/(frame.sun.set-frame.sun.rise))
    const course=p.lat>0?t:1-t
    const x=w*(.48+.38*course),y=h*(.515-.405*Math.sin(t*Math.PI)**.55+.21*clamp(-at/18))
    r=rand(salt)
    const fill=g.createLinearGradient(0,0,0,h*.59)
    for(const [k,c] of [[0,top],[.67,sky],[1,air]])fill.addColorStop(k,c)
    g.fillStyle=fill;box(0,0,w,h)
    if(at<26)wash(x,y,460,'rgba(255,165,73,'+(.59*clamp((at+14)/16)*clamp((28-at)/20))+')')
    g.fillStyle='#fffcde'
    for(let i=0;i<240;i++){
      const a=r(),b=r(),c=r()
      if(at>-2)continue
      g.globalAlpha=clamp((-at-2)/11)*(.14+c*.75)
      circle(w*a,h*b*.5,.35+c*.9)
    }
    g.globalAlpha=1
    if(at>-5){
      wash(x,y,160,'#ffec9abd')
      wash(x,y,90,'#fff6bbdb')
      g.fillStyle=sun;circle(x,y,43-10*clamp((at-9)/12))
    }
    if(at<-6){
      g.globalAlpha=clamp((-at-6)/7)
      const mx=w*.58,my=h*.21
      wash(mx,my,86,'#fff2c43a')
      g.beginPath();g.arc(mx,my,22,.58,4.23);g.bezierCurveTo(mx-22,my+6,mx+8,my+23,mx+18,my+11)
      g.fillStyle='#fff7e2';g.fill();g.globalAlpha=1
    }
    for(let i=0;i<26;i++){
      const cx=r()*w,cy=(.08+.39*r())*h,len=25+210*r()
      g.globalAlpha=(.04+r()*.16)*(1-lights*.61);g.fillStyle=sun
      const spread=2+r()*13
      g.beginPath();g.moveTo(cx-len,cy)
      g.bezierCurveTo(cx-len*.38,cy-2,cx-len*.26,cy-spread,cx,cy-spread*.84)
      g.bezierCurveTo(cx+len*.18,cy-spread,cx+len*.13,cy-2,cx+len,cy)
      g.quadraticCurveTo(cx,cy+3,cx-len,cy);g.fill()
      box(cx-len*.4,cy+5,len*.73,1)
    }
    g.globalAlpha=1
    const base=water?.66:.77
    // Each line uses one DEM band. Vertical scale and overlaps are stylised.
    for(let i=0;i<3;i++){
      const row=bands?.[i]||[0,0]
      const floor=Math.min(...row),diff=Math.max(...row)-floor
      const range=h*(.015+.21*Math.min(1,Math.sqrt(diff/1400)))
      const count=row.length
      const ridge=j=>h*(base-.135+.063*i)-range*(row[j]-floor)/Math.max(1,diff)
      g.fillStyle=[far,mid,near][i]
      g.beginPath();g.moveTo(0,h)
      for(let j=0;j<count;j++)g.lineTo(j*w/(count-1),ridge(j))
      g.lineTo(w,h);g.closePath();g.fill()
      g.save();g.clip()
      // Soft print-style hatching on the slopes facing the light.
      for(let j=1;j<count;j++){
        const xx=j*w/(count-1),yy=ridge(j)
        const f=(ridge(j)-ridge(j-1))*(xx<x?1:-1)
        if(f<=0)continue
        g.globalAlpha=Math.min(.22,f*.022)
        g.fillStyle=air
        g.beginPath();g.moveTo(xx,yy-5);g.lineTo(xx+(xx<x?1:-1)*36,yy+40);g.lineTo(xx+w/count*2,yy);g.fill()
      }
      const haze=g.createLinearGradient(0,h*(base-.20+i*.04),0,h*(base-.04+i*.04))
      haze.addColorStop(0,'rgba(255,230,196,0)');haze.addColorStop(1,air)
      g.globalAlpha=.5;g.fillStyle=haze;box(0,0,w,h)
      g.restore()
    }
    if(at>-9)wash(x,h*(base-.17),245,'rgba(255,217,143,'+(.33*clamp((at+9)/12))+')')
    const horizon=h*base
    const tall=modern.has(p.id)
    for(let layer=0;layer<=2;layer++){
      const col=[near,town,ink][layer],bottom=horizon-19+layer*11
      const unit=1+layer*.6
      for(let j=-10;j<w;){
        const bw=(5+r()*14)*unit
        const high=6+r()**3*(tall?106:38)
        const bh=high*(1-.18*layer)+r()*9
        g.fillStyle=col
        box(j,bottom-bh,bw+1,bh+12)
        if(!tall){
          g.beginPath();g.moveTo(j-3,bottom-bh)
          g.lineTo(j+bw*.4,bottom-bh-2-r()*7);g.lineTo(j+bw+3,bottom-bh);g.fill()
        }else box(j+bw*.13,bottom-bh-4,bw*.5,5)
        if(r()<.37)box(j+bw/2,bottom-bh-11,1.3,13)
        g.fillStyle=shine
        for(let l=j+2;l<j+bw-2;l+=4*unit)for(let y=bottom-bh+4;y<bottom-1;y+=5*unit){
          if(r()>.63)box(l,y,1.7*unit,1.05*unit)
        }
        j+=bw
      }
      if(layer===1){
        g.save()
        const density=aspect<1.2?.8:1
        g.translate(w*(water?.70:.75),bottom+6)
        g.scale(density,density)
        landmark(g,p.id,ink,shine)
        g.restore()
      }
    }
    if(water){
      const reflect=g.createLinearGradient(0,horizon,0,h)
      reflect.addColorStop(0,mid);reflect.addColorStop(.45,town);reflect.addColorStop(1,ink)
      g.fillStyle=reflect;box(0,horizon,w,h)
      for(let i=0;i<1150;i++){
        const tx=w*r(),ty=r()**1.5*(h-horizon)
        g.fillStyle=i%4?ink:air
        g.globalAlpha=.02+r()*.40
        box(tx,horizon+ty,r()*(7+ty*.12),.5+ty/200)
      }
      g.globalAlpha=1
      // The tree must have the same silhouette before and after the
      // water reflections vanish. Always advance the same random stream.
      if(at>-8){
        for(let n=0;n<190;n++){
          const d=r(),span=(r()-.5)*(45+125*d)
          g.globalAlpha=clamp((at+8)/8)*(.06+r()*.68)
          g.fillStyle=sun;box(x+span,horizon+3+d*(h-horizon),7+r()*16,1.6)
        }
        g.globalAlpha=1
      }else for(let i=0;i<190*4;i++)r()
    }
    if(!water){
      // A foreground of irregular tiled roofs.
      for(let i=-40;i<w;i+=70){
        const level=h*(.74+r()*.13),wide=72+r()*48
        g.fillStyle=ink
        box(i,level,wide,h-level)
        g.beginPath();g.moveTo(i-15,level)
        g.lineTo(i+20,level-28);g.lineTo(i+wide-27,level-28);g.lineTo(i+wide+12,level);g.fill()
        g.fillStyle=shine
        for(let j=0;j<5;j++)if(r()>.25)box(i+8+j*10,level+9,7,10)
      }
    }
    // A branch framing the view, with a different seed for each city.
    g.fillStyle=g.strokeStyle='#071924'
    const limb=(ax,ay,angle,len,weight,n)=>{
      const bx=ax+Math.cos(angle)*len,by=ay+Math.sin(angle)*len
      g.lineWidth=weight;g.beginPath();g.moveTo(ax,ay)
      g.quadraticCurveTo(mix(ax,bx,.6),mix(ay,by,.38),bx,by);g.stroke()
      if(n){
        limb(bx,by,angle+r()*.9,len*.72,weight*.62,n-1)
        limb(bx,by,angle-r()*.8,len*.6,weight*.62,n-1)
      }else for(let k=0;k<8;k++)circle(bx+r()*24-12,by+r()*22-11,1+r()*6)
    }
    if(Math.abs(p.lat)<28&&water){
      for(const [x,y,dir] of [[w*.93,h*.35,1],[w*.105,h*.47,-1]]){
        g.lineWidth=7;g.beginPath();g.moveTo(x+dir*90,h)
        g.quadraticCurveTo(x-dir*15,h*.48,x,y);g.stroke()
        for(let i=0;i<11;i++){
          const angle=2*Math.PI*i/11
          for(let j=0;j<52;j++){
            const u=j/52,bx=x+u*100*Math.cos(angle),by=y+u*74*Math.sin(angle)+u*u*50
            g.lineWidth=2;g.beginPath();g.moveTo(bx,by)
            g.lineTo(bx+u*16*Math.cos(angle),by+Math.sin(u*Math.PI)*18+3);g.stroke()
          }
        }
      }
    }else{
      limb(w+26,h*.78,-1.76,90,13,5)
      limb(w+44,h*.84,-2.53,94,15,5)
    }
    for(let i=0;i<7;i++){
      const bx=w*(.43+.195*r()),by=h*(.15+.18*r()),l=r()*7+3
      g.lineWidth=.85+l/13;g.beginPath();g.moveTo(bx-l,by-2)
      g.quadraticCurveTo(bx-l*.56,by-4,bx,by)
      g.quadraticCurveTo(bx+l*.42,by-6,bx+l,by-4);g.stroke()
    }
    g.fillStyle=texture;box(0,0,w,h)
  }
}
