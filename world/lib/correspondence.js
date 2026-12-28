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
// Keep the editorial art separate from member stories. Only these
// three cities have a purpose-made sequence of illustrated moments.
const editions={
  kyoto:['kyoto-lane','kyoto-tea','kyoto-night'],
  'rio-de-janeiro':['rio-street','rio-beach','rio-night'],
  bangkok:['bangkok-river','bangkok-market','bangkok-night']
}
export const illustratedMoments=p=>editions[p.id]?.map(file=>'media/cinema/'+file+'.webp')

export function letterhead(host,p,search,go,notify,write){
  const area=parent(p)
  const date=dayKey()
  const sequence=illustratedMoments(p)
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
   ${topic==='tuesday'&&p.parent?'':photo(sequence?{photo:sequence[0]}:p,'',true)}
   <div class="spread local-cap"><span>WiggMap Connect${sequence?' · '+t('Illustration IA','AI illustration','Ilustración IA'):''}</span>
      <button class="pill" id="pick-hub">${icon('search',17)} ${t('Changer de lieu','Change place','Cambiar de lugar')}</button></div>
   <div class="dispatch-titles">
     <div><span>${p.zone?esc(area.name)+' &nbsp; / &nbsp; '+clock(p.zone):area.iso+' &nbsp; / &nbsp; '+n.country}</span>
      <h1><button data-open="${p.id}">${esc(p.name)}${icon('arrow-up-right',21)}</button></h1>
      <div id="story-door"></div>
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
       <button id="air-compose" aria-controls="mail-desk" aria-expanded="false">${icon('mail-open',18)} ${t('Demander à quelqu’un sur place','Ask someone there','Preguntar a alguien de allí')} ${icon('arrow-down',17)}</button>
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
    current:()=>({key,dialect}),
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

// The public link carries a list of editorial keys only. A single-use
// invitation or a withdrawal code stays in the fragment until opened.
const subjectNames={...topics,
  walk:t('Balades','Walks','Paseos'),hours:t('Dimanche','Sundays','Domingos'),night:t('La nuit','Night life','La noche')}
const fieldTitle=t('Courrier de terrain','Field letters','Cartas de viaje')
const fieldIntro=t('Un regard sur place','A local perspective','Una mirada local')
const localOnly=t('Aucun envoi automatique. Copie ce lien et transmets-le toi-même.','Nothing is sent automatically. Copy this link and share it yourself.','No se envía nada automáticamente. Copia el enlace y compártelo tú.')
const closed=t('Cette lettre n’est pas accessible. Le lien peut avoir été utilisé, retiré ou ouvert avec le compte qui l’a créé.','This letter is unavailable. The link may be used, withdrawn or open in its creator’s account.','Esta carta no está disponible. Es posible que el enlace ya se haya utilizado, retirado o abierto con la cuenta de origen.')
const languagePicker=dialect=>`<label class="paper-lang">${language}<select class="mail-language">${choose(Object.fromEntries(languages.map(k=>[k,words.of(k)])),dialect)}</select></label>`
const colloquial=(key,dialect)=>letters[key][languages.indexOf(dialect)]
const expiry=timestamp=>t('Expiration','Expires','Caduca')+' · '+new Date(timestamp*1000).toLocaleString(lang,{dateStyle:'short',timeStyle:'short'})
const invitationLink=(place,type,payload)=>{
  const link=new URL(location.pathname,location.origin)
  link.search=new URLSearchParams({lang,view:'community',id:place.id})
  link.hash='field-'+type+'='+payload
  return link.href
}
const exposeLink=(host,link,help,notify)=>{
  host.innerHTML=`<small>${help}</small>
    <div class="paper-link"><input readonly type="text" autocomplete="off" aria-label="${t('Lien à copier','Link to copy','Enlace para copiar')}" value="${esc(link)}"><button class="pill" type="button">${icon('copy',16)} ${copy}</button></div>`
  $('button',host).onclick=()=>copyPhrase(host,link,notify)
  const field=$('input',host)
  field.onfocus=()=>field.select()
  field.focus()
}
const postmark=`<span class="letter-mark" aria-hidden="true">${icon('mail-open',24)}</span>`
const headingLine=(p,title,heading=p.name)=>`<div class="spread"><div><div class="eyebrow">${title}</div><h2>${esc(heading)}</h2></div>${postmark}</div>`
const explanation=t('Ce lien ne contient que le lieu, les langues et tes questions. Le destinataire te renvoie sa réponse par ses propres moyens.',
  'Only the destination, languages and questions go in this link. The recipient returns a reply through their own channel.',
  'El enlace solo incluye el lugar, los idiomas y las preguntas. El destinatario te devuelve la respuesta por su cuenta.')
const privateHelp=t('Une personne peut répondre une seule fois, sans compte. Toute personne ayant le lien peut l’utiliser. Réponse accessible dans le courrier de ce lieu et lisible par l’opérateur du pilote. Effacement au bout de 48 h.',
  'One person can answer once without signing in. Anyone holding the link can use it. The reply is visible in your mailbox here and readable by the pilot operator. Expires after 48 hours.',
  'Una persona puede responder una sola vez sin cuenta. Quien tenga el enlace puede usarlo. La respuesta llega a tu buzón local y el operador del piloto puede leerla. Caduca en 48 horas.')
const consentMail=t('J’accepte de conserver cette invitation dans le pilote privé.', 'I agree to store this invitation on the private pilot.', 'Acepto guardar la invitación en el piloto privado.')
const makePrivate=t('Créer le lien privé','Create private link','Crear enlace privado')
const privateMode=t('Recevoir une réponse ici','Get a reply here','Recibir una respuesta aquí')
const ready=t('Copie ce lien maintenant. Il ne sera plus affiché après avoir quitté cet écran.','Copy the link now. It will disappear when you leave this screen.','Copia el enlace ahora. Desaparecerá cuando salgas de esta pantalla.')
const removeMail=t('Supprimer la lettre et invalider le lien ?','Delete the letter and invalidate its link?','¿Eliminar la carta e invalidar su enlace?')
const flagMail=t('Masquer la réponse et la transmettre à la modération du pilote ?','Hide the reply and send it to pilot moderation?','¿Ocultar la respuesta y enviarla a moderación?')
export function mailDesk(host,p,heading,notify,run){
  const desk=document.createElement('section')
  desk.id='mail-desk'
  desk.hidden=true
  desk.tabIndex=-1
  $('.letterhead',host).after(desk)
  const opener=$('#air-compose',host)
  const labels=t('Choisis une à trois questions. Confie-les à quelqu’un qui connaît le lieu.','Choose one to three questions for someone who knows the place.', 'Elige entre una y tres preguntas para alguien que conozca el lugar.')
  desk.innerHTML=`<div class="mail-tools stack">
    <div class="spread"><div class="eyebrow">${fieldTitle}</div><button id="close-desk" class="round" aria-label="${t('Fermer','Close','Cerrar')}">${icon('x',18)}</button></div>
    <h2>${fieldIntro}</h2><p>${labels}</p>
    <div class="wrap">${Object.keys(letters).map(k=>`<button class="chip" data-subject="${k}">${subjectNames[k]}</button>`).join('')}</div>
    <p class="small">${explanation}</p>
    <button class="pill" id="link-basic">${icon('arrow-up-right',16)}${t('Lien sans compte','Link without an account','Enlace sin cuenta')}</button>
    <div id="basic-url"></div><div id="registered-mail"></div>
  </div><section class="air-letter mail-preview">
    ${headingLine(p,fieldTitle)} <div id="field-list" aria-live="polite"></div>
    ${languagePicker(lang)}
  </section>`
  const basic=$('#basic-url',desk),privateTools=$('#registered-mail',desk)
  const topics=$$('[data-subject]',desk),select=$('select',desk)
  let current=[],access=null,own=null,sending=''
  const redraw=()=>{
    basic.replaceChildren()
    const preview=$('#field-list',desk)
    preview.lang=select.value
    preview.innerHTML=current.map((k,i)=>`<div><small>0${i+1}</small><p>${esc(colloquial(k,select.value))}</p></div>`).join('')
    topics.forEach(button=>{
      const chosen=current.includes(button.dataset.subject)
      button.setAttribute('aria-pressed',String(chosen))
      button.disabled=chosen?current.length===1:current.length===3
    })
    const check=$('#registered-mail input[type=checkbox]',desk)
    if(check)check.checked=false
  }
  select.onchange=redraw
  for(const button of topics)button.onclick=()=>{
    const k=button.dataset.subject
    current=current.includes(k)?current.filter(x=>x!==k):[...current,k]
    redraw()
  }
  $('#link-basic',desk).onclick=()=>exposeLink(basic,invitationLink(p,'ask',[select.value,...current].join('.')),localOnly,notify)
  const close=()=>{
    desk.hidden=true
    opener.setAttribute('aria-expanded','false')
    opener.focus()
  }
  $('#close-desk',desk).onclick=close
  opener.onclick=()=>{
    if(!desk.hidden)return close()
    const {key,dialect}=heading.current()
    select.value=dialect
    current=[key]
    desk.hidden=false
    opener.setAttribute('aria-expanded','true')
    redraw()
    desk.focus()
    desk.scrollIntoView({block:'start'})
  }
  return state=>{
    const member=state.me?.id||0
    const enabled=Array.isArray(state.cards)
    const role=member&&enabled?'member':!member&&state.enabled?'guest':'offline'
    if(own!==null&&member!==own&&own){
      desk.hidden=true
      opener.setAttribute('aria-expanded','false')
      current=[]
      basic.replaceChildren()
      $('#field-list',desk).replaceChildren()
    }
    if(access!==role||own!==member){
      own=member;access=role
      privateTools.innerHTML=access==='member'?`<details id="private-envelope">
        <summary>${privateMode}</summary><form class="stack"><p class="small">${privateHelp}</p>
        <label class="flex"><input type="checkbox" required>${consentMail}</label>
        <button class="cta" type="submit">${makePrivate}</button></form>
        <div id="private-url"></div>
        <button id="find-mail" class="text accent">${t('Voir mon courrier','Open my letters','Ver mi buzón')} ↘</button>
      </details>`:access==='guest'?`<button class="text accent">${t('Connecte-toi pour recevoir une réponse ici','Sign in to get a reply here','Inicia sesión para recibir una respuesta aquí')} ↘</button>`:''
      if(access==='guest')$('button',privateTools).onclick=()=>$('#auth [name=alias]',host)?.focus()
      if(access==='member')$('#find-mail',privateTools).onclick=()=>$('#field-mail summary',host)?.focus()
      if(access==='member')$('form',privateTools).onsubmit=e=>{
        e.preventDefault()
        e.stopPropagation()
        if(!current.length||desk.hidden)return
        sending=select.value
        run({op:'card_create',consent:true,prompts:[...current]})
      }
    }
    if(access!=='member')return
    $('#find-mail',privateTools).hidden=!state.cards.length
    const link=$('#private-url',desk)
    if(state.invitation){
      const secret=state.invitation
      delete state.invitation
      $('#private-envelope',desk).open=true
      basic.replaceChildren()
      $('form',privateTools).reset()
      const sent=state.cards[0].prompts.map(k=>subjectNames[k]).join(' · ')
      exposeLink(link,invitationLink(p,'post',sending+'.'+secret),sent+' · '+words.of(sending)+'. '+ready+' '+localOnly,notify)
      link.dataset.card=state.cards[0].id
    }
    if(!state.cards.some(c=>String(c.id)===link.dataset.card&&!c.answers&&!c.flagged))link.replaceChildren()
  }
}
export function mailbox(node,state,run){
  if(!state.cards?.length)return
  const holder=document.createElement('section')
  holder.id='field-mail'
  node.prepend(holder)
  const hidden=t('Signalé à la modération','In moderation','En moderación')
  const waiting=t('En attente','Waiting','Pendiente')
  const replied=t('Réponse reçue','Reply received','Respuesta recibida')
  holder.innerHTML=`<div class="spread"><h3>${fieldTitle}</h3>
    <button class="text" id="refresh-mail" aria-label="${t('Actualiser le courrier','Refresh mail','Actualizar buzón')}">${icon('refresh-cw',18)}</button></div>
    ${state.cards.map(card=>`<details class="mail-item"><summary>${card.flagged?hidden:card.answers?replied:waiting} · ${card.id}</summary>
      <small>${expiry(card.expires)}</small>
      ${card.prompts.map((k,i)=>`<p>${esc(colloquial(k,lang))}</p>${card.answers?.[i]?`<blockquote>${esc(card.answers[i])}</blockquote>`:''}`).join('')}
      ${card.answers?`<small>${t('Récit personnel non vérifié.','Unverified personal account.','Relato personal sin verificar.')}</small>`:''}
      <div class="wrap"><button class="text" data-revoke="${card.id}">${t('Effacer','Delete','Eliminar')}</button>
      ${card.answers?`<button class="text negative" data-report-card="${card.id}">${t('Signaler et masquer','Report and hide','Denunciar y ocultar')}</button>`:''}</div>
    </details>`).join('')}`
  $('#refresh-mail',holder).onclick=()=>run({op:'read'})
  for(const b of $$('[data-revoke]',holder))b.onclick=()=>{
    if(window.confirm(removeMail))run({op:'card_remove',id:+b.dataset.revoke})
  }
  for(const b of $$('[data-report-card]',holder))b.onclick=()=>{
    if(window.confirm(flagMail))run({op:'card_report',id:+b.dataset.reportCard})
  }
}

const copyAnswers=t('Copier ma réponse','Copy my reply','Copiar mi respuesta')
const sendAnswers=t('Remettre ma réponse','Deliver my reply','Entregar mi respuesta')
const protect=t('Partage seulement ce que tu connais. Aucune coordonnée, adresse privée ou information sensible.', 'Share only what you know. Leave out contact details, private addresses and sensitive information.', 'Comparte solo lo que conozcas. Omite datos de contacto, direcciones privadas e información sensible.')
const privateInfo=t('Réponds uniquement si tu connais la personne qui t’a envoyé le lien. L’identité de cette personne n’est pas vérifiée. Le membre qui a créé le lien et l’opérateur du pilote pourront lire cette réponse. Ton pseudonyme reste masqué. Si tu es connecté, le pilote associe la réponse à ton compte pour les blocages et l’effacement.',
  'Only reply if you know who sent this link. Their identity is unverified. The member who created it and the pilot operator can read your reply. Your alias stays hidden. If signed in, the pilot links the reply to your account for blocking and deletion.',
  'Responde solo si conoces a quien te envió el enlace. Su identidad no está verificada. El miembro que lo creó y el operador del piloto pueden leer tu respuesta. No se muestra tu seudónimo. Si tienes sesión iniciada, el piloto asocia la respuesta a tu cuenta para bloqueos y borrado.')
const noUpload=t('La réponse reste dans cet onglet. Copie-la et renvoie-la à la personne de ton choix.', 'Your answer stays in this tab. Copy and return it yourself to someone you choose.', 'Tu respuesta queda en esta pestaña. Cópiala y envíala por tu cuenta a quien elijas.')
const revokeAnswer=t('Retirer ma réponse','Withdraw my reply','Retirar mi respuesta')
const revokeDetail=t('Le retrait efface la lettre du pilote et clôt l’invitation. Les éventuelles copies déjà faites ne peuvent pas être effacées.', 'Withdrawing deletes the letter from the pilot and closes the invitation. Existing copies cannot be recalled.', 'Retirar la respuesta elimina la carta del piloto y cierra la invitación. Las copias existentes no pueden recuperarse.')
const delivered=t('Réponse remise','Reply delivered','Respuesta entregada')
const withdrawn=t('Lettre retirée','Letter withdrawn','Carta retirada')
const keep=t('Garde ce lien de retrait pour toi. Il ne sera plus affiché à ta prochaine visite. Toute personne qui le détient peut supprimer la réponse.', 'Keep this withdrawal link private. It will disappear when you leave. Anyone with this link can delete the reply.', 'Guarda el enlace de retirada en privado. Desaparecerá al salir. Quien tenga el enlace podrá eliminar la respuesta.')
const one=t('Réponds à une question au moins.', 'Answer at least one question.', 'Responde al menos una pregunta.')
const consentReply=t('J’ai au moins 18 ans et j’accepte de remettre ma réponse dans ces conditions.', 'I am 18 or older and agree to send my reply on these terms.', 'Tengo al menos 18 años y acepto enviar mi respuesta en estas condiciones.')
const describe=t('Réponse facultative','Optional reply','Respuesta opcional')
const issue=t('Service indisponible. Réessaie plus tard.', 'Service unavailable. Try again later.', 'Servicio no disponible. Inténtalo más tarde.')
const safeCode=value=>/^[A-Za-z0-9_-]{43}$/.test(value)
const validKeys=keys=>keys.length>0&&keys.length<=3&&keys.every(k=>Object.hasOwn(letters,k))&&new Set(keys).size===keys.length
export function receiveMail(host,p,notify,go){
  if(!location.hash.startsWith('#field-'))return false
  const hash=location.hash
  // Neither secret is persisted in browser storage, the DOM after
  // navigating away, nor the next address shared via the toolbar.
  history.replaceState(history.state,'',location.pathname+location.search)
  host.innerHTML=`<section class="incoming-mail">
    <div class="mail-landscape">${photo(p,'',true)}<div><div class="eyebrow">WiggMap Connect</div><h1>${esc(p.name)}</h1>
    <button class="pill" id="back-hub">${icon('arrow-left',16)}${t('Communauté','Community','Comunidad')}</button></div></div>
    <div class="air-letter mail-preview" id="reply-letter" tabindex="-1">
      ${headingLine(p,fieldTitle,t('Ta réponse','Your reply','Tu respuesta'))}<div class="mail-content" aria-live="polite"></div></div></section>`
  $('#back-hub',host).onclick=()=>go('community',p.id,true)
  const content=$('.mail-content',host)
  const failure=(msg=closed)=>{content.innerHTML=`<p role="alert">${msg}</p>`}
  const parsed=/^#field-(ask|post|withdraw)=(.+)$/.exec(hash)
  if(!parsed){failure();return true}
  const [,mode,value]=parsed
  const [dialect,...parts]=value.split('.')
  const call=async(data,submit)=>{
    if(submit)submit.disabled=true
    const target=$('.mail-error',host)
    const error=message=>{
      if(!host.isConnected)return
      if(target)target.textContent=message
      else failure(message)
    }
    try{
      const answer=await fetch('./api/community',{method:'POST',headers:{'Content-Type':'application/json','X-Wigg-Request':'community'},body:JSON.stringify({...data,place:p.id}),cache:'no-store',mode:'same-origin'})
      if(!host.isConnected)return
      if(answer.ok)return await answer.json()
      if(answer.status===404){failure();return}
      error(answer.status===422||answer.status===400?protect:issue)
    }catch{error(issue)}
    finally{if(submit)submit.disabled=false}
  }
  function withdrawal(code,sent){
    content.innerHTML=`<h3>${sent?delivered:revokeAnswer}</h3>
      ${sent?'<div id="withdraw-link"></div>':''}
      <p class="small">${revokeDetail}</p>
      <button class="pill" id="withdraw-now">${revokeAnswer}</button>
      <p class="mail-error" role="alert"></p>`
    if(sent)exposeLink($('#withdraw-link',host),invitationLink(p,'withdraw',code),keep,notify)
    const remove=$('#withdraw-now',host)
    remove.onclick=async()=>{
      if(!window.confirm(revokeDetail))return
      const result=await call({op:'card_withdraw',code},remove)
      if(result?.withdrawn)content.innerHTML=`<h3 id="reply-withdrawn">${withdrawn}</h3>`
    }
  }
  if(mode==='withdraw'){
    if(safeCode(value))withdrawal(value,false)
    else failure()
    return true
  }
  function compose(keys,expires){
    if(!validKeys(keys)){failure();return}
    const managed=mode==='post'
    content.innerHTML=`<p>${protect}</p>${languagePicker(dialect)}
      <form class="stack" id="field-reply">
        ${keys.map((k,i)=>`<label><span class="mail-phrase"></span><small>${describe} · 240</small><textarea name="line${i}" maxlength="240" rows="3" autocomplete="off"></textarea></label>`).join('')}
        ${managed?`<p class="small">${privateInfo}</p><small>${expiry(expires)}</small>
          <label class="flex"><input type="checkbox" required>${consentReply}</label>`:`<p>${noUpload}</p>`}
        <p class="mail-error" role="alert"></p>
        <button class="cta" type="submit">${managed?sendAnswers:copyAnswers}</button></form>`
    const select=$('select',content)
    select.onchange=()=>$$('.mail-phrase',content).forEach((line,i)=>{
      line.lang=select.value
      line.textContent=colloquial(keys[i],select.value)
    })
    select.onchange()
    const form=$('form',content)
    form.onsubmit=async e=>{
      e.preventDefault()
      const lines=$$('textarea',form).map(area=>area.value.trim())
      const hint=$('.mail-error',form)
      hint.textContent=''
      if(!lines.some(Boolean)){hint.textContent=one;return}
      if(!managed){
        const body=lines.map((s,i)=>s&&colloquial(keys[i],select.value)+'\n'+s).filter(Boolean).join('\n\n')
        await copyPhrase(content,p.name+'\n\n'+body,notify)
        return
      }
      const result=await call({op:'card_reply',answers:lines,code:parts[0],consent:true},$('button',form))
      if(result?.withdrawal&&host.isConnected)withdrawal(result.withdrawal,true)
    }
  }
  if(!languages.includes(dialect))failure()
  else if(mode==='ask')compose(parts)
  else if(parts.length===1&&safeCode(parts[0])){
    content.textContent=fieldTitle+'…'
    call({op:'card_view',code:parts[0]}).then(result=>{
      if(result&&host.isConnected)compose(result.prompts,result.expires)
    })
  }else failure()
  return true
}
