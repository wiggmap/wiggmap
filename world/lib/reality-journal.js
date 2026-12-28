import {$,store,t,lang,esc,icon,dayKey,db,names as n,fetchJSON} from './catalog.js'
import {tracks,realCities,realityURL} from './reality-cities.js'

const key='reality-frames'
export function frames(){
  const data=store.read(key,[])
  return Array.isArray(data)?data.filter(v=>v&&typeof v.track==='string'&&Object.hasOwn(tracks,v.track)&&
    Number.isInteger(v.at)&&v.at>=0&&v.at<tracks[v.track].count&&
    [v.yaw,v.pitch,v.fov].every(Number.isFinite)):[]
}
export const hasFrame=(track,at)=>frames().some(v=>v.track===track&&v.at===at)
export function toggleFrame(track,at,pose){
  const old=frames(),items=old.filter(v=>v.track!==track||v.at!==at)
  if(items.length===old.length){
    const {yaw,pitch,fov}=pose
    items.unshift({track,at,yaw,pitch,fov})
  }
  return store.write(key,items)
}
export function frameURL({track,at,yaw,pitch,fov}){
  return realityURL(tracks[track].city,lang,track)+'&'+new URLSearchParams({at,yaw:yaw.toFixed(2),pitch:pitch.toFixed(2),fov:fov.toFixed(1)})
}

// Only the selected panorama is decoded. Use the same projection as Reality,
// then keep just its canvas, not the panorama buffer or a WebGL context.
async function preview(host,credit,frame){
  const base='./media/reality/'+frame.track+'/'
  try{
    const [{nodes},{lens}]=await Promise.all([fetchJSON(base+'data.json'),import('./reality-lens.js')])
    const node=nodes[frame.at]
    if(!host.isConnected)return
    if(!node?.credit||!node.source||node.license!=='CC-BY-SA-4.0'||!node.licenseUrl)throw Error('Missing credit')
    const image=new Image()
    image.src=base+'lite/'+node.file
    await image.decode()
    if(!host.isConnected)return
    const ref=(url,text)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`
    const date=new Date(node.date.slice(0,10)+'T12:00Z').toLocaleDateString(lang,{dateStyle:'medium',timeZone:'UTC'})
    credit.innerHTML=`${esc(date)} · ${ref(node.source,'© '+node.credit+' · '+node.provider)}
      ${node.original?' / '+ref(node.original,'Mapillary'):''} · ${ref(node.licenseUrl,t('Recadrage','Crop','Recorte')+' CC BY-SA 4.0')}`
    const renderer=lens(host,true)
    renderer.load(image,node)
    renderer.draw(frame)
  }catch{
    if(host.isConnected)host.textContent=t('Aperçu indisponible','Preview unavailable','Vista previa no disponible')
  }
}

export function photoJournal(host){
  const items=frames()
  if(!items.length)return
  const label=t('Mes points de vue','My viewpoints','Mis vistas')
  const resume=t('Reprendre la balade','Resume the walk','Retomar el paseo')
  const where=({track,at})=>{
    const record=tracks[track]
    return record.landmarks?.[at]||record.roads?.find(([,spans])=>spans.some(([a,b])=>at>=a&&at<=b))?.[0]||record.area
  }
  const title=f=>tracks[f.track][lang]+' · '+(f.at+1)+' · '+where(f)
  const previous=t('Vue précédente','Previous view','Vista anterior')
  const next=t('Vue suivante','Next view','Vista siguiente')
  const savedCities=new Set(items.map(f=>tracks[f.track].city))
  const cities=[...new Set([...savedCities,...Object.keys(realCities)])].filter(k=>db[k]?.zone)
  const stored=history.state?.viewpoint
  let index=Math.max(0,items.findIndex(v=>v.track===stored?.track&&v.at===stored?.at))
  host.hidden=false
  host.setAttribute('aria-label',label)
  host.innerHTML=`<header>
    <h3>${label} · ${items.length}</h3>
    <div class="flex" ${items.length===1?'hidden':''}>
      <button class="round" data-frame-prev aria-label="${previous}">${icon('chevron-left')}</button>
      <select aria-label="${label}" id="frame-select">${items.map((f,i)=>`<option value="${i}">${esc(title(f))}</option>`).join('')}</select>
      <button class="round" data-frame-next aria-label="${next}">${icon('chevron-right')}</button>
    </div></header><div class="frame-spread"></div>`
  const picker=$('#frame-select',host)
  $('[data-frame-next]',host).onclick=()=>open(index+1)
  $('[data-frame-prev]',host).onclick=()=>open(index-1)
  picker.onchange=()=>open(picker.selectedIndex)
  function open(i,remember=true){
    index=(i+items.length)%items.length
    picker.selectedIndex=index
    const frame=items[index],{track,at}=frame
    const route=tracks[track],city=route.city,name=route[lang]
    if(remember)history.replaceState({...history.state,viewpoint:{track,at}},'')
    const peerCities=cities.filter(id=>id!==city)
    const url=(view,params={})=>'./?'+new URLSearchParams({view,id:city,lang,...params})
    const jump=(...args)=>esc(url(...args))
    const hunt=realityURL(city,lang,track)+'&hunt='+dayKey()
    $('.frame-spread',host).innerHTML=`<div>
      <a class="frame-photo" href="${esc(frameURL(frame))}" aria-label="${esc(resume+' · '+title(frame))}">
        <span class="frame-lens" aria-hidden="true"></span>
        <span class="frame-caption">${icon('navigation',17)}${resume}</span>
      </a>
      <small class="frame-credit"></small>
    </div>
    <div class="frame-notes">
      <div aria-live="polite" aria-atomic="true">
        <div class="eyebrow">Reality 360° · ${at+1} / ${route.count}</div>
        <h2><a href="${jump('place',{walk:track,at})}">${esc(name)} ${icon('arrow-up-right',22)}</a></h2>
        <p>${esc(where(frame))}</p>
      </div>
      <div class="frame-tools">
        <a class="text" href="${jump('reader',{story:city})}">${icon('book-open',17)}${n.read}</a>
        <a class="text" href="${jump('community')}">${icon('users-round',17)}Connect</a>
        <a class="text" href="${esc(hunt)}">${icon('focus',17)}${t('Défi photo','Photo challenge','Reto de fotos')}</a>
      </div>
      <div class="frame-budget" ${peerCities.length?'':'hidden'}>
        <label for="frame-peer">WiggLife · ${t('Budget à','Budget in','Presupuesto en')} ${esc(name)} ${t('et à','and','y en')}</label>
        <div class="flex"><select id="frame-peer">${peerCities.map(id=>`<option value="${esc(id)}">${esc(db[id].name)}</option>`).join('')}</select>
        <a class="cta" id="frame-compare">${n.compare} ${icon('arrow-right',16)}</a></div>
      </div>
    </div>`
    const peer=$('#frame-peer',host)
    peer.onchange=()=>$('#frame-compare',host).setAttribute('href',url('compare',{to:peer.value}))
    if(peer.value)peer.onchange()
    preview($('.frame-lens',host),$('.frame-credit',host),frame)
  }
  open(index,false)
}
