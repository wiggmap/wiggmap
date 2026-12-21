import {$,t,icon,esc,dayKey,seed,store,lang} from './catalog.js'
import {safeDate} from './rhythm.js'
import {lens} from './reality-lens.js'
import {delta} from './reality-route.js'
import {realityURL,tracks} from './reality-cities.js'

const name=t('Retrouve cette vue','Find this view','Encuentra esta vista')
const hint=t('Indice','Hint','Pista')
const complete=t('Point de vue retrouvé','View matched','Vista encontrada')
const close=t('Quitter le défi','Exit challenge','Salir del reto')
const aim=t('Cadre le même détail','Match the angle','Iguala el encuadre')
const check=t('Valider','Check','Validar')
const toggle=t('Agrandir ou réduire la photo','Enlarge or shrink the photo','Ampliar o reducir la foto')
const start=t('Parcours les rues, puis retrouve le même cadrage.','Move through the streets and match the frame.','Recorre las calles y reproduce el encuadre.')
const card=(id,glyph,label,sub)=>`<button id="${id}" class="row">${icon(glyph)}<span>${esc(label)}<small>${esc(sub)}</small></span>${icon('chevron-right',17)}</button>`

// One real destination a few steps from the start. At a junction, pick a
// route that actually tests a choice. Never use an unrelated stock image.
export function huntGame({data,graph,track,travel,action,notify,look,show,base,dialog,pose,current,ready,redraw,interrupt}){
  const route=tracks[track]
  const origin=route.forks[0]??data.start
  const targets=data.nodes.map((node,id)=>({node,id,steps:graph.path(origin,id)}))
    .filter(x=>x.steps?.length>=2&&x.steps.length<=5)
  const shared=new URL(location.href).searchParams.get('hunt')
  const date=safeDate(shared)?shared:dayKey()
  const daily=seed(track+date)
  const panel=$('#hunt'),image=$('#snapshot span')
  let target,ticket=0,sequence=0,previous,preparing=false
  const active=()=>!!target||preparing
  function menu(puzzle,done,game){
    show(t('Jeux de rue','Street games','Juegos de calle'),
      (targets.length?card('dailyHunt','images',name,store.read('matched-'+track,'')===date?complete:start):'')+
      card('detailHunt',done?'circle-check':'crosshair',t('Cherche le détail','Spot the detail','Busca el detalle'),puzzle.clue[lang]))
    if($('#dailyHunt'))$('#dailyHunt').onclick=()=>{dialog.close();play()}
    $('#detailHunt').onclick=()=>{dialog.close();game()}
  }
  function quit(){
    ticket++
    preparing=false
    target=null
    interrupt()
    panel.hidden=true
    image.replaceChildren()
    panel.classList.remove('enlarged')
    document.body.classList.remove('hunting')
    $('#reticle').hidden=true
    $('#arrows .warmer')?.classList.remove('warmer')
    notify('')
    redraw()
  }
  function update(){
    if(!target)return
    const steps=graph.path(current(),target.id)
    const here=!steps.length
    const closer=steps.length<previous
    $('#temperature').textContent=here?aim:previous==null?start:closer?t('Tu chauffes','Getting closer','Más cerca'):t('Tu t’éloignes','Getting further away','Te alejas')
    previous=steps.length
    $('#reticle').hidden=!here
    $('#capture').hidden=!here
    panel.classList.remove('enlarged')
  }
  async function play(){
    if(active()||!targets.length||!ready())return
    interrupt()
    preparing=true
    const mine=++ticket
    const choice=targets[(daily+sequence)%targets.length]
    const before=choice.steps.at(-2)
    const yaw=graph.exits[before].find(e=>e.id===choice.id).az
    const img=new Image()
    img.src=base+'lite/'+choice.node.file
    notify(t('Préparation de la photo…','Preparing the photo…','Preparando la foto…'))
    try{
      await img.decode()
      if(mine!==ticket)return
      if(!ready()||dialog.open)return quit()
      if(current()!==origin)await travel(origin,false,false,{yaw:data.facing,pitch:1})
      if(mine!==ticket)return
      if(current()!==origin||dialog.open)return quit()
      preparing=false
      target={...choice,yaw}
      previous=null
      document.body.classList.add('hunting')
      panel.hidden=false
      const renderer=lens(image,true)
      renderer.load(img,choice.node)
      renderer.draw({yaw,pitch:2,fov:46})
      $('#snapshot small').textContent='© '+choice.node.credit+' · CC BY-SA 4.0'
      $('#matchSource').href=choice.node.source
      $('#matchSource').textContent=t('Recadrage','Crop','Recorte')+' · '+choice.node.date.slice(0,10)+' ↗'
      update()
      redraw()
      notify('')
    }catch{
      if(mine!==ticket)return
      quit()
      notify(t('Photo du défi indisponible','Challenge photo unavailable','Foto no disponible'))
    }
  }
  $('#hunt strong').textContent=name
  action('quit','x',close,quit)
  $('#snapshot').setAttribute('aria-label',toggle)
  $('#snapshot').onclick=()=>{panel.classList.toggle('enlarged');redraw()}
  action('tip','lightbulb',hint,()=>{
    if(!ready()||!target)return
    const next=graph.path(current(),target.id)[0]
    if(next===undefined){look(target.yaw,2);return}
    const arrow=$('#arrows [data-to="'+next+'"]')
    arrow.classList.add('warmer')
    look(graph.exits[current()].find(e=>e.id===next).az,0)
    setTimeout(()=>arrow.classList.remove('warmer'),2700)
  },true)
  action('capture','focus',check,()=>{
    if(!ready()||!target||current()!==target.id)return
    const a=delta(target.yaw,pose.yaw)
    if(Math.abs(a)>16||Math.abs(pose.pitch-2)>14){
      $('#temperature').textContent=Math.abs(a)>16?(a>0?t('Tourne à droite','Turn right','Gira a la derecha'):t('Tourne à gauche','Turn left','Gira a la izquierda')):
        pose.pitch<2?t('Regarde plus haut','Look up','Mira arriba'):t('Regarde plus bas','Look down','Mira abajo')
      return
    }
    const {node}=target
    if(!sequence&&date===dayKey())store.write('matched-'+track,date)
    quit()
    show(complete,`<h3>${esc(data.area)}</h3><p>${t('Tu as retrouvé le point de prise de vue et son orientation.','You matched the camera position and direction.','Has encontrado el lugar y la orientación de la cámara.')}</p>
      <a class="by" href="${esc(node.source)}" target="_blank" rel="noopener noreferrer">© ${esc(node.credit)} · ${esc(node.date.slice(0,10))} · CC BY-SA 4.0 ↗</a>
      <button id="keepGoing" class="cta">${t('Continuer la promenade','Keep exploring','Seguir explorando')}</button>
      ${targets.length>1?card('again','shuffle',t('Autre cadrage','Another view','Otra vista'),route[lang]):''}
      <button id="shareHunt" class="row">${icon('link-2')}${t('Copier le défi du','Copy challenge for','Copiar reto del')} ${date}</button>`)
    $('#shareHunt').onclick=async()=>{
      const url=new URL(realityURL(route.city,lang,track)+'&hunt='+date,location.href)
      const btn=$('#shareHunt')
      try{
        await navigator.clipboard.writeText(url.href)
        btn.textContent=t('Lien copié','Link copied','Enlace copiado')
      }catch{
        const input=document.createElement('input')
        input.value=url.href;input.readOnly=true
        btn.replaceWith(input);input.select()
      }
    }
    $('#keepGoing').onclick=()=>dialog.close()
    if($('#again'))$('#again').onclick=()=>{dialog.close();sequence++;play()}
  },true)
  return {active,menu,play,update,quit,requested:shared==='day'||safeDate(shared)}
}
