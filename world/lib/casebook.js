import {$,$$,db,parent,t,names as n,icon,esc,dayKey,store} from './catalog.js'
import {plan,fields,profiles,homeTypes,homeTrials} from './plan.js'
import {release} from './facts.js'

export const casebook=t('Mon dossier','My plan file','Mi expediente')
const privateCopy=t('Ce fichier JSON contient tes montants en clair et les lieux affichés. Garde-le sur un appareil privé. L’import se fait dans ton navigateur, sans envoi du fichier au serveur. Les calculs utilisent les indicateurs de l’édition en cours.',
 'This JSON file contains your amounts in plain text and the places shown. Keep it on a private device. Your browser imports it locally without uploading the file. Calculations use the current data release.',
 'El archivo JSON contiene tus importes en texto claro y los lugares visibles. Guárdalo en un dispositivo privado. Se importa en el navegador sin enviar el archivo al servidor. Los cálculos usan la edición actual de los datos.')
const restore=t('Remplacer le scénario en cours','Replace current scenario','Reemplazar escenario actual')
const invalid=t('Fichier invalide ou incompatible','Invalid or incompatible file','Archivo inválido o incompatible')
const validAmount=(key,v)=>typeof v==='string'&&(v===''||(/^\d{1,8}(?:\.\d{1,2})?$/.test(v)&&Number(v)<=(key==='tax'?100:99999999)))
const validId=k=>typeof k==='string'&&Object.hasOwn(db,k)
function check(ok){if(!ok)throw Error('Invalid plan')}
function amounts(obj,all){
  check(obj&&typeof obj==='object'&&!Array.isArray(obj))
  const result={}
  for(const key of all?Object.keys(fields):Object.keys(obj)){
    check(Object.hasOwn(fields,key)&&validAmount(key,obj[key]))
    result[key]=obj[key]
  }
  return result
}
function parse(data){
  check(data.schema==='wigglife/1'&&Array.isArray(data.places)&&data.places.length>0&&data.places.length<=4)
  check(data.places.every(validId)&&new Set(data.places).size===data.places.length)
  const {origin,currency,housing,style,gross,index,months,shock,changes,delay=0}=data.plan
  check(validId(origin)&&Object.keys(profiles).includes(style)&&Object.keys(homeTypes).includes(housing))
  check(['EUR','USD','CAD','GBP','CHF','JPY'].includes(currency)&&typeof gross==='boolean'&&typeof index==='boolean')
  check([6,12,24,36,60].includes(months)&&Number.isInteger(shock)&&shock>=0&&shock<=40)
  check(Number.isInteger(delay)&&delay>=0&&delay<=months)
  const overrides={}
  for(const [id,row] of Object.entries(changes)){
    check(data.places.includes(id))
    overrides[id]=amounts(row,false)
  }
  return {origin,currency,housing,style,gross,index,months,shock,delay,changes:overrides,...amounts(data.plan,true)}
}
export function plans(list,popup,notify,apply){
  const download=t('Télécharger avec les montants','Download with amounts','Descargar con importes')
  const importFile=t('Ouvrir un dossier WiggLife','Open a WiggLife file','Abrir expediente WiggLife')
  popup(casebook,`<div class="stack"><p>${privateCopy}</p>
   <button id="backup" class="pill" ${list.length?'':'disabled'}>${icon('file-text',18)}${download}</button>
   <label>${importFile}<input type="file" id="reload" accept=".json,application/json"></label>
   <div id="preview-file" aria-live="polite"></div><button id="restore" class="cta" disabled>${restore}</button></div>`)
  const submit=$('#restore'),input=$('#reload'),info=$('#preview-file')
  $('#backup').onclick=()=>{
    const amounts=Object.fromEntries(Object.keys(fields).map(k=>[k,plan[k]===''?'':String(Number(plan[k]))]))
    const changes=Object.fromEntries(list.filter(id=>plan.changes[id]).map(id=>[id,Object.fromEntries(Object.entries(plan.changes[id]).map(([k,v])=>[k,String(Number(v))]))]))
    const data={schema:'wigglife/1',created:dayKey(),release:release.retrieved,places:list,plan:{...plan,...amounts,changes}}
    try{parse(data)}catch{return notify(invalid)}
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
    a.download='wigglife-'+dayKey()+'.json'
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
  }
  input.onchange=async()=>{
    submit.disabled=true
    info.textContent=''
    const file=input.files[0]
    if(!file)return
    try{
      check(file.size<=32768)
      const data=JSON.parse(await file.text())
      if(file!==input.files[0])return
      const next=parse(data)
      info.textContent=data.places.map(id=>db[id].name).join(' → ')+' · '+next.currency+' · '+profiles[next.style]
      submit.disabled=false
      submit.onclick=()=>{
        homeTrials.clear()
        Object.assign(plan,next)
        $('#modal').close()
        apply(data.places)
      }
    }catch{info.textContent=invalid}
  }
}
const tasks=[
 [t('Confronter le récit au quotidien','Compare the story with daily life','Contrastar el relato con el día a día'),n.read,'reader'],
 [t('Confirmer mon droit de séjour et de travail','Confirm my residence and work rights','Confirmar mis derechos de residencia y trabajo'),n.guide,'guide'],
 [t('Vérifier mes pistes professionnelles','Check my job leads','Verificar mis opciones de trabajo'),t('Emploi','Careers','Empleo'),'work'],
 [t('Valider le loyer et tester une hausse de prix','Confirm rent and test a price increase','Confirmar el alquiler y probar una subida'),n.compare,'compare'],
 [t('Poser une question à la communauté','Ask a local question','Preguntar a la comunidad'),'Connect','community']
]
export function checklist(list,go,notify){
  const slot=$('#next-steps')
  if(!slot)return
  const raw=store.read('checks',{})
  const flags=Object.fromEntries(list.map(id=>[id,Number.isInteger(raw?.[id])?raw[id]&31:0]))
  const label=t('Mes vérifications','My checklist','Mis comprobaciones')
  slot.innerHTML=`<small>${t('Coche toi-même chaque étape après vérification. La progression reste dans ce navigateur.','Mark each step yourself after checking it. Progress stays in this browser.','Marca cada paso después de comprobarlo. El progreso se guarda en este navegador.')}</small>`+list.map(id=>`
    <details><summary>${esc(db[id].name)} · ${label} <output id="steps-${id}"></output></summary>
     ${tasks.map(([task,action,mode],i)=>`<div class="spread wrap"><label class="flex"><input type="checkbox" data-task="${i}" data-place="${id}" ${flags[id]&(1<<i)?'checked':''}>${task}</label>
      <button class="text accent" data-place="${id}" data-step="${mode}">${mode==='reader'&&!db[id].lead?n.open:action} ↗</button></div>`).join('')}
    </details>`).join('')
  function update(){
    for(const id of list)$('#steps-'+id).textContent=tasks.filter((_,i)=>flags[id]&(1<<i)).length+'/'+tasks.length
  }
  $$('[data-task]',slot).forEach(el=>el.onchange=()=>{
    const {place,task}=el.dataset
    flags[place]^=1<<Number(task)
    if(!store.write('checks',flags))notify(t('Stockage indisponible','Storage unavailable','Almacenamiento no disponible'))
    update()
  })
  $$('[data-step]',slot).forEach(el=>el.onclick=()=>{
    const {place,step}=el.dataset,p=db[place]
    if(step==='guide')return go('reader','',false,{story:parent(p).id})
    if(step==='reader')return p.lead?go('reader','',false,{story:place}):go('place',place)
    if(step==='compare')return go('compare',place,false,{resume:1})
    go(step,place)
  })
  update()
}
