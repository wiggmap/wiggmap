import {$, names as n, lang, t, icon, esc, fetchJSON} from './catalog.js'

export const lenses={
  home:t('Logement','Housing','Vivienda'),work:t('Travail','Work','Trabajo'),
  permit:t('Visas et séjour','Visas & permits','Visados y estancia'),
  health:t('Santé','Health','Salud'),family:t('Famille','Family','Familia'),
  tax:t('Fiscalité','Taxes','Impuestos'),travel:t('Transports','Transport','Transporte'),
  money:t('Montants','Amounts','Importes'),percent:t('Pourcentages','Percentages','Porcentajes'),
  year:t('Années','Years','Años')
}
export const focusName=t('Lire par thème','Read by topic','Leer por tema')
let files
export const readingFiles=()=>files??=Promise.all([
  fetchJSON('./data/reading-'+lang+'.json'),
  fetchJSON('./data/reading-sources.json')
]).catch(error=>{files=undefined;throw error})

const union=new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' '))
export const kyotoNotes=[
  {
    id:'pass',pattern:/¥\s*700\b/,
    title:t('Kyoto · Le pass à 700 ¥ a expiré','Kyoto · The ¥700 pass has expired','Kioto · El pase de 700 ¥ ya no es válido'),
    text:t('La ville a cessé de vendre le forfait de bus à 700 ¥ le 30 septembre 2023. Il a expiré le 31 mars 2024. Le guide municipal affiche 1 100 ¥ par adulte pour un autre titre, le pass métro et bus. Il couvre les lignes éligibles le jour de son activation et expire à la fin de cette journée.',
      'Kyoto stopped selling the ¥700 bus pass on 30 September 2023. It expired on 31 March 2024. The city lists a separate Subway & Bus 1-Day Pass at ¥1,100 per adult. It covers eligible routes on the day of activation and expires at the end of that day.',
      'Kioto dejó de vender el pase de autobús de 700 ¥ el 30 de septiembre de 2023. Caducó el 31 de marzo de 2024. La ciudad indica 1 100 ¥ por adulto para otro título, el pase de metro y autobús. Cubre las líneas incluidas el día de activación y caduca al final de ese día.'),
    docs:['kyoto-passjp','kyoto-cards']
  },
  {
    id:'tanaka',pattern:/Koichi Tanaka/i,
    title:t('Shimadzu · Le parcours de Koichi Tanaka','Shimadzu · Koichi Tanaka’s career','Shimadzu · La trayectoria de Koichi Tanaka'),
    text:t('L’ancienne édition attribuait à tort à Koichi Tanaka la fondation de Shimadzu. Dans son autobiographie, il raconte avoir rejoint l’entreprise en 1983. Il y travaillait à Kyoto lorsqu’il a partagé le prix Nobel de chimie en 2002.',
      'The archived edition incorrectly identified Koichi Tanaka as Shimadzu’s founder. In his autobiography he describes joining the company in 1983. He worked there in Kyoto when he shared the 2002 Nobel Prize in Chemistry.',
      'La edición anterior atribuía por error la fundación de Shimadzu a Koichi Tanaka. En su autobiografía cuenta que se incorporó a la empresa en 1983. Trabajaba allí, en Kioto, cuando compartió el Premio Nobel de Química en 2002.'),
    docs:['kyoto-prize','shim-bio']
  }
]
function kyotoEvidence(sources){
  if(new URL(location.href).searchParams.get('story')!=='kyoto')return ''
  return kyotoNotes.map(note=>`<section class="official-guide" id="kyoto-${note.id}" tabindex="-1">
    <h3>${note.title}</h3><p>${note.text}</p>
    ${note.docs.map(key=>{
      const doc=sources.docs[key]
      return `<a href="${esc(doc.href)}" target="_blank" rel="noopener noreferrer">${esc(doc.title)}${doc.date?' · '+doc.date:''} ↗</a>`
    }).join('')}
    <small>${t('Sources consultées le','Sources checked on','Fuentes consultadas el')} ${sources.checked}</small></section>`).join('')
}
export function guideSources(country,sources){
  let keys,text
  if(country.iso==='JP'){
    keys=['jp-short','jp-work']
    text=t('Pour un court séjour avec dispense de visa, la durée accordée à l’entrée varie selon la nationalité. Le ministère japonais indique 15 jours pour l’Indonésie et la Thaïlande, 30 pour Brunei et le Qatar, 90 pour les autres pays et territoires de sa liste. Les conditions de passeport et de préinscription varient. Pour travailler ou étudier, consulte la rubrique distincte du ministère.',
      'For visa-exempt short stays, the period granted on entry depends on nationality. Japan’s foreign ministry lists 15 days for Indonesia and Thailand, 30 for Brunei and Qatar, and 90 for the other countries and regions on its list. Passport and registration conditions vary. Check the separate ministry guidance for work or study.',
      'En las estancias cortas sin visado, el plazo concedido al entrar depende de la nacionalidad. El Ministerio de Exteriores de Japón indica 15 días para Indonesia y Tailandia, 30 para Brunéi y Catar, y 90 para los demás países y regiones de su lista. Las condiciones de pasaporte y registro previo varían. Para trabajar o estudiar, consulta la guía específica del ministerio.')
  }else if(union.has(country.iso)){
    keys=['fr-work']
    text=t('Les citoyens de l’UE peuvent exercer une activité salariée ou indépendante dans un autre pays de l’UE sans permis de travail. Vérifie séparément les formalités de séjour, la reconnaissance du diplôme et les règles de ta profession.',
      'EU citizens can work as employees or be self-employed in another EU country without a work permit. Check residence formalities, recognition of qualifications and any rules for your profession separately.',
      'La ciudadanía de la UE permite trabajar por cuenta propia o ajena en otro país de la UE sin permiso de trabajo. Consulta aparte los trámites de residencia, el reconocimiento de títulos y las normas de tu profesión.')
  }else return ''
  return kyotoEvidence(sources)+`<details class="official-guide"><summary>${icon('book-open',16)}${country.iso==='JP'?t('Japon · Quelle durée de séjour ?','Japan · How long can you stay?','Japón · ¿Cuánto tiempo puedes quedarte?'):t('UE · Qui peut travailler sans permis ?','EU · Who can work without a permit?','UE · ¿Quién puede trabajar sin permiso?')} ${icon('chevron-down',16)}</summary>
    <p>${text}</p>${keys.map(k=>{
      const doc=sources.docs[k]
      return `<a href="${esc(doc.href)}" target="_blank" rel="noopener noreferrer">${esc(doc.title)} · ${doc.date} ↗</a>`
    }).join('')}
    <small>${t('Vérification de ce point sur copie locale','This point checked against a local copy','Punto cotejado con una copia local')} · ${sources.checked}</small></details>`
}

export function marker(key,article){
  if(key.startsWith('1966-'))return t('Histoire et prospective · 1966 / 2086','History and speculation · 1966 / 2086','Historia y prospectiva · 1966 / 2086')
  if(key.startsWith('2056-'))return t('Scénario prospectif · 2056','Speculative scenario · 2056','Escenario hipotético · 2056')
  if(!article?.date)return t('Guide sans date de publication','Undated guide','Guía sin fecha de publicación')
  return article.place?t('Carnet de ville','City journal','Cuaderno de ciudad'):t('Grand format','Long read','A fondo')
}

// Only annotate a chosen topic, and only on request. Preserve links, source
// corrections and the original nodes on exit. Never inject text as HTML.
export function bindLens(chapter,patterns){
  const button=$('#magnify'),rail=$('#reader-lens')
  const select=$('select',rail),status=$('output',rail)
  const requested=new URL(location.href).searchParams.get('topic')
  const labels=Object.keys(patterns).filter(k=>Object.hasOwn(lenses,k))
  const candidates=[],walker=document.createTreeWalker(chapter,NodeFilter.SHOW_TEXT)
  while(walker.nextNode()){
    const item=walker.currentNode
    if(item.data.trim()&&!item.parentElement.closest('button,output'))candidates.push(item)
  }
  for(const note of kyotoNotes){
    const target=document.getElementById('kyoto-'+note.id)
    if(!target)continue
    const text=candidates.find(node=>note.pattern.test(node.data)&&!node.parentElement.closest('a,button'))
    if(!text)continue
    const link=document.createElement('button')
    link.className='erratum'
    link.textContent='↥ '+note.title
    link.onclick=()=>target.focus()
    text.after(link)
  }
  let marks=[],restorations=[],pos=0
  function reset(){
    for(const [text,span] of restorations)span.replaceWith(text)
    marks=[]
    restorations=[]
    pos=0
  }
  function show(step){
    marks[pos]?.classList.remove('located')
    pos=(pos+step+marks.length)%marks.length
    const active=marks[pos]
    active.classList.add('located')
    status.textContent=(pos+1)+' / '+marks.length
    for(let ancestor=active.parentElement;ancestor&&ancestor!==chapter;ancestor=ancestor.parentElement){
      if(ancestor.tagName==='DETAILS')ancestor.open=true
    }
    active.scrollIntoView({block:'center',inline:'nearest'})
  }
  function open(key){
    reset()
    const pattern=new RegExp('('+patterns[key]+')','giu')
    for(const text of candidates){
      const fragments=text.data.split(pattern)
      if(fragments.length===1)continue
      const span=document.createElement('span')
      fragments.forEach((value,i)=>{
        if(i%2===0){span.append(value);return}
        const mark=document.createElement('mark')
        mark.textContent=value
        marks.push(mark)
        span.append(mark)
      })
      text.replaceWith(span)
      restorations.push([text,span])
    }
    if(!marks.length){close();return}
    chapter.classList.add('highlight')
    rail.hidden=false
    button.ariaPressed='true'
    select.value=key
    updateRoute(key)
    show(0)
    select.focus({preventScroll:true})
  }
  function close(){
    reset()
    chapter.classList.remove('highlight')
    rail.hidden=true
    button.ariaPressed='false'
    updateRoute('')
    button.focus({preventScroll:true})
  }
  function updateRoute(topic){
    const url=new URL(location.href)
    if(topic)url.searchParams.set('topic',topic)
    else url.searchParams.delete('topic')
    history.replaceState(history.state,'',url)
  }
  function populate(){
    if(select.length)return
    for(const k of labels){
      const re=new RegExp(patterns[k],'iu')
      if(candidates.some(node=>re.test(node.data)))select.add(new Option(lenses[k],k))
    }
    if(!select.length)button.hidden=true
  }
  button.onclick=()=>{
    if(!rail.hidden){close();return}
    populate()
    if(select.length)open([...select.options].some(o=>o.value==='money')?'money':select.value)
  }
  select.onchange=()=>open(select.value)
  $('[data-turn="-1"]',rail).onclick=()=>show(-1)
  $('[data-turn="1"]',rail).onclick=()=>show(1)
  $('[data-end]',rail).onclick=close
  rail.onkeydown=event=>{if(event.key==='Escape')close()}
  if(requested&&labels.includes(requested)){
    populate()
    if([...select.options].some(o=>o.value===requested))open(requested)
  }
}
export function navigatorBar(){
  return `<div id="reader-lens" hidden role="group" aria-label="${focusName}">
    <select aria-label="${focusName}"></select>
    <output aria-live="polite"></output>
    <button data-turn="-1" aria-label="${t('Passage précédent','Previous passage','Pasaje anterior')}">${icon('chevron-left',18)}</button>
    <button data-turn="1" aria-label="${t('Passage suivant','Next passage','Pasaje siguiente')}">${icon('chevron-right',18)}</button>
    <button data-end aria-label="${n.close}">${icon('x',17)}</button>
    <small>${t('Repérage par mots-clés. Chiffres et règles à confirmer.','Keyword matches. Recheck figures and rules.','Búsqueda por palabras. Reconfirma cifras y normas.')}</small></div>`
}

// Keep official clarifications separate from keyword matches. The latter are
// editorial prompts, never a confidence score or a finding of inaccuracy.
const schengen=new Set('AT BE BG HR CZ DK EE FI FR DE GR HU IS IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE CH'.split(' '))
const correctionLabel=t('Mise au point','Clarification','Aclaración')
const pendingLabel=t('À confirmer','Check before relying on this','Por confirmar')
const checkTitle=t('Avant de décider','Before you decide','Antes de decidir')
const prompts={
  permit:t('Pour ton passeport et ton motif de séjour, demande au consulat le visa requis, la durée autorisée et le droit de travailler.','Ask the consulate which visa, length of stay and work rights apply to your passport and purpose of travel.','Consulta al consulado qué visado, duración de estancia y permiso de trabajo corresponden a tu pasaporte y motivo de viaje.'),
  tax:t('Vérifie auprès du fisc la résidence fiscale, la convention entre les pays et les déductions de ton foyer.','Ask the tax authority about residence, the treaty between the two countries and deductions for your household.','Consulta con Hacienda la residencia fiscal, el convenio entre países y las deducciones de tu hogar.'),
  home:t('Demande une annonce datée pour le même quartier et la même surface. Sépare loyer, charges et dépôt de garantie.','Request a dated listing in the same neighbourhood for the same floor area. Separate rent, bills and deposit.','Pide un anuncio fechado del mismo barrio y superficie. Separa alquiler, gastos y fianza.'),
  work:t('Vérifie auprès de l’employeur le brut annuel, les cotisations, la durée du travail et le nombre de versements.','Ask the employer for annual gross pay, deductions, hours and number of payments.','Confirma con la empresa el salario bruto anual, cotizaciones, jornada y número de pagas.'),
  health:t('Fais préciser par écrit les soins couverts, les délais de carence et ce qui restera à ta charge.','Ask for written details of covered care, waiting periods and out-of-pocket costs.','Pide por escrito las coberturas, los periodos de carencia y los gastos a tu cargo.'),
  money:t('Retrouve le tarif d’origine, sa devise, sa date et les taxes incluses. Un prix local ne vaut pas pour tout le pays.','Check the original price, currency, date and included taxes. A local price does not apply across a country.','Comprueba el precio de origen, moneda, fecha e impuestos incluidos. Un precio local no se aplica a todo el país.'),
  percent:t('Demande la période, le territoire et la population de référence avant de comparer ce taux.','Check the period, geographic scope and reference population before comparing this rate.','Comprueba el periodo, el territorio y la población de referencia antes de comparar esta tasa.')
}
const clarifications={
  uk:{
    title:t('Royaume-Uni · travail et études','UK · work and study','Reino Unido · trabajo y estudios'),
    match:/26[ ,.]?200|Skilled Worker|Graduate visa|visa Graduate/i,
    text:[
      t('Écarte les 26 200 £ de l’archive. Pour le visa Skilled Worker, le seuil habituel est le plus élevé entre 41 700 £ par an et le tarif de référence du métier. Des exceptions existent.',
        'Disregard the archive’s £26,200 figure. Skilled Worker applicants usually need the higher of £41,700 a year and their job’s going rate. Exceptions apply.',
        'Descarta las 26 200 £ del archivo. Para Skilled Worker suele exigirse la cifra más alta entre 41 700 £ anuales y el salario de referencia de la ocupación. Hay excepciones.'),
      t('Graduate visa, hors doctorat. Deux ans pour une demande déposée jusqu’au 31 décembre 2026 inclus, 18 mois à partir du 1er janvier 2027. Le doctorat donne trois ans.',
        'Graduate visa, excluding doctorates. Two years for applications by 31 December 2026, 18 months from 1 January 2027. Doctoral graduates get three years.',
        'Graduate visa, salvo doctorado. Dos años para solicitudes hasta el 31 de diciembre de 2026 inclusive, 18 meses desde el 1 de enero de 2027. Los doctorados dan tres años.'),
      t('Pour une visite, la nationalité et le motif déterminent si une autorisation électronique (ETA) ou un visa est nécessaire. Des exemptions existent.',
        'For a visit, nationality and purpose determine whether an electronic travel authorisation (ETA) or visa is required. There are exemptions.',
        'Para una visita, la nacionalidad y el motivo determinan si se necesita una autorización electrónica (ETA) o visado. Hay exenciones.')
    ],docs:['uk-skilled','uk-exceptions','uk-graduate','uk-eta']
  },
  pt:{
    title:t('Portugal · seuil D7 à reconfirmer','Portugal · recheck the D7 threshold','Portugal · confirma el umbral D7'),
    match:/\b760\b/,
    text:[t('N’utilise pas les 760 € de ce guide pour préparer un dossier D7. En 2026, la DGERT indique via PORDATA un salaire minimum général de 920 €. Confirme séparément auprès du consulat le seuil applicable à ton foyer.',
      'Do not use the €760 in this guide for a D7 application. DGERT via PORDATA lists a general minimum wage of €920 for 2026. Ask the consulate to confirm the applicable D7 threshold for your household separately.',
      'No utilices los 760 € de esta guía para solicitar el D7. La DGERT indica en PORDATA un salario mínimo general de 920 € en 2026. Confirma por separado con el consulado el umbral D7 para tu hogar.')],docs:['pt-min2']
  },
  travel:{
    title:t('Schengen · la règle des 90 jours','Schengen · the 90-day rule','Schengen · la regla de los 90 días'),
    match:/\b(?:90\b.{0,48}\b180|schengen)\b/i,
    text:[t('Les courts séjours se cumulent dans tout l’espace Schengen sur 180 jours glissants. Selon la nationalité, un visa peut être nécessaire. Vérifie sa durée propre, qui peut être plus courte. L’Irlande et Chypre appliquent des règles distinctes.',
      'Short stays add up across the Schengen area over a rolling 180 days. A visa may be required depending on nationality. Check its own duration, which may be shorter. Ireland and Cyprus have separate rules.',
      'Las estancias cortas se suman en todo el espacio Schengen durante 180 días móviles. Según la nacionalidad puede hacer falta visado. Comprueba su duración, que puede ser menor. Irlanda y Chipre tienen normas propias.')],docs:['ec-visa3','ec-calculator']
  }
}
function sourceCard(note,sources){
  return `<section class="review-proof"><h3>${note.title}</h3>
    ${note.text.map(v=>`<p>${v}</p>`).join('')}
    ${note.docs.map(k=>{
      const doc=sources.docs[k]
      return `<a href="${esc(doc.href)}" target="_blank" rel="noopener noreferrer">${esc(doc.title)} ↗</a>`
    }).join('')}
    <small>${t('Sources consultées le','Sources checked on','Fuentes consultadas el')} ${sources.checked}</small></section>`
}

function sensitivePassages(chapter,patterns,notes){
  const rules=Object.fromEntries(Object.keys(prompts).map(k=>[k,new RegExp(patterns[k],'iu')]))
  const result=[]
  const selector='p,li,blockquote,dd,div,tr'
  for(const block of chapter.querySelectorAll(selector)){
    if(block.querySelector(selector))continue
    const text=block.textContent.trim()
    if(!text)continue
    const updates=notes.filter(note=>note.match.test(text))
    const financial=rules.money.test(text)||rules.percent.test(text)
    const topic=rules.permit.test(text)||/\b(?:D[78]|schengen|immigra[a-z]+|residencia|citizenship|nationalit[ée])\b/i.test(text)?'permit':
      rules.tax.test(text)?'tax':financial&&rules.home.test(text)?'home':
      financial&&rules.work.test(text)?'work':financial&&rules.health.test(text)?'health':
      rules.money.test(text)?'money':rules.percent.test(text)?'percent':''
    if(!topic&&!updates.length)continue
    const target=block.matches('tr')?block.querySelector('td'):block
    if(target)result.push({target,text,topic:topic||'permit',updates})
  }
  return result
}

// Anonymous and ephemeral. A downloaded memo contains the user's selected
// archive excerpts, methodological questions and dated references only.
export function bindReview({chapter,key,place,patterns,sources,popup,title,date}){
  const area=schengen.has(place?.iso)
  const notes=[key==='united-kingdom'&&clarifications.uk,key==='portugal'&&clarifications.pt,area&&clarifications.travel].filter(Boolean)
  const inline=key==='kyoto'?kyotoNotes.map(note=>({...note,match:note.pattern,text:[note.text]})):[]
  const rows=sensitivePassages(chapter,patterns,[...notes,...inline])
  const selected=new Set()
  const relevant=notes.filter(n=>rows.some(row=>row.updates.includes(n)))
  const head=$('#reading-review')
  const undated=t('Archive sans date','Undated archive','Archivo sin fecha')
  const bundle=t('Ma liste de vérification','My checklist','Mi lista de comprobación')
  const start=t('Voir les passages','See passages','Ver pasajes')
  const unknown=t('Signalement automatique par mots-clés. Un passage sans repère peut aussi contenir une erreur.',
    'Automatic keyword flags. Unmarked passages can also contain errors.',
    'Avisos automáticos por palabras clave. Un pasaje sin aviso también puede contener errores.')
  const tag=t('Passages à revoir','Passages to check','Pasajes por revisar')
  const reminder=t('Cette liste reste en mémoire jusqu’à ce que tu quittes cet article.','Your list lasts until you leave this story.','La lista se borra al salir de este artículo.')
  const download=t('Télécharger ma liste','Download my list','Descargar mi lista')
  const record=t('Ajouter à ma liste','Add to my list','Añadir a mi lista')
  const calendar=t('Compter mes jours Schengen','Count my Schengen days','Contar mis días Schengen')
  const daysButton=area?`<button class="text accent" data-count-stay>${icon('clock-3',16)}${calendar}</button>`:''
  const visibility=t('Repères dans le texte','In-text markers','Avisos en el texto')
  if(!rows.length&&!area)return
  head.innerHTML=`<section class="reader-checks">
    <div class="spread wrap"><h2>${checkTitle}</h2><small>${date||undated}</small></div>
    ${rows.length?`<div class="review-key">
      <small>${icon('info',15)} ${pendingLabel}</small>
      ${rows.some(r=>r.updates.length)?`<small>${icon('book-open',15)} ${correctionLabel}</small>`:''}
      <label><input id="show-review-markers" type="checkbox" checked> ${visibility}</label></div>`:''}
    ${rows.length?`<div class="wrap"><button class="chip" data-review-all>${tag} · ${rows.length}</button>
    <button class="text accent" data-review-saved hidden></button></div><p>${unknown}</p>`:''}
    ${relevant.map(note=>`<details class="review-detail" ${note!==clarifications.travel?'open':''}><summary>${note.title}</summary>${sourceCard(note,sources)}</details>`).join('')}
    ${daysButton}
    </section>`
  const saved=$('[data-review-saved]',head)
  const openCount=()=>stayPlanner(popup,calendar,sources)
  if(area)$('[data-count-stay]',head).onclick=openCount
  if(!rows.length)return
  const markers=$('#show-review-markers',head)
  markers.onchange=()=>chapter.classList.toggle('without-markers',!markers.checked)
  function saveFile(){
    const content=[title,date||undated,unknown]
    for(const i of [...selected].sort((a,b)=>a-b)){
      const row=rows[i]
      content.push('',String(i+1)+' · '+lenses[row.topic]+' · '+pendingLabel,row.text,prompts[row.topic])
      for(const note of row.updates){
        content.push(note.title,...note.text,sources.checked,...note.docs.map(k=>sources.docs[k].href))
      }
    }
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([content.join('\n')],{type:'text/plain;charset=utf-8'}))
    a.download='WiggMap-'+key+'.txt'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  }
  function update(){
    saved.hidden=!selected.size
    saved.textContent=bundle+' · '+selected.size
  }
  function show(i){
    const row=rows[i]
    popup(lenses[row.topic],`<div class="review-dialog">
      <small>${row.updates.length?correctionLabel:pendingLabel} · ${date||undated}</small>
      <blockquote tabindex="0">${esc(row.text)}</blockquote>
      <button class="text accent" data-review-back>${t('Retrouver dans le texte','Find in story','Ver en el texto')} ↗</button>
      ${row.updates.map(n=>sourceCard(n,sources)).join('')}
      <p>${prompts[row.topic]}</p>
      ${row.topic==='permit'?daysButton:''}
      <div class="wrap"><button class="chip" data-review-toggle aria-pressed="${selected.has(i)}">${selected.has(i)?n.remove:record}</button>
      <button class="text accent" data-review-list>${bundle} (${selected.size})</button></div>
      <small>${reminder}</small>
      <div class="wrap"><button class="text" data-review-next>${tag} · ${i+1} / ${rows.length} →</button></div></div>`)
    const modal=$('#modal')
    $('[data-review-back]',modal).onclick=()=>{
      modal.close()
      for(let node=row.target;node&&node!==chapter;node=node.parentElement){
        if(node.tagName==='DETAILS')node.open=true
      }
      row.target.scrollIntoView({block:'center'})
      if(markers.checked)row.target.querySelector('.review-flag').focus({preventScroll:true})
      else{
        row.target.tabIndex=-1
        row.target.focus({preventScroll:true})
      }
    }
    const clock=$('[data-count-stay]',modal)
    if(clock)clock.onclick=openCount
    $('[data-review-toggle]',modal).onclick=e=>{
      if(selected.has(i))selected.delete(i)
      else selected.add(i)
      e.currentTarget.ariaPressed=String(selected.has(i))
      e.currentTarget.textContent=selected.has(i)?n.remove:record
      $('[data-review-list]',modal).textContent=bundle+' ('+selected.size+')'
      update()
    }
    $('[data-review-next]',modal).onclick=()=>show((i+1)%rows.length)
    $('[data-review-list]',modal).onclick=()=>list(!!selected.size)
  }
  function list(only=false){
    popup(only?bundle:checkTitle,`<div class="review-dialog"><small>${only?reminder:unknown}</small>
      <div class="wrap">${selected.size?`<button class="pill" data-export-review>${download} · ${selected.size}</button>`:''}
      ${only?`<button class="text accent" data-all-review>${start}</button>`:''}</div>
      <div>${rows.map((row,i)=>only&&!selected.has(i)?'':`<button class="review-line" data-review-id="${i}">
        <small>${i+1} · ${lenses[row.topic]} · ${row.updates.length?correctionLabel:pendingLabel}</small>
        <span>${esc(row.text.slice(0,125))}${row.text.length>125?'…':''}</span></button>`).join('')}</div></div>`)
    const modal=$('#modal')
    if(selected.size)$('[data-export-review]',modal).onclick=saveFile
    if(only)$('[data-all-review]',modal).onclick=()=>list(false)
    modal.querySelectorAll('[data-review-id]').forEach(b=>b.onclick=()=>show(Number(b.dataset.reviewId)))
  }
  rows.forEach((row,i)=>{
    const b=document.createElement('button')
    b.className='review-flag'
    const label=row.updates.length?correctionLabel:pendingLabel
    b.ariaLabel=label+' · '+lenses[row.topic]+' · '+(i+1)
    b.title=b.ariaLabel
    b.dataset.kind=row.updates.length?'update':'check'
    b.innerHTML=icon(row.updates.length?'book-open':'info',15)
    b.onclick=()=>show(i)
    row.target.classList.add('check-passage')
    row.target.prepend(b)
  })
  $('[data-review-all]',head).onclick=()=>list()
  saved.onclick=()=>list(true)
}

// Date inputs resolve to UTC midnight. Work exclusively in civil day numbers
// so daylight saving changes do not lose or add a day. No dates are persisted.
const dayMS=86400000
export function shortStay(stays){
  const ordered=stays.map(range=>[...range]).sort(([a],[b])=>a-b)
  const days=[]
  for(const [a,b] of ordered){
    if(!Number.isInteger(a)||!Number.isInteger(b)||a>b)return {error:'dates'}
    if(days.length&&a<=days.at(-1))return {error:'overlap'}
    // A continuous interval of 91 days alone always exceeds the ceiling.
    for(let i=a;i<=Math.min(a+90,b);i++)days.push(i)
  }
  if(!days.length)return {error:'dates'}
  let left=0,peak=0
  for(const [idx,d] of days.entries()){
    while(days[left]<d-179)left++
    const count=idx-left+1
    if(count>90)return {over:d,count,first:d-179}
    peak=Math.max(peak,count)
  }
  return {count:days.length-left,peak,last:days.at(-1),first:days.at(-1)-179}
}

function stayPlanner(popup,title,sources){
  const entry=t('Entrée','Entry','Entrada')
  const exit=t('Sortie','Exit','Salida')
  const more=t('Ajouter un séjour','Add a stay','Añadir una estancia')
  const instructions=t('Ajoute tous tes courts séjours passés et prévus dans l’espace Schengen. Chaque journée est comptée, entrée et sortie incluses. Regroupe deux séjours qui partagent une date.',
    'Include all previous and planned short stays across Schengen. Each day counts, including entry and exit. Combine stays sharing a date.',
    'Añade todas las estancias cortas anteriores y previstas en el espacio Schengen. Cada día cuenta, incluidos entrada y salida. Agrupa las estancias que compartan fecha.')
  const disclaimer=t('Estimation locale sans enregistrement. Réservée au régime général 90/180. Pour un visa plus court, un titre de séjour, un visa long séjour ou une exception, consulte le consulat. Ce calcul ne confirme aucun droit d’entrée.',
    'Local estimate. Dates are not stored. Only for the standard 90/180 regime. For shorter visas, residence permits, long-stay visas or exceptions, ask the consulate. This cannot confirm a right of entry.',
    'Estimación local sin guardar fechas. Solo para el régimen general 90/180. Si tienes un visado más corto, permiso de residencia, visado de larga duración o una excepción, consulta con el consulado. El cálculo no confirma el derecho de entrada.')
  const missing=t('Indique les deux dates de chaque séjour dans l’ordre.','Enter both dates of each stay in order.','Indica ambas fechas de cada estancia en orden.')
  const overlap=t('Ces séjours se chevauchent. Regroupe les journées communes.','Stays overlap. Merge shared dates.','Las estancias se solapan. Agrupa los días comunes.')
  const over=t('Premier dépassement détecté','First day over the limit','Primer día por encima del límite')
  const maximum=t('Maximum sur 180 jours glissants','Highest count in any rolling 180 days','Máximo en 180 días móviles')
  const last=t('Jours dans la dernière période','Days in the final window','Días en el último periodo')
  const showDate=d=>new Date(d*dayMS).toLocaleDateString(lang,{timeZone:'UTC'})
  popup(title,`<div class="review-dialog stay-tool">
    <p>${instructions}</p><small>${disclaimer}</small><div id="stay-rows"></div>
    <div><button class="chip" id="more-stays">+ ${more}</button></div>
    <output id="stay-count" aria-live="polite"></output>
    ${sourceCard(clarifications.travel,sources)}</div>`)
  const container=$('#stay-rows'),output=$('#stay-count')
  const fields=()=>[...container.querySelectorAll('.stay-row')]
  function refresh(){
    const ranges=fields().map(el=>[...el.querySelectorAll('input')].map(input=>input.valueAsNumber/dayMS))
    const result=shortStay(ranges)
    if(result.error){output.textContent=result.error==='overlap'?overlap:missing;return}
    const offending=Number.isFinite(result.over)
    const headline=offending?over:maximum
    const value=offending?showDate(result.over):result.peak+' / 90'
    const track=offending?91:result.peak
    output.innerHTML=`<small>${headline}</small><b>${value}</b>
      <span class="stay-meter" aria-hidden="true"><i style="width:${Math.min(track,90)*100/90}%;background:${offending?'#c26a0a':'var(--leaf-ink)'}"></i></span>
      <small>${offending?'':last+' · '}${showDate(result.first)} – ${showDate(offending?result.over:result.last)} · ${result.count} / 90</small>`
  }
  function add(focus=false){
    const row=document.createElement('div')
    row.className='stay-row'
    row.innerHTML=`<label>${entry}<input type="date" autocomplete="off"></label>
      <label>${exit}<input type="date" autocomplete="off"></label>
      <button aria-label="${n.remove}">${icon('x',17)}</button>`
    row.querySelector('button').onclick=()=>{
      row.remove()
      if(!fields().length)add(true)
      else $('#more-stays').focus()
      refresh()
    }
    container.append(row)
    if(focus)row.querySelector('input').focus()
    refresh()
  }
  add()
  container.oninput=refresh
  $('#more-stays').onclick=()=>add(true)
}
