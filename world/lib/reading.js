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
const kyotoNotes=[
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
    text:t('La chronique attribue à tort à Koichi Tanaka la fondation de Shimadzu. Dans son autobiographie, il raconte avoir rejoint l’entreprise en 1983. Il y travaillait à Kyoto lorsqu’il a partagé le prix Nobel de chimie en 2002.',
      'The story incorrectly identifies Koichi Tanaka as Shimadzu’s founder. In his autobiography he describes joining the company in 1983. He worked there in Kyoto when he shared the 2002 Nobel Prize in Chemistry.',
      'La crónica atribuye por error la fundación de Shimadzu a Koichi Tanaka. En su autobiografía cuenta que se incorporó a la empresa en 1983. Trabajaba allí, en Kioto, cuando compartió el Premio Nobel de Química en 2002.'),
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
    if(item.data.trim()&&!item.parentElement.closest('button'))candidates.push(item)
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
