// The icebreakers are editorial questions. No community content or user
// text is sent to a translation service. Language choices are explicit.
import {$,$$,t,lang,esc,icon,parent,names as n,photo,clock,seed,dayKey,mark} from './catalog.js'

const letters={
 housing:['Qu’est-ce que tu vérifierais dans la rue avant de signer un bail ?','What would you check on the street before signing a lease?','¿Qué comprobarías en la calle antes de firmar un contrato de alquiler?','O que verificarias na rua antes de assinar um contrato de arrendamento?','賃貸契約を結ぶ前に、近所で何を確認しますか？','Was würdest du vor der Unterschrift im Viertel prüfen?','Che cosa controlleresti nel quartiere prima di firmare un contratto di affitto?'],
 transport:['Pour gagner du temps sur les trajets, quelle correspondance éviterais-tu ?','Which transfer would you avoid to save time on your commute?','¿Qué transbordo evitarías para ahorrar tiempo al ir al trabajo?','Que ligação evitarias para poupar tempo no caminho para o trabalho?','通勤時間を短くするなら、どの乗り換えを避けますか？','Wo würdest du auf dem Arbeitsweg lieber nicht umsteigen?','Quale cambio eviteresti per risparmiare tempo nel tragitto verso il lavoro?'],
 care:['Comment as-tu trouvé un médecin qui parle ta langue ?','How did you find a doctor who speaks your language?','¿Cómo encontraste a un médico que habla tu idioma?','Como encontraste um médico que fala a tua língua?','自分の言葉が通じる医師をどうやって見つけましたか？','Wie hast du eine Arztpraxis gefunden, in der deine Sprache gesprochen wird?','Come hai trovato un medico che parla la tua lingua?'],
 culture:['Quel petit geste permet de faire connaissance ici ?','What small gesture helps you get to know people here?','¿Qué pequeño gesto ayuda a conocer gente aquí?','Que pequeno gesto ajuda a conhecer pessoas aqui?','ここではどんな小さなきっかけで人と知り合えますか？','Mit welcher kleinen Geste lernt man hier Menschen kennen?','Quale piccolo gesto aiuta a conoscere le persone qui?'],
 work:['Où rencontrer des gens de son métier en arrivant ici ?','Where can newcomers meet people in the same line of work?','¿Dónde se puede conocer a gente de la misma profesión al llegar?','Ao chegar, onde se pode conhecer pessoas da mesma profissão?','引っ越してきたばかりの人はどこで同業の人に会えますか？','Wo kann man als Neuling Menschen aus dem eigenen Beruf kennenlernen?','Dove si possono conoscere persone del proprio settore appena arrivati?'],
 school:['Qu’aurais-tu aimé savoir avant la première rentrée scolaire ?','What do you wish you had known before the first day of school?','¿Qué te habría gustado saber antes del primer día de clase?','O que gostarias de ter sabido antes do primeiro dia de aulas?','最初の登校日の前に知っておきたかったことは何ですか？','Was hättest du vor dem ersten Schultag gern gewusst?','Che cosa avresti voluto sapere prima del primo giorno di scuola?'],
 paper:['Quelle démarche aurais-tu aimé anticiper, et où la vérifier officiellement ?','What paperwork do you wish you had started earlier, and where can I check the official requirements?','¿Qué trámite habrías empezado antes y dónde se consultan los requisitos oficiales?','Que burocracia terias tratado mais cedo e onde posso consultar as regras oficiais?','早めに始めればよかったと思う手続きは何ですか？公式情報はどこで確認できますか？','Welche Formalitäten hättest du früher erledigt und wo finde ich die offiziellen Vorgaben?','Quali pratiche avresti iniziato prima e dove posso verificare i requisiti ufficiali?'],
 budget:['Quelle dépense avais-tu oubliée dans ton premier budget ?','What expense did you leave out of your first budget?','¿Qué gasto se te olvidó incluir en tu primer presupuesto?','Que despesa ficou de fora do teu primeiro orçamento?','最初の予算で見落としていた出費は何ですか？','Welche Ausgabe hast du bei deinem ersten Budget vergessen?','Quale spesa avevi dimenticato nel tuo primo budget?'],
 walk:['S’il te restait deux heures de jour, où irais-tu marcher ?','With two hours of daylight left, where would you go for a walk?','Si te quedaran dos horas de luz, ¿por dónde pasearías?','Se ainda houvesse duas horas de luz, onde irias passear?','日が暮れるまであと2時間あったら、どこを散歩しますか？','Wenn es noch zwei Stunden hell wäre, wo würdest du spazieren gehen?','Con ancora due ore di luce, dove andresti a fare una passeggiata?'],
 hours:['Où passes-tu un dimanche sans dépenser un centime ?','Where can you spend a Sunday without spending a cent?','¿Dónde pasarías un domingo sin gastar un céntimo?','Onde passarias um domingo sem gastar um cêntimo?','お金を使わずに日曜日を過ごすなら、どこへ行きますか？','Wo verbringst du einen Sonntag, ohne einen Cent auszugeben?','Dove passeresti una domenica senza spendere un centesimo?'],
 night:['Après un service tardif, comment rentre-t-on et où peut-on encore dîner ?','After a late shift, how do you get home and where can you still eat?','Después de un turno de noche, ¿cómo vuelves a casa y dónde puedes cenar todavía?','Depois de sair tarde do trabalho, como se volta para casa e onde ainda se pode jantar?','仕事が遅く終わった時はどうやって帰りますか？まだ食事ができる場所はありますか？','Wie kommt man nach der Spätschicht nach Hause und wo gibt es noch etwas zu essen?','Come si rientra dopo un turno serale e dove si può ancora cenare?'],
 language:['Quel mot m’ouvrirait des portes dès mon arrivée ?','Which word could open doors when I arrive?','¿Qué palabra me abriría puertas al llegar?','Que palavra me abriria portas ao chegar?','引っ越してきたばかりのとき、どんな言葉が人との距離を縮めてくれますか？','Welches Wort könnte mir bei meiner Ankunft Türen öffnen?','Quale parola mi aprirebbe delle porte al mio arrivo?']
}
const languages=['fr','en','es','pt','ja','de','it']
const words=new Intl.DisplayNames(lang,{type:'language'})
const topics={
  housing:t('Logement','Housing','Vivienda'),transport:t('Transports','Transport','Transporte'),
  care:t('Santé','Healthcare','Salud'),work:t('Emploi','Work','Empleo'),school:t('Famille et école','Family & school','Familia y escuela'),
  culture:t('Vie locale','Local life','Vida local'),paper:t('Démarches','Paperwork','Trámites'),budget:n.budget,language:t('Langues','Languages','Idiomas')
}
const relations={
  here:t('J’habite ici','I live here','Vivo aquí'),
  moving:t('Je prépare mon arrivée','I’m planning a move','Estoy preparando mi llegada'),
  curious:t('Je découvre','I’m exploring','Estoy explorando')
}
const labels={
  need:t('Je cherche de l’aide','I need help with','Busco ayuda'),
  offer:t('Je peux aider','I can help with','Puedo ayudar'),
  relation:t('Mon projet','My plans','Mi proyecto'),
  language:t('Langue de l’échange','Exchange language','Idioma del intercambio')
}
export const catalogue={
  need:topics,offer:topics,relation:relations,language:Object.fromEntries('fr en es pt ja de it ar zh ko tr hi ru'.split(' ').map(k=>[k,words.of(k)]))
}
export function credit(meta){
  return `<div class="exchange-credit"><span>${esc(relations[meta.relation])} · ${esc(words.of(meta.language))}</span><b>${labels.need} · ${topics[meta.need]}</b><b>${labels.offer} · ${topics[meta.offer]}</b></div>`
}
const choose=(map,val)=>Object.entries(map).map(([v,k])=>`<option value="${v}" ${val===v?'selected':''}>${esc(k)}</option>`).join('')
const copy=t('Copier','Copy','Copiar')
export async function copyPhrase(node,message,notify){
  try{
    await navigator.clipboard.writeText(message)
    if(node.isConnected)notify(t('Texte copié','Text copied','Texto copiado'))
  }catch{
    if(!node.isConnected)return
    const text=document.createElement('textarea')
    text.readOnly=true;text.value=message;text.rows=3;text.ariaLabel=copy
    $('.copy-manual',node)?.remove();text.className='copy-manual';node.append(text);text.select()
    text.onblur=()=>text.remove()
  }
}
const previous=t('Question précédente','Previous question','Pregunta anterior')
const next=t('Question suivante','Next question','Pregunta siguiente')
const language=t('Langue de la question','Question language','Idioma de la pregunta')
const edit=t('Écrire','Write','Escribir')
const toHubs=t('Les échanges','Conversations','Conversaciones')
const route=t('Trajets miroirs','Mirror routes','Rutas espejo')
const postal=t('La question de Wigg','Wigg’s question','La pregunta de Wigg')
const privateText=t('Ta question · brouillon privé','Your question · private draft','Tu pregunta · borrador privado')
const numbers=x=>String(x).padStart(2,'0')
const code=t('Le lieu','Place','Lugar')
const label=t('Cartes de conversation','Conversation starters','Tarjetas de conversación')
export function letterhead(host,p,search,go,notify,write){
  const area=parent(p)
  const date=dayKey()
  const topic=new URLSearchParams(location.search).get('topic')
  const deck=Object.keys(letters)
  let requested=Object.hasOwn(letters,topic)
  const order=p.parent?['hours','culture','walk','night','housing','transport','language','work']:['budget','school','paper','language','work','care','culture']
  let key=requested?topic:order[seed(date+p.id)%order.length]
  let dialect=lang
  const head=document.createElement('header')
  head.className='letterhead'
  host.append(head)
  head.innerHTML=`<section class="local-cover" data-anchor="${area.id}">
   ${photo(p,'',true)}
   <div class="spread local-cap"><span>WiggMap Connect</span>
      <button class="pill" id="pick-hub">${icon('search',17)} ${t('Changer de lieu','Change place','Cambiar de lugar')}</button></div>
   <div class="dispatch-titles">
     <div><span>${p.zone?esc(area.name)+' &nbsp; / &nbsp; '+clock(p.zone):area.iso+' &nbsp; / &nbsp; '+n.country}</span>
      <h1><button data-open="${p.id}">${esc(p.name)}${icon('arrow-up-right',21)}</button></h1>
      <div class="flex">
       ${mark(p)}<button class="pill" data-nav="connect">${icon('arrow-left-right',17)}${route}</button>
       <button class="text" id="go-hub">${toHubs} ${icon('arrow-down',15)}</button>
      </div>
     </div>
     <section class="air-letter" aria-label="${label}">
       <div class="spread"><div id="prompt-title"></div><span class="letter-mark" aria-hidden="true">${icon('mail-open',24)}</span></div>
       <h2 aria-live="polite"></h2>
       <div class="letter-controls"><label>${icon('languages',17)}<select id="phrase-language" aria-label="${language}">${choose(Object.fromEntries(languages.map(k=>[k,words.of(k)])),lang)}</select></label>
        <button id="copy-line">${icon('copy',16)} ${copy}</button><button id="respond">${icon('square-pen',16)} ${edit}</button></div>
       <div class="spread letter-paging"><span></span><div class="flex"><button aria-label="${previous}" data-shift="-1">${icon('arrow-left',18)}</button>
       <button aria-label="${next}" data-shift="1">${icon('arrow-right',18)}</button></div></div>
     </section>
   </div>
   </section>
   <div class="frequency spread wrap">
    <div class="wrap hub-tabs" aria-label="${code}" role="group">${[area,...area.children].map(c=>`<button data-hub="${c.id}" aria-pressed="${p===c}">${esc(c.name)}</button>`).join('')}</div>
    <div class="wrap"><span id="local-read"></span>${p.zone?`<button class="text" data-live="${p.id}">${icon('sunrise',17)} ${n.live}</button>`:`<button class="text" data-nav="work">${icon('briefcase-business',17)} ${topics.work}</button>`}</div>
   </div>`
  $('#pick-hub',head).onclick=()=>search(item=>go('community',item.id))
  $$('[data-hub]',head).forEach(b=>b.onclick=()=>go('community',b.dataset.hub))
  $('#go-hub',head).onclick=()=>$('#town-hall',host).focus()
  const phrase=()=>letters[key][languages.indexOf(dialect)]
  const paper=$('.air-letter',head)
  const line=$('h2',paper)
  const update=()=>{
    $('#prompt-title',paper).textContent=requested&&topic===key?privateText:postal
    $('.letter-paging span',paper).textContent=label+' · '+numbers(deck.indexOf(key)+1)+' / '+numbers(deck.length)
    line.lang=dialect;line.textContent=phrase()
  }
  update()
  $('#phrase-language',paper).onchange=e=>{dialect=e.target.value;update()}
  $$('[data-shift]',paper).forEach(b=>b.onclick=()=>{
    key=deck[(deck.indexOf(key)+Number(b.dataset.shift)+deck.length)%deck.length];update()
  })
  $('#respond',paper).onclick=()=>write(phrase())
  $('#copy-line',paper).onclick=()=>copyPhrase(paper,phrase(),notify)
  return {pending:requested?phrase():null,topic:Object.hasOwn(topics,key)?key:'culture',
    clearDraft(){requested=false;update()}}
}
export function tradeTemplate(topic){
  const start={offer:topic==='language'?'culture':'language',need:topic,relation:'moving',language:lang}
  return `<section class="trade-desk">
    <div class="eyebrow">${t('Entraide locale','Local exchange','Ayuda local')}</div>
    <h2>${t('Un coup de main <em>en retour.</em>','A helping hand <em>in return.</em>','Una mano <em>a cambio.</em>')}</h2>
    <p>${t('Prépare un échange de savoirs. Tu peux emporter le texte avec toi ou le proposer aux membres de ce lieu.','Prepare a skill exchange. Take the text with you or offer it to members here.','Prepara un intercambio. Llévate el texto o propónselo a los miembros de este lugar.')}</p>
    <div id="exchange-fields">${Object.entries(catalogue).map(([k,opts])=>`<label>${labels[k]}<select data-tag="${k}">${choose(opts,start[k])}</select></label>`).join('')}</div>
    <p id="trade-copy"></p>
    <div class="wrap"><button id="trade-use" class="pill">${icon('square-pen',17)} ${t('Préparer le message','Prepare post','Preparar mensaje')}</button>
      <button id="trade-copy-btn" class="text">${icon('copy',16)} ${copy}</button></div>
    <div id="trade-search"></div>
  </section>`
}
export const getTags=host=>Object.fromEntries($$('[data-tag]',host).map(el=>[el.dataset.tag,el.value]))
export function tradeCopy(p,m){
  return [p.name+' · '+relations[m.relation],labels.need+' · '+topics[m.need],labels.offer+' · '+topics[m.offer],labels.language+' · '+words.of(m.language)].join('\n')
}
