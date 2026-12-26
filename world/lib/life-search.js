import {$,$$,t,icon,esc,cities,db} from './catalog.js'
import {profiles,plan} from './plan.js'
import {money,language,signal} from './facts.js'
import {readLife,queryIssue} from './life-query.js'
import {tellIncome} from './my-life.js'
import {hasLiving} from './living-cities.js'

const samples=[
  [t('Mer et télétravail','Coastal remote work','Teletrabajo y mar'),t('Je télétravaille au bord de la mer, je parle espagnol.','Remote work near the sea, I speak Spanish.','Teletrabajo cerca del mar, hablo español.')],
  [t('Avec les enfants','With kids','Con hijos'),t('En famille, hiver doux, air pur.','With kids, mild winters and clean air.','En familia, inviernos suaves y aire limpio.')],
  [t('Soleil et petit budget','Sun on a budget','Sol y poco presupuesto'),t('Je veux la mer, du soleil et un loyer pas cher.','I want the sea, sun and cheap rent.','Quiero mar, sol y un alquiler barato.')],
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
const omitted=t('Je ne sais pas encore mesurer','I can’t measure this yet','Todavía no sé medir')
// National guides name industries, not trades. Use their own wording.
const sectors={
  hospitality:t('Tourisme','Tourism','Turismo'),tech:t('Tech','Tech','Tecnolog'),health:t('Santé','Health','Salud'),
  build:t('Construction','Construction','Construcción'),teach:t('Éducation','Education','Educación'),finance:t('Finance','Financ','Finan')
}
// Wishes in everyday words. Sun and prices change a filter, others a weight.
const wishes={
  sun:t('Du soleil','Sunshine','Sol'),cheap:t('Une vie moins chère','A cheaper life','Una vida más barata'),
  sea:t('La mer','The sea','El mar'),homicide:t('La sécurité','Safety','La seguridad'),
  net:t('Une bonne connexion','Good internet','Buena conexión'),school:t('De bonnes écoles','Good schools','Buenas escuelas'),
  relief:t('La montagne','Mountains','La montaña'),near:t('Rester près de chez moi','Staying close to home','Estar cerca de casa')
}
const sunNote=t('Soleil · je m’appuie sur des hivers doux (≥ 10 °C) et des journées d’hiver d’au moins 9 h. Les heures d’ensoleillement réelles ne sont pas encore dans WiggMap.','Sun · I use mild winters (≥ 10 °C) and winter days of at least 9 h. Actual sunshine hours are not in WiggMap yet.','Sol · uso inviernos suaves (≥ 10 °C) y días de invierno de al menos 9 h. Las horas reales de sol aún no están en WiggMap.')
const rentNote=t('Loyer · je compare le niveau de prix des pays. Le loyer de chaque ville reste à vérifier.','Rent · I compare national price levels. Check rent for each city.','Alquiler · comparo los precios de cada país. Falta comprobar el alquiler de cada ciudad.')
const tradeNote=t('Ton métier · je regarde si le secteur est cité dans le guide du pays. Ça ne garantit pas une embauche.','Your job · I check whether the country guide mentions the industry. That does not guarantee work.','Tu oficio · miro si la guía del país menciona el sector. No garantiza un empleo.')
const ventureNote=t('Ouvrir une activité · statut, licence et visa changent selon le pays. À vérifier avant de choisir.','Starting a business · legal status, licences and visas vary by country. Check before choosing.','Abrir un negocio · el estatus, la licencia y el visado cambian según el país. Compruébalo antes de elegir.')
// Say the amount back exactly as it was given, then what it means per month.
const every={year:t('par an','a year','al año'),week:t('par semaine','a week','a la semana'),month:t('par mois','a month','al mes')}
const incomeLabel=r=>{
  const kind=r.gross===true?' '+t('brut','gross','bruto'):r.gross===false?' '+t('net','net','neto'):''
  const monthly=money(r.value,r.currency)+kind+' '+every.month
  return t('Revenu','Income','Ingresos')+' · '+(r.stated?money(r.stated,r.currency)+kind+' '+every[r.period]+' ≈ '+monthly:monthly)
}
const guessNote=t('Revenu · je l’ai lu comme un montant annuel. Écris « par mois » si c’est l’inverse.','Income · I read this as a yearly amount. Add “a month” if it is monthly.','Ingresos · lo he leído como un importe anual. Escribe «al mes» si es mensual.')
const grossNote=t('Revenu brut · les prélèvements changent selon le pays et ton statut. Compare plutôt un net.','Gross income · deductions depend on the country and your status. A net figure compares better.','Ingresos brutos · las retenciones cambian según el país y tu situación. Es mejor comparar un neto.')
const tripNote=t('Vacances · ce budget reste à part. WiggMap compare des prix de vie courante, pas des vols ni des hôtels.','Holiday · this budget stays separate. WiggMap compares everyday prices, not flights or hotels.','Vacaciones · este presupuesto queda aparte. WiggMap compara precios cotidianos, no vuelos ni hoteles.')
const reset=t('Annuler cette recherche','Undo this search','Deshacer esta búsqueda')
const detail={
  sea:'≤ 25 km',relief:'≥ 500 m / 80 km',air:'PM₂.₅ ≤ 10 µg/m³',
  homicide:signal.homicide+' ≤ 3 / 100 000',near:'≤ 3 000 km',net:signal.net+' ≥ 90 %',
  school:signal.school+' ≥ 5 %',health:signal.health+' ≤ 25 %',renewables:'≥ 25 %'
}
const promptNote={
  question:t('Ta question demande une réponse documentée. Pour comparer des villes, je préfère te demander tes priorités.','Your question needs a documented answer. To compare cities I need your own priorities.','Tu pregunta requiere una respuesta documentada. Para comparar ciudades necesito tus prioridades.'),
  currency:t('Cette devise diffère de celle de ton budget. Aucun change automatique.', 'This currency differs from your budget. No automatic conversion.', 'La moneda difiere de tu presupuesto. No hay conversión automática.'),
  daily:t('Deux montants pour la journée. Je laisse les deux de côté.', 'Two daily amounts. I’ll leave both out.', 'Hay dos importes diarios. Dejo ambos fuera.'),
  money:t('Deux montants mensuels se contredisent.', 'Monthly amounts conflict.', 'Los importes mensuales se contradicen.'),
  origin:t('Plusieurs villes de départ possibles.', 'Several possible home cities.', 'Hay varios posibles lugares de origen.'),
  temperature:t('Les températures se contredisent.', 'The temperature limits conflict.', 'Los límites de temperatura se contradicen.'),
  budget:t('Un montant seul ne suffit pas pour comparer deux paniers mensuels.', 'A single figure cannot compare two monthly baskets.', 'Una cifra no basta para comparar dos cestas mensuales.'),
  work:t('Un projet d’emploi ne renseigne ni sur les postes ouverts ni sur tes droits de travail.', 'A job search tells me neither what roles are open nor where you can work.', 'Buscar empleo no indica qué puestos hay ni dónde puedes trabajar.'),
  style:t('Plusieurs types de foyer sont possibles.', 'More than one household type is possible.', 'Hay más de un tipo de hogar posible.'),
  goal:t('Plusieurs projets sont possibles.', 'More than one plan is possible.', 'Hay más de un proyecto posible.'),
  quality:t('La qualité de vie dépend de tes priorités.', 'Quality of life depends on your priorities.', 'La calidad de vida depende de tus prioridades.'),
  unknown:t('Je n’ai pas encore de quoi comparer des villes.', 'I don’t have enough to compare cities yet.', 'Todavía no tengo suficiente para comparar ciudades.')
}
// A route change replaces the DOM but keeps the in-memory plan. Track only
// reversible data edits across route changes, never the submitted sentence.
let restore=[]
function revert(){for(const f of restore.reverse())f();restore=[]}
window.addEventListener('wigg-match-clear',revert)
export function attachSearch({s,criterion,labels,purposes,sync,adjust,relativeOptions,pause}){
  const form=$('#life-search'),input=$('#life-words'),report=$('#life-receipt')
  // Undo only the settings changed by this text. Subsequent manual edits,
  // confirmed work rights, Sunday restrictions and origin remain untouched.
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
  function resetSearch(){
    revert();extras=[];dropped=new Set();tellIncome(null)
    input.value='';input.style.height=''
    report.replaceChildren()
    sync()
    input.focus()
  }
  function present(node){
    node.tabIndex=-1
    node.focus({preventScroll:true})
    if(matchMedia('(max-width:800px)').matches)node.scrollIntoView({block:'start'})
  }
  function clarifyFirst(result,issue){
    pause()
    const title=t('Pas encore de classement','No ranking yet','Aún sin clasificación')
    const question=t('Qu’est-ce qui compte le plus pour toi ?','What matters most to you?','¿Qué es lo más importante para ti?')
    const hint=t('Choisis ce qui changerait vraiment ton quotidien. Tu pourras en ajouter d’autres ensuite.','Pick what would really change your daily life. You can add more afterwards.','Elige lo que de verdad cambiaría tu día a día. Después podrás añadir más.')
    const ask=issue==='budget'?result.edits.max?'budget':'max':null
    const questionCost=ask==='budget'?t('Combien dépenses-tu chaque mois aujourd’hui ?','What do you spend each month now?','¿Cuánto gastas al mes ahora?'):t('Quelle limite te fixes-tu par mois à destination ?','What is your monthly spending limit there?','¿Qué límite mensual te fijas allí?')
    const cost=ask?`<form id="clarify-cost" autocomplete="off">
      <label for="clarify-amount">${questionCost} · ${plan.currency}</label>
      <div><input id="clarify-amount" type="number" step="0.01" min="0.01" max="99999999" inputmode="decimal" required>
      <button type="submit" class="chip">${t('Comparer','Compare','Comparar')}</button></div>
      <small>${labels.basket} · ${t('Départ','From','Desde')} · ${esc(db[result.origin||plan.origin].name)}</small></form>`:''
    report.innerHTML=`<section class="match-clarify">${cost}
      <small>${title}</small>
      <h2>${question}</h2><p>${esc(result.venture&&issue==='unknown'?ventureNote:promptNote[issue])} ${hint}</p>
      ${result.dayYen?`<p>${t('Pour ta journée','For your day','Para tu día')} · ${money(result.dayYen,'JPY')}</p>`:''}
      <div class="wrap">${Object.entries(wishes).map(([k,name])=>`<button class="chip" data-clarify="${k}">${name}</button>`).join('')}</div>
      <div class="wrap"><button id="revise-query" class="text accent">${t('Préciser ma phrase','Edit my words','Aclarar mi frase')} ↑</button>
        <button id="undo-query" class="text">${reset}</button></div>
    </section>`
    if(ask)$('#clarify-cost').onsubmit=e=>{
      e.preventDefault()
      const amount=$('#clarify-amount').valueAsNumber
      if(amount>0&&amount<=99999999)apply('',{[ask]:amount})
    }
    $('#undo-query').onclick=resetSearch
    $('#revise-query').onclick=()=>input.focus()
    $$('[data-clarify]',report).forEach(b=>b.onclick=()=>apply(b.dataset.clarify))
    present(report)
  }
  // The visitor already named a place. Take them there, with what they told us.
  function arrive(result){
    pause()
    const p=db[result.destination],who=esc(p.name)
    report.innerHTML=`<section class="match-clarify match-arrive"><h2>${t(`Tu sais déjà où : ${who}.`,`You already know where: ${who}.`,`Ya sabes dónde: ${who}.`)}</h2>
      <p>${result.income?esc(incomeLabel(result.income))+'. ':result.edits.max?t('Budget','Budget','Presupuesto')+' · '+money(result.edits.max,plan.currency)+' '+every.month+'. ':''}${t('Regarde ce que ta vie y donnerait, ou compare avec des villes proches de tes envies.','See what your life there would look like, or compare it with other cities.','Mira cómo sería tu vida allí o compárala con otras ciudades.')}</p>
      <div class="wrap">${hasLiving(p.id)?`<button class="cta" data-nav="living" data-id="${p.id}">${t('Vivre un mardi à','Live a Tuesday in','Vivir un martes en')} ${who} ${icon('arrow-right',17)}</button>`:''}
        <button class="${hasLiving(p.id)?'pill':'cta'}" data-open="${p.id}">${t('Voir ce que ça coûte','See what it costs','Ver cuánto cuesta')}</button>
        <button class="pill" data-nav="compare" data-id="${p.id}">${t('Comparer','Compare','Comparar')}</button></div>
      <div class="wrap"><small>${t('Ou cherche une ville qui a…','Or look for a city with…','O busca una ciudad con…')}</small>${Object.entries(wishes).map(([k,name])=>`<button class="chip" data-clarify="${k}">${name}</button>`).join('')}</div>
      <button id="undo-query" class="text">${reset}</button></section>`
    $('#undo-query').onclick=resetSearch
    $$('[data-clarify]',report).forEach(b=>b.onclick=()=>apply(b.dataset.clarify))
    present(report)
  }
  // Wishes added from the buttons after the sentence. A new sentence clears them.
  let extras=[],dropped=new Set()
  function apply(reply='',additional={}){
    if(reply&&!extras.includes(reply))extras.push(reply)
    revert()
    const result=readLife(input.value,plan.currency,cities)
    // A crossed-out item is ignored, whatever the sentence says.
    for(const k of dropped){
      delete result.edits[k]
      if(result.weights.includes(k))result.weights.splice(result.weights.indexOf(k),1)
      if(k==='languages')result.languages.length=0
      if(k==='climate'){delete result.edits.cold;delete result.edits.hot}
      if(['income','trade','holiday','origin'].includes(k))result[k]=null
      if(k==='relative')result.rent=false
    }
    // On the way to a chosen city, a monthly budget is the money at hand.
    const purse=result.income||(result.destination&&result.edits.max?{value:result.edits.max,currency:plan.currency}:null)
    tellIncome(purse)
    const {edits,skipped,weights,languages,leftovers,clarify}=result
    Object.assign(edits,additional)
    if(extras.includes('sun'))edits.sun=true
    if(extras.includes('cheap'))edits.relative='less'
    const issue=queryIssue(result)
    if(issue==='destination'&&!extras.length){arrive(result);return}
    if(issue&&!extras.length){clarifyFirst(result,issue);return}
    const parts=[],notes=[]
    // Each understood item can be removed with one tap.
    const summary={push:(label,key)=>parts.push([label,key]),get length(){return parts.length}}
    if(extras.length){
      for(const field of ['goal','style'])if(skipped.includes(field))delete edits[field]
      if(skipped.includes('temperature')){delete edits.cold;delete edits.hot}
      if(skipped.includes('money')){delete edits.max;delete edits.budget}
      if(skipped.includes('origin'))result.origin=null
      if(skipped.includes('daily'))result.dayYen=null
      for(const k of extras)if(detail[k]&&!weights.includes(k))weights.push(k)
      if(skipped.length)notes.push(skipped.map(k=>promptNote[k]).join(' '))
    }
    if(edits.style==='retire'&&!edits.goal)edits.goal='retire'
    if(result.origin){
      assign(plan,'origin',result.origin)
      assign(s,'userOrigin',true)
      summary.push(labels.base+' · '+db[result.origin].name,'origin')
    }
    if(!result.origin&&!s.userOrigin&&plan.origin==='paris')notes.push(t('Départ proposé · Paris. Modifie-le dans ton profil.','Suggested origin · Paris. Change it in your profile.','Origen sugerido · París. Cámbialo en tu perfil.'))
    if(result.dayYen)summary.push(money(result.dayYen,'JPY')+' · '+t('par jour','per day','al día'))
    assign(s,'dayYen',result.dayYen)
    assign(s,'selectedKyoto',result.kyoto)
    assign(s,'excludeKyoto',result.excludeKyoto)
    // Only carry over consciously set criteria. In particular neither UI
    // language nor the language of a passport is a language preference.
    assign(s,'searching',true)
    assign(s,'partial',leftovers.length>0)
    assign(s,'income',result.income)
    if(edits.sun){
      delete edits.sun
      edits.cold=Math.max(edits.cold??10,10)
      edits.hot??=33
      assign(s,'light',9);assign(s.weight,'light',2)
      summary.push(wishes.sun,'sun');notes.push(sunNote)
    }else{
      if(edits.hot!=null&&edits.hot<=26)summary.push(t('Sans grosse chaleur','No strong heat','Sin mucho calor')+' · ≤ '+edits.hot+' °C','climate')
      else if(edits.cold>=10)summary.push((edits.cold>=14?t('De la chaleur','Warmth','Calor'):t('Hivers doux','Mild winters','Inviernos suaves'))+' · ≥ '+edits.cold+' °C','climate')
      if(edits.cold>=14)edits.hot??=33
      // Fleeing the heat should not also shut out places with a real winter.
      if(edits.hot<=22&&edits.cold==null)edits.cold=-20
    }
    if(result.trade){
      if(!edits.job){assign(s,'job',sectors[result.trade.key]);assign(s.weight,'job',2)}
      summary.push(result.trade.phrase+' → '+sectors[result.trade.key],'trade');notes.push(tradeNote)
    }
    if(result.venture)notes.push(ventureNote)
    if(result.rent)notes.push(rentNote)
    if(result.income){
      summary.push(incomeLabel(result.income),'income')
      if(result.income.guessed)notes.push(guessNote)
      if(result.income.gross)notes.push(grossNote)
    }
    if(result.holiday){
      const h=result.holiday
      summary.push(t('Vacances','Holiday','Vacaciones')+' · '+money(h.value,h.currency)+(h.period?' '+every[h.period]:''),'holiday')
    }
    if(result.away)notes.push(tripNote)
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
        case 'style':summary.push(profiles[value],key);break
        case 'goal':summary.push(purposes[value],key);break
        case 'cold':case 'hot':addWeight('climate');break
        case 'relative':summary.push(value==='less'?wishes.cheap:relativeOptions[value],key);addWeight('cost');break
        case 'job':summary.push(criterion.job+' · '+value,key);addWeight('job');break
        case 'abroad':summary.push(t('Autre pays','Abroad','Otro país'),key);break
        case 'max':case 'budget':
          summary.push((key==='max'?labels.limit:labels.goods)+' · '+money(value,plan.currency,2)+' '+every.month,key)
          if(s.weight.cost===0)assign(s.weight,'cost',4)
          break
      }
    }
    if(edits.job&&s.required)notes.push(labels.only)
    if((edits.budget||edits.max)&&!(+s.budget&&+s.max)){
      notes.push(t('Budget en attente. Il faut tes dépenses mensuelles actuelles et ton plafond mensuel.','Budget pending. Enter both current monthly spending and your monthly limit.','Presupuesto pendiente. Añade el gasto actual y el límite mensual.'))
    }
    if(skipped.includes('currency'))notes.push('WiggLife · '+plan.currency)
    for(const key of weights){
      addWeight(key)
      summary.push(criterion[key]+' · '+detail[key],key)
    }
    if(languages.length){assign(s,'langs',languages);addWeight('language');summary.push(signal.languages+' · '+languages.map(language).join(', '),'languages')}
    if(clarify.includes('nationality')||clarify.includes('age'))notes.push(t('WiggMap ne déduit ni tes langues, ni ton lieu de départ, ni tes droits de ton âge ou de ta nationalité.','WiggMap does not infer languages, origin or residency rights from age or nationality.','WiggMap no deduce idiomas, origen ni permisos a partir de tu edad o nacionalidad.'))
    const change=(id,label)=>`<button class="text" data-adjust="${id}">${esc(label)} ${icon('arrow-up-right',14)}</button>`
    const refine=[]
    if(edits.cold!=null||edits.hot!=null)refine.push(change('cold',t('Moyennes mensuelles','Monthly averages','Medias mensuales')+' · '+(s.cold<=-20?'≤ '+s.hot:s.cold+'–'+s.hot)+' °C'))
    if(edits.relative)refine.push(change('relative',+s.budget&&+s.max?labels.limit:relativeOptions[edits.relative]))
    if((edits.budget||edits.max)&&!(+s.budget&&+s.max))refine.push(change(+s.budget?'max':'budget',criterion.cost))
    if(edits.goal==='work'&&!s.job)refine.push(change('profession',t('Préciser le secteur','Specify industry','Indicar sector')))
    if(clarify.includes('nationality'))refine.push(change('scope',labels.entry))
    const quality=clarify.includes('quality')?`<div class="wrap quality"><small>${t('Pour toi, la qualité de vie, c’est…','What matters for your quality of life?','¿Qué es para ti la calidad de vida?')}</small>
      ${['air','school','health','homicide'].map(k=>`<button class="chip" data-quality="${k}">${criterion[k]}</button>`).join('')}</div>`:''
    const more=Object.entries(wishes).filter(([k])=>k==='cheap'?!edits.relative:k==='sun'?!parts.some(([,key])=>key==='sun'):!weights.includes(k))
    const title=summary.length||refine.length?t('Préférences appliquées','Preferences applied','Preferencias aplicadas'):t('Aucun critère reconnu','No criteria recognized','No se reconoció ningún criterio')
    report.innerHTML=`<div class="spread wrap"><b id="life-conclusion">${title}</b><button class="text" id="undo-query">${icon('rotate-ccw',14)}${reset}</button></div>
      ${parts.length?`<div class="wrap life-read"><small>${t('J’ai compris','I understood','He entendido')}</small>${parts.map(([label,key])=>key?`<button class="chip" data-drop="${key}" aria-label="${esc(t('Retirer','Remove','Quitar')+' : '+label)}">${esc(label)} ${icon('x',14)}</button>`:`<span class="chip">${esc(label)}</span>`).join('')}</div>`:''}
      ${refine.length?`<div class="wrap"><small>${t('À préciser','Fine-tune','Por precisar')}</small>${refine.join('')}</div>`:''}
      ${quality}
      <div class="wrap life-more"><small>${t('Ajouter une envie','Add a wish','Añadir un deseo')}</small>${more.map(([k,name])=>`<button class="chip" data-add="${k}">+ ${name}</button>`).join('')}</div>
      ${leftovers.length?`<small>${esc(omitted+' · '+leftovers.join(' / '))}</small>`:''}
      ${notes.length?`<details class="life-notes"><summary>${t('Comment je calcule','How this works','Cómo lo calculo')}</summary>${notes.map(note=>`<small>${esc(note)}</small>`).join('')}</details>`:''}`
    $('#undo-query').onclick=resetSearch
    $$('[data-adjust]',report).forEach(b=>b.onclick=()=>adjust(b.dataset.adjust))
    $$('[data-add]',report).forEach(b=>b.onclick=()=>{dropped.delete(b.dataset.add==='cheap'?'relative':b.dataset.add);apply(b.dataset.add)})
    $$('[data-drop]',report).forEach(b=>b.onclick=()=>{
      const k=b.dataset.drop
      dropped.add(k);extras=extras.filter(x=>x!==(k==='relative'?'cheap':k));apply()
    })
    $$('[data-quality]',report).forEach(b=>b.onclick=()=>{
      const k=b.dataset.quality
      assign(s.weight,k,b.ariaPressed==='true'?0:3)
      sync()
    })
    sync()
    present($('#try-kyoto')?.closest('.match-scene')||report)
  }
  if(s.searching){
    report.innerHTML=`<div class="spread wrap"><b id="life-conclusion"></b>
      <button class="text" id="undo-query">${icon('rotate-ccw',14)}${reset}</button></div>
      <small>${t('Tes préférences sont encore actives dans cet onglet.','Your preferences are still active in this tab.','Tus preferencias siguen activas en esta pestaña.')}</small>`
    $('#undo-query').onclick=resetSearch
  }
  input.oninput=()=>{
    if(report.firstElementChild){
      // A stale invitation or clarification must never be applied to a
      // different sentence still being typed.
      report.replaceChildren()
      pause()
    }
    input.style.height='auto'
    input.style.height=Math.min(170,input.scrollHeight+3)+'px'
  }
  form.onsubmit=e=>{e.preventDefault();extras=[];dropped=new Set();apply()}
  input.onkeydown=e=>{
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();extras=[];dropped=new Set();apply()}
  }
  $$('[data-phrase]',form).forEach(btn=>btn.onclick=()=>{input.value=samples[+btn.dataset.phrase][1];input.oninput();extras=[];dropped=new Set();apply()})
}
