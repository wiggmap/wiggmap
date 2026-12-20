import {$,$$,icon,esc,lang,t,names as n} from './catalog.js'
import {lens} from './lens.js'
import {programs} from './documentary.js'
const formats={photo:t('Photo','Photo','Foto'),panorama:'360°',video:t('Film','Film','Vídeo')}
const label=t('Images d’archives','Archive footage','Imágenes de archivo')
const art=t('Image générée par IA','AI-generated image','Imagen generada por IA')
const split=t('Comparer les deux vues','Compare both views','Comparar las dos vistas')
const back=t('Reprendre la balade','Resume the walk','Volver al paseo')
const source=t('Original','Original','Original')
const enlarge=t('Plein cadre','Full view','Ampliar')
const copy=t('Copier le lien','Copy link','Copiar enlace')
const cameras=t('Caméras de la ville','City cameras','Cámaras de la ciudad')
const hint=t('Fais glisser ou utilise les flèches','Drag or use the arrow keys','Arrastra o usa las flechas')
const targetLink='target="_blank" rel="noopener noreferrer"'
const ctr=(id,glyph,text)=>`<button class="cn-disk" data-doc-action="${id}" title="${text}" aria-label="${text}">${icon(glyph,18)}</button>`
const unavailable=t('Lecture indisponible. Consulte l’original ci-dessous.','Playback unavailable. Open the original below.','Contenido no disponible. Abre el original abajo.')
const reelLabel=t('Lire la sélection','Play selection','Ver la selección')

// The gallery is summoned, never prefetched. No remote origin receives the
// viewer's IP address until they explicitly follow a publisher's link.
export function gallery({mount,files,scene,target,share,p,cityWindow,onDismiss,day=false,stand=0,playClip=false}){
  let scope,closed=false,wide=false,release,deepLink,running=false
  const program=programs[p.id]
  const cuts=(program?.cuts||[]).map(id=>files.find(f=>f.id===id&&f.type==='video'))
  const projection=cuts.length>0&&cuts.every(Boolean)
  const panorama=files.find(f=>f.type==='panorama')
  const root=document.createElement('dialog')
  root.className='cn-doc'
  root.setAttribute('aria-label',label)
  root.innerHTML=`<header>
    <button class="cn-return" data-doc-action="close">${icon('arrow-left',17)} ${day?t('Ma journée','My day','Mi día'):back}</button>
    <strong>${esc(p.name)} <span> / ${label}</span></strong>
    <div>${ctr('link','share-2',t('Copier le lien','Copy link','Copiar enlace'))}${ctr('now','radio-tower',cameras)}</div>
  </header>
  <div class="cn-room">
    <article>
      <div class="cn-screen"></div>
      ${projection||panorama?`<div class="cn-program">
        ${projection?'<button data-doc-action="roll"></button>':''}
        ${panorama?`<button data-doc-action="sphere">${icon('orbit',17)} ${esc(panorama.place)} · 360°</button>`:''}
      </div>`:''}
      <div class="cn-credits" aria-live="polite"></div>
    </article>
    <section class="cn-cuts" aria-label="${label}">
      ${files.map((f,i)=>`<button data-document="${f.id}"><small>${String(i+1).padStart(2,'0')}</small>
        <span>${esc(f.place)}<small>${formats[f.type]} · ${esc(f.date.slice(0,4))}</small></span>${icon(f.type==='panorama'?'orbit':f.type==='video'?'play':'image',18)}</button>`).join('')}
      <button data-doc-action="now">${icon('radio-tower',17)}${cameras} ${icon('arrow-up-right',16)}</button>
    </section>
  </div>`
  mount.append(root)
  const screen=$('.cn-screen',root),credits=$('.cn-credits',root)
  const acts=name=>$('[data-doc-action="'+name+'"]',root)
  const zoom=enabled=>{
    wide=enabled
    root.classList.toggle('is-full',enabled)
    acts('zoom').ariaPressed=String(enabled)
    acts('zoom').ariaLabel=acts('zoom').title=enabled?n.close:enlarge
    acts('zoom').innerHTML=icon(enabled?'shrink':'expand',18)
    if(enabled)acts('zoom').focus({preventScroll:true})
  }
  function update(f,play=false){
    const keepWide=wide&&play
    screen.classList.remove('comparing')
    release?.()
    running=play
    scope=null
    const u=new URL(location.href)
    u.searchParams.set('doc',f.id)
    if(day){
      u.searchParams.set('scene','street')
      u.searchParams.set('stand',stand)
    }else history.replaceState(history.state,'',u)
    deepLink=new URL(location.pathname,location.origin)
    deepLink.search=new URLSearchParams({lang,view:'place',id:p.id,scene:'street',stand:u.searchParams.get('stand')||0,doc:f.id})
    $$('[data-document]',root).forEach(item=>{
      item.ariaPressed=String(f.id===item.dataset.document)
      if(item.ariaPressed==='true')item.scrollIntoView({block:'nearest',inline:'nearest'})
    })
    // Only compare two views of the same subject. No geometric registration.
    const pair=f.type==='photo'&&scene.compare===f.id
    const sphere=f.type==='panorama',film=f.type==='video'
    screen.dataset.format=f.type
    screen.dataset.file=f.id
    screen.innerHTML=`${film?`<video muted playsinline controls preload="none" poster="${f.poster}" src="${f.src}" aria-label="${esc(f.alt[lang])}"></video>`:
      `<img class="cn-original" alt="${esc(f.alt[lang])}" src="${f.src}" fetchpriority="high">`}
      ${ctr('zoom','expand',enlarge)}
      ${sphere?`<div class="cn-sphere">${ctr('left','chevron-left',n.back)}<span>360° · ${hint}</span>${ctr('right','chevron-right',t('À droite','Right','Derecha'))}</div>`:''}`
    credits.innerHTML=`<div class="cn-sub"><span>${formats[f.type]} · ${esc(f.date)}</span> ${esc(f.place)}</div>
      <h2>${esc(f.title[lang])}</h2>
      ${pair?`<button data-doc-action="pair" aria-pressed="false">${icon('arrow-left-right',16)}${split}</button>`:''}
      <p>${esc(f.author)} · <a href="${esc(f.licenseUrl)}" ${targetLink}>${esc(f.license)} ↗</a> ·
        <a href="${esc(f.url)}" title="${esc(f.originalTitle)}" ${targetLink}>${source} ↗</a> · ${esc(f.changes[lang])}</p>`
    zoom(keepWide)
    const media=$('img,video',screen)
    if(film){
      screen.insertAdjacentHTML('beforeend',`<span class="cn-reel-note" ${play?'':'hidden'}>${esc(f.place)} · ${esc(f.date)} · ${esc(f.author)} · ${esc(f.license)}</span>`)
      const stamp=$('.cn-reel-note',screen)
      media.onplay=()=>{stamp.hidden=false}
      media.onended=()=>{if(wide)zoom(false)}
    }
    if(panorama)acts('sphere').hidden=sphere
    if(projection){
      const current=cuts.indexOf(f)
      const button=acts('roll')
      button.innerHTML=play?icon('x',16)+t('Arrêter la suite','Stop sequence','Detener la serie')+' · '+(current+1)+'/'+cuts.length:
        icon('play',16)+esc(program.label[lang])+' · '+program.seconds+' s'
      button.ariaPressed=String(play)
      button.title=play?button.textContent:reelLabel
      if(play){
        media.onended=()=>{
          if(!running||!media.isConnected)return
          if(cuts[current+1])update(cuts[current+1],true)
          else{
            running=false
            zoom(false)
            button.innerHTML=icon('rotate-ccw',16)+t('Revoir la sélection','Replay selection','Repetir la selección')
            button.title=button.textContent
            button.ariaPressed='false'
          }
        }
        media.muted=true
        if(!document.hidden)media.play().catch(()=>{ /* Native controls remain visible. */ })
      }
    }
    media.onerror=()=>{
      if(media.isConnected)credits.insertAdjacentHTML('beforeend',`<p role="status">${unavailable}</p>`)
    }
    if(sphere)media.decode().then(()=>{
      if(!media.isConnected)return
      const canvas=document.createElement('canvas')
      canvas.setAttribute('role','img')
      canvas.tabIndex=0
      canvas.setAttribute('aria-label',f.alt[lang]+' '+hint)
      screen.prepend(canvas)
      try{
        scope=lens(canvas,media)
        media.remove()
        if(document.activeElement===acts('sphere')||document.activeElement===document.body)canvas.focus({preventScroll:true})
      }catch{canvas.remove();$('.cn-sphere',screen).remove()}
    }).catch(()=>{if(media.isConnected)$('.cn-sphere',screen)?.remove()})
    release=()=>{
      scope?.stop()
      if(film){
        media.onerror=media.onended=null
        media.pause();media.removeAttribute('src');media.load()
      }
    }
  }
  function compare(){
    const node=acts('pair')
    const active=node.ariaPressed!=='true'
    node.ariaPressed=String(active)
    screen.classList.toggle('comparing',active)
    if(!active){$('.cn-pair',screen)?.remove();return}
    screen.insertAdjacentHTML('beforeend',`<div class="cn-pair"><img alt="" src="${scene.src}"><i></i><span>${art}</span><span>${formats.photo}</span><input type="range" min="0" max="100" value="23" aria-label="${split}"></div>`)
    const slider=$('input',screen)
    slider.oninput=()=>{
      $('.cn-pair',screen).style.setProperty('--divide',slider.value+'%')
      $('.cn-pair span',screen).hidden=slider.value<9
      $('.cn-pair span+span',screen).hidden=slider.value>91
      slider.setAttribute('aria-valuetext',art+' '+slider.value+'% · '+formats.photo+' '+(100-slider.value)+'%')
    }
    slider.oninput();slider.focus({preventScroll:true})
  }
  function exit(silent=false){
    if(closed)return
    closed=true;release?.()
    document.removeEventListener('visibilitychange',suspend)
    root.close();root.remove()
    if(!silent)onDismiss()
  }
  root.onclick=e=>{
    const button=e.target.closest('button')
    if(!button)return
    if(button.dataset.document)update(files.find(f=>f.id===button.dataset.document))
    switch(button.dataset.docAction){
      case 'roll':
        if(running)update(files.find(f=>f.id===screen.dataset.file))
        else update(cuts[0],true)
        break
      case 'sphere':update(panorama);break
      case 'pair':compare();break
      case 'close':exit();break
      case 'link':
        if(navigator.clipboard)navigator.clipboard.writeText(deepLink.href).then(()=>{
          button.innerHTML=icon('check',18)
          button.ariaLabel=t('Lien copié','Link copied','Enlace copiado')
          setTimeout(()=>{button.innerHTML=icon('share-2',18);button.ariaLabel=copy},2300)
        }).catch(()=>share(deepLink.href))
        else share(deepLink.href)
        break
      case 'now':$('video',screen)?.pause();cityWindow();break
      case 'zoom':zoom(!wide);break
      case 'left':scope?.change(-.42);break
      case 'right':scope?.change(.42);break
    }
  }
  root.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(wide)zoom(false);else exit();return}
    if(!scope)return
    const cmd={ArrowRight:[.16],ArrowLeft:[-.16],ArrowUp:[0,.12],ArrowDown:[0,-.12],'+':[0,0,-.15],'-':[0,0,.15]}[e.key]
    if(cmd){e.preventDefault();scope.change(...cmd)}
  }
  root.oncancel=e=>{e.preventDefault();exit()}
  function suspend(){if(document.hidden)$('video',screen)?.pause()}
  document.addEventListener('visibilitychange',suspend)
  root.showModal()
  update(files.find(f=>f.id===(target||scene.archive))||files[0])
  // Only the explicit "Watch the film" hotspot can start a single clip.
  // A shared URL, a still or a gallery tab never starts a download of the MP4.
  const clip=$('video',screen)
  if(playClip&&clip){
    if(innerWidth>innerHeight)zoom(true)
    clip.play().catch(()=>{if(clip.isConnected)zoom(false)})
  }
  return ()=>exit(true)
}
