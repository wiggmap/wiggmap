// A living scene. One picture, one depth map, one small WebGL program.
// The depth map moves every pixel according to its distance, so the visitor
// can lean, look around and step forward inside the picture. A city provides
// scenes, choices and sourced figures (see living-bangkok.js). A scene may
// also provide `clip`, a short silent loop that replaces its still picture.
import {$,$$,t,lang,icon,esc,db,store,saved,parent} from './catalog.js'
import {reduce} from './planet.js'
import {quiet} from './wind.js'
import {climate,numeric} from './facts.js'
import {plan} from './plan.js'
import {scripts} from './living-cities.js'
import {ending} from './living-end.js'
import {ambience} from './living-sound.js'


const vert=`attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`
const frag=`precision highp float;
varying vec2 v;uniform sampler2D img,map;uniform vec2 at,span,eye,mid;uniform float time,zoom,light,focal;uniform vec4 plume;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float cloud(vec2 p){return noise(p)*.55+noise(p*2.1+3.)*.3+noise(p*4.3)*.15;}
vec2 back(vec2 uv,float d){return mid+(uv-mid-eye*(d-focal))/(1.+zoom*d);}
void main(){
  vec2 uv=at+vec2(v.x,1.-v.y)*span;
  // March from the nearest layer to the farthest; stop at the first surface.
  float d=1.;vec2 q=back(uv,1.);float last=1.;
  for(int i=0;i<30;i++){if(texture2D(map,q).r>=d)break;last=d;d-=1./30.;q=back(uv,d);}
  for(int i=0;i<4;i++){float m=(d+last)*.5;vec2 k=back(uv,m);if(texture2D(map,k).r>=m){d=m;q=k;}else last=m;}
  vec3 m=texture2D(map,q).rgb;
  float near=.35+q.y;
  vec2 wave=vec2(sin(q.y*95./near+time*1.9)+.6*sin(q.x*41.+time*1.3),sin(q.x*63.+q.y*48.-time*2.3))*.0021*near;
  q+=wave*m.g;
  vec3 c=texture2D(img,clamp(q,.001,.999)).rgb;
  float flick=.86+.14*noise(vec2(time*3.1,2.))+.05*sin(time*13.);
  c+=c*m.b*(flick-.72)*1.15;
  if(plume.w>0.){
    vec2 s=(uv-plume.xy-eye*(plume.z*0.+.35))*vec2(1.78,1.);
    float h=-s.y/plume.z;
    if(h>0.&&h<1.){
      float drift=(cloud(vec2(h*3.-time*.55,time*.12))-.5)*.5*h;
      float body=smoothstep(.17+h*.3,.0,abs(s.x/plume.z-drift));
      float puff=smoothstep(.34,.8,cloud(vec2(s.x*15./plume.z*.32,h*4.-time*.8)));
      c=mix(c,vec3(1.,.96,.9),body*puff*(1.-h)*smoothstep(0.,.12,h)*plume.w);
    }
  }
  vec2 e=v-.5;c*=1.-dot(e,e)*.42;
  c+=(hash(v*917.+fract(time))-.5)*.018;
  gl_FragColor=vec4(mix(c,vec3(1.,.93,.8),light),1.);
}`

function program(gl){
  const build=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
  const p=gl.createProgram()
  gl.attachShader(p,build(gl.VERTEX_SHADER,vert));gl.attachShader(p,build(gl.FRAGMENT_SHADER,frag))
  gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  gl.useProgram(p)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
  const corner=gl.getAttribLocation(p,'p')
  gl.enableVertexAttribArray(corner);gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0)
  const u=Object.fromEntries(['img','map','at','span','eye','mid','time','zoom','light','focal','plume'].map(k=>[k,gl.getUniformLocation(p,k)]))
  gl.uniform1i(u.img,0);gl.uniform1i(u.map,1)
  return u
}
function texture(gl,unit){
  const x=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,x)
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)
  return x
}
// Read as data, so that a page kept in a frame may still use it as a texture.
const picture=async src=>{
  const answer=await fetch(src)
  if(!answer.ok)throw Error(src)
  const url=URL.createObjectURL(await answer.blob())
  try{return await new Promise((ok,no)=>{const i=new Image();i.decoding='async';i.onload=()=>ok(i);i.onerror=no;i.src=url})}
  finally{setTimeout(()=>URL.revokeObjectURL(url),1000)}
}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const ease=x=>1-(1-x)**3

// Owns the camera. The page above it only knows scenes and projected points.
export function stageView(host,{still}){
  const canvas=document.createElement('canvas'),plate=new Image()
  canvas.className='lv-canvas';plate.className='lv-plate';plate.alt=''
  host.append(plate,canvas)
  let gl,u,tex,map
  if(!still)try{
    gl=canvas.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power'})
    if(gl){u=program(gl);tex=texture(gl,0);map=texture(gl,1)}
  }catch(e){console.warn(e);gl=null}
  canvas.hidden=!gl
  let scene,depth,clip,raf,dead=false,ratio=16/9,scale=Math.min(devicePixelRatio||1,1.5)
  let pan={x:.5,y:.5},aim={x:.5,y:.5},lean={x:0,y:0},tilt={x:0,y:0},zoom=0,light=0,move,slow=0,then=0,onframe=()=>{}
  let span=[1,1],at=[0,0],eye=[0,0]
  const focal=.32
  const layout=()=>{
    const w=host.clientWidth||1,h=host.clientHeight||1,screen=w/h
    const over=.93
    span=screen>ratio?[over,over*ratio/screen]:[over*screen/ratio,over]
    if(gl){
      const cw=Math.round(w*scale),ch=Math.round(h*scale)
      if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;gl.viewport(0,0,cw,ch)}
    }
  }
  const project=(x,y,d)=>{
    const px=.5+(x-.5)*(1+zoom*d)+eye[0]*(d-focal),py=.55+(y-.55)*(1+zoom*d)+eye[1]*(d-focal)
    return [(px-at[0])/span[0],(py-at[1])/span[1]]
  }
  function draw(now){
    if(dead)return
    raf=requestAnimationFrame(draw)
    const dt=Math.min(60,now-then||16);then=now
    if(document.hidden||!scene||paused&&!move)return
    // Drop resolution before dropping frames on a modest device.
    if(gl&&dt>30&&!move){if(++slow>40&&scale>.6){scale*=.8;slow=0;layout()}}else slow=Math.max(0,slow-1)
    const k=1-Math.exp(-dt/150)
    for(const a of ['x','y']){pan[a]+=(aim[a]-pan[a])*k;tilt[a]+=(lean[a]-tilt[a])*k}
    if(move){
      const x=clamp((now-move.from)/move.ms,0,1)
      move.step(x)
      if(x===1){const {end}=move;move=null;end()}
    }
    const free=[1-span[0],1-span[1]]
    at=[free[0]*pan.x,free[1]*pan.y]
    const idle=still?0:1
    eye=[(tilt.x*.036+(pan.x-.5)*.03+Math.sin(now/2900)*.0065*idle)*-1,(tilt.y*.02+Math.cos(now/3700)*.004*idle)*-1]
    if(gl){
      if(clip&&clip.readyState>1){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,clip)}
      const s=scene.steam||[0,0,1,0]
      gl.uniform2fv(u.at,at);gl.uniform2fv(u.span,span);gl.uniform2fv(u.eye,eye);gl.uniform2f(u.mid,.5,.55)
      gl.uniform1f(u.time,now/1000%1000);gl.uniform1f(u.zoom,zoom);gl.uniform1f(u.light,light);gl.uniform1f(u.focal,focal);gl.uniform4fv(u.plume,s)
      gl.drawArrays(gl.TRIANGLES,0,3)
    }else{
      const w=host.clientWidth/span[0],h=host.clientHeight/span[1]
      plate.style.cssText=`width:${w}px;height:${h}px;transform:translate(${-at[0]*w}px,${-at[1]*h}px)`
      eye=[0,0]
    }
    onframe(project)
  }
  const animate=(ms,step)=>new Promise(end=>{if(still){step(1);end()}else move={from:performance.now(),ms,step,end}})
  async function load(next){
    const [a,b]=await Promise.all([picture(next.image),gl?picture(next.depth):null])
    return {next,a,b}
  }
  function install({next,a,b}){
    scene=next;ratio=a.naturalWidth/a.naturalHeight
    clip?.pause();clip=null
    if(gl){
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,a)
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,map);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,b)
      if(next.clip){
        clip=document.createElement('video')
        Object.assign(clip,{src:next.clip,muted:true,loop:true,playsInline:true})
        clip.play().catch(()=>{clip=null})
      }
    }else plate.src=next.image
    aim={x:next.look??.5,y:.5};pan={...aim};lean={x:0,y:0};tilt={x:0,y:0}
    layout()
  }
  let ready,paused=false
  const observer=new ResizeObserver(layout);observer.observe(host)
  let grip
  const down=e=>{if(e.target.closest('button,a,input,.lv-card,.lv-note'))return;grip={x:e.clientX,y:e.clientY,px:aim.x,py:aim.y};host.setPointerCapture?.(e.pointerId);host.classList.add('held')}
  const slide=e=>{
    const x=e.clientX/host.clientWidth-.5,y=e.clientY/host.clientHeight-.5
    if(e.pointerType==='mouse'||grip)lean={x:clamp(x*2,-1,1),y:clamp(y*2,-1,1)}
    if(!grip)return
    const free=Math.max(.02,1-span[0])
    aim.x=clamp(grip.px-(e.clientX-grip.x)/host.clientWidth*span[0]/free,0,1)
    aim.y=clamp(grip.py-(e.clientY-grip.y)/host.clientHeight,0,1)
  }
  const up=e=>{grip=null;host.classList.remove('held');if(e.pointerType!=='mouse')lean={x:0,y:0}}
  host.addEventListener('pointerdown',down);host.addEventListener('pointermove',slide)
  host.addEventListener('pointerup',up);host.addEventListener('pointercancel',up)
  raf=requestAnimationFrame(draw)
  return {
    flat:!gl,
    frame(f){onframe=f},
    preload(next){ready={id:next.id,job:load(next).catch(()=>null)}},
    async show(next,first=false){
      const job=ready?.id===next.id?ready.job:load(next)
      if(!first)await animate(460,x=>{zoom=.62*x*x*x;light=clamp((x-.55)/.45,0,1)*.96})
      const data=await job||await load(next)
      if(dead)return
      install(data)
      await animate(first?1200:720,x=>{const y=ease(x);zoom=-.1*(1-y);light=(1-y)*(first?.7:.96)})
      zoom=0;light=0
    },
    pause(on){paused=on},
    nudge(x,y){aim.x=clamp(aim.x+x,0,1);aim.y=clamp(aim.y+y,0,1);lean={x:clamp(x*12,-1,1),y:clamp(y*6,-1,1)};setTimeout(()=>{lean={x:0,y:0}},380)},
    close(){dead=true;cancelAnimationFrame(raf);observer.disconnect();clip?.pause();gl?.getExtension('WEBGL_lose_context')?.loseContext()}
  }
}

// Where this tab left each city, so that Back returns to the same moment.
const here={}
export async function living({mount,p,go,notify,share}){
  const {script}=await scripts[p.id]()
  if(!mount.isConnected)return
  const still=reduce.matches||quiet()||new URL(location.href).searchParams.has('lite')
  const key='living-'+p.id,last=script.scenes.length
  const known=store.read(key,null)
  const picks={}
  for(const s of script.scenes)if(s.options?.some(o=>o.id===known?.[s.id]))picks[s.id]=known[s.id]
  // The furthest moment with every earlier decision made. Older notes had none.
  const made=script.scenes.findIndex(s=>!picks[s.id]),limit=made<0?last:made
  const at=Number.isInteger(known?.step)?Math.min(known.step,limit):limit
  const home=db[plan.origin]?.zone?db[plan.origin]:db.paris
  const cash=n=>Math.round(n).toLocaleString(lang)+' '+script.sign
  const euro=n=>(n/script.rate).toLocaleString(lang,{style:'currency',currency:'EUR',maximumFractionDigits:n&&n/script.rate<10?2:0,minimumFractionDigits:n&&n/script.rate<10?2:0})
  mount.innerHTML=`<div class="lv" tabindex="-1">
    <div class="lv-view" aria-hidden="true"></div><div class="lv-shade"></div>
    <div class="lv-spots"></div>
    <header class="lv-bar"><button class="lv-back" data-open="${p.id}">${icon('arrow-left',18)}${esc(p.name)}</button>
      <ol class="lv-steps">${script.scenes.map(s=>`<li data-step="${s.id}"><span>${s.hour}</span></li>`).join('')}</ol>
      <div class="lv-side"><output class="lv-wallet"></output><button class="lv-sound" aria-pressed="false" aria-label="${t('Ambiance sonore','Ambient sound','Sonido ambiente')}">${icon('audio-lines',19)}</button></div></header>
    <aside class="lv-note" hidden></aside>
    <p class="lv-said" aria-hidden="true"></p>
    <section class="lv-card" aria-live="polite"></section>
    <small class="lv-legal">${t('Décor IA · Scénario fictif','AI scenery · Fictional story','Decorado IA · Historia ficticia')}</small>
  </div>`
  const root=$('.lv',mount),card=$('.lv-card',root),note=$('.lv-note',root),spots=$('.lv-spots',root),said=$('.lv-said',root)
  const view=stageView($('.lv-view',root),{still}),sound=ambience()
  root.classList.toggle('flat',view.flat)
  let index=0,busy=false,closed=false,hint,echo=''
  const remember=()=>store.write(key,{...picks,step:index})
  const keep=()=>{here[p.id]=index;remember()}
  // Only what has already happened counts: waking up has cost nothing yet.
  const total=()=>script.sums(Object.fromEntries(script.scenes.slice(0,index).filter(s=>picks[s.id]).map(s=>[s.id,picks[s.id]]).concat(index&&picks.home?[['home',picks.home]]:[])))
  function wallet(){
    const s=total()
    $('.lv-wallet',root).innerHTML=`<small>${t('Aujourd’hui','Today','Hoy')}</small><b>${cash(s.spent)}</b><small>${euro(s.spent)}</small>`
    $$('[data-step]',root).forEach((el,i)=>{el.className=i<index?'past':i===index?'now':'';if(i===index)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')})
  }
  const cite=f=>f.source?`<a href="${esc(f.source.href)}" target="_blank" rel="noopener noreferrer">${esc(f.source.name)} ${icon('arrow-up-right',13)}</a><small>${esc(f.source.when)}</small>`:`<small>${t('Hypothèse du scénario','Story assumption','Hipótesis de la historia')}</small>`
  function shut(){note.hidden=true;$$('[aria-expanded=true]',root).forEach(b=>b.ariaExpanded='false')}
  function tell(f,button){
    const same=button?.ariaExpanded==='true'
    shut();if(same)return
    button?.setAttribute('aria-expanded','true')
    note.innerHTML=`<button class="lv-close" aria-label="${t('Fermer','Close','Cerrar')}">${icon('x',17)}</button><b>${esc(f.label)}</b>${f.big?`<strong>${esc(f.big)}</strong>`:''}<p>${esc(f.text)}</p><footer>${cite(f)}</footer>`
    note.hidden=false
    $('.lv-close',note).onclick=()=>{shut();button?.focus({preventScroll:true})}
  }
  const context={p,home,cash,euro,climate:climate(p),numeric,picks,sums:total}
  const read=x=>typeof x==='function'?x(context):x
  function place(project){
    const w=stageBox.clientWidth,h=stageBox.clientHeight,cover=card.offsetTop,edge=card.offsetLeft+card.offsetWidth,barBase=bar.offsetHeight+30
    for(const b of spots.children){
      const [x,y]=project(+b.dataset.x,+b.dataset.y,+b.dataset.d)
      const off=x<.03||x>.97||y<.02||y>.93||(w<761&&y*h>cover-20)
      b.classList.toggle('off',off)
      b.classList.toggle('flip',x*w+b.offsetWidth>w)
      // Keep the target clear of the hours at the top.
      // On a wide screen, a target behind the words steps to their right.
      const hidden=w>760&&x*w<edge+8&&y*h>cover-34
      b.style.transform=`translate(${hidden?edge+30:x*w}px,${Math.max(y*h,barBase)}px)`
    }
  }
  view.frame(place)
  const stageBox=$('.lv-view',root),bar=$('.lv-bar',root)
  function paint(){
    const s=script.scenes[index]
    root.dataset.scene=s.id
    shut();wallet()
    const facts=s.facts.map(f=>({...f,label:read(f.label),big:read(f.big),text:read(f.text)}))
    spots.innerHTML=facts.map((f,i)=>`<button data-fact="${i}" data-x="${f.at[0]}" data-y="${f.at[1]}" data-d="${f.at[2]}" aria-expanded="false" class="off"><i></i><span>${esc(f.label)}</span></button>`).join('')
    card.className='lv-card'
    card.innerHTML=`<small class="lv-hour">${s.hour} · ${esc(read(s.place))}</small>${echo?`<p class="lv-echo">${esc(echo)}</p>`:''}<h1 tabindex="-1">${esc(read(s.title))}</h1><p>${esc(read(s.text))}</p>
      <div class="lv-facts">${facts.map((f,i)=>`<button data-fact="${i}" aria-expanded="false">${icon('info',15)}${esc(f.label)}</button>`).join('')}</div>
      <div class="lv-options">${s.options.map(o=>`<button data-pick="${o.id}" aria-pressed="${picks[s.id]===o.id}"><span><b>${esc(read(o.label))}</b><small>${esc(read(o.cost))}</small></span>${icon('arrow-right',19)}</button>`).join('')}</div>
      ${index?`<button class="lv-undo">${icon('arrow-left',15)}${t('Étape précédente','Previous step','Paso anterior')}</button>`:''}`
    $$('[data-fact]',root).forEach(b=>b.onclick=()=>tell(facts[+b.dataset.fact],b))
    $$('[data-pick]',card).forEach(b=>b.onclick=()=>choose(s,b.dataset.pick))
    if(index)$('.lv-undo',card).onclick=()=>{echo='';travel(index-1)}
    sound.play(s.sound)
    const next=script.scenes[index+1]
    if(next)view.preload(next)
    clearTimeout(hint)
    if(!index&&!at)hint=setTimeout(()=>root.classList.add('hint'),1900)
  }
  async function travel(to,first=false){
    if(busy)return
    busy=true;root.classList.add('moving');root.classList.remove('hint','closing');shut()
    index=to
    await view.show(script.scenes[to],first)
    if(closed)return
    view.pause(false);keep();paint();root.classList.remove('moving');busy=false
    if(!first)$('h1',card).focus({preventScroll:true})
  }
  // The reply accompanies the move to the next moment, then stays on its card.
  async function choose(s,id){
    if(busy)return
    picks[s.id]=id
    echo=read(s.options.find(o=>o.id===id).after)||''
    if(index===last-1){index=last;finish();return}
    said.textContent=echo
    index++;wallet();index--
    travel(index+1)
  }
  function resume(){
    const done=at===last,hour=script.scenes[Math.min(at,last-1)].hour
    root.dataset.scene='resume'
    card.className='lv-card'
    card.innerHTML=`<h1 tabindex="-1">${done?t('Ton mardi est déjà passé.','Your Tuesday is already over.','Tu martes ya pasó.'):t('Ta journée t’attend.','Your day is waiting.','Tu día te espera.')}</h1>
      <p>${done?t('Tu peux relire ton bilan ou tout recommencer.','You can go back to your summary or start again.','Puedes volver a tu balance o empezar de nuevo.'):t(`Tu en étais à ${hour}.`,`You had reached ${hour}.`,`Ibas por las ${hour}.`)}</p>
      <div class="lv-options"><button data-resume><span><b>${done?t('Voir mon bilan','See my summary','Ver mi balance'):t('Reprendre','Carry on','Continuar')}</b></span>${icon('arrow-right',19)}</button>
      <button data-restart><span><b>${t('Recommencer','Start again','Empezar de nuevo')}</b></span>${icon('rotate-ccw',18)}</button></div>`
    $('[data-resume]',card).onclick=()=>done?finish():travel(at)
    $('[data-restart]',card).onclick=()=>{for(const k of Object.keys(picks))delete picks[k];travel(0)}
  }
  function finish(){
    shut();spots.replaceChildren();root.classList.remove('moving','hint');root.classList.add('closing');root.dataset.scene='end'
    index=script.scenes.length;keep();wallet()
    view.pause(true)
    ending({card,p,script,picks,context,read,cite,remember,wallet,go,notify,share,again(){
      for(const k of Object.keys(picks))delete picks[k]
      remember();view.pause(false);travel(0)
    }})
  }
  $('.lv-sound',root).onclick=e=>{const on=sound.toggle();e.currentTarget.ariaPressed=String(on);if(on&&script.scenes[index])sound.play(script.scenes[index].sound)}
  const keys=e=>{
    if(e.target.matches('input')||busy)return
    const step={ArrowLeft:[-.09,0],ArrowRight:[.09,0],ArrowUp:[0,-.15],ArrowDown:[0,.15]}[e.key]
    if(step&&index<script.scenes.length){e.preventDefault();view.nudge(...step)}
    if(e.key==='Escape'&&!note.hidden){e.stopPropagation();shut()}
  }
  root.addEventListener('keydown',keys)
  root.addEventListener('pointerdown',()=>root.classList.remove('hint'))
  const back=here[p.id]
  if(back!=null&&back<=limit){
    index=back
    if(back===last){await view.show(script.scenes[last-1],true);if(!closed)finish()}
    else travel(back,true)
  }else if(at>0){
    index=at
    root.classList.add('moving')
    await view.show(script.scenes[Math.min(at,last-1)],true)
    if(!closed){root.classList.remove('moving');wallet();resume()}
  }else travel(0,true)
  return ()=>{closed=true;clearTimeout(hint);view.close();sound.close()}
}
