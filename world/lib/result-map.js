import {$,esc,t,icon} from './catalog.js'
import {arc} from './planet.js'

// Match the equirectangular Blue Marble texture bundled with the atlas. Crop
// the polar margins equally in the image and SVG, without moving any marker.
export const point=p=>({x:(p.lon+180)*2,y:(70-p.lat)*2})
export function state(row){
  if(!row.lines.length||row.lines.some(l=>l.ok===null))return 'unknown'
  return row.lines.some(l=>l.ok===false)?'trade':'yes'
}
const names={
  yes:t('Sans écart','Checks pass','Sin diferencias'),
  trade:t('Compromis','Trade-offs','Concesiones'),
  unknown:t('À vérifier','Needs checking','Por verificar')
}
const find=t('Examiner une ville','Inspect a city','Examinar una ciudad')
const grid=Array.from({length:11},(_,i)=>'M'+(60*(i+1))+' 0V280').join('')+'M0 20H720M0 80H720M0 140H720M0 200H720M0 260H720'

export function field(root,select){
  root.innerHTML=`<div class="city-orbit" aria-hidden="true">
      <img src="./media/daymap-small.webp" alt="" decoding="async">
      <svg viewBox="0 0 720 280">
        <path d="${grid}" fill="none" stroke="#dcfff8" stroke-opacity=".13" stroke-width=".75"/>
        <g id="field-stars"></g><g id="field-course"></g>
      </svg><div id="field-caption" hidden></div></div>
    <div class="field-footer">
      <small id="field-key"></small>
      <label class="city-index">${icon('map-pin',15)}
        <select id="inspect-city" aria-label="${find}"></select>
      </label>
    </div>`
  const surface=$('.city-orbit',root),key=$('#field-key',root),stars=$('#field-stars',root)
  const course=$('#field-course',root),caption=$('#field-caption',root),picker=$('#inspect-city',root)
  let entries=[],home,selected,preview=''
  function route(entry){
    if(!entry){course.replaceChildren();caption.hidden=true;return}
    const {x,y,p}=entry
    const dots=arc(home,p).map(point)
    const line=dots.map((v,i)=>(!i||Math.abs(dots[i-1].x-v.x)>360?'M':'L')+v.x.toFixed(2)+' '+v.y.toFixed(2)).join('')
    const start=point(home)
    course.innerHTML=`<path d="${line}" fill="none" stroke="white" stroke-width="1.6" stroke-dasharray="4 4"/>
      <circle cx="${start.x}" cy="${start.y}" r="4" fill="white" stroke="#061824"/>
      <g transform="translate(${x} ${y})"><circle r="13" stroke="white" fill="none" stroke-width="1.5"/><circle r="7" class="field-${entry.state}" stroke="#091622" stroke-width="1.5"/></g>`
    caption.hidden=false
    caption.style.left=Math.max(21,Math.min(79,x/7.2))+'%'
    caption.style.top=Math.max(24,Math.min(93,y/2.8))+'%'
    caption.classList.toggle('below',y<70)
    caption.textContent=p.name
  }
  function nearest(event){
    const box=surface.getBoundingClientRect()
    let best,dist=20
    const x=event.clientX-box.left,y=event.clientY-box.top
    for(const entry of entries){
      const offset=Math.hypot(entry.x/720*box.width-x,entry.y/280*box.height-y)
      if(offset<dist){best=entry;dist=offset}
    }
    return best
  }
  surface.onpointermove=e=>{
    if(e.pointerType!=='mouse')return
    const near=nearest(e)
    surface.style.cursor=near?'pointer':'default'
    if(preview===near?.p.id)return
    preview=near?.p.id;route(near||selected)
  }
  surface.onpointerleave=()=>{preview='';route(selected)}
  surface.onclick=e=>{const target=nearest(e);if(target)select(target.p.id)}
  picker.onchange=()=>select(picker.value)
  return (list,base,id)=>{
    entries=list.map(r=>({...point(r.p),p:r.p,state:state(r)}))
    preview='';home=base
    selected=entries.find(x=>x.p.id===id)||entries[0]
    const counts={yes:0,trade:0,unknown:0}
    stars.innerHTML=entries.slice().reverse().map(({x,y,state:s})=>{
      counts[s]++
      return `<circle class="field-${s}" cx="${x}" cy="${y}" r="${s==='yes'?6:4}" stroke="#001928" stroke-width="1.5"/>`
    }).join('')
    key.innerHTML=Object.entries(counts).filter(([,n])=>n).map(([k,n])=>`<span><i class="field-${k}"></i>${n} · ${names[k]}</span>`).join('')
    picker.innerHTML=`<option value="">${find}</option>`+entries.slice().sort((a,b)=>a.p.name.localeCompare(b.p.name)).map(({p,state:s})=>`<option value="${p.id}">${esc(p.name)} · ${names[s]}</option>`).join('')
    picker.value=id||''
    picker.disabled=!entries.length
    route(selected)
  }
}
