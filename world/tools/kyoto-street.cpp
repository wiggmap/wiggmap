// Offline street photography. Build with build_kyoto_street.cjs.
// Orthogonal parallelograms in metres, x east, y up, z north. The exact
// same geometry and texture coordinates are queried by every camera ray.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>
#include <cstdlib>
using namespace std;
constexpr float PI=3.14159265359f;
struct V{
  float x,y,z;
  float operator[](int a)const{return a==0?x:a==1?y:z;}
  V operator+(V v)const{return {x+v.x,y+v.y,z+v.z};}
  V operator-(V v)const{return {x-v.x,y-v.y,z-v.z};}
  V operator*(float s)const{return {x*s,y*s,z*s};}
  V operator*(V s)const{return {x*s.x,y*s.y,z*s.z};}
  float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
  V cross(V b)const{return {y*b.z-b.y*z,z*b.x-x*b.z,x*b.y-y*b.x};}
  V unit()const{return *this*(1/sqrtf(dot(*this)));}
};
V lower(V a,V b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
V upper(V a,V b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
float sat(float v){return min(1.f,max(0.f,v));}
float frac(float v){return v-floorf(v);}
float sq(float v){return v*v;}
V lerp(V a,V b,float u){return a+(b-a)*u;}
struct RGBA{unsigned char r,g,b,a;V rgb()const{return {float(r),float(g),float(b)};}};
struct Image{
  int w,h;
  vector<RGBA> pixels;
  V sample(float u,float v,float *alpha=nullptr)const{
    float fx=sat(u)*(w-1.0001f),fy=sat(v)*(h-1.0001f);
    int x=int(fx),y=int(fy); fx-=x;fy-=y;
    const auto *r=&pixels[y*w+x],*s=r+w;
    if(alpha)*alpha=((1-fy)*(r[0].a*(1-fx)+r[1].a*fx)+fy*(s[0].a*(1-fx)+s[1].a*fx))/255.f;
    return lerp(lerp(r[0].rgb(),r[1].rgb(),fx),lerp(s[0].rgb(),s[1].rgb(),fx),fy);
  }
};
struct Tex{
  vector<Image> layers;
  void load(int w,int h){
    Image a={w,h,vector<RGBA>(w*h)};
    if(fread(a.pixels.data(),4,w*h,stdin)!=size_t(w*h))exit(2);
    layers.push_back(move(a));
    while(w>=6&&h>=6){
      w/=2;h/=2;
      const auto &last=layers.back();
      Image b={w,h,vector<RGBA>(w*h)};
      for(int y=0;y<h;y++)for(int x=0;x<w;x++){
        V sum={};float t=0;
        for(int p=0;p<4;p++){
          auto r=last.pixels[(2*y+p/2)*last.w+2*x+p%2];
          t+=r.a;sum=sum+r.rgb()*r.a;
        }
        V c=sum*(1/max(1.f,t));
        b.pixels[y*w+x]={(unsigned char)c.x,(unsigned char)c.y,(unsigned char)c.z,(unsigned char)(t/4)};
      }
      layers.push_back(move(b));
    }
  }
  const Image &level(float foot)const{
    int l=0;
    while(foot>2.65f&&l+1<(int)layers.size()){foot*=.5f;l++;}
    return layers[l];
  }
};
vector<Tex> tex;
struct Panel{
  V o,u,v,n,lo,hi;
  int texture,type;
  float gain,density;
  void init(){
    n=u.cross(v).unit();
    lo=lower(lower(o,o+u),lower(o+v,o+u+v));hi=upper(upper(o,o+u),upper(o+v,o+u+v));
    density=tex[texture].layers[0].w/sqrtf(u.dot(u));
    u=u*(1/u.dot(u));v=v*(1/v.dot(v));
  }
};
vector<Panel> panels;
struct Node{V lo,hi;int begin,end,l=-1,r=-1,axis=0;};
vector<Node> nodes;
int build(int start,int end){
  int id=int(nodes.size());
  Node n={panels[start].lo,panels[start].hi,start,end};
  for(int i=start+1;i<end;i++){
    n.lo=lower(n.lo,panels[i].lo);n.hi=upper(n.hi,panels[i].hi);
  }
  nodes.push_back(n);
  if(end-start>4){
    V size=n.hi-n.lo;
    int a=n.axis=size.z>max(size.x,size.y)?2:size.x>size.y?0:1;
    int mid=(start+end)/2;
    nth_element(panels.begin()+start,panels.begin()+mid,panels.begin()+end,[a](const Panel&p,const Panel&q){
      return p.lo[a]+p.hi[a]<q.lo[a]+q.hi[a];
    });
    n.l=build(start,mid);n.r=build(mid,end);nodes[id]=n;
  }
  return id;
}
struct Ray{
  V o,d,inv;
  float mind,maxd,pixel;
  Ray(V o,V d,float pixel,float mind=.001f,float maxd=500):o(o),d(d),
     inv({1/(d.x+1e-14f),1/(d.y+1e-14f),1/(d.z+1e-14f)}),mind(mind),maxd(maxd),pixel(pixel){}
  V color;float alpha=0;
  void shoot(int id){
    auto &b=nodes[id];
    V a=(b.lo-o)*inv,c=(b.hi-o)*inv,p=lower(a,c),q=upper(a,c);
    if(max(max(p.x,p.y),max(p.z,mind))>min(min(q.x,q.y),min(q.z,maxd))+.00001f)return;
    if(b.l>=0){
      bool right=d[b.axis]<0;
      shoot(right?b.r:b.l);shoot(right?b.l:b.r);return;
    }
    for(int k=b.begin;k<b.end;k++){
      auto &f=panels[k];
      const float dot=f.n.dot(d);
      if(fabsf(dot)<.00001f)continue;
      float t=f.n.dot(f.o-o)/dot;
      if(t>=maxd||t<=mind)continue;
      V r=o+d*t-f.o;
      float u=r.dot(f.u),v=r.dot(f.v);
      if(u<0||u>1||v<0||v>1)continue;
      const auto &m=tex[f.texture].level(t*pixel*f.density/sqrtf(fabsf(dot)));
      float op;V rgb=m.sample(u,v,&op);
      if(f.type==2){
        float fade=sat(min(min(v*4,(1-v)*10),min(u,1-u)*7));
        op*=fade*fade*(3-2*fade);
      }
      if(f.type==4)op*=sat(min(min(v,1-v)*10,min(u,1-u)*5));
      if(op<.1f)continue;
      if(f.type==1||f.type==5){ // Shafts of late sun, shadow under the eave and by the posts
        float s=o.z+d.z*t;
        float light=.92f+.08f*sinf(s*1.1f+.5f*v)+.065f*sinf(s*.63f+v*1.7f);
        light*=.6f+.4f*sat(min(u,1-u)*40);
        light*=.62f+.38f*sat(v*6);
        light*=.56f+.44f*sat((1-v)*10);
        rgb=rgb*light;
      }
      maxd=t;color=rgb*f.gain;alpha=op;
    }
  }
};
V sky(V r){
  float u=frac(.5f+atan2f(r.x,r.z)/ (2*PI)),v=.5f-asinf(clamp(r.y,-1.f,1.f))/PI;
  return tex[0].layers[0].sample(u,v);
}
V scene(V eye,V r,float pixel,float mind=.001f,int layers=0){
  Ray ray(eye,r,pixel,mind);ray.shoot(0);
  if(!ray.alpha)return sky(r);
  float fog=sat((ray.maxd-4)*.005f);
  V a=lerp(ray.color,{175,149,136},fog*.62f);
  if(ray.alpha>=.98f||layers>=4)return a;
  return lerp(scene(eye,r,pixel,ray.maxd+.0001f,layers+1),a,ray.alpha);
}
float noise(int x,int y){
  unsigned v=(unsigned(x)*235811u+unsigned(y)*616243u)*861977u;
  v=(v^(v>>16))*321241u;
  return ((v^(v>>16))&65535)/65535.f;
}
struct Light{float x,z,r;};
vector<Light> lights,shadow;
V sun={.174f,.32f,.931f};
V road(V eye,V r,float t,float pixel){
  V p=eye+r*t;
  float x=p.x,z=p.z;
  float u=frac(x/6.56f+.5f),v=frac(.884f-z/8.35f);
  auto &surface=tex[1].level(t*pixel*170);
  V ground=surface.sample(u,v);
  float grain=ground.y/88,occlusion=1;
  float perturb=.45f*(noise(floorf(x*70),floorf(z*146))-.5f)+.21f*(noise(floorf(x*21),floorf(z*56))-.5f);
  float average=.026f*perturb+.009f*(grain-1);
  float edge=sat((abs(x)-1.9f)/1.35f);
  float shade=.85f+.07f*sinf(z*1.48f+2*x)+.05f*sinf(z*.64f-x);
  shade*=1-.26f*edge;
  for(const auto &q:shadow){
    float d2=(sq(x-q.x)+sq(z-q.z))/sq(q.r);
    if(d2<6)occlusion*=1-.88f/sq(1+d2);
  }
  V wet=ground*V{.86f,.86f,.93f}*shade;
  if(fabsf(x)<5){
    V reflection=V{r.x+average,-r.y+average*.75f,r.z+average}.unit();
    V a=scene(p+V{0,.001f,0},reflection,max(.005f,pixel*2));
    float spec=sat(.106f+.29f*sq(1+r.y)+.09f*perturb)*sat(grain*1.4f);
    wet=lerp(wet,a*1.22f,spec);
    float ridge=expf(-sq((r.x-.174f+average)*7.5f)-sq((r.y+.32f)*4.6f));
    wet=wet+V{94,66,34}*(ridge*sq(min(1.6f,grain))*(1+1.1f*perturb));
  }
  for(const auto &q:lights){
    if(abs(z-q.z)>4)continue;
    float dx=x-q.x*.86f,dz=z-q.z;
    wet=wet+V{72,38,10}*(q.r*grain/(1+sq(dx*2.9f)+sq(dz*.88f)));
  }
  return wet*occlusion;
}
V photo(V eye,V r,float pixel){
  if(r.y<-.001f){
    float t=-eye.y/r.y;
    Ray ray(eye,r,pixel,.001f,t);
    ray.shoot(0);
    if(!ray.alpha)return road(eye,r,t,pixel);
    if(ray.alpha>.98f)return lerp(ray.color,{177,149,136},sat((ray.maxd-4)*.003f));
    return lerp(road(eye,r,t,pixel),ray.color,ray.alpha);
  }
  return scene(eye,r,pixel);
}
float readF(){float f;if(fread(&f,4,1,stdin)!=1)exit(3);return f;}
V readV(){return {readF(),readF(),readF()};}
unsigned char channel(float c){return (unsigned char)clamp(c+.5f,0.f,255.f);}
int main(){
  int count=int(readF());
  tex.resize(count);
  for(auto &t:tex){int w=int(readF()),h=int(readF());t.load(w,h);}
  count=int(readF());
  for(int i=0;i<count;i++){
    Panel q={};q.o=readV();q.u=readV();q.v=readV();
    q.texture=int(readF());q.type=int(readF());q.gain=readF();
    q.init();panels.push_back(q);
  }
  const vector<Panel> original=panels;
  for(auto &set:{&lights,&shadow}){
    int n=int(readF());
    for(int i=0;i<n;i++)set->push_back({readF(),readF(),readF()});
  }
  count=int(readF());
  for(int i=0;i<count;i++){
    V eye=readV();
    {
      panels=original;nodes.clear();
      // From a threshold look through the near shopfront, keeping the
      // opposite elevation, its furniture and all the reflections intact.
      if(eye.x!=0)panels.erase(remove_if(panels.begin(),panels.end(),[eye](const Panel& p){
        return p.type==5&&p.o.x*eye.x>0;
      }),panels.end());
      for(auto &q:panels)if(q.type==3){
        const float span=1/sqrtf(q.u.dot(q.u));
        float anchor=q.gain;
        // A plant's trunk stays fixed. Turn the leaf volume around its
        // vertical axis so it cannot disappear when viewed end-on.
        V base=q.o+q.u*(span*span*anchor);
        V to=base-eye;
        V side=V{to.z,0,-to.x}.unit();
        q.u=side*span;q.o=base-q.u*anchor;
        q.v=q.v*(1/q.v.dot(q.v));q.gain=1;q.init();
      }
      build(0,panels.size());
    }
    int w=int(readF()),h=int(readF()),aa=int(readF());
    float yaw=readF(),tilt=readF();
    bool pano=readF()>0;
    int interior=int(readF()),fabric=int(readF()),insideDetail=int(readF());
    V front={sinf(yaw)*cosf(tilt),sinf(tilt),cosf(yaw)*cosf(tilt)};
    V right={cosf(yaw),0,-sinf(yaw)},up=front.cross(right);
    float f=tanf(PI*37.5f/180),pixel=pano?2*PI/w:2*f/h;
    vector<unsigned char> data(3*w*h);
    #pragma omp parallel for schedule(dynamic,8) num_threads(2)
    for(int y=0;y<h;y++)for(int x=0;x<w;x++){
      V acc={};
      for(int k=0;k<aa;k++){
        float u=(x+.5f+(aa==2?(k?.244f:-.244f):0))/w-.5f;
        float v=.5f-(y+.5f+(aa==2?(k?.205f:-.205f):0))/h;
        V r=pano?V{sinf(2*PI*u)*cosf(PI*v),sinf(PI*v),cosf(2*PI*u)*cosf(PI*v)}:
          (front+right*(3.2f*f*u)+up*(2*f*v)).unit();
        // View from behind the curtain. Preserve the indoor hemisphere
        // but open a rectangular aperture onto the physical street.
        if(interior>=0){
          const float outward=eye.x<0?r.x:-r.x;
          const float hor=fabsf(r.z),head=eye.x<0?.54f:.66f;
          if(outward<=0||hor>4.08f*outward||r.y>1.82f*outward||-r.y>2.66f*outward){
            float U=frac(.5f+atan2f(r.x,r.z)/(2*PI)),T=.5f-asinf(clamp(r.y,-1.f,1.f))/PI;
            acc=acc+(insideDetail>=0?tex[insideDetail].layers[0].sample(u+.5f,.5f-v):tex[interior].layers[0].sample(U,T));
            continue;
          }
          const float a=r.z/outward,b=r.y/outward;
          if(fabsf(a)>3.65f||b>1.62f||b<-2.55f){
            float p=frac(113.f*a+5.f*b);
            acc=acc+V{49,30,19}*(.85f+.14f*p+.2f*cosf(28*a));continue;
          }
          float fold=frac(a*1.35f+.5f);
          float hem=head+.021f*sq(fold*2-1)+.01f*cosf(a*5);
          if(b>hem&&fold>.008f){
            V cloth=tex[fabric].level(pixel*810).sample(fold,sat(1.f-(b-hem)*2.1f));
            acc=acc+cloth*(.96f+.047f*cosf(3*a)-.1f*fabsf(a));continue;
          }
        }
        V c=photo(eye,r,pixel);
        c=c*V{1.04f,1.055f,1.09f}+V{1,1,2};
        float dist=1-r.dot(sun);
        c=c+V{30,16,6}*(.0028f/(.003f+max(0.f,dist)));
        acc=acc+c;
      }
      V rgb=acc*(1.f/aa);
      int j=3*(y*w+x);data[j]=channel(rgb.x);data[j+1]=channel(rgb.y);data[j+2]=channel(rgb.z);
    }
    fwrite(data.data(),1,data.size(),stdout);fflush(stdout);
  }
}
