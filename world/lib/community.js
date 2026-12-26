import {pendingQuestion} from './my-life.js'
import {$,$$,t,lang,esc,icon,parent,db,names as n,fetchJSON,saved,kind} from './catalog.js'
import {prepareMirror,privateOrigins} from './connect.js'
import {intention} from './direction.js'
import {letterhead,copyPhrase,getTags,tradeTemplate,tradeCopy,credit,mailDesk,mailbox,receiveMail} from './correspondence.js'
import {tuesday} from './tuesday.js'
import {stories as kyoto} from './kyoto-stories.js'
import {kyotoLetter,clearKyotoLetter,backToDay} from './kyoto-letter.js'

export const title=t('Les communautés','Communities','Comunidades')
const categories={
 ask:t('Question','Question','Pregunta'),journal:t('Journal de vie','Life journal','Diario de vida'),
 skill:t('Échange de savoirs','Skill exchange','Intercambio de saberes'),
 meet:t('Sortie en groupe','Group outing','Salida en grupo'),tip:t('Conseil local','Local tip','Consejo local')
}
const login=t('Se connecter','Sign in','Iniciar sesión')
const signup=t('Créer un compte','Create account','Crear cuenta')
const logout=t('Déconnexion','Sign out','Cerrar sesión')
const publish=t('Publier','Publish','Publicar')
const reply=t('Répondre','Reply','Responder')
const help=t('Cette réponse m’a aidé','This answer helped me','Esta respuesta me ayudó')
const thanks=t('A aidé la personne','Helped the author','Ayudó al autor')
const inbox=t('Messages privés','Private messages','Mensajes privados')
const alias=t('Pseudonyme','Alias','Seudónimo')
const pass=t('Mot de passe','Password','Contraseña')
const remove=t('Supprimer','Delete','Eliminar')
const erase=t('Supprimer mon compte','Delete my account','Eliminar mi cuenta')
const report=t('Signaler et bloquer','Report and block','Denunciar y bloquear')
const block=t('Bloquer','Block','Bloquear')
const unblock=t('Débloquer','Unblock','Desbloquear')
const send=t('Envoyer','Send','Enviar')
const confirm=t('Confirmer','Confirm','Confirmar')
const cancel=t('Annuler','Cancel','Cancelar')
const rules=t('Pas de coordonnées, de documents, d’adresse privée ni de rendez-vous en tête-à-tête. Les contributions reflètent des expériences individuelles.','Keep contact details, documents, home addresses and one-on-one meetings out of the conversation. Posts reflect personal experiences.','Sin datos de contacto, documentos, domicilio privado ni citas a solas. Las publicaciones reflejan experiencias personales.')
const privacy=t('Pilote privé réservé aux adultes. Pseudonyme, profil et publications visibles des membres. Stockage local au serveur de test jusqu’à suppression ou fin du pilote. Messages lisibles par les participants et l’opérateur du serveur. Aucun e-mail ni récupération de compte. Utilise un mot de passe unique.','Private pilot for adults. Alias, profile and posts visible to members. Stored on the test server until deletion or the end of the pilot. Messages readable by participants and the server operator. No email or account recovery. Use a unique password.','Piloto privado para adultos. Seudónimo, perfil y publicaciones visibles para miembros. Datos en el servidor de pruebas hasta su eliminación o el fin del piloto. Mensajes legibles por participantes y operador. Sin correo ni recuperación de cuenta. Usa una contraseña única.')
const disconnect=t('Le service privé est indisponible sur cet hébergement.','Private service unavailable on this host.','Servicio privado no disponible en este alojamiento.')
const errors={
 400:t('Vérifie les champs et la longueur du texte.','Check the fields and text length.','Revisa los campos y el texto.'),
 401:t('Identifiants incorrects ou session expirée.','Incorrect login or expired session.','Datos incorrectos o sesión caducada.'),
 403:t('Accès refusé. Vérifie ton compte.','Access denied. Check your account.','Acceso denegado. Revisa tu cuenta.'),
 404:t('Cet échange n’est plus disponible.','Exchange no longer available.','Intercambio no disponible.'),
 409:t('Ce pseudonyme ou cet échange existe déjà.','Alias or exchange already exists.','El seudónimo o intercambio ya existe.'),
 422:rules,429:t('Limite atteinte. Réessaie plus tard.','Limit reached. Try later.','Límite alcanzado. Vuelve más tarde.')
}
const btn=(op,id,text,cls='text')=>`<button type="button" class="${cls}" data-op="${op}" data-key="${id||0}">${text}</button>`
const hiddenForm=(op,id,label)=>`<form class="stack" data-act="${op}" data-key="${id}"><label>${label}<textarea maxlength="600" required rows="3" name="text"></textarea></label><button class="pill">${send}</button></form>`
const password=(signup=false)=>`<label>${pass} · 12–128<input type="password" name="password" required minlength="12" maxlength="128" autocomplete="${signup?'new':'current'}-password"></label>`
const lenses={
  all:n.all,waiting:t('Questions ouvertes','Open questions','Preguntas abiertas'),
  journal:categories.journal,exchange:categories.skill,mine:t('Mes publications','My posts','Mis publicaciones'),
  pair:t('Aide réciproque','Mutual help','Ayuda mutua'),same:t('Même projet','Same plan','Mismo proyecto')
}
const privacyDraft=t('Brouillon privé dans cet onglet. Il disparaît si tu quittes cette page.','Private draft in this tab. It disappears when you leave this page.','Borrador privado en esta pestaña. Se pierde al salir de esta página.')
const replace=t('Remplacer ton brouillon actuel ?','Replace your current draft?','¿Sustituir el borrador actual?')
const write=t('Écrire un message','Write a post','Escribir un mensaje')
const message=t('Ton message','Your post','Tu mensaje')
const offerTitle=t('Ta proposition','Your offer','Tu propuesta')
const offerConsent=t('J’accepte que les membres voient ces critères et puissent retrouver mon message avec ces filtres.','I agree to show these criteria to members and let them find my post using these filters.','Acepto que los miembros vean estos criterios y encuentren mi mensaje con estos filtros.')
const tradeIntro=t('Je propose un échange de savoirs. Par quoi aimerais-tu commencer ?', 'I’d like to exchange skills. What would you like to start with?', 'Me gustaría intercambiar conocimientos. ¿Por dónde te gustaría empezar?')
const routeWarning=t('Le trajet miroir a sa propre session. Pour le retirer, ouvre Trajets miroirs et efface-le séparément.', 'Mirror routes use a separate session. To remove an active route, open Mirror routes and delete it separately.', 'Las rutas espejo tienen su propia sesión. Para quitar una ruta activa, abre Rutas espejo y elimínala por separado.')
const filtersInfo=t('Aide réciproque croise les besoins et les savoirs dans les deux sens. Même projet recherche un besoin et une situation identiques. Même lieu et même langue dans les deux cas. Tes recherches utilisent ces choix sur le serveur sans les publier.',
  'Mutual help pairs what you need with what others offer, both ways. Same plan finds the same need and situation. Both require the same place and language. Searches send your criteria to the server without publishing them.',
  'Ayuda mutua cruza lo que buscas y ofreces en ambos sentidos. Mismo proyecto busca la misma necesidad y situación. Ambas búsquedas requieren el mismo lugar e idioma. Las búsquedas envían tus criterios al servidor sin publicarlos.')
const askFirst=t('Un accord des deux personnes est nécessaire pour discuter en privé.','Both people must agree before chatting privately.','Se requiere el consentimiento de ambas personas para hablar en privado.')
const newPost=t('Nouvelle publication','New post','Nueva publicación')
const loggedOut=t('Connecte-toi pour publier auprès des membres. Le brouillon restera à relire avant envoi.','Sign in to post to members. You can review your draft before sending it.','Inicia sesión para publicar. Podrás revisar el borrador antes de enviarlo.')
const firstPost=t('Une communauté autour d’un lieu','A community around a place','Una comunidad en torno a un lugar')
const inviteText=t('Tu peux préparer ton message sans compte. Les publications et les réponses sont réservées aux membres du pilote privé.','Prepare a post without an account. Posts and replies are only visible to private pilot members.','Prepara tu mensaje sin cuenta. Las publicaciones y respuestas se reservan a los miembros del piloto privado.')
const submitNotice=t('Ton pseudonyme et ce texte seront visibles des membres.','Members will see your alias and this text.','Los miembros verán tu seudónimo y este texto.')
const limit=t('Lecture limitée aux 12 dernières publications de cette page de résultats.','Showing up to 12 posts per page of results.','Se muestran hasta 12 publicaciones por página de resultados.')
const more=t('Publications précédentes','Older posts','Publicaciones anteriores')
const fromStart=t('Retour aux plus récentes','Back to newest','Volver a las recientes')
const localTitle=t('La table locale','The local table','La mesa local')
// No inferred location. The examples below are places, never profiles.
function choosePlace(host,search,go){
  const suggestions=[...new Set([...saved,'kyoto','lisbon','paris'])].map(id=>db[id]).filter(Boolean).slice(0,3)
  const title=t('Choisir une ville ou un pays','Choose a city or country','Elegir una ciudad o un país')
  host.innerHTML=`<section class="penpals">
    <div class="pen-intro">
      <div class="eyebrow">WiggMap Connect</div>
      <h1>${t('Qui pourrait <em>t’aider à choisir ?</em>','Who could <em>help you decide?</em>','¿Quién podría <em>ayudarte a elegir?</em>')}</h1>
      <p>${t('Choisis un lieu. Prépare une question pour les gens qui y vivent. Et si l’un d’eux voulait s’installer chez toi ?','Pick a place. Prepare a question for the people who live there. What if one of them wanted to move to your town?','Elige un lugar. Prepara una pregunta para quienes viven allí. ¿Y si alguien quisiera mudarse a tu ciudad?')}</p>
      <button id="find-place" class="cta">${icon('search',18)}${title}</button>
    </div>
    <div class="pen-places">
      <div class="eyebrow">${t('Par où commencer ?','Where to start?','¿Por dónde empezar?')}</div>
      ${suggestions.map(p=>`<button data-pen="${p.id}"><span>${esc(p.name)}<small>${esc(kind(p))}</small></span>${icon(saved.has(p.id)?'bookmark-check':'arrow-up-right',21)}</button>`).join('')}
      <button class="text" data-nav="connect">${icon('arrow-left-right',16)}${t('Retrouver un trajet miroir','Return to a mirror route','Volver a una ruta espejo')}</button>
    </div>
    <small class="pen-credit">Kyoto · ${t('Illustration IA','AI illustration','Ilustración IA')}</small>
  </section>`
  const choose=p=>go('community',p.id)
  $('#find-place',host).onclick=()=>search(choose,{title})
  $$('[data-pen]',host).forEach(b=>b.onclick=()=>choose(db[b.dataset.pen]))
}
function mirrorDoor(host,p,search,go,heading,letter){
  $('#air-compose',host).innerHTML=icon('mail-open',18)+t('Préparer une carte à partager','Prepare a card to share','Preparar una tarjeta para compartir')+icon('arrow-down',17)
  const door=$('.dispatch-titles [data-nav=connect]',host)
  const question={
    visit:t('Que ferais-tu découvrir à quelqu’un qui vient passer deux jours chez toi ?','What would you show someone spending two days in your town?','¿Qué le enseñarías a quien viene a pasar dos días donde vives?'),
    move:t('Un premier bail, une rue à éviter… Que sais-tu déjà qui aiderait quelqu’un à s’installer chez toi ?','A first lease, a street to avoid… What could you tell someone moving to your area?','Un primer alquiler, una calle que evitar… ¿Qué le contarías a alguien que se muda a tu zona?'),
    curious:t('Quel coin de chez toi aimerais-tu faire découvrir en retour ?','Which corner of your town would you share in return?','¿Qué rincón de tu ciudad te gustaría enseñar a cambio?')
  }[intention()]
  door.removeAttribute('data-nav')
  door.id='mirror-from'
  door.className='cta'
  door.innerHTML=icon('arrow-left-right',17)+t('Préparer mon trajet miroir','Plan my mirror route','Preparar mi ruta espejo')
  door.parentElement.before(door)
  door.insertAdjacentHTML('beforebegin',`<p class="mirror-invite">${t('Et si quelqu’un faisait le chemin inverse ?', 'What if someone were going the other way?', '¿Y si alguien hiciera el camino inverso?')} <span>${question}</span></p>`)
  const start=heading.current().key
  door.onclick=()=>letter&&kyotoLetter(p)?go('connect',p.id,false,letter.params):search(origin=>{
    const key=heading.current().key
    const specific=start!==key||new URLSearchParams(location.search).has('topic')
    prepareMirror(origin.id,p.id,specific?key:null)
    go('connect',p.id)
  },{title:t('Où vis-tu ? Une ville ou un pays suffit.','Where do you live? Just a city or country.','¿Dónde vives? Basta con una ciudad o un país.'),pool:privateOrigins(p)})
  const strip=$('#story-door',host)
  $('.frequency',host).after(strip)
  if(p.parent){
    strip.insertAdjacentHTML('beforeend',`<button class="text" id="pen-trip" data-nav="reperage" data-id="${p.id}">${icon('compass',18)}${t('Préparer un séjour de repérage','Plan a scouting trip','Preparar un viaje de exploración')}</button>`)
  }
}
// An editable sheet for the visitor. The separate, deliberate review step
// is the only bridge to the regular composer and its publication controls.
function daySheet(host,letter,go,notify,prepareDraft){
  const cover=$('.local-cover',host),card=$('.air-letter',cover)
  cover.classList.add('kyoto-return')
  const cap=$('.local-cap',cover)
  const picker=$('#pick-hub',cap)
  $('.frequency .hub-tabs',host).append(picker)
  cap.prepend(backToDay(go))
  const paper=document.createElement('section')
  paper.className='air-letter kyoto-sheet'
  const tab=t('Brouillon privé dans cet onglet.','Private draft in this tab.','Borrador privado en esta pestaña.')
  const ephemeral=t('Conservé seulement jusqu’au rechargement.','Kept only until this page reloads.','Se conserva solo hasta recargar la página.')
  paper.innerHTML=`<div class="spread">
    <label for="kyoto-question">${t('À quelqu’un qui vit à Kyoto','To someone living in Kyoto','A alguien que vive en Kioto')} ${icon('square-pen',17)}</label>
    <span class="letter-mark" aria-hidden="true">${icon('mail-open',24)}</span></div>
    <textarea id="kyoto-question" rows="4" dir="auto" translate="no" maxlength="600" autocomplete="off" spellcheck="false" aria-describedby="kyoto-privacy" placeholder="${t('Écris ta question ici…','Write your question here…','Escribe tu pregunta aquí…')}"></textarea>
    <div class="wrap"><button id="kyoto-copy">${icon('copy',17)} ${t('Copier ma question','Copy my question','Copiar mi pregunta')}</button>
      <button id="kyoto-review" class="text" hidden>${t('Préparer un message','Prepare a post','Preparar un mensaje')} ${icon('arrow-down',15)}</button></div>
    <small id="kyoto-privacy"><span></span> ${t('Rien ne part automatiquement.','Nothing is sent automatically.','Nada se envía automáticamente.')}</small>
    <div class="spread wrap letter-paging"><button id="kyoto-more" class="text">${t('D’autres questions','More questions','Otras preguntas')} ${icon('arrow-right',16)}</button>
      <button id="kyoto-erase" class="text">${t('Effacer','Erase','Borrar')}</button></div>`
  card.before(paper)
  card.hidden=true
  const back=document.createElement('button')
  back.className='text'
  back.textContent=t('← Ma question','← My question','← Mi pregunta')
  card.prepend(back)
  const field=$('#kyoto-question',paper),copy=$('#kyoto-copy',paper),review=$('#kyoto-review',paper)
  const note=$('#kyoto-privacy span',paper),erase=$('#kyoto-erase',paper)
  const controls=()=>{
    copy.disabled=review.disabled=!field.value.trim()
    erase.disabled=!field.value
  }
  let transferred
  function discardTransfer(){
    const composer=$('[data-act=publish] textarea',host)
    if(composer&&composer.value===transferred)composer.value=''
    transferred=undefined
  }
  field.value=letter.text
  note.textContent=tab
  controls()
  field.oninput=()=>{
    discardTransfer()
    note.textContent=letter.edit(field.value)?tab:ephemeral
    controls()
  }
  copy.onclick=()=>copyPhrase(paper,field.value,notify)
  review.onclick=()=>{if(prepareDraft(field.value))transferred=field.value}
  function clear(){
    discardTransfer()
    clearKyotoLetter()
    field.value=''
    $('.copy-manual',paper)?.remove()
    controls()
  }
  erase.onclick=()=>{clear();field.focus()}
  $('#kyoto-more',paper).onclick=()=>{paper.hidden=true;card.hidden=false;back.focus()}
  back.onclick=()=>{paper.hidden=false;card.hidden=true;$('#kyoto-more',paper).focus()}
  return {clear,showReview:enabled=>{review.hidden=!enabled}}
}
export function community({stage,current,search,go,notify}){
  const host=document.createElement('section')
  host.className='correspondence'
  stage.replaceChildren(host)
  if(!current)return choosePlace(host,search,go)
  const p=current,area=parent(p)
  if(receiveMail(host,p,notify,go))return
  let busy=false,state={},register=false,roomId=0
  let lens='all',filter=null,before=null,proposal=null
  const heading=letterhead(host,p,search,go,notify,prepareDraft)
  const prompt=p.id==='kyoto'&&new URLSearchParams(location.search).get('topic')?.match(/^kyoto-([a-z]+)$/)?.[1]
  const letter=kyotoLetter(p)
  let fromTrain=p.id==='kyoto'&&new URLSearchParams(location.search).get('via')==='kyoto-arrival'
  function showTrainDraft(){
    if(!fromTrain)return
    fromTrain=false
    const form=$('[data-act=publish]',host)
    if(form&&!form.hidden)form.scrollIntoView({block:'center',behavior:'instant'})
  }
  let pending=letter?null:(prompt&&Object.hasOwn(kyoto,prompt)&&kyoto[prompt].question)||pendingQuestion(p.id)||heading.pending
  host.insertAdjacentHTML('beforeend',`<section class="letters-body">
    <div class="dispatch-main">
      <section id="town-hall" tabindex="-1">
        <div class="spread wrap"><h2>${localTitle}</h2><button class="text" id="refresh">${icon('rotate-ccw',16)}${t('Actualiser','Refresh','Actualizar')}</button></div>
        <div id="feed-status"></div>
        <div id="feed" aria-live="polite"></div>
      </section>
      ${tradeTemplate(heading.topic)}
    </div>
    <aside id="member"></aside>
  </section>`)
  const feed=$('#feed',host),side=$('#member',host),desk=$('.trade-desk',host)
  const mail=mailDesk(host,p,heading,notify,run)
  const walks=tuesday(host,p,search,go,notify,run,prepareDraft)
  if(!walks)mirrorDoor(host,p,search,go,heading,letter)
  const sheet=letter&&daySheet(host,letter,go,notify,prepareDraft)
  const guide=p.parent?p:area.children[0]
  if(guide)fetchJSON('./library/'+lang+'.json').then(index=>{
    if(host.isConnected&&index[guide.id])$('#local-read',host).innerHTML=`<button class="text" data-read="${guide.id}">${icon('book-open',17)}${esc(guide.name)} · ${n.read}</button>`
  }).catch(()=>{})
  function updateTrade(){
    $('#trade-copy',host).textContent=tradeCopy(p,getTags(host))
  }
  $('#exchange-fields',host).onchange=updateTrade
  updateTrade()
  $('#trade-copy-btn',host).onclick=()=>copyPhrase(desk,tradeCopy(p,getTags(host)),notify)
  // Keep the offer out of the free text so removing it cannot disclose it.
  $('#trade-use',host).onclick=()=>prepareDraft(tradeIntro,getTags(host))
  function focusOn(el){
    el.scrollIntoView({block:'center',behavior:'instant'})
    el.focus({preventScroll:true})
  }
  function prepareDraft(text='',metadata=null){
    if(busy){notify(t('Chargement en cours','Loading','Cargando'));return}
    const field=$('[data-act=publish] textarea',host)
    if(!field)return
    if(field.value&&field.value!==text&&text&&!window.confirm(replace))return
    if(text){
      field.value=text
      $('[data-act=publish] select',host).value=metadata?'skill':'ask'
      proposal=metadata
      showProposal()
    }
    $('[data-act=publish]',host).hidden=false
    focusOn(field)
    return true
  }
  function showProposal(){
    const box=$('#proposal',host)
    const active=proposal&&$('[data-act=publish] select',host).value==='skill'
    box.replaceChildren()
    if(!active)return
    const consent=state.me&&state.exchange
    box.innerHTML=`<strong>${offerTitle}</strong>${credit(proposal)}
      ${consent?`<label class="flex"><input type="checkbox" name="exchangeConsent" required>${offerConsent}</label>`:''}
      <button class="text" type="button" id="drop-tags">${t('Retirer les critères','Remove criteria','Quitar criterios')}</button>`
    $('#drop-tags',host).onclick=()=>{proposal=null;showProposal()}
  }
  function composer(){
    return `<form id="${state.me?'compose':'guest-compose'}" class="stack" data-act="publish" ${state.me||pending?'':'hidden'}>
       ${walks?`<button class="text accent" id="to-notebook" type="button">${icon('arrow-up',16)}${t('Retour aux récits','Back to stories','Volver a los relatos')}</button>`:''}
       <div class="eyebrow">${state.me?newPost:t('Brouillon','Draft','Borrador')}</div>
       <label>${esc(p.name)}<select name="kind">${Object.entries(categories).map(([v,k])=>`<option value="${v}">${k}</option>`).join('')}</select></label>
       <label>${message}<textarea name="text" autocomplete="off" rows="5" maxlength="600" required></textarea></label>
       <div id="proposal" class="stack"></div>
       <small>${state.me?submitNotice:privacyDraft} ${rules}</small>
       ${state.me?`<button class="cta">${publish}</button>`:`<button type="button" id="copy-private" class="pill">${icon('copy',16)}${t('Copier mon brouillon','Copy draft','Copiar borrador')}</button><small>${state.enabled?loggedOut:disconnect}</small>`}
    </form>`
  }
  function bindDraft(){
    if(walks)$('#to-notebook',host).onclick=()=>focusOn($('#tu-read',host))
    $('[data-act=publish] select',host).onchange=()=>{proposal=null;showProposal()}
    const copy=$('#copy-private',host)
    if(copy)copy.onclick=()=>{
      const area=$('[data-act=publish] textarea',host)
      if(area.reportValidity())copyPhrase($('[data-act=publish]',host),area.value,notify)
    }
  }
  function renderFilters(){
    const bar=$('#feed-status',host)
    const filters=$('#trade-search',host)
    const active=state.me&&state.exchange
    const chip=id=>`<button class="chip" data-lens="${id}" aria-pressed="${id===lens}">${lenses[id]}</button>`
    bar.innerHTML=active?`<div class="wrap">${['all','waiting','journal','exchange','mine'].map(chip).join('')}</div>
      ${lens==='waiting'?`<small>${t('Questions sans aide confirmée par la personne qui les a posées.','Questions with no help confirmed by the author.','Preguntas sin ayuda confirmada por su autor.')}</small>`:''}
      ${filter?`<div class="result-caption"><strong>${lenses[lens]}</strong>${credit(filter)}</div>`:''}
      ${before?btn('latest',0,fromStart):''}`:''
    filters.innerHTML=active?`<p>${filtersInfo}</p><div class="wrap">${chip('pair')}${chip('same')}</div>`:''
    $$('[data-lens]',host).forEach(button=>button.onclick=()=>{
      const pick=button.dataset.lens
      run({op:'read',lens:pick,filter:['pair','same'].includes(pick)?getTags(host):null})
    })
  }
  function guest(){
    feed.innerHTML=`<section class="visitor"><h3>${state.enabled?firstPost:t('Une question à emporter','A question to take with you','Una pregunta para llevar')}</h3>
      <p>${state.enabled?inviteText:t('Écris ta question ici et copie-la pour la poser à une personne de ton choix.','Write your question here and copy it to ask someone you choose.','Escribe aquí tu pregunta y cópiala para enviarla a quien elijas.')}</p>
      <div class="wrap"><button id="guest-note" class="pill">${icon('square-pen',16)}${write}</button>
      ${state.enabled?`<button class="text" id="go-auth">${login} ${icon('arrow-down',16)}</button>`:''}</div>
    </section>`
    $('#guest-note',host).onclick=()=>prepareDraft()
    side.innerHTML=composer()+'<section id="access" class="stack"></section>'
    bindDraft()
    if(pending&&!state.enabled){
      $('#guest-compose textarea',host).value=pending
      showTrainDraft()
      pending=null
    }
    if(state.enabled){
      auth()
      $('#go-auth',host).onclick=()=>focusOn($('#auth [name=alias]',host))
    }else $('#access',host).innerHTML=`<p>${disconnect}</p>`
  }
  function auth(){
    $('#access',host).innerHTML=`<div class="eyebrow">${t('Accès privé','Private access','Acceso privado')}</div>
    <h2>${register?signup:login}</h2>
    <form class="stack" id="auth" data-act="${register?'register':'login'}">
      <label>${alias}<input name="alias" minlength="3" maxlength="24" autocomplete="username" required pattern="[A-Za-z][A-Za-z0-9_]{2,23}"></label>
      ${register?'<small>A–Z · a–z · 0–9 · _ · 3–24</small>':''}
      ${password(register)}
      ${register?`<small>${privacy}</small><label class="flex"><input type="checkbox" name="consent" required>${t('J’ai 18 ans ou plus et j’accepte ces conditions.','I am 18 or older and agree to these terms.','Tengo 18 años o más y acepto las condiciones.')}</label>`:''}
      <button class="cta">${register?signup:login}</button>
      </form><button class="text accent" id="toggle-auth">${register?login:signup} →</button>
      ${register?'':`<small>${privacy}</small>`}`
    $('#toggle-auth').onclick=()=>{register=!register;auth()}
  }
  function note(row,root=null){
    const who=row.author,own=state.me.id===who,dm=row.kind==='dm'
    const canInvite=!dm&&!own&&!state.rooms.some(r=>r.peer===who)
    return `<article class="local-post ${own?'self':''}">
     <div class="spread wrap"><b>${esc(row.alias)}</b> <small>${new Date(row.stamp*1000).toLocaleString(lang,{dateStyle:'short',timeStyle:'short'})}</small></div>
     ${!dm&&row.bio?`<small>${esc(row.bio)}</small>`:''}
     ${row.exchange?credit(row.exchange):""}
     <p>${esc(row.body)}</p>
     <div class="wrap">${row.helpful?`<b class="accent">✓ ${thanks}</b>`:root?.author===state.me.id&&!own?btn('help',row.id,help,'chip'):''}
     ${own?btn('remove',row.id,remove):`${canInvite?btn('invite',row.id,t('Inviter en privé','Invite to chat','Invitar en privado'),'chip'):''}
      <details><summary>${t('Sécurité','Safety','Seguridad')}</summary><div class="wrap">${btn('block',who,block)}${btn('report',row.id,report)}${btn('flagProfile',who,t('Signaler le profil','Report profile','Denunciar perfil'))}</div></details>`}</div>
    </article>`
  }
  function rooms(){
    return state.rooms.map(r=>`<details class="dialogue" data-room="${r.id}" ${r.id===roomId?'open':''}>
      <summary>${esc(r.alias)} · ${esc(db[r.place].name)} ${r.accepted?'':r.user===state.me.id?'↗':'↙'}</summary>
      <div class="stack">${r.accepted?`<small>${t('30 derniers messages','Last 30 messages','Últimos 30 mensajes')}</small><div class="private-chat">${r.messages.map(m=>note(m)).join('')}</div>${hiddenForm('send',r.id,send)}`:
      r.user===state.me.id?`<small>${t('Invitation envoyée','Request sent','Invitación enviada')}</small>`:btn('accept',r.id,t('Accepter','Accept','Aceptar'),'pill')}
      ${btn('decline',r.id,t('Effacer l’échange','Erase exchange','Borrar intercambio'))}${btn('block',r.peer,block)}</div>
      </details>`).join('')
  }
  function render(action,walkBefore){
    const me=state.me
    sheet?.showReview(state.enabled)
    mail(state)
    renderFilters()
    if(!me){guest();walks?.display(state,action,walkBefore);return}
    side.innerHTML=`<div class="spread wrap"><h3>${esc(me.alias)}</h3>${btn('logout',0,logout)}</div>
      <details id="profile"><summary>${t('Mon profil','My profile','Mi perfil')}</summary>
      <form class="stack" data-act="profile"><label>${t('Je peux aider avec…','I can help with…','Puedo ayudar con…')}<input maxlength="140" name="bio" value="${esc(me.bio)}"></label><button class="pill">${t('Enregistrer','Save','Guardar')}</button></form>
      ${state.muted.map(m=>btn('unblock',m.id,unblock+' · '+esc(m.alias))).join('')}
      <details><summary>${erase}</summary><form class="stack" data-act="delete"><small>${routeWarning}</small>${password()}<button class="pill">${erase}</button></form></details></details>
      <div class="stack" id="rooms"><h3>${inbox} · ${state.rooms.length}</h3><small>${askFirst}</small>
      ${rooms()||`<small>${t('Une invitation sur un message local permet de discuter après accord mutuel.','Invite a member from a local post. Both of you must agree to chat.','Invita desde una publicación local. Ambos debéis aceptar para conversar.')}</small>`}</div>
      ${composer()}`
    mailbox(side,state,run)
    bindDraft()
    feed.innerHTML=state.notes.map(item=>`<section class="local-thread"><div class="eyebrow">${categories[item.kind]}</div>${note(item)}
      ${item.replies.map(r=>note(r,item)).join('')}<details><summary>${reply}</summary>${hiddenForm('reply',item.id,reply)}</details></section>`).join('')||
      `<section class="visitor"><p>${lens==='all'&&!before?t('Aucune contribution visible ici. Lance la discussion avec la question du jour.','No visible posts here. Start with today’s question.','Aún no hay publicaciones visibles. Empieza con la pregunta del día.'):t('Aucun message visible avec ces critères.','No visible posts match these criteria.','No hay mensajes visibles con estos criterios.')}</p>
        <button id="empty-compose" class="pill">${write}</button></section>`
    if($('#empty-compose',host))$('#empty-compose',host).onclick=()=>prepareDraft()
    if(state.more)feed.insertAdjacentHTML('beforeend',`<small>${limit}</small>`+btn('older',state.notes.at(-1).id,more,'pill'))
    for(const node of $$('.private-chat',host))node.scrollTop=node.scrollHeight
    walks?.display(state,action,walkBefore)
  }
  function forget(){
    sheet?.clear()
    if(!sheet&&state.me)clearKyotoLetter()
    walks?.reset()
    state={enabled:true}
    roomId=0;proposal=pending=filter=before=null;lens='all'
    heading.clearDraft()
    for(const el of $$('[data-tag]',host))el.value=$('option[selected]',el).value
    updateTrade()
  }
  // Only an invalidation signal crosses tabs. A stale response must not
  // repopulate the inbox after a session is closed elsewhere.
  let epoch=0
  const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('wm-community-session'):null
  function invalidate(){
    epoch++
    forget()
    render()
  }
  if(channel)channel.onmessage=()=>{if(host.isConnected&&(state.me||busy))invalidate()}
  function hide(event){if(event.persisted&&host.isConnected)invalidate()}
  function resume(event){if(event.persisted&&host.isConnected)run({op:'read'})}
  window.addEventListener('pagehide',hide)
  window.addEventListener('pageshow',resume)
  const detach=new MutationObserver(()=>{
    if(host.isConnected)return
    channel?.close()
    window.removeEventListener('pagehide',hide)
    window.removeEventListener('pageshow',resume)
    detach.disconnect()
  })
  detach.observe(stage,{childList:true})
  let initial=true
  async function run(body){
    if(busy)return
    busy=true
    const quiet=initial
    initial=false
    const action=body.op
    const start=epoch
    const browsing=action==='read'
    const authAction=action==='register'||action==='login'
    const nextLens=body.lens||(action==='publish'?'all':lens)
    const nextFilter=body.lens||action==='publish'?body.filter||null:filter
    const page=browsing?body.before||null:action==='publish'?null:before
    const payload={...body,place:p.id,lens:nextLens,before:page}
    if(walks)payload.walks=true
    if(nextFilter)payload.filter=nextFilter
    if(state.me)payload.actor=state.me.id
    const post=data=>fetch('./api/community',{method:'POST',headers:{'Content-Type':'application/json','X-Wigg-Request':'community'},body:JSON.stringify(data),cache:'no-store',mode:'same-origin'})
    host.ariaBusy='true'
    try{
      const answer=await post(payload)
      if(answer.ok&&['logout','delete'].includes(action)){
        if(host.isConnected)channel?.postMessage('closed')
        else if(channel){
          const signal=new BroadcastChannel('wm-community-session')
          signal.postMessage('closed')
          signal.close()
        }
      }
      if(!host.isConnected||start!==epoch)return
      if(!answer.ok){
        if(!state.enabled&&browsing)render()
        if(answer.status===401&&state.me){forget();render()}
        if(!quiet)notify(errors[answer.status]||disconnect)
        return
      }
      let result=await answer.json()
      if(authAction){
        const verify=await post({op:'read',place:p.id,walks:!!walks})
        const check=await verify.json()
        if(!check.me||check.me.id!==result.me?.id){
          if(host.isConnected)notify(t('Session indisponible. Vérifie les cookies sécurisés.','Session unavailable. Check secure cookies.','Sesión no disponible. Revisa las cookies seguras.'))
          return
        }
        result=check
      }
      if(!host.isConnected||start!==epoch)return
      const same=result.me&&result.me.id===state.me?.id
      const draft=$('[data-act=publish] textarea',host)?.value,kind=$('[data-act=publish] select',host)?.value
      const restore=(same||authAction||(!state.me&&!result.me))&&action!=='publish'
      if(!restore)proposal=null
      if(state.me&&!result.me)forget()
      if(result.me){lens=nextLens;filter=nextFilter;before=page}
      state=result
      register=false
      if(action==='invite'||action==='walk_invite')roomId=state.rooms[0]?.id
      if(['send','accept'].includes(action))roomId=body.id
      render(action,body.walkBefore)
      if((restore&&draft)||pending){
        $('[data-act=publish]',host).hidden=false
        $('[data-act=publish] textarea',host).value=pending||draft
        $('[data-act=publish] select',host).value=pending?'ask':kind
        showProposal()
        pending=null
        showTrainDraft()
        if(authAction)focusOn($('[data-act=publish] textarea',host))
      }
      if(['invite','accept','send'].includes(action))$('#rooms',host).scrollIntoView({block:'nearest'})
      if(['publish','reply','read'].includes(action)&&same&&body.walkBefore===undefined)$('#town-hall',host).focus()
      if(action==='publish'){
        heading.clearDraft()
        notify(t('Message publié auprès des membres.','Post shared with members.','Mensaje publicado para los miembros.'))
      }
    }catch{if(host.isConnected){
      if(!state.enabled)render()
      if(!quiet)notify(disconnect)
    }}
    finally{busy=false;host.ariaBusy='false'}
  }
  const warning=t('Cette action peut effacer un échange et ses réponses pour tous les participants. Continuer ?','This action can erase a conversation and its replies for everyone. Continue?','Esta acción puede eliminar una conversación y sus respuestas para todos. ¿Continuar?')
  host.onsubmit=e=>{
    e.preventDefault()
    const {act:op,key}=e.target.dataset
    const data=Object.fromEntries(new FormData(e.target))
    if(op==='publish'&&!state.me)return
    if(op==='publish'&&proposal&&state.exchange){
      if(data.exchangeConsent!=='on')return
      data.exchange={...proposal,consent:true}
      delete data.exchangeConsent
    }
    if(op==='delete'&&!window.confirm(erase+' ? '+warning+' '+routeWarning))return
    run({...data,op,id:Number(key),consent:data.consent==='on'})
  }
  host.onclick=e=>{
    const action=e.target.closest('[data-op]')
    if(!action)return
    const {op,key}=action.dataset
    if(['remove','decline','report','flagProfile','block'].includes(op)&&!window.confirm(warning))return
    if(op==='latest'){run({op:'read'});return}
    run(op==='older'?{op:'read',before:+key}:{op,id:+key})
  }
  host.addEventListener('toggle',e=>{
    if(e.target.dataset.room)roomId=e.target.open?+e.target.dataset.room:0
  },true)
  $('#refresh',host).onclick=()=>run({op:'read'})
  run({op:'read'})
}
