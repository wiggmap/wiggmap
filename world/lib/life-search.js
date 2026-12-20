import {$,$$,t,icon,esc} from './catalog.js'
import {profiles,plan} from './plan.js'
import {money,language,signal} from './facts.js'
import {readLife} from './life-query.js'

const samples=[
  [t('Mer et télétravail','Coastal remote work','Teletrabajo y mar'),t('Je télétravaille au bord de la mer, je parle espagnol.','Remote work near the sea, I speak Spanish.','Teletrabajo cerca del mar, hablo español.')],
  [t('Avec les enfants','With kids','Con hijos'),t('En famille, hiver doux, air pur.','With kids, mild winters and clean air.','En familia, inviernos suaves y aire limpio.')],
  [t('À deux','As a couple','En pareja'),t('En couple, montagnes et portugais.','As a couple, mountains and Portuguese.','En pareja, montañas y portugués.')]
]
const local=t('Lecture par mots-clés dans cet onglet. Ta phrase reste ici.','Local keyword search. Your sentence stays in this tab.','Búsqueda por palabras clave en esta pestaña. Tu frase se queda aquí.')
const inputName=t('Décris ton quotidien idéal','Describe your ideal day-to-day life','Describe tu vida cotidiana ideal')
export const prompt=()=>`<form id="life-search" autocomplete="off">
  <label for="life-words">${inputName}</label>
  <div class="life-line"><textarea rows="2" name="" id="life-words" spellcheck="false" autocorrect="off" autocomplete="off" maxlength="350" placeholder="${esc(samples[0][1])}"></textarea>
   <button class="round" type="submit" aria-label="${t('Appliquer ma recherche','Apply my search','Aplicar mi búsqueda')}">${icon('arrow-right',22)}</button></div>
  <div class="wrap">${samples.map(([name],i)=>`<button class="chip" type="button" data-phrase="${i}">${name}</button>`).join('')}</div>
  <small>${icon('lock-keyhole',13)}${local}</small></form>`
const omitted=t('Non interprété','Not interpreted','Sin interpretar')
const reset=t('Annuler cette recherche','Undo this search','Deshacer esta búsqueda')
const detail={
  sea:'≤ 25 km',relief:'≥ 500 m / 80 km',air:'PM₂.₅ ≤ 10 µg/m³',
  homicide:signal.homicide+' ≤ 3 / 100 000',near:'≤ 3 000 km',net:signal.net+' ≥ 90 %',
  school:signal.school+' ≥ 5 %',health:signal.health+' ≤ 25 %',renewables:'≥ 25 %'
}
export function attachSearch({s,criterion,labels,purposes,sync}){
  const form=$('#life-search'),input=$('#life-words'),report=$('#life-receipt')
  // Undo only the settings changed by this text. Subsequent manual edits,
  // confirmed work rights, Sunday restrictions and origin remain untouched.
  let restore=[]
  function assign(obj,key,value){
    const had=Object.hasOwn(obj,key),before=obj[key]
    obj[key]=value
    const signature=JSON.stringify(value)
    restore.push(()=>{
      if(JSON.stringify(obj[key])!==signature)return
      if(had)obj[key]=before
      else delete obj[key]
    })
  }
  function revert(){for(const f of restore.reverse())f();restore=[]}
  function resetSearch(){
    revert()
    input.value=''
    report.replaceChildren()
    sync()
    input.focus({preventScroll:true})
  }
  function apply(){
    revert()
    if(!input.value.trim()){resetSearch();return}
    const result=readLife(input.value,plan.currency)
    const {edits,skipped,weights,languages,leftovers}=result
    const summary=[],notes=[]
    if((edits.cold??s.cold)>(edits.hot??s.hot)){
      delete edits.cold;delete edits.hot
      notes.push(t('Températures incompatibles. Révise les limites.','Temperature limits conflict. Review the range.','Temperaturas incompatibles. Revisa los límites.'))
    }
    const addWeight=key=>{
      if(!s.weight[key]||s.weight[key]<3)assign(s.weight,key,3)
    }
    for(const [key,value] of Object.entries(edits)){
      assign(key==='style'?plan:s,key,value)
      switch(key){
        case 'style':summary.push(profiles[value]);break
        case 'goal':summary.push(purposes[value]);break
        case 'cold':case 'hot':summary.push(labels[key]+' '+value+' °C');addWeight('climate');break
        case 'job':summary.push(criterion.job+' · '+value);addWeight('job');break
        case 'abroad':summary.push(t('Autre pays','Abroad','Otro país'));break
        case 'max':case 'budget':
          summary.push((key==='max'?labels.limit:labels.goods)+' · '+money(value,plan.currency,2))
          if(s.weight.cost===0)assign(s.weight,'cost',4)
          break
      }
    }
    if(edits.job&&s.required)notes.push(labels.only)
    if((edits.budget||edits.max)&&!(+s.budget&&+s.max)){
      notes.push(t('Budget en attente. Il faut tes dépenses mensuelles actuelles et ton plafond mensuel.','Budget pending. Enter both current monthly spending and your monthly limit.','Presupuesto pendiente. Añade el gasto actual y el límite mensual.'))
    }
    if(skipped.includes('currency'))notes.push(t('Devise non appliquée.','Currency not applied.','Divisa no aplicada.')+' WiggLife · '+plan.currency)
    for(const key of weights){
      addWeight(key)
      summary.push(criterion[key]+' · '+detail[key])
    }
    if(languages.length){assign(s,'langs',languages);addWeight('language');summary.push(signal.languages+' · '+languages.map(language).join(', '))}
    if(leftovers.length)notes.push(omitted+' · '+leftovers.join(' / '))
    const title=summary.length?t('Préférences appliquées','Preferences applied','Preferencias aplicadas'):t('Aucun critère reconnu','No criteria recognized','No se reconoció ningún criterio')
    report.innerHTML=`<div class="spread wrap"><b>${title}</b><button class="text" id="undo-query">${icon('rotate-ccw',14)}${reset}</button></div>
      ${summary.length?`<small class="accent">${esc(summary.join('  ·  '))}</small>`:''}
      ${notes.map(note=>`<small>${esc(note)}</small>`).join('')}`
    $('#undo-query').onclick=resetSearch
    sync()
  }
  form.onsubmit=e=>{e.preventDefault();apply()}
  input.onkeydown=e=>{
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();apply()}
  }
  $$('[data-phrase]',form).forEach(btn=>btn.onclick=()=>{input.value=samples[+btn.dataset.phrase][1];apply()})
}
