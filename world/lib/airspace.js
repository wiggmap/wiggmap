// Orthographic atlas tiles and a perspective flight over the same local
// 80 km grid. Coordinates in kilometres. X east, Y up, Z south.
import {clamp,wrap} from './planet.js'
import {regionalMap} from './lookout.js'
const {sin,cos,PI}=Math
export const smooth=(a,b,t)=>{
  const u=clamp((t-a)/(b-a),0,1)
  return u*u*(3-2*u)
}
export const mix=(a,b,t)=>a+(b-a)*t
export const growth=(a,b,t)=>a*(b/a)**t

export function mapPoint(site,a,km){
  return [.5+111.195*wrap(site.lon-a.lon)*cos(a.lat*PI/180)/km,.5-111.195*(site.lat-a.lat)/km]
}

function path(ctx,data,key,fill,stroke,width){
  if(!data[key])return
  const p=new Path2D(data[key])
  if(fill){ctx.fillStyle=fill;ctx.fill(p,'evenodd')}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p)}
}

// Pre-rasterise Natural Earth paths once. Do not retrace country borders
// for every animation frame, particularly the 170 kB Brazilian tile.
export async function countryTile(p,data,lean){
  const tile=document.createElement('canvas'),ctx=tile.getContext('2d')
  const n=tile.width=tile.height=lean?860:1410
  ctx.scale(n/1000,n/1000)
  ctx.fillStyle='#0c3451'
  ctx.fillRect(0,0,1000,1000)
  path(ctx,data,'country','#224a4c','#599494',.8)
  path(ctx,data,'land','#397767','#75af96',1)
  const relief=new Image()
  relief.src='./terrain/'+p.id+'.webp'
  try{
    await relief.decode()
    ctx.globalCompositeOperation='overlay'
    ctx.drawImage(relief,0,0,1000,1000)
    ctx.globalCompositeOperation='source-over'
  }catch{ /* The vector map works without the hillshade. */ }
  path(ctx,data,'lake','#0b425c')
  path(ctx,data,'state',null,'#ffffff3b',.65)
  path(ctx,data,'river',null,'#76d4dd90',.7)
  path(ctx,data,'land',null,'#8de4c8c0',1.25)
  ctx.globalCompositeOperation='destination-in'
  const mask=ctx.createRadialGradient(500,500,0,500,500,496)
  mask.addColorStop(0,'black')
  mask.addColorStop(.73,'black')
  mask.addColorStop(1,'#0000')
  ctx.fillStyle=mask;ctx.fillRect(0,0,1000,1000)
  return tile
}

export function cityTile(mesh,data){
  const tile=document.createElement('canvas')
  regionalMap(mesh,tile)
  const ctx=tile.getContext('2d')
  ctx.scale(tile.width/1000,tile.height/1000)
  path(ctx,data,'lake','#13455d')
  path(ctx,data,'river',null,'#69ccdfaf',2.2)
  path(ctx,data,'road',null,'#eed099a8',1.2)
  return tile
}

const vertex=`#version 300 es
layout(location=0) in vec3 geo;
uniform vec4 turn;
uniform vec4 lens;
uniform vec3 pos;
out vec2 uv;
out vec3 local;
out float air;
void main(){
  vec3 p=vec3(geo.x,geo.y*pos.y-pos.z,geo.z);
  float x=p.x*turn.x+p.z*turn.y;
  float z=p.x*turn.y-p.z*turn.x;
  float y=z*turn.z+p.y*turn.w;
  float d=pos.x+z*turn.w-p.y*turn.z;
  gl_Position=vec4(x*lens.x+d*lens.z,y*lens.y+d*lens.w,d-.025,d);
  uv=geo.xz/80.+.5;
  local=p;
  air=d;
}`
const fragment=`#version 300 es
precision highp float;
uniform sampler2D basemap;
uniform vec3 sky;
uniform vec2 mood;
in vec2 uv;
in vec3 local;
in float air;
out vec4 outColor;
void main(){
  vec3 base=texture(basemap,uv).rgb;
  vec3 normal=normalize(cross(dFdx(local),dFdy(local)));
  if(normal.y<0.)normal=-normal;
  vec3 light=normalize(vec3(mood.x,.32,-.58));
  float sun=clamp(dot(normal,light),0.,1.);
  float water=smoothstep(.04,.18,base.b-base.r);
  vec3 shadow=vec3(.08,.14,.23);
  vec3 tinted=mix(shadow,base,.46)+vec3(.87,.49,.25)*sun*.82;
  tinted=mix(tinted,vec3(.06,.27,.39)+.11*sun,water);
  vec3 ground=mix(base,tinted,mood.y);
  float haze=1.-exp(-.058*max(0.,air-.25));
  ground=mix(ground,sky,haze*mood.y);
  float edge=smoothstep(.80,1.,2.*length(uv-.5));
  outColor=vec4(ground,1.-edge*(1.-mood.y));
}`

// The horizon-only and map modes remain available on a 2D context. Each
// context owns one indexed grid, one texture and no per-frame GPU buffers.
export function terrain(canvas,mesh,tile,lean){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,powerPreference:'low-power'})
  if(!gl)return
  const program=gl.createProgram()
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const sh=gl.createShader(type)
    gl.shaderSource(sh,src);gl.compileShader(sh)
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){gl.deleteShader(sh);gl.deleteProgram(program);return}
    gl.attachShader(program,sh);gl.deleteShader(sh)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return}
  gl.useProgram(program)
  const n=mesh.n,step=mesh.km/(n-1),stride=lean?2:1
  const points=new Float32Array(3*n*n)
  const triangles=new Uint32Array(6*((n-1)/stride)**2)
  let k=0
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x
    points[i*3]=(x-128)*step
    points[i*3+1]=Math.max(0,mesh.metres[i])*.001
    points[i*3+2]=(y-128)*step
    if(x>=n-1||y>=n-1||x%stride||y%stride)continue
    triangles[k++]=i;triangles[k++]=i+n*stride;triangles[k++]=i+stride
    triangles[k++]=i+stride;triangles[k++]=i+n*stride;triangles[k++]=i+(n+1)*stride
  }
  function bind(target,data){
    const buf=gl.createBuffer()
    gl.bindBuffer(target,buf)
    gl.bufferData(target,data,gl.STATIC_DRAW)
    return buf
  }
  const pos=bind(gl.ARRAY_BUFFER,points)
  const index=bind(gl.ELEMENT_ARRAY_BUFFER,triangles)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0)
  const texture=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,texture)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tile)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.enable(gl.DEPTH_TEST)
  const u=Object.fromEntries(['pos','lens','turn','sky','mood'].map(key=>[key,gl.getUniformLocation(program,key)]))
  gl.uniform3f(u.sky,.97,.72,.48)
  const base=points[(128*n+128)*3+1]
  function draw({x,y,height,angle,progress,rio}){
    const p=smooth(0,.95,progress)
    const pitch=(86.5*p)*PI/180,yaw=angle*PI/180*smooth(.06,.87,progress)
    const strength=1+2.25*smooth(.03,.5,progress)-1.5*smooth(.68,1,progress)
    const a=canvas.width/canvas.height,f=1.94
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform4f(u.turn,cos(yaw),sin(yaw),cos(pitch),sin(pitch))
    gl.uniform4f(u.lens,f/a,f,2*x-1,1-2*y)
    gl.uniform3f(u.pos,height*f*.5,strength,base*strength)
    gl.uniform2f(u.mood,rio?-1:1,smooth(.22,.96,progress))
    gl.drawElements(gl.TRIANGLES,triangles.length,gl.UNSIGNED_INT,0)
  }
  return {draw,close(){
    gl.deleteBuffer(pos);gl.deleteBuffer(index)
    gl.deleteTexture(texture);gl.deleteProgram(program)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }}
}
