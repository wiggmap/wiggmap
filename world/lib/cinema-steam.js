// Translucent steam at an authored point above the pan. Two crossed
// planes, sampled in metres, share the depth test of the counter. They
// never change the depth buffer or morph the cook's face and hands.
export function vapor({point,shader,gl,common}){
  const program=shader(common+`
uniform vec3 origin;
out vec2 v;
void main(){
  int i=gl_VertexID%6;
  vec2 q=vec2(i==1||i==2||i==4?1.:-1.,i==2||i==4||i==5?1.:0.);
  v=q;
  vec3 p=origin+vec3(gl_VertexID<6?q.x*.21:.0,q.y*.58,gl_VertexID<6?.0:q.x*.21);
  p.y+=p.z*slope;
  gl_Position=project(p-eye);
}`,common+`
in vec2 v;
uniform float time;
out vec4 color;
float noise21(vec2 p){
  vec3 k=fract(p.xyx*vec3(.1031,.103,.0973));
  k+=dot(k,k.yzx+33.33);
  return fract((k.x+k.y)*k.z);
}
float noise(vec2 p){
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(noise21(i),noise21(i+vec2(1,0)),u.x),
             mix(noise21(i+vec2(0,1)),noise21(i+vec2(1,1)),u.x),u.y);
}
void main(){
  float y=v.y,t=time*.77;
  vec2 p=vec2(v.x*.92+.27*sin(4.*y-t),y*2.-t);
  float veil=noise(p*2.35)+.49*noise(p*5.2+vec2(1,t*.3));
  float width=.38+.46*y;
  float x=v.x+.57*(veil-.75)+.24*sin(4.*y-1.6*t);
  float k=exp(-x*x/(width*width))*(1.-smoothstep(.65,1.,abs(v.x)));
  k*=smoothstep(.0,.13,y)*(1.-smoothstep(.18,.98,y));
  k*=smoothstep(.42,1.3,veil);
  color=vec4(vec3(.99,.961,.91),.22*k);
}`)
  return (aim,t)=>{
    aim(program)
    gl.uniform1f(program.u('time'),t)
    gl.uniform3fv(program.u('origin'),point)
    gl.depthMask(false)
    gl.drawArrays(gl.TRIANGLES,0,12)
    gl.depthMask(true)
  }
}
