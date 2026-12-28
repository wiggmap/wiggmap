import {offset,rad} from './reality-route.js'

// Orthographic neighbourhood map. Only paths between reviewed captures are
// interactive. Cartographic streets are context, never a promise of imagery.
export function plan(canvas,data,layer,choose){
  const origin=data.nodes[0]
  const relative=(lon,lat)=>offset(origin,{lon,lat})
  const pts=data.nodes.map(({lon,lat})=>relative(lon,lat))
  const strokes=layer.lines.map(([kind,coords,name])=>[kind,coords.map(c=>relative(...c)),name])
  // Cull geometry before issuing canvas operations on small local maps.
  for(const stroke of strokes){
    const xs=stroke[1].map(p=>p.x),ys=stroke[1].map(p=>p.y)
    stroke.push([Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)])
  }
  const base=document.createElement('canvas'),s=base.getContext('2d')
  const ctx=canvas.getContext('2d')
  let points=[],scale=1,W,H,D,state,zoom=1,focus=null,drag=null,dirty=false
  const mini=!choose
  const forks=new Set(data.nodes.map((_,i)=>i).filter(i=>data.edges.filter(e=>e.includes(i)).length>2))
  function redraw(){
    if(!state||!canvas.clientWidth)return
    const {index,yaw,goal,route,visited}=state
    const w=canvas.clientWidth,h=canvas.clientHeight
    const rebuild=dirty||!points.length||w!==W||h!==H||state.last!==index&&mini
    if(rebuild){
      W=w;H=h;D=Math.min(2,devicePixelRatio)
      base.width=canvas.width=W*D;base.height=canvas.height=H*D
      s.setTransform(D,0,0,D,0,0)
      ctx.setTransform(D,0,0,D,0,0)
      const xs=pts.map(n=>n.x),ys=pts.map(n=>n.y)
      const a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys)
      dirty=false
      const center=focus||(mini?pts[index]:{x:(a+b)/2,y:(c+d)/2})
      scale=mini?Math.min(w,h)/Math.max(58,Math.min(132,Math.hypot(b-a,d-c))):zoom*Math.min((w-52)/Math.max(35,b-a),(h-68)/Math.max(35,d-c))
      const xy=p=>[w/2+(p.x-center.x)*scale,h/2-(p.y-center.y)*scale]
      points=pts.map(xy)
      s.fillStyle='#132933';s.fillRect(0,0,w,h)
      s.lineJoin=s.lineCap='round'
      const dx=w/(2*scale)+10,dy=h/(2*scale)+10
      const near=strokes.filter(([,,,box])=>box[2]>=center.x-dx&&box[0]<=center.x+dx&&box[3]>=center.y-dy&&box[1]<=center.y+dy)
      const colors={water:'#205670',park:'#1d453a',building:'#27404a',avenue:'#586969',street:'#475c63',foot:'#48646a'}
      for(const type of Object.keys(colors)){
        const width={avenue:8,street:4,foot:1.55}[type]
        s.fillStyle=s.strokeStyle=colors[type]
        s.lineWidth=Math.max(.65,(width||1)*scale)
        for(const [kind,path] of near){
          if(type!==kind)continue
          s.beginPath()
          for(const pt of path)s.lineTo(...xy(pt))
          if(width)s.stroke()
          else s.fill()
        }
      }
      if(!mini){
        const used=new Set()
        s.textAlign='center';s.font='500 11px DM, sans-serif'
        for(const [kind,path,name] of near){
          if(!name||used.has(name)||!['avenue','street'].includes(kind))continue
          const [x,y]=xy(path[0]),[u,v]=xy(path.at(-1)),a=(x+u)/2,b=(y+v)/2
          if(a<35||a>w-35||b<15||b>h-15||Math.hypot(u-x,v-y)<s.measureText(name).width+18)continue
          if(points.some(([x,y])=>Math.hypot(x-a,y-b)<50))continue
          s.save();s.translate(a,b);s.rotate(Math.atan((v-y)/(u-x)))
          s.fillStyle='#dee5e5';s.fillText(name,0,-5);s.restore()
          used.add(name)
          if(used.size>=7)break
        }
      }
      s.strokeStyle='#89b8b2';s.lineWidth=2
      for(const [a,b] of data.edges){
        s.beginPath();s.moveTo(...points[a]);s.lineTo(...points[b]);s.stroke()
      }
    }
    state.last=index
    ctx.drawImage(base,0,0,w,h)
    if(route.length){
      ctx.beginPath();ctx.moveTo(...points[index]);for(const i of route)ctx.lineTo(...points[i])
      ctx.strokeStyle='#ffcb79';ctx.lineWidth=3;ctx.stroke()
    }
    for(const [i,[x,y]] of points.entries()){
      const goalHere=i===goal
      if(x< -10||x>w+10||y< -10||y>h+10)continue
      if(forks.has(i)){ctx.strokeStyle="#ffcb79";ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,mini?7:10,0,7);ctx.stroke()}
      ctx.fillStyle=goalHere?'#ffd796':visited?.has(i)?'#fff':'#86e9ca'
      ctx.strokeStyle='#10242b';ctx.lineWidth=1.5
      ctx.beginPath();ctx.arc(x,y,goalHere?8:mini?2.7:Math.max(2.4,Math.min(5,scale*5)),0,7);ctx.fill();ctx.stroke()
    }
    ctx.save()
    ctx.translate(...points[index]);ctx.rotate(yaw*rad)
    const length=mini?36:55
    const g=ctx.createRadialGradient(0,0,0,0,0,length)
    g.addColorStop(0,'#83ffddc9');g.addColorStop(1,'#83ffdd10')
    ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,length,-2.36,-.78);ctx.fill()
    ctx.fillStyle='#fff';ctx.strokeStyle='#10242b';ctx.lineWidth=2.2
    ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(8,9);ctx.lineTo(0,6);ctx.lineTo(-8,9);ctx.closePath();ctx.stroke();ctx.fill()
    ctx.restore()
    if(!mini){
      const meters=[100,50,20,10,5,1].find(m=>m*scale<84)
      ctx.font='600 11px DM,sans-serif';ctx.fillStyle='#fff'
      ctx.fillText(meters+' m',14,h-21);ctx.fillRect(14,h-15,meters*scale,2)
      ctx.fillText('N',w-23,24);ctx.fillRect(w-20,29,1,13)
    }
  }
  function magnify(k,i=state.goal??state.index){
    zoom=Math.max(1,Math.min(k,8))
    focus=zoom>1?{...pts[i]}:null
    dirty=true
    redraw()
    return zoom
  }
  if(choose){
    canvas.onpointerdown=e=>{
      if(e.button)return
      canvas.setPointerCapture(e.pointerId)
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:focus}
    }
    canvas.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId||zoom===1)return
      const x=e.clientX-drag.x,y=e.clientY-drag.y
      if(Math.hypot(x,y)<5)return
      drag.moved=true
      const bound=(key,n)=>Math.max(Math.min(...pts.map(p=>p[key])),Math.min(Math.max(...pts.map(p=>p[key])),n))
      focus={x:bound('x',drag.start.x-x/scale),y:bound('y',drag.start.y+y/scale)}
      dirty=true
      redraw()
    }
    canvas.onpointerup=e=>{
      if(e.pointerId!==drag?.id)return
      const moved=drag.moved
      drag=null
      if(moved)return
      const rect=canvas.getBoundingClientRect()
      const distance=i=>Math.hypot(points[i][0]+rect.left-e.clientX,points[i][1]+rect.top-e.clientY)
      const id=points.reduce((best,p,i)=>distance(i)<distance(best)?i:best,0)
      if(distance(id)<=19)choose(id)
    }
    canvas.onpointercancel=()=>{drag=null}
  }
  const obs=new ResizeObserver(redraw)
  obs.observe(canvas)
  return {magnify,update(index,yaw,goal,route=[],visited){
    if(focus&&goal!==state?.goal&&points[goal]&&
      (points[goal][0]<15||points[goal][1]<15||points[goal][0]>W-15||points[goal][1]>H-15)){
      focus={...pts[goal]};dirty=true
    }
    state={index,yaw,goal,route,visited,last:state?.last};redraw()},stop(){obs.disconnect()}}
}
