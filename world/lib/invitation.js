// Rendered locally from the selected UTC minute. Free text, profiles and
// image uploads never enter the export. No URL is embedded in the print.
import {$,esc,t,lang,icon,fmt,clock,names as n} from './catalog.js'
import {painter} from './panorama.js'
import {distance} from './planet.js'

const invitation=t('On s’appelle ?','Shall we talk?','¿Hablamos?')
const save=t('Garder la carte','Save this card','Guardar la postal')
const credit=t('Paysages illustrés','Illustrated landscapes','Paisajes ilustrados')
const note=t('La carte et le lien montrent les deux villes, la date et les heures. Tu choisis à qui les envoyer.',
 'Both the card and the link show the two cities, date and times. You choose who gets them.',
 'La postal y el enlace muestran las dos ciudades, la fecha y las horas. Tú decides con quién compartirlos.')
const failure=t('L’image est indisponible. Le lien reste accessible.','Image unavailable. You can still copy the link.','Imagen no disponible. Puedes copiar el enlace.')
const day=(minute,city)=>new Intl.DateTimeFormat(lang,{timeZone:city.zone,day:'numeric',month:'long',year:'numeric',weekday:'long'}).format(minute*60000)
const caption=(c,m)=>[c.name,day(m,c),clock(c.zone,m*60000)].join(' · ')
const colour='#a4f5d6'
function fit(g,text,limit,size,face='Instrument,serif',weight='italic'){
  g.font=weight+' '+size+'px '+face
  const w=g.measureText(text).width
  if(w>limit)g.font=weight+' '+Math.floor(size*limit/w)+'px '+face
}
function drawSky(g,y,when,p,frame,profile){
  const window=document.createElement('canvas')
  painter(window,p,profile)(frame,when,true)
  g.drawImage(window,40,y,1120,575)
  const dusk=g.createLinearGradient(0,y+240,0,y+575)
  dusk.addColorStop(0,'rgba(4,17,28,0)')
  dusk.addColorStop(1,'rgba(4,17,28,.94)')
  g.fillStyle=dusk
  g.fillRect(40,y+240,1120,335)
  g.textAlign='left'
  g.fillStyle='#fffcf4'
  fit(g,p.name,720,111)
  g.fillText(p.name,82,y+468)
  const date=day(when,p)
  fit(g,date,700,34,'DM,sans-serif','480')
  g.fillText(date,84,y+532)
  const time=clock(p.zone,when*60000)
  g.textAlign='right'
  fit(g,time,283,89,'DM,sans-serif','440')
  g.fillText(time,1116,y+504)
}
export async function makeInvitation({pair,frames,when,profiles,url,share,popup}){
  const alt=pair.map(c=>caption(c,when)).join(' / ')
  popup(invitation,`<div class="stack walk-export">
    <canvas id="double-print" width="1200" height="1500" role="img" aria-label="${esc(alt)}"></canvas>
    <div class="wrap"><button id="save-print" class="cta" disabled>${save} · PNG</button>
    <button class="pill" id="link-print">${icon('share-2',17)}${n.link}</button></div><small>${note}</small></div>`)
  const canvas=$('#double-print'),saveFile=$('#save-print')
  $('#link-print').onclick=()=>{$('#modal').close();share(url)}
  const fail=()=>{canvas.hidden=true;saveFile.outerHTML=`<small>${failure}</small>`}
  try{
    await document.fonts.ready
    if(!canvas.isConnected)return
    const g=canvas.getContext('2d')
    g.fillStyle='#071625'
    g.fillRect(0,0,1200,1500)
    g.fillStyle='#fff'
    g.font='640 48px DM,sans-serif'
    g.fillText('WiggMap',44,79)
    g.textAlign='right'
    g.fillStyle=colour
    g.font='500 33px DM,sans-serif'
    g.fillText(fmt(distance(...pair))+' km',1152,77)
    g.fillStyle='#fffcf4'
    g.textAlign='left'
    fit(g,invitation,1100,112)
    g.fillText(invitation,39,206)
    for(let i=0;i<2;i++)drawSky(g,252+585*i,when,pair[i],frames[i],profiles[i])
    g.textAlign='left'
    g.font='450 26px DM,sans-serif'
    g.fillStyle='#c9dbe5'
    g.fillText(credit+' · Mapzen Terrarium',42,1472)
    g.textAlign='right'
    g.fillStyle=colour
    g.fillText('Where is the grass greener?',1156,1472)
    canvas.toBlob(blob=>{
      if(!canvas.isConnected)return
      if(!blob)return fail()
      saveFile.disabled=false
      saveFile.onclick=()=>{
        const a=document.createElement('a')
        a.href=URL.createObjectURL(blob)
        a.download='WiggMap-'+pair.map(p=>p.id).join('-')+'.png'
        a.click()
        setTimeout(()=>URL.revokeObjectURL(a.href),10000)
      }
    },'image/png')
  }catch{fail()}
}
