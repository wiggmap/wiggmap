import {$,$$,t,icon,esc} from './catalog.js'
import {profiles,plan} from './plan.js'
import {money,language,signal} from './facts.js'
import {readLife} from './life-query.js'

const samples=[
  [t('Mer et télétravail','Coastal remote work','Teletrabajo y mar'),t('Je télétravaille au bord de la mer, je parle espagnol.','Remote work near the sea, I speak Spanish.','Teletrabajo cerca del mar, hablo español.')],
  [t('Avec les enfants','With kids','Con hijos'),t('En famille, hiver doux, air pur.','With kids, mild winters and clean air.','En familia, inviernos suaves y aire limpio.')],
  [t('Un nouveau départ','A fresh start','Un nuevo comienzo'),t('Je cherche un emploi près de la mer, un climat agréable, un coût de la vie raisonnable et une vraie qualité de vie.','I want to find a job near the sea, with a pleasant climate, a reasonable cost of living and a good quality of life.','Busco empleo cerca del mar, con un clima agradable, un coste de vida razonable y una buena calidad de vida.')]
]
const local=t('Analyse locale par règles. Ta phrase reste ici.','Local rule-based search. Your sentence stays in this tab.','Análisis local por reglas. Tu frase se queda aquí.')
const inputName=t('Décris la vie que tu cherches','Describe the life you want','Describe la vida que buscas')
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
export function attachSearch({s,criterion,labels,purposes,sync,adjust,relativeOptions}){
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
    input.value='';input.style.height=''
    report.replaceChildren()
    sync()
    input.focus()
  }
  function apply(){
    revert()
    if(!input.value.trim()){resetSearch();return}
    const result=readLife(input.value,plan.currency)
    const {edits,skipped,weights,languages,leftovers,clarify}=result
    const summary=[],notes=[]
    // Only carry over consciously set criteria. In particular neither UI
    // language nor the language of a passport is a language preference.
    if(result.found.length)assign(s,'searching',true)
    if(edits.comfort){
      delete edits.comfort
      edits.cold??=s.cold
      edits.hot??=s.hot
    }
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
        case 'cold':case 'hot':addWeight('climate');break
        case 'relative':addWeight('cost');break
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
    if(clarify.includes('nationality')||clarify.includes('age'))notes.push(t('WiggMap ne déduit ni tes langues, ni ton lieu de départ, ni tes droits de ton âge ou de ta nationalité.','WiggMap does not infer languages, origin or residency rights from age or nationality.','WiggMap no deduce idiomas, origen ni permisos a partir de tu edad o nacionalidad.'))
    const change=(id,label)=>`<button class="text" data-adjust="${id}">${esc(label)} ${icon('arrow-up-right',14)}</button>`
    const refine=[]
    if(edits.cold!=null||edits.hot!=null)refine.push(change('cold',t('Moyennes mensuelles','Monthly averages','Medias mensuales')+' · '+s.cold+'–'+s.hot+' °C'))
    if(edits.relative)refine.push(change('relative',+s.budget&&+s.max?labels.limit:relativeOptions[edits.relative]))
    if((edits.budget||edits.max)&&!(+s.budget&&+s.max))refine.push(change(+s.budget?'max':'budget',criterion.cost))
    if(edits.goal==='work'&&!s.job)refine.push(change('profession',t('Préciser le secteur','Specify industry','Indicar sector')))
    if(clarify.includes('nationality'))refine.push(change('scope',labels.entry))
    const quality=clarify.includes('quality')?`<div class="wrap quality"><small>${t('Pour toi, la qualité de vie, c’est…','What matters for your quality of life?','¿Qué es para ti la calidad de vida?')}</small>
      ${['air','school','health','homicide'].map(k=>`<button class="chip" data-quality="${k}">${criterion[k]}</button>`).join('')}</div>`:''
    const title=summary.length||refine.length&&result.found.length?t('Préférences appliquées','Preferences applied','Preferencias aplicadas'):t('Aucun critère reconnu','No criteria recognized','No se reconoció ningún criterio')
    report.innerHTML=`<div class="spread wrap"><b ${result.found.length?'id="life-conclusion"':''}>${title}</b><button class="text" id="undo-query">${icon('rotate-ccw',14)}${reset}</button></div>
      ${summary.length?`<small class="accent">${esc(summary.join('  ·  '))}</small>`:''}
      ${refine.length?`<div class="wrap"><small>${t('À préciser','Fine-tune','Por precisar')}</small>${refine.join('')}</div>`:''}
      ${quality}
      ${notes.map(note=>`<small>${esc(note)}</small>`).join('')}`
    $('#undo-query').onclick=resetSearch
    $$('[data-adjust]',report).forEach(b=>b.onclick=()=>adjust(b.dataset.adjust))
    $$('[data-quality]',report).forEach(b=>b.onclick=()=>{
      const k=b.dataset.quality
      assign(s.weight,k,b.ariaPressed==='true'?0:3)
      sync()
    })
    sync()
    if(matchMedia('(max-width:800px)').matches){
      report.tabIndex=-1
      report.focus({preventScroll:true})
      report.scrollIntoView({block:'start'})
    }
  }
  input.oninput=()=>{
    input.style.height='auto'
    input.style.height=Math.min(170,input.scrollHeight+3)+'px'
  }
  form.onsubmit=e=>{e.preventDefault();apply()}
  input.onkeydown=e=>{
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();apply()}
  }
  $$('[data-phrase]',form).forEach(btn=>btn.onclick=()=>{input.value=samples[+btn.dataset.phrase][1];input.oninput();apply()})
}
