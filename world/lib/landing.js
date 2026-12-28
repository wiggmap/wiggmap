import {$, $$, t, esc, icon, button, parent, names as n, fetchJSON} from './catalog.js'
import {wrap} from './planet.js'
const terrain=t('Territoire','Terrain','Territorio')
const region=t('Autour de','Around','Alrededor de')
const roads=t('Axes routiers et aéroports','Main roads and airports','Carreteras y aeropuertos')
const title=t('Carte régionale indicative','Regional overview map','Mapa regional orientativo')
export function landing(p,notify){
  const host=$('#system'),panel=document.createElement('section')
  panel.className='landing'
  panel.ariaLabel=title
  host.append(panel)
  fetchJSON('./terrain/'+p.id+'.json').then(data=>{
    if(!panel.isConnected)return
    const hasImage=data.km>220||data.height
    const cross=t('Coupe ouest-est','West–east profile','Perfil oeste-este')
    const peak=Math.max(1,...(data.height||[]))
    const path=(data.height||[]).map((v,i)=>'L'+i+' '+(45-43*v/peak)).join(' ')
    const ink=['country','land','lake','state','river','road']
    const map=ink.map(key=>data[key]?`<path class="v-${key}" fill-rule="evenodd" vector-effect="non-scaling-stroke" d="${data[key]}"/>`:'').join('')
    const road=!!(data.road||data.port.length)
    const labels=t('Localités','Places','Localidades')
    panel.innerHTML=`<div class="geo-scene" tabindex="0" role="application" aria-label="${title}">
      <svg class="geo-vector" viewBox="0 0 1000 1000" aria-hidden="true">
        <path class="ocean" d="M0 0H1000V1000H0Z"/>${map}
        ${hasImage?`<image href="./terrain/${p.id}.webp" width="1000" height="1000" preserveAspectRatio="none"/>`:''}
        ${data.height?'<g class="slice" visibility="hidden"><path d="M0 500H1000" stroke="#fff" stroke-dasharray="6 5"/><circle cx="500" cy="500" r="7" stroke="white" fill="#ffb58c"/></g>':''}
      </svg><div class="gazette"></div></div>
      <div class="map-top"><button class="pill" data-nav="globe">${icon('earth',17)}${n.globe}</button>
      <div class="flex">${data.height?button('slice','mountain-snow',cross):''}${button('local-layers','layers',n.layers)}${button('local-reset','rotate-ccw',t('Recentrer','Recenter','Centrar'))}</div></div>
      <div class="map-switch surface stack" hidden>${[['town',labels],...(road?[['transit',roads]]:[]),...(hasImage?[['relief',terrain]]:[])].map(([key,label])=>`<label class="flex"><input type="checkbox" checked data-show="${key}">${label}</label>`).join('')}
      <small>${title} · Natural Earth 1:10M · GeoNames</small></div>
      ${data.height?`<div class="profile-cut" hidden><div class="spread"><small>${cross} · km</small><output></output></div><svg viewBox="0 0 139 45" preserveAspectRatio="none" aria-hidden="true"><path d="M0 45 ${path} L139 45Z" fill="#80efc960" stroke="#80efc9" stroke-width=".6"/><path id="needle" d="M69 0V45" stroke="white"/></svg><input aria-label="${cross}" type="range" min="0" max="139" value="70"></div>`:''}
      <div class="map-base"><div><strong>${p.parent?region+' ':''}${esc(p.name)}</strong><small>Natural Earth · GeoNames ${data.height?'<a target="_blank" rel="noopener" href="./data/terrain-credits.txt">· Mapzen ↗</a>':''}</small></div>
        <div class="flex">${button('map-out','minus','Zoom −')}${button('map-in','plus','Zoom +')}</div></div>
      <div class="ruler"></div>`
    const scene=$('.geo-scene',panel),vector=$('.geo-vector',panel),gazette=$('.gazette',panel)
    let scale=p.parent?1.38:1,tx=0,ty=0,w,h,size
    const points=[p,...parent(p).children.filter(k=>k!==p)].map(q=>[
      500+wrap(q.lon-p.lon)*Math.cos(p.lat*Math.PI/180)*111195/data.km,500-(q.lat-p.lat)*111195/data.km,q.name,q.id])
    const nodes=[...points,...data.port.map(r=>[...r,'',true]),...data.city.map(r=>[...r,'',false])].map(([x,y,name,id,airport],i)=>{
      const el=document.createElement(id&&i?'button':'span')
      if(id&&i)el.dataset.open=id
      el.className=i===0?'local-target':id?'local-guide':airport?'local-port':'local-label'
      el.textContent=(airport?'✈ ':'')+name
      gazette.append(el)
      return {x:x/1000-.5,y:y/1000-.5,el,id,airport,width:Math.max(28,name.length*6+(id?36:4))}
    })
    // A deliberate change of city in the daylight tool frames that city.
    // The untouched map always prioritises the country or city of entry.
    let priority=nodes
    function frameCity(id){
      const chosen=nodes.find(q=>q.id===id)
      if(!chosen||Math.abs(chosen.x)>.5||Math.abs(chosen.y)>.5)return
      priority=[chosen,...nodes.filter(q=>q!==chosen)]
      scale=2.2
      const edge=Math.max(scene.clientWidth,scene.clientHeight)*scale
      tx=-chosen.x*edge
      ty=-chosen.y*edge
      draw()
    }
    panel.addEventListener('atlas-city',e=>frameCity(e.detail))
    // Measure once, outside the pan loop. Keep labels inside the map and away from controls.
    function measure(){
      if(!panel.isConnected)return
      const meter=document.createElement('canvas').getContext('2d')
      for(const q of nodes){
        const css=getComputedStyle(q.el)
        meter.font=css.fontWeight+' '+css.fontSize+' '+css.fontFamily
        q.width=Math.ceil(meter.measureText(q.el.textContent).width)+(q.id?48:10)
      }
    }
    function draw(){
      if(!panel.isConnected)return
      w=scene.clientWidth;h=scene.clientHeight;size=Math.max(w,h)*scale
      tx=Math.max((w-size)/2,Math.min((size-w)/2,tx))
      ty=Math.max((h-size)/2,Math.min((size-h)/2,ty))
      vector.style.width=vector.style.height=size+'px'
      vector.style.transform='translate('+(tx+(w-size)/2)+'px,'+(ty+(h-size)/2)+'px)'
      const taken=[]
      for(const q of priority){
        const x=q.x*size+tx+w/2,y=q.y*size+ty+h/2
        q.el.hidden=x<q.width/2||x>w-q.width/2||y<(h<370?60:75)||y>h-(h<370?67:92)||
          (!q.id&&(q.airport?panel.classList.contains('no-transit'):panel.classList.contains('no-town')))||
          taken.some(r=>Math.abs(x-r.x)<(q.width+r.width)/2+9&&Math.abs(y-r.y)<(q.id?32:25))
        if(q.el.hidden)continue
        q.el.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)'
        taken.push({x,y,width:q.width})
      }
      const unit=10**Math.floor(Math.log10(115*data.km/size))
      const km=[5,2,1].map(f=>unit*f).find(a=>a*size/data.km<=115)
      const rule=$('.ruler',panel)
      rule.textContent='≈ '+Number(km.toFixed(2))+' km'
      rule.style.width=(km*size/data.km)+'px'
      $('[data-action=map-in]',panel).disabled=scale>=5
      $('[data-action=map-out]',panel).disabled=scale<=1
    }
    const pointsDown=new Map()
    let last,frame=0
    function zoom(factor,x=0,y=0){
      const next=Math.max(1,Math.min(5,scale*factor))
      tx=x+(tx-x)*next/scale;ty=y+(ty-y)*next/scale;scale=next;draw()
    }
    function position(){
      const [a,b=a]=pointsDown.values()
      if(!a)return
      return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}
    }
    scene.onpointerdown=e=>{
      if(e.target.closest('button'))return
      scene.setPointerCapture(e.pointerId)
      pointsDown.set(e.pointerId,e)
      last=position()
    }
    scene.onpointermove=e=>{
      if(!pointsDown.has(e.pointerId))return
      pointsDown.set(e.pointerId,e)
      if(!frame)frame=requestAnimationFrame(()=>{
        frame=0
        if(!last)return
        const current=position()
        tx+=current.x-last.x;ty+=current.y-last.y
        if(last.d>3&&current.d){
          const rect=scene.getBoundingClientRect()
          zoom(current.d/last.d,current.x-rect.left-w/2,current.y-rect.top-h/2)
        }else draw()
        last=current
      })
    }
    scene.onpointerup=scene.onpointercancel=scene.onlostpointercapture=e=>{
      pointsDown.delete(e.pointerId)
      last=position()
    }
    scene.ondblclick=e=>{
      if(e.target.closest('button'))return
      const rect=scene.getBoundingClientRect()
      zoom(1.5,e.clientX-rect.left-w/2,e.clientY-rect.top-h/2)
    }
    scene.onkeydown=e=>{
      const delta={ArrowLeft:[35,0],ArrowRight:[-35,0],ArrowUp:[0,35],ArrowDown:[0,-35]}[e.key]
      if(delta){e.preventDefault();tx+=delta[0];ty+=delta[1];draw()}
      if(e.key==='+'||e.key==='-')zoom(e.key==='+'?1.35:1/1.35)
    }
    $('[data-action=map-in]',panel).onclick=()=>zoom(1.45)
    $('[data-action=map-out]',panel).onclick=()=>zoom(1/1.45)
    $('[data-action=local-reset]',panel).onclick=()=>{priority=nodes;tx=ty=0;scale=1;draw()}
    $('[data-action=local-layers]',panel).onclick=()=>{const el=$('.map-switch',panel);el.hidden=!el.hidden}
    $$('[data-show]',panel).forEach(b=>b.onchange=()=>{panel.classList.toggle('no-'+b.dataset.show,!b.checked);draw()})
    if(data.height){
      const cut=$('.profile-cut',panel),input=$('input',cut)
      const trigger=$('[data-action=slice]',panel)
      trigger.onclick=()=>{
        cut.hidden=!cut.hidden
        trigger.ariaPressed=String(!cut.hidden)
        $('.slice',panel).setAttribute('visibility',cut.hidden?'hidden':'visible')
        if(!cut.hidden){tx=ty=0;scale=1;draw();input.focus()}
      }
      input.oninput=()=>{
        const i=+input.value
        $('.slice circle',panel).setAttribute('cx',1000*i*3/419)
        $('#needle',panel).setAttribute('d','M'+i+' 0V45')
        $('output',cut).textContent=Math.round(80*i*3/419-40)+' km · ≈ '+data.height[i]+' m'
      }
      input.oninput()
    }
    document.fonts.ready.then(()=>{measure();draw()})
    const observer=new ResizeObserver(()=>{measure();draw()})
    observer.observe(scene)
    panel.dispose=()=>{observer.disconnect();cancelAnimationFrame(frame)}
    panel.classList.add('landed')
    $('#planet').inert=true;$('#tools').inert=true
    draw()
  }).catch(()=>{if(panel.isConnected)notify(t('Carte régionale indisponible','Local map unavailable','Mapa local no disponible'))})
}
export function leave(){
  const old=$('.landing')
  old?.dispose?.()
  old?.remove()
  $('#planet').inert=false;$('#tools').inert=false
}
