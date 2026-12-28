// An 80 km square, x east, z south, y up. Distances in units of 40 km.
// Height in the data stays in metres, including all negative samples.
export async function unpack(data){
  const {n,low,high,km,samples}=data
  if(n!==257||km!==80||low< -11500||high>9000)throw Error('Mesh header')
  const bytes=Uint8Array.from(atob(samples),c=>c.charCodeAt(0))
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
  const raw=new DataView(await new Response(stream).arrayBuffer())
  if(raw.byteLength!==n*n*2)throw Error('Mesh size')
  const metres=new Int16Array(n*n)
  let min=Infinity,max=-Infinity,x=0
  for(let i=0;i<metres.length;i++){
    x=(i%n?x:0)+raw.getInt16(i*2,true)
    if(x<low||x>high)throw Error('Mesh height')
    metres[i]=x
    if(x<min)min=x
    if(x>max)max=x
  }
  if(min!==low||max!==high)throw Error('Mesh range')
  const base=Math.max(0,low),span=Math.max(1,high-base)
  const gain=Math.max(1,Math.min(45,Math.round(16800/span)))
  const step=[10,20,50,100,200,500,1000].find(i=>i>span/26)
  return {n,low,high,km,metres,lat:data.lat,lon:data.lon,gain,base,span,step}
}

export const colours={
  ink:['224f51','799065','cb9178','fff0de'],
  grove:['0e544f','569258','ebc968','fff9ce'],
  ice:['205778','4d9db4','a5d9de','fffefa'],
  cove:['126462','7faa78','daba88','fff4e6'],
  ochre:['6a4b46','c56945','e4a857','fff0ce'],
  peak:['1d524b','829c6f','bba18d','fffcfa']
}
export function palette(theme){
  return colours[theme].map(c=>c.match(/../g).map(a=>parseInt(a,16)/255))
}
const vertex=`#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 info;
uniform vec4 turn;
uniform vec2 lens;
out vec3 localPos;
out vec3 tilt;
out vec2 sampleInfo;
void main(){
  float x=point.x*turn.x-point.z*turn.y;
  float d=point.z*turn.x+point.x*turn.y;
  float y=point.y-.07;
  float h=y*turn.z-d*turn.w;
  float depth=4.-d*turn.z-y*turn.w;
  gl_Position=vec4(x*lens.x,h*lens.y+depth*.135,depth-.2,depth);
  localPos=point;
  tilt=normal;
  sampleInfo=info;
}`
const fragment=`#version 300 es
precision highp float;
in vec3 localPos;
in vec3 tilt;
in vec2 sampleInfo;
out vec4 outColor;
uniform vec3 hues[4];
uniform vec3 sun;
uniform vec2 band;
uniform float interval;
uniform float slice;
uniform float probe;
uniform float contour;
float stripe(float v,float width){
  float dv=max(fwidth(v),.00001);
  return (1.-smoothstep(.0,width*dv,abs(fract(v+.5)-.5)))*(1.-smoothstep(.45,1.1,dv));
}
void main(){
  float h=sampleInfo.x;
  vec3 n=normalize(tilt);
  float lit=dot(n,sun);
  float p=clamp((h-band.x)/band.y,0.,1.);
  vec3 pigment=mix(hues[0],hues[1],smoothstep(.0,.30,p));
  pigment=mix(pigment,hues[2],smoothstep(.27,.62,p));
  pigment=mix(pigment,hues[3],smoothstep(.57,.84,p));
  vec3 tint=vec3(.28,.39,.5)+vec3(1.,.88,.75)*max(0.,lit)*.89;
  vec3 colour=pigment*tint+vec3(.037,.045,.08)*(.7-lit);
  float swell=sin(localPos.x*18.+localPos.z*41.);
  float ripples=stripe(localPos.z*78.+.23*swell,.95);
  float bathy=smoothstep(-700.,0.,h);
  vec3 sea=mix(vec3(.047,.16,.29),vec3(.093,.39,.475),bathy);
  float shore=smoothstep(-24.,.1,h);
  sea+=vec3(.13,.21,.23)*shore+.036*ripples;
  float isoline=stripe(h/interval,1.05)*smoothstep(.15,.55,fwidth(h));
  float strata=stripe(localPos.y*51.,.85);
  if(h<=0.)colour=sea;
  else colour=mix(colour,vec3(.98,.94,.78),isoline*contour*.65);
  if(sampleInfo.y>.5){
    colour=mix(vec3(.045,.09,.15),pigment*.32,smoothstep(-.105,.18,localPos.y));
    colour+=.042*strata+.04*lit;
    colour+=vec3(.14,.28,.31)*(1.-smoothstep(-.11,-.098,localPos.y));
  }
  float ds=abs(localPos.z-slice)/max(.0001,fwidth(localPos.z));
  float dx=abs(localPos.x-probe)/max(.0001,fwidth(localPos.x));
  colour=mix(colour,vec3(1.,.8,.46),.52*exp(-.32*ds));
  colour=mix(colour,vec3(1.,1.,.9),1.-smoothstep(.38,1.55,ds));
  float spot=length(vec2(ds,dx));
  colour=mix(colour,vec3(1.,.46,.20),1.-smoothstep(3.,5.,spot));
  colour=mix(colour,vec3(1.),1.-smoothstep(.25,1.5,abs(spot-5.)));
  outColor=vec4(colour,1.);
}`
function geometry(mesh){
  const {metres:a,n,base,gain}=mesh
  const side=n-1,delta=2/side
  const size=n*n
  const raw=new Float32Array((size+n*8)*8)
  const index=new Uint32Array(6*(side*side+4*side))
  const altitude=i=>(Math.max(0,a[i])-base)*gain/40000
  let cursor=0
  function quad(i,j,k,l){
    index[cursor++]=i;index[cursor++]=k;index[cursor++]=j
    index[cursor++]=j;index[cursor++]=k;index[cursor++]=l
  }
  for(let z=0;z<n;z++)for(let x=0;x<n;x++){
    const i=z*n+x
    const u=altitude(x?i-1:i)-altitude(x<side?i+1:i)
    const v=altitude(z?i-n:i)-altitude(z<side?i+n:i)
    raw.set([x*delta-1,altitude(i),z*delta-1,u,delta*2,v,a[i],0],i*8)
    if(x<side&&z<side)quad(i,i+1,i+n,i+n+1)
  }
  for(let edge=0;edge<4;edge++){
    for(let i=0;i<n;i++){
      const index=[i,i*n+side,side*n+i,i*n][edge]
      const j=size+edge*n*2+i*2
      const x=raw[index*8],z=raw[index*8+2]
      for(let bottom=0;bottom<2;bottom++){
        raw.set([x,bottom?-.11:altitude(index),z,edge%2?x:0,0,edge%2?0:z,a[index],1],(j+bottom)*8)
      }
      if(i<side)quad(j,j+1,j+2,j+3)
    }
  }
  return {raw,index}
}
const rad=Math.PI/180
// Coarser index buffers address the same vertices, with no second texture or
// mesh download. Full resolution is restored whenever a gesture settles.
function previewGrid(n,stride){
  const cells=(n-1)/stride
  const result=new Uint32Array(6*(cells*cells+4*cells))
  let k=0
  function face(i,dx,dy){
    result[k++]=i;result[k++]=i+dy;result[k++]=i+dx
    result[k++]=i+dx;result[k++]=i+dy;result[k++]=i+dx+dy
  }
  for(let z=0;z<n-1;z+=stride){
    for(let x=0;x<n-1;x+=stride)face(z*n+x,stride,stride*n)
    for(let edge=0;edge<4;edge++)face(n*n+(edge*n+z)*2,1,2*stride)
  }
  return result
}
function program(gl){
  const result=gl.createProgram()
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,src)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(result,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(result)
  if(!gl.getProgramParameter(result,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(result))
  gl.useProgram(result)
  return result
}
export function solid(canvas,mesh,theme){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'})
  if(!gl)return null
  const id=program(gl)
  const {raw,index}=geometry(mesh)
  function data(target,array){
    const buffer=gl.createBuffer()
    gl.bindBuffer(target,buffer)
    gl.bufferData(target,array,gl.STATIC_DRAW)
    return buffer
  }
  const points=data(gl.ARRAY_BUFFER,raw)
  const grids=[index,previewGrid(mesh.n,2),previewGrid(mesh.n,4)].map(a=>({
    buffer:data(gl.ELEMENT_ARRAY_BUFFER,a),count:a.length
  }))
  for(const [i,count,offset] of [[0,3,0],[1,3,12],[2,2,24]]){
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,count,gl.FLOAT,false,32,offset)
  }
  gl.enable(gl.DEPTH_TEST)
  const u=Object.fromEntries(['hues[0]','turn','sun','lens','slice','probe','band','interval','contour'].map(k=>[k,gl.getUniformLocation(id,k)]))
  gl.uniform3fv(u['hues[0]'],palette(theme).flat())
  gl.uniform2f(u.band,mesh.base,mesh.span)
  gl.uniform1f(u.interval,mesh.step)
  function draw({yaw,pitch,zoom,lamp,row,col,lines},quality=0){
    const a=canvas.width/canvas.height
    const x=yaw*rad,y=pitch*rad,l=lamp*rad
    const focal=4*Math.min(.624*a,.88/(1.42*Math.sin(y)+.29))*zoom
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform4f(u.turn,Math.cos(x),Math.sin(x),Math.cos(y),Math.sin(y))
    gl.uniform2f(u.lens,focal/a,focal)
    gl.uniform3f(u.sun,.86*Math.sin(l),.51,-.86*Math.cos(l))
    gl.uniform1f(u.slice,row*2/(mesh.n-1)-1)
    gl.uniform1f(u.probe,col*2/(mesh.n-1)-1)
    gl.uniform1f(u.contour,+lines)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,grids[quality].buffer)
    gl.drawElements(gl.TRIANGLES,grids[quality].count,gl.UNSIGNED_INT,0)
  }
  return {draw,close(){
    gl.deleteBuffer(points);grids.forEach(item=>gl.deleteBuffer(item.buffer));gl.deleteProgram(id)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }}
}

// A north-up, real hillshade for devices without WebGL2. Use all 66,049
// elevations, recolouring only if the lighting or contour selection changes.
export function plan(canvas,mesh,theme){
  const ctx=canvas.getContext('2d')
  const {n,base,span,gain,metres:a,step}=mesh
  const buffer=document.createElement('canvas')
  buffer.width=buffer.height=n
  const g=buffer.getContext('2d')
  const image=g.createImageData(n,n),tones=palette(theme)
  let key
  function draw({row,col,lines,lamp}){
    const w=canvas.width,h=canvas.height,s=Math.round(Math.min(w,h)*.915)
    const x=(w-s)/2,y=(h-s)/2
    if(key!==lamp+'/'+lines){
      const dx=.86*Math.sin(lamp*rad),dz=-.86*Math.cos(lamp*rad)
      const elev=i=>Math.max(0,a[i])*gain/40000
      for(let i=0;i<a.length;i++){
        const u=elev(i%n?i-1:i)-elev(i%n===n-1?i:i+1)
        const v=elev(i<n?i:i-n)-elev(i+n>=a.length?i:i+n)
        const b=4/(n-1)
        const sun=(u*dx+v*dz+b*.51)/Math.hypot(u,v,b)
        const shade=.47+.79*Math.max(sun,0)
        const t=Math.max(0,(a[i]-base)/span)*3
        const k=Math.min(2,Math.floor(t))
        const contour=lines&&a[i]>0&&(a[i]%step)<step*.08
        for(let c=0;c<3;c++){
          const colour=(tones[k][c]*(1-t+k)+tones[k+1][c]*(t-k))*shade
          image.data[i*4+c]=a[i]<=0?[24,90,116][c]:255*(contour?.64+.36*colour:colour)
        }
        image.data[i*4+3]=255
      }
      g.putImageData(image,0,0)
      key=lamp+'/'+lines
    }
    ctx.clearRect(0,0,w,h)
    ctx.drawImage(buffer,x,y,s,s)
    ctx.fillStyle='#ffedbd'
    ctx.fillRect(x,y+row*s/(n-1)-1,s,2)
    ctx.beginPath();ctx.arc(x+col*s/(n-1),y+row*s/(n-1),5,0,Math.PI*2)
    ctx.fillStyle='#ff803b';ctx.fill()
    ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke()
  }
  return {draw,close(){}}
}
