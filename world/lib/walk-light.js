// Two passes over a static district. Orthographic depth is computed only
// on a change of sun, never during camera movement. Colors in display space.
const vertex=`#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 paint;
layout(location=3) in float kind;
uniform mat3 lens,light;
uniform vec3 eye;
uniform vec2 focus;
uniform int pass;
out vec3 xyz,base,side,shade;
flat out int surface;
void main(){
  xyz=point;side=normal;base=paint;surface=int(kind);
  shade=light*(point-vec3(0.,2.,12.))/vec3(39.,33.,66.);
  vec3 p=lens*(point-eye);
  gl_Position=pass==1?vec4(shade,1.):vec4(p.xy*focus,p.z*1.00065-.20,p.z);
}`
const fragment=`#version 300 es
precision highp float;
uniform highp sampler2DShadow depth;
uniform vec3 sun,eye;
uniform float time;
uniform bool rio;
uniform int hour;
in vec3 xyz,base,side,shade;
flat in int surface;
out vec4 outColor;
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 a=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1)),f.x),f.y);
}
float contour(vec2 q,float edge){
 vec2 d=min(fract(q),1.-fract(q));
 return smoothstep(0.,edge,min(d.x,d.y));
}
vec3 sky(vec3 d){
 float up=clamp(d.y,0.,1.);
 vec3 horizon=hour==3?vec3(.42,.34,.48):hour==1?vec3(.99,.967,.85):vec3(1.,.707,.498);
 vec3 top=hour==3?vec3(.031,.058,.157):hour==1?vec3(.12,.48,.77):hour==2?vec3(.255,.354,.663):vec3(.28,.55,.72);
 vec3 col=mix(horizon,top,1.-exp(-up*3.1));
 float l=length(d-sun);
 vec2 p=d.xz/(max(.01,up)+.085);
 float cloud=noise(p*2.)*.55+.3*noise(p*4.)+.15*noise(p*10.);
 col+=smoothstep(.51,.68,cloud)*smoothstep(.03,.24,up)*(hour==3?.056:.2)*vec3(1.,.94,.97);
 if(hour==3)col+=step(.998,hash(floor(d.xy*650.)))*up;
 col+=exp(-l*5.2)*(hour==3?vec3(.14,.16,.29):vec3(.72,.49,.18));
 col+=vec3(.99,.97,.74)*(1.-smoothstep(.038,.041,l));
 return col;
}
void main(){
 vec3 ray=xyz-eye;
 float dist=length(ray);
 vec3 dir=ray/dist;
 if(surface==12){
   outColor=vec4(sky(dir),1.);return;
 }
 vec3 n=dot(ray,side)>0.?-side:side;
 vec3 a=base;
 vec2 p=xyz.xz;
 float v=xyz.y;
 float u=abs(n.x)>.7?xyz.z:xyz.x;
 float g=noise(p*8.+v);
 float light=0.;
 bool night=hour==3;
 if(surface==1){
   vec2 tile=vec2(p.x*1.36+mod(floor(p.y*2.35),2.)*.5,p.y*2.35);
   float groove=contour(tile,.041);
   a*=mix(.45+.42*groove,1.,smoothstep(9.,25.,dist))*(.85+.22*hash(floor(tile))+.15*g);
   a*=.69+.31*smoothstep(0.,1.42,3.8-abs(p.x));
 }else if(surface==2){
   light=.85+.15*cos(v*118.);
   a+=.12*cos(v*112.);
 }else if(surface==3){
   float surf=sin(p.x*2.3+2.2*sin(p.y*.35)+time*.7);
   float beach=smoothstep(-29.,-20.,p.x);
   float waves=noise(vec2(p.x*3.+time*.27,p.y*.65))-.5;
   vec3 refl=reflect(dir,normalize(vec3(waves*.16,1.,waves*.26)));
   float glint=pow(max(0.,dot(refl,sun)),115.);
   a=mix(vec3(.028,.325,.428),vec3(.06,.68,.675),beach)+waves*.17;
   a+=.56*beach*smoothstep(.86,1.,surf+.53*waves);
   outColor=vec4(mix(a*(night?.21:.96),sky(refl),.24+.46*pow(1.-abs(dir.y),6.))+glint*vec3(1.,.84,.49),1.);
   return;
 }else if(surface==4){
   vec2 tile=mat2(.707,.707,-.707,.707)*(p-vec2(.5,0.))*.65;
   float ring=max(abs(fract(tile.x)-.5),abs(fract(tile.y)-.5));
   a*=mix(1.,.17,smoothstep(.28,.29,ring)*(1.-smoothstep(.48,.495,ring)));
   a*=.78+hash(floor(p*16.))*.24+contour(p*16.,.13)*.11;
 }else if(surface==5){
   a*=.915+.13*g+.09*noise(p*.57);
 }else if(surface==6){
   a*=.68+.46*noise(vec2(u*76.,v*3.))+.16*noise(vec2(u*13.,v));
 }else if(surface==7){
   vec2 tile=vec2(u*8.6,v*2.7);
   float slats=contour(tile,.136)*step(.25,fract(tile.x));
   light=slats*(.18+.82*hash(vec2(floor(u*1.5),floor(v*.33))));
   a=mix(vec3(.19,.109,.094),a*.87,slats);
 }else if(surface==8){
   vec2 window=vec2(u*1.13,v*.353);
   float seam=contour(window,.066);
   a*=.48+.54*seam;
   a+=.14*hash(floor(window));
   light=seam*step(.74,hash(floor(window)));
 }else if(surface==9){
   a*=.65+.58*noise(xyz.xz*.78+xyz.y);
 }else if(surface==13){
   vec2 f=vec2(xyz.x+xyz.z*.79,xyz.y+xyz.z*.23);
   a*=.76+.31*noise(f*13.)+.22*noise(f*34.);
   a+=.12*smoothstep(.57,.74,noise(f*9.));
 }else if(surface==11){
   a*=.86+.17*cos(u*33.)+.06*cos(v*91.);
 }
 float sunlight=1.;
 if(max(abs(shade.x),abs(shade.y))<.998&&abs(shade.z)<.998){
   vec3 uv=shade*.5+.5;
   uv.z-=.00044+.00065*(1.-abs(dot(n,sun)));
   sunlight=texture(depth,uv);
 }
 float ndl=max(0.,dot(n,sun))*sunlight;
 vec3 fill=night?vec3(.23,.275,.422):hour==1?vec3(.67,.72,.83):vec3(.59,.53,.58);
 vec3 beam=night?vec3(.27,.29,.41):hour==1?vec3(.63,.59,.48):vec3(1.07,.72,.41);
 vec3 lit=a*(fill*(.86+.19*n.y)+beam*ndl);
 if(surface==1||surface==4)lit+=ndl*pow(max(0.,dot(sun,reflect(dir,n))),8.)*vec3(.48,.341,.23);
 if(!rio){
    float pool=distance(vec2(abs(xyz.x),mod(xyz.z+5.67,8.)-4.),vec2(3.17,0.));
    lit+=vec3(1.,.42,.09)*exp(-pool*1.06-abs(v-2.)*.48)*(night?.86:.235);
    if(xyz.x>4.&&abs(xyz.z-8.)<3.84&&v<3.){
       float glow=exp(-.65*length(vec3(8.-xyz.x,abs(xyz.z-8.)-2.55,2.25-v)));
       lit=lit*vec3(.69,.61,.56)+a*(vec3(.43,.29,.21)+glow*vec3(1.,.51,.27));
       lit+=glow*vec3(.25,.083,.01);
    }
 }
 lit+=light*vec3(1.,.55,.18)*(night?.86:.24);
 if(surface==2)lit+=vec3(.52,.175,.038);
 if(surface==14)lit=vec3(1.,.75,.46)*(.9+.055*g+.045*sin(v*64.));
 float haze=1.-exp(-dist*(night?.008:rio?.007:.014));
 vec3 air=night?vec3(.22,.25,.38):hour==1?vec3(.7,.82,.9):vec3(.95,.62,.48);
 lit=mix(lit,air,haze);
 lit+=exp(-length(dir-sun)*6.)*vec3(1.,.59,.23)*(night?.075:.53)*min(1.,dist*.072);
 lit=(lit-.32)*1.12+.32;
 outColor=vec4(lit,1.);
}`
// Keep the distinctive paving and main light cues when a software
// rasterizer is moving. Reapply detailed materials and shadows at rest.
const fastFragment=`#version 300 es
precision highp float;
uniform vec3 sun,eye;
uniform bool rio;
uniform int hour;
in vec3 xyz,base,side;
flat in int surface;
out vec4 outColor;
void main(){
 vec3 ray=xyz-eye;
 float dist=length(ray);
 vec3 dir=ray/dist;
 bool night=hour==3,day=hour==1;
 float l=length(dir-sun);
 if(surface==12){
   vec3 horizon=night?vec3(.42,.34,.48):day?vec3(.99,.967,.85):vec3(1.,.707,.498);
   vec3 top=night?vec3(.031,.058,.157):day?vec3(.12,.48,.77):hour==2?vec3(.255,.354,.663):vec3(.28,.55,.72);
   vec3 col=mix(horizon,top,1.-exp(-max(0.,dir.y)*3.1));
   col+=exp(-l*5.2)*(night?vec3(.14,.16,.29):vec3(.72,.49,.18));
   col+=vec3(.99,.97,.74)*(1.-smoothstep(.038,.041,l));
   outColor=vec4(col,1.);return;
 }
 vec3 n=dot(ray,side)>0.?-side:side;
 vec3 a=base;
 vec3 fill=night?vec3(.23,.275,.422):day?vec3(.67,.72,.83):vec3(.59,.53,.58);
 vec3 beam=night?vec3(.27,.29,.41):day?vec3(.63,.59,.48):vec3(1.07,.72,.41);
 vec3 air=night?vec3(.22,.25,.38):day?vec3(.7,.82,.9):vec3(.95,.62,.48);
 if(surface==4){
   vec2 tile=mat2(.707,.707,-.707,.707)*(xyz.xz-vec2(.5,0.))*.65;
   float ring=max(abs(fract(tile.x)-.5),abs(fract(tile.y)-.5));
   a*=mix(1.,.17,smoothstep(.28,.29,ring)*(1.-smoothstep(.48,.495,ring)));
 }
 if(surface==7){
   float u=abs(n.x)>.7?xyz.z:xyz.x;
   float slats=step(.28,fract(u*8.6))*step(.15,fract(xyz.y*2.7));
   a=mix(vec3(.19,.109,.094),a*.87,slats);
   a+=slats*vec3(1.,.55,.18)*(night?.26:.06);
 }
 if(surface==1){
   vec2 tile=vec2(xyz.x*1.36+mod(floor(xyz.z*2.35),2.)*.5,xyz.z*2.35);
   vec2 d=min(fract(tile),1.-fract(tile));
   a*=mix(.45+.42*smoothstep(0.,.041,min(d.x,d.y)),1.,smoothstep(9.,25.,dist));
 }
 if(surface==3)a=mix(vec3(.028,.325,.428),vec3(.06,.68,.675),smoothstep(-29.,-20.,xyz.x));
 vec3 lit=a*(fill*(.86+.19*n.y)+beam*max(0.,dot(n,sun))*.68);
 if(surface==2)lit+=vec3(.52,.175,.038)+vec3(1.,.55,.18)*(night?.86:.24);
 if(surface==14)lit=vec3(.93,.7,.41);
 lit=mix(air,lit,exp(-dist*(night?.008:rio?.007:.014)));
 lit+=exp(-l*6.)*vec3(1.,.59,.23)*(night?.075:.53)*min(1.,dist*.072);
 outColor=vec4((lit-.32)*1.12+.32,1.);
}`
const unit=a=>a.map(v=>v/Math.hypot(...a))
export const look=(yaw,pitch)=>{
  const {sin,cos}=Math,x=cos(yaw),z=sin(yaw),a=sin(pitch),b=cos(pitch)
  return [x,-a*z,z*b,0,b,a,-z,-a*x,x*b]
}
function link(g,v,f){
  const program=g.createProgram()
  for(const [type,src] of [[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){
    const sh=g.createShader(type)
    g.shaderSource(sh,src);g.compileShader(sh)
    if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh))
    g.attachShader(program,sh);g.deleteShader(sh)
  }
  g.linkProgram(program)
  if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program))
  return program
}
export function camera(canvas,mesh,rio){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:false,powerPreference:'low-power'})
  if(!gl)throw Error('WebGL2')
  const detail=link(gl,vertex,fragment)
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  const soft=!!info&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  const fast=soft?link(gl,vertex,fastFragment):null
  const map=link(gl,vertex,'#version 300 es\nprecision highp float; void main(){}')
  const size=innerWidth<600||soft?1024:2048
  const depth=gl.createTexture(),frame=gl.createFramebuffer()
  gl.bindTexture(gl.TEXTURE_2D,depth)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,size,size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
  for(const [key,val] of [[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,key,val)
  gl.bindFramebuffer(gl.FRAMEBUFFER,frame)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0)
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow format')
  function buffer(type,data){
    const v=gl.createBuffer()
    gl.bindBuffer(type,v);gl.bufferData(type,data,gl.STATIC_DRAW)
    return v
  }
  const b1=buffer(gl.ARRAY_BUFFER,mesh.vertices),b2=buffer(gl.ELEMENT_ARRAY_BUFFER,mesh.indices)
  for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===3?1:3,gl.FLOAT,false,40,i*12)}
  const uniform=(p,n)=>gl.getUniformLocation(p,n)
  gl.enable(gl.DEPTH_TEST)
  let last=-1,previous,signal
  const draw=()=>{gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_INT,0)}
  return {
    soft,
    busy(){return signal&&gl.clientWaitSync(signal,0,0)===gl.TIMEOUT_EXPIRED},
    render(pos,hour,clock,fov,aspect,moving=false){
      const program=soft&&moving?fast:detail
      if(last!==hour||previous!==program){
        const a=[-.12,.41,rio?-.47:.16,-.23][hour]
        const sun=unit([a,[.215,1.3,.215,.37][hour],1])
        const light=look(Math.atan2(-sun[0],-sun[2]),-Math.asin(sun[1]))
        if(last!==hour){
          gl.bindTexture(gl.TEXTURE_2D,null)
          gl.bindFramebuffer(gl.FRAMEBUFFER,frame)
          gl.viewport(0,0,size,size);gl.useProgram(map)
          gl.uniform1i(uniform(map,'pass'),1)
          gl.uniformMatrix3fv(uniform(map,'light'),false,light);draw()
          gl.bindFramebuffer(gl.FRAMEBUFFER,null)
        }
        gl.bindTexture(gl.TEXTURE_2D,depth);gl.useProgram(program)
        gl.uniformMatrix3fv(uniform(program,'light'),false,light)
        gl.uniform3fv(uniform(program,'sun'),sun)
        gl.uniform1i(uniform(program,'rio'),rio?1:0)
        gl.uniform1i(uniform(program,'hour'),hour)
        last=hour;previous=program
      }
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.uniform3fv(uniform(program,'eye'),[pos.x,pos.y,pos.z])
      gl.uniformMatrix3fv(uniform(program,'lens'),false,look(pos.yaw,pos.pitch))
      gl.uniform2f(uniform(program,'focus'),fov/aspect,fov)
      gl.uniform1f(uniform(program,'time'),clock)
      draw()
      if(signal)gl.deleteSync(signal)
      signal=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
      gl.flush()
    },
    close(){
      gl.deleteTexture(depth);gl.deleteFramebuffer(frame)
      gl.deleteBuffer(b1);gl.deleteBuffer(b2)
      if(signal)gl.deleteSync(signal)
      gl.deleteProgram(detail);if(fast)gl.deleteProgram(fast);gl.deleteProgram(map)
    }
  }
}
