// A slow camera over a still picture. The depth map says what is near and what
// is far, so the view shifts like a real place seen from someone standing there.
// One canvas for the whole page: it follows the city on screen. Without WebGL,
// with reduced motion or a data saver, the still picture simply stays.
const vert=`attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`
const frag=`precision highp float;
varying vec2 v;uniform sampler2D img,map;uniform vec2 at,span,eye;uniform float time,zoom;
vec2 back(vec2 uv,float d){return .5+(uv-.5-eye*(d-.32))/(1.+zoom*(d-.1));}
void main(){
  vec2 uv=at+vec2(v.x,1.-v.y)*span;
  float d=1.,last=1.;vec2 q=back(uv,1.);
  for(int i=0;i<24;i++){if(texture2D(map,q).r>=d)break;last=d;d-=1./24.;q=back(uv,d);}
  for(int i=0;i<4;i++){float m=(d+last)*.5;vec2 k=back(uv,m);if(texture2D(map,k).r>=m){d=m;q=k;}else last=m;}
  vec3 m=texture2D(map,q).rgb;
  q+=vec2(sin(q.y*70.+time*1.7)+.6*sin(q.x*41.+time*1.2),sin(q.x*58.+q.y*44.-time*2.1))*.0016*m.g;
  vec3 c=texture2D(img,clamp(q,.001,.999)).rgb;
  c+=c*m.b*(.1*sin(time*2.3+q.x*30.)+.06*sin(time*7.+q.y*22.));
  gl_FragColor=vec4(c,1.);
}`
const load=async src=>{
  const answer=await fetch(src)
  if(!answer.ok)throw Error(src)
  const url=URL.createObjectURL(await answer.blob()),i=new Image()
  i.src=url
  try{await i.decode();return i}finally{setTimeout(()=>URL.revokeObjectURL(url),1000)}
}
export function drift(){
  const canvas=document.createElement('canvas')
  canvas.className='drift';canvas.setAttribute('aria-hidden','true')
  const gl=canvas.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power'})
  if(!gl)return null
  let u,dead=false,tired=false
  try{
    const p=gl.createProgram()
    for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
      const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
      gl.attachShader(p,s)
    }
    gl.linkProgram(p);gl.useProgram(p)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
    const corner=gl.getAttribLocation(p,'p')
    gl.enableVertexAttribArray(corner);gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0)
    u=Object.fromEntries(['img','map','at','span','eye','time','zoom'].map(k=>[k,gl.getUniformLocation(p,k)]))
    gl.uniform1i(u.img,0);gl.uniform1i(u.map,1)
    for(const unit of [0,1]){
      gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
      for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)
    }
  }catch(e){console.warn(e);return null}
  let host,raf,turn=0,ratio=1,span=[1,1],scale=Math.max(1,Math.min(devicePixelRatio||1,1.5)),slow=0,then=0,born=0,focus=.5
  let lean=[0,0],tilt=[0,0]
  const lost=e=>{e.preventDefault();stop();canvas.remove();dead=true}
  canvas.addEventListener('webglcontextlost',lost)
  function layout(){
    if(!host)return
    const w=host.clientWidth||1,h=host.clientHeight||1,screen=w/h
    span=screen>ratio?[1,ratio/screen]:[screen/ratio,1]
    const cw=Math.round(w*scale),ch=Math.round(h*scale)
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;gl.viewport(0,0,cw,ch)}
  }
  function draw(now){
    raf=requestAnimationFrame(draw)
    const dt=Math.min(80,now-then||16);then=now
    if(document.hidden)return
    // A modest device gets one step down in resolution, then the still picture:
    // a sharp photo that stays put beats a blurred one that stutters.
    if(dt>30){if(++slow>24){slow=0;if(scale>1.1){scale=1.1;layout()}else{tired=true;stop();canvas.classList.remove('on');return}}}else slow=Math.max(0,slow-1)
    const k=1-Math.exp(-dt/260),s=(now-born)/1000
    for(const a of [0,1])tilt[a]+=(lean[a]-tilt[a])*k
    // Start exactly on the still picture, then move away from it.
    const away=Math.min(1,s/3),soft=away*away*(3-2*away)
    gl.uniform2f(u.at,(1-span[0])*focus,(1-span[1])*.5)
    gl.uniform2fv(u.span,span)
    gl.uniform2f(u.eye,-soft*(Math.sin(s/3.6)*.036+tilt[0]*.022),-soft*(Math.sin(s/5.1)*.011+tilt[1]*.012))
    gl.uniform1f(u.zoom,soft*(.1-.06*Math.cos(s/6.5)))
    gl.uniform1f(u.time,s)
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
  function stop(){cancelAnimationFrame(raf);raf=0}
  const sized=new ResizeObserver(()=>layout())
  const point=e=>{if(e.pointerType==='mouse')lean=[e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1]}
  addEventListener('pointermove',point,{passive:true})
  return {
    // Resolves once the moving view covers the still one in `node`.
    async show(node,image,depth,at=.5){
      if(tired)return
      const mine=++turn
      stop();sized.disconnect();canvas.classList.remove('on')
      const [picture,map]=await Promise.all([load(image),load(depth)])
      if(dead||mine!==turn||!node.isConnected)return
      host=node;ratio=picture.naturalWidth/picture.naturalHeight;focus=at
      node.append(canvas);layout()
      gl.activeTexture(gl.TEXTURE0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,picture)
      gl.activeTexture(gl.TEXTURE1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,map)
      born=then=performance.now()
      sized.observe(node);draw(born);stop();raf=requestAnimationFrame(draw)
      canvas.classList.add('on')
    },
    rest(){stop()},
    wake(){if(host&&!raf&&!dead&&!tired)raf=requestAnimationFrame(draw)},
    close(){dead=true;turn++;stop();sized.disconnect();removeEventListener('pointermove',point);canvas.removeEventListener('webglcontextlost',lost);gl.getExtension('WEBGL_lose_context')?.loseContext();canvas.remove()}
  }
}
