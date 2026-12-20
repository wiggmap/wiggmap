import {t,store,icon} from './catalog.js'
import {norm} from './kyoto-plan.js'

export const title=t('Cinq détails de Kyoto','Five details of Kyoto','Cinco detalles de Kioto')
export const goals={
  tea:[-170,-17,t('La bouilloire noire','The black kettle','La tetera negra')],
  garden:[45,-10,t('La fontaine de bambou','The bamboo spout','La fuente de bambú')],
  tower:[-2,27,t('La flèche de la pagode','The pagoda finial','La aguja de la pagoda')],
  shop:[25,-8,t('Le vase vert avec une branche','The green vase with a branch','El jarrón verde con una rama')],
  bank:[130,-9,t('La rambarde rouge','The red railing','La barandilla roja')]
}
// Measured in the master panoramas. A different target is necessary where
// the illustrated scene does not contain the prop used by the 3D model.
export const filmGoals={
  tea:[-7,-19,t('Le bol sous la théière','The bowl under the teapot','El cuenco bajo la tetera')],
  garden:[-137,4.6,t('La lanterne de pierre','The stone lantern','La linterna de piedra')],
  tower:[0,49.1,goals.tower[2]],
  shop:[2.2,-20.4,t('Le bol du potier','The potter’s bowl','El cuenco del alfarero')],
  bank:[128.5,-7.4,goals.bank[2]]
}
export const found=()=>{
  const keys=store.read('kyoto-focus',[])
  return Array.isArray(keys)?[...new Set(keys.filter(k=>typeof k==='string'&&Object.hasOwn(goals,k)))]:[]
}
export function introduction(subjects=goals){
  const done=found()
  return `<p>${t('Choisis un détail et suis les flèches dorées. Sur place, glisse pour le cadrer au centre. Déclenche quand le cercle s’allume.',
    'Choose a detail and follow the golden arrows. When you arrive, drag to frame it in the centre. Take the shot when the ring lights up.',
    'Elige un detalle y sigue las flechas doradas. Al llegar, arrastra para centrarlo. Pulsa el disparador cuando se ilumine el círculo.')}</p>
    <small>${t('Clichés dans ce décor','Shots in this set','Tomas en este escenario')} · ${done.length} / 5</small>
    ${Object.entries(subjects).map(([id,[,,item]])=>`<button class="k-row" data-k="hunt" data-goal="${id}">
      ${icon(done.includes(id)?'circle-check':'focus')}<span>${item}</span>${icon('chevron-right',17)}</button>`).join('')}`
}
export function aim(id,view,subjects=goals){
  const [h,v]=subjects[id]
  const x=norm(h*Math.PI/180-view.heading),y=v*Math.PI/180-view.pitch
  if(Math.abs(x)<.052&&Math.abs(y)<.05)return ''
  if(Math.abs(x)>Math.abs(y))return x>0?t('À droite','Right','Derecha'):t('À gauche','Left','Izquierda')
  return y>0?t('Plus haut','Look up','Arriba'):t('Plus bas','Look down','Abajo')
}
// Export only the rendered set and its provenance. Never copy controls,
// browser content, the other participant, ID, invitation or private notes.
export function print(id,source,subjects=goals){
  const img=document.createElement('canvas'),ctx=img.getContext('2d')
  const w=img.width=source.width,h=source.height
  const pad=Math.ceil(w*.032),fs=Math.round(w*(h>w?.072:.049)),foot=Math.round(fs*2.35)
  img.height=h+foot+pad*2;img.width=w+pad*2
  ctx.fillStyle='#fffaed';ctx.fillRect(0,0,img.width,img.height)
  ctx.drawImage(source,pad,pad)
  ctx.fillStyle='#202326'
  ctx.font='italic '+fs+'px Instrument, serif'
  ctx.fillText(subjects[id][2],pad,h+pad+fs*1.35,w*.75)
  ctx.textAlign='right'
  ctx.fillText('Kyoto',w+pad,h+pad+fs*1.35,w*.23)
  ctx.textAlign='left'
  ctx.font='500 '+Math.floor(fs*.36)+'px DM, sans-serif'
  ctx.fillText('WiggMap   /   '+t('Décor imaginaire · IA','Imagined scene · AI','Escena imaginaria · IA'),pad,h+pad+fs*2.16,w*.88)
  ctx.textAlign='right'
  ctx.fillText('0'+(Object.keys(goals).indexOf(id)+1)+' / 05',w+pad,h+pad+fs*2.16)
  const data=img.toDataURL('image/jpeg',.92)
  const saved=store.write('kyoto-focus',[...new Set([...found(),id])])
  return `<img alt="${goals[id][2]}" class="k-postcard" src="${data}">
    <small>${saved?found().length+' / 5 · '+title:t('Progression non enregistrée','Progress not saved','Progreso sin guardar')}</small>
    <a class="k-ok" download="WiggMap-Kyoto-${id}.jpg" href="${data}">${icon('save',17)}${t('Garder ma carte postale','Save my postcard','Guardar mi postal')}</a>
    <button class="k-row" data-k="focus">${icon('focus')} ${t('Choisir un détail','Choose a detail','Elegir un detalle')}</button>`
}
