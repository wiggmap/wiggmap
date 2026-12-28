// Three dated photographs at two sites. A cut links viewpoints, not coordinates.
// Media, licence checks and editorial sources are recorded in pistes-kyoto.md.
import {t,lang,icon,esc,names} from './catalog.js'

const pi=Math.PI, turn=pi*2
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
const sources=[
  ['https://kunishitei.bunka.go.jp/heritage/detail/401/1739',t('Agence japonaise des affaires culturelles','Agency for Cultural Affairs, Japan','Agencia de Asuntos Culturales de Japón')],
  ['https://ja.kyoto.travel/tourism/single01.php?category_id=8&tourism_id=852','Kyoto City Tourism Association'],
  ['https://www.japan.travel/en/spot/1142/','Japan National Tourism Organization']
]
const shots=[
  {
    key:'katsura',area:'Arashiyama',kanji:'桂川',date:'2021-11-14',
    original:'Kyoto_Katsura-gawa,_Arashiyama_360-degree.jpg',source:2,
    title:t('Sur la Katsura','On the Katsura','En el Katsura'),
    next:t('Sous les arbres','Beneath the trees','Bajo los árboles'),
    alt:t('Entre deux collines d’Arashiyama, les couleurs des arbres se reflètent dans l’eau.',
      'Trees on two wooded hills in Arashiyama cast coloured reflections on the water.',
      'Los árboles de dos colinas de Arashiyama se reflejan en el agua.'),
    text:t('Quelle rivière traverse Arashiyama ? La réponse change en suivant l’eau. L’office japonais du tourisme donne trois noms au même cours d’eau selon le tronçon, Ōi, Hozu et Katsura.',
      'Which river runs through Arashiyama? Follow the water and the answer changes. The national tourism office lists three names for different stretches of this river, Ōi, Hozu and Katsura.',
      '¿Qué río cruza Arashiyama? La respuesta cambia si sigues el agua. La oficina nacional de turismo recoge tres nombres para distintos tramos del río, Ōi, Hozu y Katsura.'),
    angles:[[-.21,.045,1.66],[3.32,.04,1.42]]
  },{
    key:'amazuka-top',area:'Uzumasa',kanji:'天塚古墳',date:'2023-03-28',
    original:'Amazuka_Kofun,_Top_360-degree.jpg',source:0,
    title:t('Sous les arbres','Beneath the trees','Bajo los árboles'),
    next:t('Entrer dans le tumulus','Inside the burial mound','Entrar en el túmulo'),
    alt:t('Le soleil traverse les branches sur le sommet boisé du tumulus d’Amazuka.',
      'Sunlight slips through the trees on top of the Amazuka burial mound.',
      'El sol atraviesa las ramas en la cima arbolada del túmulo de Amazuka.'),
    text:t('À tes pieds, la colline cache deux chambres de pierre. Vue du ciel, elle aurait la forme d’un trou de serrure. Ce tumulus d’environ 73 mètres de long remonte au VIᵉ siècle.',
      'The ground beneath your feet conceals two stone chambers. From above, the mound would look like a keyhole. This sixth-century burial mound is about 73 metres long.',
      'Bajo tus pies, la colina esconde dos cámaras de piedra. Desde el cielo se vería la forma de un ojo de cerradura. Este túmulo de unos 73 metros de largo data del siglo VI.'),
    angles:[[.57,.025,1.64],[3.22,.13,1.53]]
  },{
    key:'amazuka-chamber',area:'Uzumasa',kanji:'天塚古墳',date:'2023-03-28',
    original:'Amazuka_Kofun,_Sekishitsu_360-degree.jpg',source:1,
    title:t('La chambre de pierre','The stone chamber','La cámara de piedra'),
    next:t('Sur la Katsura','On the Katsura','En el Katsura'),
    alt:t('Dans une chambre du tumulus d’Amazuka, la lumière dessine un rectangle entre les blocs de pierre.',
      'Inside a chamber at Amazuka, daylight draws a rectangle between blocks of stone.',
      'En una cámara de Amazuka, la luz dibuja un rectángulo entre las piedras.'),
    text:t('Tourne le dos à la lumière pour voir le fond de la chambre. Parmi les objets découverts sur ce site en 1887, l’office de tourisme de Kyoto cite un miroir de bronze et des fragments de harnais en fer.',
      'Turn your back to the daylight to see the other end of the chamber. Kyoto’s tourism office lists a bronze mirror and fragments of iron horse gear among the objects found at this site in 1887.',
      'Dale la espalda a la luz para ver el otro extremo de la cámara. Entre los objetos hallados aquí en 1887, la oficina de turismo de Kioto menciona un espejo de bronce y fragmentos de arneses de hierro.'),
    angles:[[-.08,-.24,1.73],[3.17,-.1,1.56]]
  }
]
const guidance=t('Fais glisser la vue ou utilise les flèches.','Drag to look around or use the arrow keys.','Arrastra la imagen o usa las flechas.')
const date=s=>new Date(s.date+'T12:00Z').toLocaleDateString(lang,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const note=t('Le lieu et les sources','Place and sources','Lugar y fuentes')
const external='target="_blank" rel="noopener noreferrer"'
function article(s){
  const [reference,who]=sources[s.source]
  const commons='https://commons.wikimedia.org/wiki/File:'+s.original
  return `<span>${s.area} · <span lang="ja">${s.kanji}</span></span>
    <h3>${s.title}</h3>
    <p>${s.text}</p>
    <a href="${reference}" ${external}>${who} ↗</a>
    <hr>
    <p>${t('Deux vues du tumulus d’Amazuka et une vue de la Katsura à Arashiyama. Les photos relient deux lieux distincts. L’accès sur place reste à vérifier.',
      'Two views of the Amazuka burial mound and one of the Katsura at Arashiyama. These photographs link two separate sites. Check access before visiting.',
      'Dos vistas del túmulo de Amazuka y una del Katsura en Arashiyama. Las fotos unen dos lugares distintos. Comprueba el acceso antes de ir.')}</p>
    <p>${t('Photo sphérique','Spherical photograph','Fotografía esférica')} · ${date(s)}<br>
      <a ${external} href="${commons}">AsPJT · Wikimedia Commons ↗</a><br>
      <a ${external} href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0 ↗</a> · ${t('Adaptée au format WebP','Converted to WebP','Adaptada a WebP')}</p>`
}

// A single textured triangle covers the viewport. The yaw is relative to the
// photograph. No compass heading, physical walk or reconstructed depth is inferred.
function gpu(canvas,gl){
  const program=gl.createProgram()
  function compile(kind,source){
    const shader=gl.createShader(kind)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  compile(gl.VERTEX_SHADER,`#version 300 es
    void main(){
      vec2 p=gl_VertexID==0?vec2(-1.,-1.):gl_VertexID==1?vec2(3.,-1.):vec2(-1.,3.);
      gl_Position=vec4(p,0.,1.);
    }`)
  compile(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    uniform sampler2D photo;
    uniform vec2 size;
    uniform vec4 lens;
    out vec4 pixel;
    void main(){
      vec2 plane=(gl_FragCoord.xy-.5*size)*lens.w;
      float z=lens.y-plane.y*lens.z;
      float y=lens.z+plane.y*lens.y;
      float theta=atan(plane.x,z)+lens.x;
      float phi=atan(y,length(vec2(plane.x,z)));
      vec2 uv=vec2(.5+theta/6.28318530718,.5-phi/3.14159265359);
      pixel=texture(photo,uv);
    }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Projection unavailable')
  gl.useProgram(program)
  const texture=gl.createTexture(),target=gl.TEXTURE_2D
  gl.bindTexture(target,texture)
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.REPEAT)
  gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  const size=gl.getUniformLocation(program,'size'),lens=gl.getUniformLocation(program,'lens')
  return {
    maximum:gl.getParameter(gl.MAX_TEXTURE_SIZE),
    load(img){
      gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
      if(gl.getError()!==gl.NO_ERROR)throw Error('Texture unavailable')
    },
    draw(w,h,[yaw,pitch,fov]){
      gl.viewport(0,0,w,h)
      gl.uniform2f(size,w,h)
      gl.uniform4f(lens,yaw,Math.cos(pitch),Math.sin(pitch),2*Math.tan(fov/2)/Math.max(w,h))
      gl.drawArrays(gl.TRIANGLES,0,3)
      gl.flush()
    },
    stop(){gl.deleteTexture(texture);gl.deleteProgram(program)}
  }
}

// Same camera on software-only devices. Adapted from lens.js. Approximate
// longitude and latitude on spans, shortening them near a pole or seam.
function mix(a,b,x){
  // Two independent 16-bit lanes per operation, including the alpha channel.
  const k=256-x,m=0xff00ff
  return (((a&m)*k+(b&m)*x)>>>8 & m)|(((a>>>8&m)*k+(b>>>8&m)*x)&0xff00ff00)
}
function raster(canvas){
  const ctx=canvas.getContext('2d',{alpha:false})
  let pixels,sw,sh,out,target
  return {
    maximum:4096,
    load(img){
      const copy=document.createElement('canvas')
      copy.width=sw=img.naturalWidth
      copy.height=sh=img.naturalHeight
      const input=copy.getContext('2d',{willReadFrequently:true})
      input.drawImage(img,0,0)
      pixels=new Uint32Array(input.getImageData(0,0,sw,sh).data.buffer)
      copy.width=copy.height=0
    },
    draw(w,h,[yaw,pitch,fov],moving){
      if(!out||out.width!==w||out.height!==h){
        out=ctx.createImageData(w,h)
        target=new Uint32Array(out.data.buffer)
      }
      const c=Math.cos(pitch),s=Math.sin(pitch),f=Math.max(w,h)/2/Math.tan(fov/2)
      const scale=sw/turn,offset=moving?0:.5,center=(yaw%turn)*scale+sw/2-offset
      for(let y=0;y<h;y++){
        const dy=h/2-y-.5,z=f*c-dy*s,up=f*s+dy*c
        const step=z<f*.06?1:6
        let a,b
        for(let x=0;x<w+step;x+=step){
          const dx=x+.5-w/2
          const u=Math.atan2(dx,z)*scale+center
          const v=sh/2-Math.atan2(up,Math.sqrt(dx*dx+z*z))*scale-offset
          if(x){
            const da=(u-a)/step,db=(v-b)/step
            for(let col=x-step;col<Math.min(x,w);col++){
              const whole=Math.floor(a),ix=(whole+2*sw)%sw
              const iy=clamp(Math.floor(b),0,sh-1),k=iy*sw+ix
              if(moving)target[y*w+col]=pixels[k]
              else{
                // Restore bilinear detail once the gesture has settled.
                const rx=ix+1===sw?1-sw:1,ry=iy+1===sh?0:sw
                const tx=(a-whole)*256|0,ty=Math.max(0,b-iy)*256|0
                target[y*w+col]=mix(mix(pixels[k],pixels[k+rx],tx),
                  mix(pixels[k+ry],pixels[k+rx+ry],tx),ty)
              }
              a+=da
              b+=db
            }
          }
          a=u
          b=v
        }
      }
      ctx.putImageData(out,0,0)
    },
    stop(){pixels=out=target=null}
  }
}

export function realWalk({mount,close}){
  const root=document.createElement('section')
  root.className='kr-walk'
  root.tabIndex=-1
  root.setAttribute('aria-label',t('Kyoto en photos à 360°','Kyoto in 360° photographs','Kioto en fotos de 360°'))
  const control=(name,glyph,text)=>`<button data-kr="${name}" aria-label="${esc(text)}" title="${esc(text)}">${icon(glyph,19)}</button>`
  const half=t('Faire demi-tour','Turn around','Darse la vuelta')
  const home=t('Recentrer la vue','Reset view','Centrar la vista')
  root.innerHTML=`
    <div class="kr-view"></div>
    <div class="kr-shade"></div>
    <div class="kr-head">
      <button data-kr="close">${icon('arrow-left',18)} ${names.back}</button>
      <span>${t('Kyoto','Kyoto','Kioto')} <i></i> ${t('Photo','Photo','Foto')} 360°</span>
      ${control('note','info',note)}
    </div>
    <div class="kr-camera">
      ${control('in','plus',t('Zoom avant','Zoom in','Acercar'))}
      ${control('home','focus',home)}
      ${control('out','minus',t('Zoom arrière','Zoom out','Alejar'))}
    </div>
    <div class="kr-hint">${icon('orbit',22)} ${guidance}</div>
    <div class="kr-foot">
      <div class="kr-label" aria-live="polite" aria-atomic="true"></div>
      <div class="kr-buttons">
        ${control('prev','chevron-left',t('Vue précédente','Previous view','Vista anterior'))}
        <button data-kr="next"><span></span>${icon('arrow-right',18)}</button>
      </div>
    </div>
    <button class="kr-reverse" data-kr="reverse" title="${half}">${icon('rotate-cw',17)}<span>${half}</span></button>
    <div class="kr-wait" role="status"></div>
    <div class="kr-details" role="dialog" aria-modal="true" aria-label="${note}" hidden>
      ${control('hide','x',names.close)}
      <div></div>
    </div>`
  mount.append(root)
  const el=q=>root.querySelector(q),btn=a=>el('[data-kr="'+a+'"]')
  const view=el('.kr-view'),notice=el('.kr-wait'),details=el('.kr-details')
  const controller=new AbortController(),signal=controller.signal
  const on=(target,type,fn,opts={})=>target.addEventListener(type,fn,{...opts,signal})
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const removeHint=()=>el('.kr-hint').hidden=true
  let index=0,frame=0,loadId=0,timer,hint,gl,canvas,renderer,angle,anim,ready=false,origin
  btn('note').setAttribute('aria-expanded','false')
  const points=new Map()
  function camera(software=false){
    renderer?.stop()
    if(gl&&!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext()
    canvas=document.createElement('canvas')
    canvas.tabIndex=0
    canvas.setAttribute('role','img')
    view.replaceChildren(canvas)
    gl=null
    if(!software){
      try{
        // Keep the last frame visible on WebKit when the camera is idle.
        gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true,powerPreference:'low-power'})
        if(gl)renderer=gpu(canvas,gl)
      }catch{gl=null;return camera(true)}
    }
    if(!gl)renderer=raster(canvas)
    canvas.dataset.engine=gl?'webgl':'canvas'
    if(gl)on(canvas,'webglcontextlost',e=>{
      if(e.target!==canvas)return
      camera(true)
      show(index)
    })
  }
  function draw(moving=false){
    if(!ready)return
    const width=view.clientWidth,height=view.clientHeight
    if(!width||!height)return
    const maxPixels=gl?2600000:moving?250000:1490000
    const ratio=Math.min(2,devicePixelRatio||1,Math.sqrt(maxPixels/(width*height)))
    const w=Math.ceil(width*ratio),h=Math.ceil(height*ratio)
    if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
    renderer.draw(w,h,angle,moving)
    canvas.dataset.ready='true'
    btn('in').disabled=angle[2]<=.83
    btn('out').disabled=angle[2]>=1.86
  }
  function stop(){
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    frame=0
    anim=null
  }
  function step(now){
    frame=0
    if(anim){
      const f=clamp((now-anim.time)/anim.ms,0,1)
      const ease=f*f*(3-2*f)
      angle=anim.start.map((v,i)=>v+(anim.end[i]-v)*ease)
      if(f===1){angle[0]%=turn;anim=null}
    }
    draw(true)
    if(anim)frame=requestAnimationFrame(step)
    else if(!gl){clearTimeout(timer);timer=setTimeout(()=>draw(),105)}
  }
  function move(next,ms=0){
    if(!ready)return
    removeHint()
    clearTimeout(timer)
    next[1]=clamp(next[1],-1.28,1.28)
    next[2]=clamp(next[2],.83,1.86)
    if(ms&&!reduced.matches){
      anim={start:angle,end:next,time:performance.now(),ms}
    }else{
      anim=null
      angle=next
      angle[0]%=turn
    }
    if(!frame)frame=requestAnimationFrame(step)
  }
  function aim(at,ms){
    const distance=at[0]-angle[0]
    move([angle[0]+Math.atan2(Math.sin(distance),Math.cos(distance)),at[1],at[2]],ms)
  }
  function adjust(x=0,y=0,z=0){
    const [a,b,f]=anim?.end||angle
    move([a+x,b+y,f+z],170)
  }
  const link=s=>`media/kyoto/real-${s.key}.webp`
  const small=s=>s.key==='katsura'?'media/documentary/katsura.webp':`media/kyoto/real-${s.key}-sm.webp`
  async function show(i){
    const generation=++loadId
    stop()
    points.clear()
    ready=false
    index=(i+shots.length)%shots.length
    const s=shots[index]
    root.dataset.photo=s.key
    angle=[...s.angles[0]]
    view.classList.remove('kr-drag')
    canvas.removeAttribute('data-ready')
    canvas.setAttribute('aria-label',s.alt+' '+guidance)
    el('.kr-label').innerHTML=`<span>0${index+1} / 03<i></i>${s.area} · <b lang="ja">${s.kanji}</b></span>
       <h2>${s.title}</h2><button data-kr="source" aria-label="${esc(note+' · AsPJT · '+date(s))}">AsPJT · ${date(s)} ${icon('chevron-up',14)}</button>`
    el('[data-kr="next"] span').textContent=s.next
    el('.kr-details>div').innerHTML=article(s)
    root.classList.add('kr-busy')
    notice.hidden=false
    notice.textContent=t('Ouverture…','Opening…','Abriendo…')
    const low=renderer.maximum<6080||view.clientWidth<850||navigator.connection?.saveData||(navigator.deviceMemory||8)<=4
    try{
      const img=new Image()
      img.decoding='async'
      img.src=low?small(s):link(s)
      try{await img.decode()}catch(err){
        if(low||generation!==loadId)throw err
        img.src=small(s)
        await img.decode()
      }
      if(generation!==loadId)return
      try{renderer.load(img)}catch(err){
        if(!gl)throw err
        camera(true)
        return show(index)
      }
      ready=true
      draw()
      root.classList.remove('kr-busy')
      notice.hidden=true
      if(!hint)hint=setTimeout(removeHint,3600)
    }catch{
      if(generation!==loadId)return
      notice.innerHTML=`<p>${t('Photo indisponible','Photo unavailable','Foto no disponible')}</p>
        <button data-kr="retry">${t('Réessayer','Try again','Reintentar')}</button>`
    }
  }
  function info(open){
    removeHint()
    if(open)origin=document.activeElement
    for(const child of root.children)if(child!==details)child.inert=open
    details.hidden=!open
    btn('note').setAttribute('aria-expanded',String(open))
    if(open){
      details.scrollTop=0
      btn('hide').focus({preventScroll:true})
    }else (origin?.isConnected?origin:btn('note')).focus({preventScroll:true})
  }
  function action(key){
    if(!details.hidden)return info(false)
    if(key==='close')return close()
    if(key==='note'||key==='source')return info(true)
    if(key==='next'||key==='prev'||key==='retry'){
      removeHint()
      return show(index+(key==='next'?1:key==='prev'?-1:0))
    }
    if(!ready)return
    const angles=shots[index].angles
    if(key==='home')aim(angles[0],480)
    if(key==='reverse')aim(angles[Math.cos(angle[0]-angles[0][0])>0?1:0],880)
    if(key==='in'||key==='out')adjust(0,0,key==='in'?-.19:.19)
  }
  camera()
  on(root,'click',e=>{
    const button=e.target.closest('[data-kr]')
    if(button)action(button.dataset.kr)
    else if(!details.hidden&&!details.contains(e.target))info(false)
  })
  let momentum
  on(view,'pointerdown',e=>{
    if(!details.hidden||!ready||e.button!==0||points.size>1)return
    removeHint()
    anim=momentum=null
    view.setPointerCapture(e.pointerId)
    points.set(e.pointerId,[e.clientX,e.clientY,e.timeStamp])
    canvas.focus({preventScroll:true})
    view.classList.add('kr-drag')
  })
  on(view,'pointermove',e=>{
    if(!points.has(e.pointerId))return
    const [x,y,last]=points.get(e.pointerId)
    const [a,b,f]=angle
    const m=Math.max(view.clientWidth,view.clientHeight)
    if(points.size===1){
      const k=2*Math.tan(f/2)/m
      const dx=(x-e.clientX)*k,dy=(e.clientY-y)*k
      const factor=65/Math.max(8,e.timeStamp-last)
      momentum=[clamp(dx*factor,-.42,.42),clamp(dy*factor,-.25,.25),e.timeStamp]
      move([a+dx,b+dy,f])
    }else{
      const [cx,cy]=[...points].find(([id])=>id!==e.pointerId)[1]
      const prev=Math.hypot(x-cx,y-cy),curr=Math.hypot(e.clientX-cx,e.clientY-cy)
      if(prev>4&&curr>4)move([a,b,f*prev/curr])
    }
    points.set(e.pointerId,[e.clientX,e.clientY,e.timeStamp])
  })
  function release(e){
    points.delete(e.pointerId)
    if(!points.size){
      view.classList.remove('kr-drag')
      if(e.type==='pointerup'&&momentum&&!reduced.matches&&e.timeStamp-momentum[2]<55){
        move([angle[0]+momentum[0],angle[1]+momentum[1],angle[2]],230)
      }
      momentum=null
    }
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])on(view,type,release)
  on(view,'wheel',e=>{
    if(!ready||e.ctrlKey||!details.hidden)return
    e.preventDefault()
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?view.clientHeight:1)
    move([angle[0],angle[1],angle[2]+clamp(delta*.0015,-.17,.17)])
  },{passive:false})
  on(root,'keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return
    if(!details.hidden){
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();info(false)}
      if(e.key==='Tab'){
        const links=details.querySelectorAll('button,a')
        const end=links[links.length-1],start=links[0]
        if(e.shiftKey&&document.activeElement===start){e.preventDefault();end.focus()}
        if(!e.shiftKey&&document.activeElement===end){e.preventDefault();start.focus()}
      }
      return
    }
    const keys={ArrowLeft:()=>adjust(-.29),ArrowRight:()=>adjust(.29),
      ArrowDown:()=>adjust(0,-.18),ArrowUp:()=>adjust(0,.18),
      '+':'in','=':'in','-':'out','Home':'home','PageDown':'next','PageUp':'prev'}
    const fn=keys[e.key]
    if(!fn||!ready)return
    e.preventDefault()
    e.stopPropagation()
    if(typeof fn==='function')fn()
    else action(fn)
  })
  const observer=new ResizeObserver(()=>draw())
  observer.observe(view)
  root.focus({preventScroll:true})
  show(0)
  return ()=>{
    ++loadId
    controller.abort()
    observer.disconnect()
    clearTimeout(hint)
    stop()
    renderer.stop()
    if(gl&&!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext()
    root.remove()
  }
}
