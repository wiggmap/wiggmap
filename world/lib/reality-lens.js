import {basis,rad} from './reality-route.js'

// WebGL1 needs no extension. Initial decode and controls work without a GPU.
// No grading, generative fill or invented geometry. Use only a pinhole projection.
const vertex=`
attribute vec2 p;
varying vec2 ray;
void main(){ray=p;gl_Position=vec4(p,0.,1.);}
`
const fragment=`
precision highp float;
varying vec2 ray;
uniform mat3 camera;
uniform vec2 extent;
uniform sampler2D sphere;
void main(){
  vec3 v=normalize(camera*vec3(ray*extent,1.));
  vec2 uv=vec2(0.5+atan(v.x,v.z)*0.15915494309,0.5-asin(clamp(v.y,-1.,1.))*0.31830988618);
  gl_FragColor=texture2D(sphere,uv);
}
`
function gpu(el){
  const gl=el.getContext('webgl',{antialias:false,alpha:false,depth:false,preserveDrawingBuffer:false})
  if(!gl)throw Error('WebGL unavailable')
  const program=gl.createProgram()
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const s=gl.createShader(type)
    gl.shaderSource(s,src)
    gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Shader unavailable')
    gl.attachShader(program,s)
    gl.deleteShader(s)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Link failed')
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
  const p=gl.getAttribLocation(program,'p'),tex=gl.TEXTURE_2D
  gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0)
  gl.enableVertexAttribArray(p)
  gl.bindTexture(tex,gl.createTexture())
  for(const opt of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(tex,opt,gl.LINEAR)
  for(const opt of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(tex,opt,gl.CLAMP_TO_EDGE)
  const camera=gl.getUniformLocation(program,'camera'),extent=gl.getUniformLocation(program,'extent')
  const max=gl.getParameter(gl.MAX_TEXTURE_SIZE)
  return {load(img){
    const source=img.width<=max?img:reduce(img,max)
    // Interpolate across the meridian, never across the poles. For WebGL 1
    // non-power-of-two images must retain CLAMP_TO_EDGE.
    const pot=n=>(n&(n-1))===0
    gl.texParameteri(tex,gl.TEXTURE_WRAP_S,pot(source.width)&&pot(source.height)?gl.REPEAT:gl.CLAMP_TO_EDGE)
    gl.texImage2D(tex,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,source)
    if(gl.getError()!==gl.NO_ERROR)throw Error('Texture allocation')
  },paint(m,w,h,d){
    gl.viewport(0,0,w,h)
    gl.uniformMatrix3fv(camera,false,m)
    gl.uniform2f(extent,d*w/h,d)
    gl.drawArrays(gl.TRIANGLES,0,3)
  }}
}
function reduce(img,max){
  const c=document.createElement('canvas')
  c.width=Math.min(img.width,max);c.height=Math.round(img.height*c.width/img.width)
  c.getContext('2d').drawImage(img,0,0,c.width,c.height)
  return c
}
// Interpolate the four channels in pairs. A shared buffer makes this byte-order
// independent, including alpha. No allocations within the inner loop.
function blend(a,b,f){
  const mask=0x00ff00ff,g=256-f
  return (((a&mask)*g+(b&mask)*f)>>>8&mask)|
    ((((a>>>8)&mask)*g+((b>>>8)&mask)*f)&0xff00ff00)
}
function software(el){
  const c=el.getContext('2d',{alpha:false})
  let pixels,W,H,frame,out
  return {load(img){
    const src=reduce(img,3072)
    W=src.width;H=src.height
    pixels=new Uint32Array(src.getContext('2d').getImageData(0,0,W,H).data.buffer)
  },paint(m,w,h,d,moving){
    if(!frame||frame.width!==w||frame.height!==h){
      frame=c.createImageData(w,h)
      out=new Uint32Array(frame.data.buffer)
    }
    const fast=moving
    const k=2*d/h,r=W/(2*Math.PI),s=H/Math.PI
    for(let j=0,t=0;j<h;j++){
      const v=(h*.5-j-.5)*k
      let x=m[6]+m[3]*v+(1-w)*k*m[0]/2
      let y=m[7]+m[4]*v+(1-w)*k*m[1]/2
      let z=m[8]+m[5]*v+(1-w)*k*m[2]/2
      for(let i=0;i<w;i++,x+=k*m[0],y+=k*m[1],z+=k*m[2]){
        const u=W*.5+r*Math.atan2(x,z),v=H*.5-s*Math.atan2(y,Math.sqrt(x*x+z*z))
        if(fast){out[t++]=pixels[Math.min(H-1,v|0)*W+((u|0)%W)];continue}
        const a=Math.floor(u-.5),b=Math.floor(v-.5)
        const left=a<0?W-1:a,right=a+1===W?0:a+1
        const top=Math.max(0,b)*W,bottom=Math.min(H-1,b+1)*W
        const f=((u-.5-a)*256)|0,g=((v-.5-b)*256)|0
        out[t++]=blend(blend(pixels[top+left],pixels[top+right],f),
                       blend(pixels[bottom+left],pixels[bottom+right],f),g)
      }
    }
    c.putImageData(frame,0,0)
  }}
}
export function lens(host,lite){
  let canvas,engine,img,node,pose,last
  function create(cpu){
    canvas=document.createElement('canvas')
    host.replaceChildren(canvas)
    if(!cpu){
      try{
        engine=gpu(canvas)
        canvas.addEventListener('webglcontextlost',e=>{
          e.preventDefault()
          if(e.target===canvas)fallback()
        })
        host.dataset.renderer='webgl'
        return
      }catch{return create(true)}
    }
    engine=software(canvas)
    host.dataset.renderer='canvas'
  }
  function fallback(){
    last=null
    create(true)
    if(img){engine.load(img);if(pose)draw(pose)}
  }
  function draw(view,moving=false){
    pose=view
    if(!img)return
    const W=host.clientWidth,H=host.clientHeight
    if(!W||!H)return
    const cpu=host.dataset.renderer==='canvas'
    const budget=cpu?(moving?108000:680000):(moving?940000:2460000)
    const ratio=Math.min(devicePixelRatio,Math.sqrt(budget/(W*H)))
    const w=Math.max(1,Math.round(W*ratio)),h=Math.max(1,Math.round(H*ratio))
    const key=[w,h,view.yaw,view.pitch,view.fov,moving].join()
    if(last===key)return
    last=key
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    engine.paint(basis(node,view.yaw,view.pitch),w,h,Math.tan(view.fov*rad/2),moving)
  }
  return {draw,load(image,record){
    if(!engine)create(lite)
    node=record
    img=image
    last=null
    try{engine.load(image)}catch{fallback()}
  }}
}
