import {$,$$,t,lang,esc,icon,parent,db,names as n,photo,clock,seed,dayKey,mark,fetchJSON} from './catalog.js'

export const title=t('Les communautés','Communities','Comunidades')
const mirrors=t('Trajets miroirs','Mirror routes','Rutas espejo')
const questions={
  transport:t('Pour gagner du temps sur les trajets, où chercherais-tu un logement et quelle correspondance éviterais-tu ?','To keep commutes short, where would you look for a home and which transfer would you avoid?','Para ahorrar tiempo en el trayecto, ¿dónde buscarías vivienda y qué transbordo evitarías?'),
  night:t('Quand on finit tard, comment rentre-t-on chez soi et où peut-on encore dîner ?','If you finish late, how do you get home and where can you still eat?','Si sales tarde del trabajo, ¿cómo vuelves a casa y dónde puedes cenar todavía?'),
  walk:t('Si tu avais deux heures de jour devant toi, quelle promenade ferais-tu dans ton quartier ?','With two hours of daylight left, where would you go for a walk in your neighbourhood?','Si te quedaran dos horas de luz, ¿por dónde pasearías en tu barrio?'),
  hours:t('Où vas-tu quand tu as juste une demi-heure à toi dans la journée ?','Where do you go when you have just half an hour to yourself?','¿Adónde vas cuando solo tienes media hora para ti?')
}
const categories={
 ask:t('Question','Question','Pregunta'),journal:t('Journal de vie','Life journal','Diario de vida'),
 skill:t('Échange de savoirs','Skill exchange','Intercambio de saberes'),
 meet:t('Sortie en groupe','Group outing','Salida en grupo'),tip:t('Conseil local','Local tip','Consejo local')
}
const prompts=[
 t('Où passerais-tu un dimanche sans dépenser un centime ?','Where would you spend a Sunday without spending a cent?','¿Dónde pasarías un domingo sin gastar un céntimo?'),
 t('Quel trajet quotidien t’émerveille encore ?','Which everyday journey still amazes you?','¿Qué trayecto cotidiano aún te sorprende?'),
 t('Quel bruit te fait penser à cette ville ?','What sound reminds you of this city?','¿Qué sonido te recuerda a esta ciudad?'),
 t('Quel petit commerce te manquerait si tu partais demain ?','Which small business would you miss if you left tomorrow?','¿Qué pequeño comercio echarías de menos si te fueras mañana?'),
 t('Que montrerais-tu à quelqu’un qui vient de s’installer ?','What would you show someone who just moved here?','¿Qué le enseñarías a alguien que acaba de llegar?')
]
const national=[
 t('Quelle démarche aurais-tu aimé anticiper avant ton départ ?','What paperwork do you wish you had started before you left?','¿Qué trámite te habría gustado empezar antes de irte?'),
 t('Quelle habitude as-tu adoptée ici sans t’en rendre compte ?','What habit did you pick up here without noticing?','¿Qué costumbre adquiriste aquí sin darte cuenta?'),
 t('Quel mot t’a ouvert des portes dès les premiers jours ?','Which word opened doors for you in the first few days?','¿Qué palabra te abrió puertas los primeros días?')
]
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
export function community({stage,current,search,go,notify}){
  const p=current||db.lisbon,area=parent(p)
  const host=document.createElement('section')
  stage.replaceChildren(host)
  const choices=p.parent?prompts:national
  const topic=new URLSearchParams(location.search).get('topic')
  let pending=p.zone&&Object.hasOwn(questions,topic)?questions[topic]:null
  const prompt=pending||choices[seed(p.id+dayKey())%choices.length]
  const draftTitle=t('Ta question · brouillon privé','Your question · private draft','Tu pregunta · borrador privado')
  host.innerHTML=`<section class="page-heading spread">
    <div><div class="eyebrow">WiggMap Connect</div><h1>${t('La vie <em>sur place.</em>','Life <em>on the ground.</em>','La vida <em>local.</em>')}</h1></div>
    <div class="wrap"><button class="pill" data-nav="connect">${icon('arrow-left-right',17)}${mirrors}</button>
    <button class="cta" id="pick-hub">${icon('search',17)}${n.search}</button></div>
    </section>
    <div class="wrap hub-tabs">${[area,...area.children].map(c=>`<button class="chip" data-hub="${c.id}" aria-pressed="${p===c}">${esc(c.name)}</button>`).join('')}</div>
    <div class="hub-grid"><div class="stack">
    <section class="local-cover">${photo(p)}<div class="spread">${mark(p)}<span>${p.zone?clock(p.zone)+' · '+esc(area.name):esc(p.iso)}</span></div>
    <div><button class="local-name" data-open="${p.id}">${esc(p.name)} ↗</button>
    <div id="prompt-title" class="eyebrow">${pending?draftTitle:t('La question de Wigg','Wigg’s question','La pregunta de Wigg')+' · '+dayKey()}</div>
    <h2>${prompt}</h2></div></section>
    <div class="spread wrap"><h2>${p.parent?t('Vie quotidienne','Daily life','Vida cotidiana'):t('S’installer','Settling in','Instalarse')}</h2><button class="text" id="refresh">${icon('rotate-ccw',16)}${t('Actualiser','Refresh','Actualizar')}</button></div>
    <div id="feed" class="stack" aria-live="polite"></div><div class="wrap"><div id="local-read" class="wrap"></div>
    ${p.zone?`<button class="text" data-live="${p.id}">${icon('sunrise',17)}${n.live} ↗</button>`:''}</div></div>
    <aside class="surface stack" id="member"></aside></div>`
  $('#pick-hub').onclick=()=>search(item=>go('community',item.id))
  $$('[data-hub]').forEach(b=>b.onclick=()=>go('community',b.dataset.hub))
  const feed=$('#feed'),side=$('#member')
  const guide=p.parent?p:area.children[0]
  if(guide)fetchJSON('./library/'+lang+'.json').then(index=>{
    if(host.isConnected&&index[guide.id])$('#local-read').innerHTML=`<button class="pill" data-read="${guide.id}">${icon('book-open',17)}${esc(guide.name)} · ${n.read}</button>`
  }).catch(()=>{})
  let busy=false,state={},register=false,roomId=0
  function auth(){
    side.innerHTML=`<div class="eyebrow">${t('Accès privé','Private access','Acceso privado')}</div>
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
function render(){
    const me=state.me
    if(!me){
      feed.innerHTML=`<section class="surface stack"><h3>${t('Que raconterais-tu ?','What would you share?','¿Qué contarías?')}</h3>
      <p>${t('Les échanges sont réservés aux membres du pilote. Découvre le lieu et prépare ta première contribution.','Conversations are for pilot members. Explore this place and think about your first contribution.','Solo los miembros del piloto pueden ver los intercambios. Descubre este lugar y prepara tu primera aportación.')}</p>
      <div class="wrap"><button data-open="${p.id}" class="chip">${n.open} · ${esc(p.name)}</button><button data-nav="compare" class="chip">WiggLife ↗</button></div></section>`
      if(state.enabled)auth()
      else side.innerHTML=`<p>${disconnect}</p>`
      return
    }
    side.innerHTML=`<div class="spread wrap"><h3>${esc(me.alias)}</h3>${btn('logout',0,logout)}</div>
      <details id="profile"><summary>${t('Mon profil','My profile','Mi perfil')}</summary>
      <form class="stack" data-act="profile"><label>${t('Je peux aider avec…','I can help with…','Puedo ayudar con…')}<input maxlength="140" name="bio" value="${esc(me.bio)}"></label><button class="pill">${t('Enregistrer','Save','Guardar')}</button></form>
      ${state.muted.map(m=>btn('unblock',m.id,unblock+' · '+esc(m.alias))).join('')}
      <details><summary>${erase}</summary><form class="stack" data-act="delete">${password()}<button class="pill">${erase}</button></form></details></details>
      <div class="stack" id="rooms"><h3>${inbox} · ${state.rooms.length}</h3>
      ${rooms()||`<small>${t('Une invitation sur un message local permet de discuter après accord mutuel.','Invite a member from a local post. Both of you must agree to chat.','Invita desde una publicación local. Ambos debéis aceptar para conversar.')}</small>`}</div>
      <form id="compose" class="stack" data-act="publish">
       <label>${publish} · ${esc(p.name)}<select name="kind">${Object.entries(categories).map(([v,k])=>`<option value="${v}">${k}</option>`).join('')}</select></label>
       <label>${t('Ton message','Your post','Tu mensaje')}<textarea name="text" rows="5" maxlength="600" required></textarea></label>
       <small>${rules}</small><button class="cta">${publish}</button></form>`
    feed.innerHTML=state.notes.map(item=>`<section class="surface stack"><div class="eyebrow">${categories[item.kind]}</div>${note(item)}
      ${item.replies.map(r=>note(r,item)).join('')}<details><summary>${reply}</summary>${hiddenForm('reply',item.id,reply)}</details></section>`).join('')||
      `<section class="surface stack"><h3>${t('La première page est à toi.','The first page is yours.','La primera página es tuya.')}</h3><p>${t('Aucune contribution visible ici. Lance la discussion avec la question du jour.','No visible posts here. Start with today’s question.','Aún no hay publicaciones visibles. Empieza con la pregunta del día.')}</p></section>`
    if(state.more)feed.insertAdjacentHTML('beforeend',btn('older',state.notes.at(-1).id,t('Avant','Older posts','Anteriores'),'pill'))
    for(const node of $$('.private-chat'))node.scrollTop=node.scrollHeight
  }
  async function run(body){
    if(busy)return
    busy=true
    const draft=$('#compose textarea')?.value,kind=$('#compose select')?.value
    try{
      const answer=await fetch('./api/community',{method:'POST',headers:{'Content-Type':'application/json','X-Wigg-Request':'community'},body:JSON.stringify({...body,place:p.id}),cache:'no-store',mode:'same-origin'})
      if(!host.isConnected)return
      if(!answer.ok){
        if(!state.enabled&&body.op==='read')render()
        if(answer.status===401&&state.me){state={enabled:true};render()}
        notify(errors[answer.status]||disconnect)
        return
      }
      const result=await answer.json()
      if(!host.isConnected)return
      const same=result.me&&result.me.id===state.me?.id
      state=result
      register=false
      if(body.op==='invite')roomId=state.rooms[0]?.id
      if(['send','accept'].includes(body.op))roomId=body.id
      render()
      if(result.me&&pending){
        $('#compose textarea').value=pending
        $('#compose select').value='ask'
        pending=null
        $('#compose').scrollIntoView({block:'center'})
      }
      if(body.op==='publish')$('#prompt-title').textContent=t('La question de Wigg','Wigg’s question','La pregunta de Wigg')
      if(same&&draft&&body.op!=='publish'){$('#compose textarea').value=draft;$('#compose select').value=kind}
      if(['invite','accept','send'].includes(body.op))$('#rooms').scrollIntoView({block:'nearest'})
      if(['publish','reply','read'].includes(body.op)&&same)feed.scrollIntoView({block:'nearest'})
    }catch{if(host.isConnected){if(!state.enabled)render();notify(disconnect)}}
    finally{busy=false}
  }
  const warning=t('Cette action peut effacer un échange et ses réponses pour tous les participants. Continuer ?','This action can erase a conversation and its replies for everyone. Continue?','Esta acción puede eliminar una conversación y sus respuestas para todos. ¿Continuar?')
  host.onsubmit=e=>{
    e.preventDefault()
    const {act:op,key}=e.target.dataset
    const data=Object.fromEntries(new FormData(e.target))
    if(op==='delete'&&!window.confirm(erase+' ? '+warning))return
    run({...data,op,id:Number(key),consent:data.consent==='on'})
  }
  host.onclick=e=>{
    const action=e.target.closest('[data-op]')
    if(!action)return
    const {op,key}=action.dataset
    if(['remove','decline','report','flagProfile','block'].includes(op)&&!window.confirm(warning))return
    run(op==='older'?{op:'read',before:+key}:{op,id:+key})
  }
  host.addEventListener('toggle',e=>{
    if(e.target.dataset.room)roomId=e.target.open?+e.target.dataset.room:0
  },true)
  $('#refresh').onclick=()=>run({op:'read'})
  run({op:'read'})
}
