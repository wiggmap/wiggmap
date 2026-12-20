// A walk is made of three recollections. No map trace, attachment or publication time.
import {$,$$,cities,esc,icon,lang,parent,t} from './catalog.js'
import {copyPhrase,illustratedMoments} from './correspondence.js'
import {sets} from './street-places.js'

const title=t('Montre-moi ton mardi','Show me your Tuesday','Muéstrame tu martes')
const mainTitle=t('Montre-moi<br><em>ton mardi.</em>','Show me<br><em>your Tuesday.</em>','Muéstrame<br><em>tu martes.</em>')
const moments=[t('Le matin','Morning','La mañana'),t('La pause','The break','La pausa'),t('Le retour','Going home','La vuelta')]
const light=['sunrise','sun','sunset']
const movements={walk:t('À pied','On foot','A pie'),ride:t('En transport','In transit','En transporte'),cycle:t('À vélo','By bike','En bici'),pause:t('Sur place','In one spot','En un lugar')}
const stateLabel={
  pending:t('En attente de modération','Awaiting review','Pendiente de revisión'),
  flagged:t('Masqué pour réexamen','Hidden for review','Oculto para revisión'),
  declined:t('Publication refusée','Submission declined','Publicación rechazada'),
  visible:t('Visible des membres','Visible to members','Visible para miembros')}
const safety=t('De mémoire, sans nom, chiffre, adresse, horaire, date, trajet précis ni coordonnées.','Write from memory. Omit names, digits, addresses, exact times, dates, precise routes and contact details.','Escribe de memoria. Omite nombres, cifras, direcciones, horarios, fechas, rutas precisas y datos de contacto.')
const privacy=t('Brouillon privé dans cet onglet. Il disparaît en quittant la page.','Private draft in this tab. It disappears when you leave this page.','Borrador privado en esta pestaña. Se pierde al salir de la página.')
const shareConsent=t('J’ai vécu ces scènes. J’autorise leur lecture par le pilote et, après modération, par les membres avec mon pseudonyme.','I experienced these scenes. I agree to share them with the pilot and, after review, with members under my alias.','Viví estas escenas. Acepto compartirlas con el piloto y, tras la revisión, con los miembros bajo mi seudónimo.')
const invitationConsent=t('Accepter les demandes de discussion sur ce récit. Chaque conversation exige encore mon accord.','Allow chat requests about this story. Each conversation still needs my approval.','Permitir solicitudes de conversación sobre este relato. Cada conversación requiere mi aprobación.')
const copy=t('Copier','Copy','Copiar')
const review=t('Relire','Review','Revisar')
const edit=t('Écrire','Write','Escribir')
const already=t('Un récit existe déjà pour cette ville. Garde ce brouillon hors ligne avant de le fermer.',
  'You already have a story for this city. Keep an offline copy of this draft before closing it.',
  'Ya tienes un relato en esta ciudad. Guarda una copia local del borrador antes de cerrarlo.')
const read=t('Lire les mardis','Read Tuesdays','Leer los martes')
const own=t('Mon mardi','My Tuesday','Mi martes')
const madeHere=t('Du premier bruit du matin au chemin du retour. Une ville racontée en trois scènes du quotidien.', 'From the first sound of the morning to the way home. A city told in three everyday scenes.', 'Desde el primer ruido de la mañana hasta el regreso a casa. Una ciudad contada en tres escenas cotidianas.')
const choose=t('Changer de ville','Change city','Cambiar ciudad')
const back=t('Communauté','Community','Comunidad')
const street=t('Explorer les rues','Explore the streets','Explorar las calles')
const missing=t('Ajoute quelques mots. Entre 8 et 180 caractères.','Add a few words. Use 8 to 180 characters.','Añade unas palabras. Entre 8 y 180 caracteres.')
const rules=t('Retire les chiffres, liens, adresses et coordonnées avant de proposer ton récit.', 'Remove digits, links, addresses and contact details before submitting.', 'Elimina cifras, enlaces, direcciones y datos de contacto antes de enviar el relato.')
const unavailable=t('Lecture et publication indisponibles ici. Tu peux conserver ton texte hors ligne.', 'Reading and posting are unavailable here. You can keep an offline copy.', 'Lectura y publicación no disponibles aquí. Puedes guardar una copia local.')
const inviteTitle=t('Demander une discussion','Request a chat','Pedir una conversación')
const confirmInvite=t('Envoyer une invitation sous ton pseudonyme ? Vous pourrez discuter après acceptation.', 'Send a request with your alias? Chat starts after acceptance.', '¿Enviar una solicitud con tu seudónimo? Podréis conversar tras su aceptación.')
const remove=t('Supprimer mon récit','Delete my story','Eliminar mi relato')
const report=t('Signaler et bloquer','Report and block','Denunciar y bloquear')
const block=t('Bloquer','Block','Bloquear')
const impact=t('Le blocage efface vos échanges privés et vos lettres communes. Le signalement masque aussi le récit pour réexamen.', 'Blocking erases your private conversations and shared letters. Reporting also hides the story for review.', 'El bloqueo borra vuestras conversaciones privadas y cartas compartidas. Una denuncia también oculta el relato para su revisión.')
const undo=t('Fermer les nouvelles demandes','Close new chat requests','Cerrar nuevas solicitudes')
const byCity={
  bangkok:[
    t('À quoi reconnais-tu le début de la journée à Bangkok ?', 'How can you tell the day is starting in Bangkok?', '¿Cómo sabes que empieza el día en Bangkok?'),
    t('Qu’est-ce qui te fait t’arrêter pour déjeuner ?', 'What makes you stop for lunch?', '¿Qué te hace parar a almorzar?'),
    t('Qu’aimes-tu retrouver sur le chemin du retour ?', 'What do you look forward to seeing on the way home?', '¿Qué te gusta volver a ver de camino a casa?')],
  kyoto:[
    t('Quel son te fait ralentir dans une rue de Kyoto ?', 'What sound slows you down on a Kyoto street?', '¿Qué sonido te hace bajar el ritmo en una calle de Kioto?'),
    t('Quel petit geste marque ta pause à Kyoto ?', 'What small ritual marks your break in Kyoto?', '¿Qué pequeño gesto marca tu pausa en Kioto?'),
    t('Quelle lumière te donne envie de faire un détour ?', 'What light makes you want to take a detour?', '¿Qué luz te invita a dar un rodeo?')],
  'rio-de-janeiro':[
    t('Comment le réveil de Rio arrive-t-il jusqu’à toi ?', 'How do you notice Rio waking up?', '¿Cómo percibes el despertar de Río?'),
    t('À Rio, comment fais-tu durer une pause ?', 'How do you make a break last in Rio?', '¿Cómo alargas una pausa en Río?'),
    t('Sur le chemin du retour, quel bruit de Rio reste avec toi ?', 'On the way back, what sound of Rio stays with you?', 'Al volver, ¿qué sonido de Río se queda contigo?')]
}
function prompts(p){
  const city=p.name
  return byCity[p.id]||[
    t(`Qu’est-ce qui te dit que ${city} se réveille ?`,`What tells you ${city} is waking up?`,`¿Cómo sabes que ${city} se despierta?`),
    t(`À ${city}, quelle petite habitude rend ta pause meilleure ?`,`What small habit makes a break in ${city} better?`,`¿Qué costumbre mejora tu pausa en ${city}?`),
    t('Quelle scène du retour aimerais-tu retenir ?', 'What moment on the way back would you hold on to?', '¿Qué escena de la vuelta quisieras recordar?')]
}
const btn=(id,label,style='text')=>`<button id="tu-${id}" class="${style}" type="button">${label}</button>`
const stamp=t('Illustration WiggMap','WiggMap illustration','Ilustración WiggMap')
const fresh=()=>moments.map(()=>({pace:'walk',text:''}))
const printable=(steps,locale)=>`<ol class="walk-entries">${steps.map((step,i)=>`<li><div>${icon(light[i],19)} ${moments[i]} · ${movements[step.pace]}</div>
  <p dir="auto" lang="${locale}">${esc(step.text)}</p></li>`).join('')}</ol>`
const safeForReview=text=>!/[\p{N}@]|:\/\/|https?:|www\.|[.]\w{2,}\b/iu.test(text)
const valid=text=>text.trim().length>=8&&text.length<=180

// A standalone, inert document. It never requests imagery, fonts or scripts.
function saveStory(p,steps){
  const rows=steps.map(({pace,text},i)=>`<section><b>0${i+1} · ${moments[i]} · ${movements[pace]}</b><p dir="auto">${esc(text)}</p></section>`).join('')
  const html=`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
    <title>${own} · ${esc(p.name)}</title><style>
    body{margin:0 auto;padding:clamp(22px,6vw,80px);max-width:680px;background:#fff7e7;color:#132b35;overflow-wrap:anywhere}
    b,footer{font:bold 13px/1.6 system-ui,sans-serif;letter-spacing:.1em;color:#883a27;text-transform:uppercase}
    h1{font:italic 400 clamp(44px,9vw,95px)/1 Georgia,serif;margin:16px 0 42px;letter-spacing:-.05em}
    section,footer{padding-top:22px;border-top:1px solid #827c70;break-inside:avoid}
    p{font:400 23px/1.5 Georgia,serif;white-space:pre-wrap;margin:8px 0 32px}
    </style></head><body><b>WiggMap · ${own}</b><h1>${esc(p.name)}</h1>${rows}<footer>${t('Carnet privé','Private notebook','Cuaderno privado')}</footer></body></html>`
  const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
  const link=document.createElement('a')
  link.download='WiggMap-'+p.id+'-tuesday.html'
  link.href=url
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),5000)
}

export function tuesday(host,p,search,go,notify,run,prepareDraft){
  const visit=city=>go('community',city.id,false,{topic:'tuesday'})
  const select=()=>search(visit,{title:choose,pool:cities})
  if(new URLSearchParams(location.search).get('topic')!=='tuesday'||!p.parent){
    const jump=document.createElement('button')
    jump.className='walk-jump'
    const hint=p.parent?t('Lire ou raconter une journée en trois scènes','Read or write a day in three scenes','Lee o cuenta un día en tres escenas'):choose
    jump.innerHTML=`${icon('book-open',21)}<span><b>${esc(title)}</b><small>${hint}</small></span>${icon('arrow-up-right',18)}`
    jump.onclick=()=>p.parent?visit(p):select()
    $('#story-door',host).append(jump)
    return null
  }
  $('.letterhead',host).hidden=true
  const scene=sets[p.id]?.back||''
  const cinema=illustratedMoments(p)
  const images=cinema||[p.photo,p.photo,p.photo]
  const imageLabel=cinema?t('Illustration IA · WiggMap','AI illustration · WiggMap','Ilustración IA · WiggMap'):stamp
  const lead=document.createElement('section')
  lead.className='ordinary'
  lead.dataset.walkCity=scene
  lead.innerHTML=`<section class="walk-art">
      <img alt="" src="${esc(images[0])}" fetchpriority="high">
      <div class="spread wrap">${btn('home',icon('arrow-left',17)+back,'pill')}${btn('pick',icon('search',17)+choose,'pill')}</div>
      <div class="walk-title">
        <div class="eyebrow">${esc(p.name)} · ${esc(parent(p).name)}</div>
        <h1>${mainTitle}</h1><p>${madeHere}</p>
        <div class="spread wrap">${btn('scene',(scene?street:p.name)+icon('arrow-up-right',16),'pill')}<small>${imageLabel}</small></div>
      </div>
    </section>
    <div class="walk-sheet">
      <div class="walk-nav">${btn('read',icon('book-open',18)+read)}
        ${btn('write',icon('square-pen',18)+edit)}
        ${btn('sync',icon('refresh-cw',17))}</div>
      <div id="tu-body" tabindex="-1"></div>
    </div>`
  host.prepend(lead)
  const find=id=>$('#tu-'+id,lead)
  const bind=(id,fn)=>{if(find(id))find(id).onclick=fn}
  const pane=find('body')
  const ask=prompts(p)
  let state={loading:true},draft=fresh(),step=0,mode='read',active=0,signin=false,previous=null
  let instant=0,chorus=false
  const strings=data=>[own+' · '+p.name,...data.map(({pace,text},i)=>moments[i]+' · '+movements[pace]+'\n'+text)].join('\n\n')
  const goTo=element=>{
    if(!element)return
    element.focus({preventScroll:true})
    if(element.getBoundingClientRect().top<0||element.getBoundingClientRect().bottom>innerHeight-90)element.scrollIntoView({block:'start'})
  }
  const login=()=>{
    signin=true
    goTo($('#auth [name=alias]',host))
  }
  const abandon=()=>!(draft.some(x=>x.text.trim())||$('[data-act=publish] textarea',host)?.value.trim())||window.confirm(t('Quitter et perdre le brouillon ?','Leave and discard your draft?','¿Salir y descartar el borrador?'))
  bind('home',()=>{if(abandon())go('community',p.id)})
  bind('pick',()=>{if(abandon())select()})
  bind('scene',()=>{if(abandon())go('place',p.id,false,scene?{scene:'street'}:{})})
  bind('write',()=>{mode='write';draw()})
  bind('read',()=>{mode='read';chorus=false;draw()})
  find('sync').ariaLabel=t('Actualiser les récits','Refresh stories','Actualizar relatos')
  bind('sync',()=>run({op:'read',walkBefore:previous}))
  function picture(i){
    const img=$('img',lead)
    if(img.getAttribute('src')!==images[i])img.setAttribute('src',images[i])
    lead.dataset.walkTime=i
  }
  function progress(){
    return `<div class="walk-stops">${moments.map((label,i)=>`<button type="button" data-moment="${i}" aria-pressed="${step===i}">
      ${icon(valid(draft[i].text)?'check':light[i],18)}<span>${label}</span></button>`).join('')}</div>`
  }
  function change(index,focus=true){
    step=index
    draw()
    if(focus)goTo(pane)
  }
  function writer(){
    const sample=draft[step]
    pane.innerHTML=`${progress()}<label class="walk-prompt" for="tu-text">${esc(ask[step])}</label>
      <fieldset class="walk-pace"><legend>${t('À ce moment-là','In that moment','En ese momento')}</legend>
        ${Object.entries(movements).map(([v,label])=>`<label><input type="radio" name="pace" value="${v}" ${sample.pace===v?'checked':''}><span>${label}</span></label>`).join('')}
      </fieldset>
      <div class="walk-lines"><textarea id="tu-text" autocomplete="off" rows="4" maxlength="180" aria-describedby="tu-guard tu-count tu-error" placeholder="${t('Un son, un geste, un parfum…','A sound, a gesture, a scent…','Un sonido, un gesto, un aroma…')}">${esc(sample.text)}</textarea>
      <span id="tu-count"></span></div>
      <p class="walk-error" role="alert" id="tu-error"></p>
      <small id="tu-guard">${safety}</small>
      <div class="spread wrap">${step?btn('prev',icon('arrow-left',17)+moments[step-1]):`<small class="walk-page">01 / 03</small>`}
      ${btn('next',(step===2?review:moments[step+1])+icon('arrow-right',17),'cta')}</div>
      <small>${privacy}</small>`
    const text=find('text')
    const update=()=>{
      sample.text=text.value
      find('count').textContent=text.value.length+' / 180'
      find('error').textContent=''
    }
    text.oninput=update
    update()
    for(const node of $$('[name=pace]',pane))node.onchange=()=>{sample.pace=node.value}
    for(const b of $$('[data-moment]',pane))b.onclick=()=>change(+b.dataset.moment)
    bind('prev',()=>change(step-1))
    bind('next',()=>{
      if(!valid(sample.text)){find('error').textContent=missing;text.focus();return}
      if(step===2){
        const index=draft.findIndex(v=>!valid(v.text))
        if(index!==-1){change(index);find('error').textContent=missing;return}
      }
      change(step+1)
    })
  }

  const shareHeading=t('Partager après modération','Share after review','Compartir tras revisión')
  const access=t('Se connecter','Sign in','Iniciar sesión')
  const privateCopy=t('Garder hors ligne','Keep offline','Guardar sin conexión')
  const draftControls=()=>`<div class="wrap walk-export">${btn('download',icon('arrow-down',16)+privateCopy,'pill')}${btn('copy',icon('copy',16)+copy)}</div>`
  function attachExports(entries){
    bind('download',()=>saveStory(p,entries))
    bind('copy',()=>copyPhrase(pane,strings(entries),notify))
  }
  function preview(){
    const member=state.me&&state.walks
    const existing=member?.mine
    const terms=`<form id="tu-submit">
      <label><input id="tu-consent" type="checkbox" required><span>${shareConsent}</span></label>
      <label><input id="tu-invites" type="checkbox"><span>${invitationConsent}</span></label>
      <small>${t('Un récit par ville. Les récits restent sur le serveur du pilote jusqu’à leur suppression.','One story per city. Stories stay on the pilot server until deleted.', 'Un relato por ciudad. Los relatos quedan en el servidor del piloto hasta su eliminación.')}</small>
      <button class="cta" type="submit">${t('Proposer mon récit','Submit for review','Enviar para revisión')} ${icon('arrow-up-right',16)}</button>
    </form>`
    pane.innerHTML=`<div class="spread"><h2>${own}</h2>${btn('edit',icon('square-pen',17)+t('Modifier','Edit','Editar'))}</div>
      ${printable(draft,lang)}${draftControls()}
      <small>${privacy} ${t('Le fichier HTML contient ton texte.','The HTML file contains your writing.','El archivo HTML contiene tu relato.')}</small>
      <div class="walk-rule"><h3>${shareHeading}</h3>
      ${existing?`<p>${already}</p>${btn('close-draft',t('Fermer le brouillon','Close draft','Cerrar borrador'),'pill')}`:
        member?terms:state.enabled&&!state.me?`<p>${t('L’inscription ne transmet pas ton récit. Tu décideras ensuite si tu veux le proposer.', 'Signing up does not send your story. Decide whether to submit it afterward.', 'Registrarte no envía tu relato. Después podrás decidir si quieres proponerlo.')}</p>${btn('signin',access+icon('arrow-down',15),'pill')}`:`<p>${unavailable}</p>`}</div>`
    bind('close-draft',()=>{if(abandon()){reset();draw();goTo(pane)}})
    bind('signin',login)
    bind('edit',()=>change(0))
    attachExports(draft)
    if(member&&!existing)find('submit').onsubmit=e=>{
      e.preventDefault()
      e.stopPropagation()
      const flagged=draft.findIndex(s=>!safeForReview(s.text))
      if(flagged>=0){change(flagged);find('error').textContent=rules;find('text').focus();return}
      if(!find('consent').checked)return
      const story={language:lang,invites:find('invites').checked,moments:draft.map(v=>({...v,text:v.text.trim()}))}
      run({op:'walk_submit',story,consent:true})
    }
  }
  function author(row){
    pane.innerHTML=`<h2>${own}</h2><strong id="tu-status" role="status">${stateLabel[row.status]}</strong>
      ${printable(row.moments,row.language)}${draftControls()}
      <small>${t('Tu peux effacer ce récit à tout moment. Pour en soumettre un autre dans cette ville, retire d’abord le précédent.',
        'You can delete this story at any time. Remove it before submitting a different one in this city.',
        'Puedes borrar tu relato cuando quieras. Retíralo antes de enviar otro para esta ciudad.')}</small>
      <div class="wrap walk-controls">${row.invites?btn('revoke',undo):''}${btn('remove',icon('trash-2',16)+remove)}</div>`
    attachExports(row.moments)
    bind('remove',()=>{
      if(window.confirm(remove+' ?'))run({op:'walk_remove',id:row.id})
    })
    bind('revoke',()=>run({op:'walk_close',id:row.id}))
  }
  // Only public editorial questions may be copied or used in a new
  // draft. Member excerpts stay in the authenticated response for this city.
  function watch(){
    return `<div class="walk-stops" role="group" aria-label="${t('Moment de la journée','Time of day','Momento del día')}">${moments.map((label,i)=>`<button type="button" data-instant="${i}" aria-pressed="${instant===i}">
      ${icon(light[i],18)}<span>${label}</span></button>`).join('')}</div>`
  }
  function voices(items){
    if(items.length<2)return ''
    return `<div class="same-time"><h3>${t('D’autres mardis','Other Tuesdays','Otros martes')}</h3>
      <small>${moments[instant]} · ${t('Choisis un extrait pour lire le récit et accéder au signalement.','Select an excerpt to read or report a story.','Elige un fragmento para leer o denunciar el relato.')}</small>
      ${items.map((story,i)=>{
        const moment=story.moments[instant]
        return `<button data-voice="${i}" aria-pressed="${active===i}">
          <span><b>${esc(story.alias)}</b> · ${movements[moment.pace]} · ${esc(story.language.toUpperCase())}</span>
          <span dir="auto" lang="${esc(story.language)}">${esc(moment.text)}</span>
          ${icon('arrow-up-right',17)}</button>`
      }).join('')}</div>`
  }
  function reader(){
    const feed=state.walks
    const items=feed?.items||[]
    if(active>=items.length)active=0
    const story=items[active]
    const latest=previous?btn('latest',t('Retour au début','Back to the start','Volver al inicio')):''
    const more=feed?.more?btn('more',t('Autres récits','More stories','Más relatos')):''
    if(!story){
      const guest=t('Les récits sont réservés aux membres adultes du pilote. Seuls les récits relus par un modérateur deviennent visibles.',
        'Stories are for adult pilot members. Each story is reviewed by a moderator before it becomes visible.',
        'Los relatos se reservan a los miembros adultos del piloto. Un moderador revisa cada relato antes de su publicación.')
      const empty=t('Aucun autre récit approuvé à lire ici. Tu peux demander à quelqu’un sur place de raconter son mardi.',
        'There are no other approved stories to read here. Ask someone who knows the city to write about their Tuesday.',
        'No hay otros relatos aprobados aquí. Pide a alguien de la ciudad que cuente su martes.')
      const help=state.me&&feed?empty:state.enabled&&!state.me?guest:state.loading?t('Ouverture du carnet…','Opening the notebook…','Abriendo el cuaderno…'):unavailable
      const authorHere=!!feed?.mine
      pane.innerHTML=`${watch()}
        <section class="walk-invite">
          <small>${t('Une question de Wigg','A question from Wigg','Una pregunta de Wigg')}</small>
          <h2 aria-live="polite">${esc(ask[instant])}</h2>
          <div class="wrap">${btn('ask',t('Préparer ma question','Draft my question','Preparar mi pregunta')+icon('arrow-down',16),'cta')}
          ${btn('tell',icon('square-pen',16)+(authorHere?own:t('Raconter mon mardi','Tell my Tuesday','Contar mi martes')))}</div>
        </section>
        <div class="walk-rule">
          <h3>${t('Récits des membres','Members’ stories','Relatos de miembros')}</h3>
          <small>${help}</small>
          <div class="wrap">${state.enabled&&!state.me?btn('signin',access,'pill'):''}${latest}</div>
        </div>
        <div class="walk-rule">${btn('blank',icon('copy',17)+t('Copier le lien vers ce carnet','Copy notebook link','Copiar enlace al cuaderno'))}
        <small>${t('Le lien ouvre la ville, sans texte privé ni pseudonyme.', 'The link opens this city without any private writing or aliases.', 'El enlace abre esta ciudad sin textos privados ni seudónimos.')}</small></div>`
      find('ask').disabled=!!state.loading
      bind('ask',()=>prepareDraft(ask[instant]))
      bind('tell',()=>{mode='write';draw();goTo(pane)})
      bind('blank',()=>{
        const url=new URL(location.pathname,location.origin)
        url.search=new URLSearchParams({lang,view:'community',id:p.id,topic:'tuesday'})
        copyPhrase(pane,url.href,notify)
      })
      bind('signin',login)
    }else{
      const room=state.rooms.find(r=>r.peer===story.author)
      const discuss=room?btn('room',t('Voir la conversation','View chat','Ver conversación'),'pill'):story.invites?btn('invite',inviteTitle,'pill'):''
      const disclaimer=t('Récit personnel. La modération ne vérifie ni les faits ni le lieu de résidence.',
        'A personal account. Moderation does not verify claims or residency.', 'Relato personal. La moderación no verifica los hechos ni la residencia.')
      if(items.length<2)chorus=false
      const compare=items.length>1?btn('chorus',icon(chorus?'book-open':'users',17)+(chorus?
        t('Revenir au récit','Back to story','Volver al relato'):
        t('Croiser les récits','Read side by side','Cruzar relatos'))):''
      pane.innerHTML=chorus?`${watch()}${compare}${voices(items)}<small>${disclaimer}</small><div class="wrap">${latest}${more}</div>`:
        `${watch()}${compare}<div class="spread wrap"><h2>${esc(story.alias)}</h2><small>${esc(p.name)} · ${story.language.toUpperCase()}</small></div>
        ${printable(story.moments,story.language)}<small>${disclaimer}</small>
        <div class="wrap">${discuss}${!feed.mine?btn('reply',icon('square-pen',15)+own):''}</div>
        <div class="wrap walk-turns">${items.length>1?btn('before',icon('arrow-left',16)+t('Précédent','Previous','Anterior'))+btn('after',t('Suivant','Next','Siguiente')+icon('arrow-right',16)):''}${latest}${more}</div>
        <details><summary>${t('Sécurité','Safety','Seguridad')}</summary><div class="wrap">${btn('report',report)}${btn('block',block)}</div></details>
        `
      $$('.walk-entries li',pane)[instant]?.classList.add('noted')
      bind('chorus',()=>{
        chorus=!chorus
        draw()
        goTo(find('chorus'))
      })
      for(const b of $$('[data-voice]',pane))b.onclick=()=>{
        active=+b.dataset.voice
        chorus=false
        draw()
        goTo(pane)
      }
      bind('invite',()=>{if(window.confirm(confirmInvite))run({op:'walk_invite',id:story.id,consent:true})})
      bind('room',()=>goTo($('[data-room="'+room.id+'"] summary',host)))
      bind('reply',()=>{mode='write';draw();goTo(pane)})
      for(const op of ['report','block'])bind(op,()=>{
        if(window.confirm((op==='block'?block:report)+' ? '+impact))run({op:'walk_'+op,id:story.id})
      })
      const turn=dir=>{active=(active+items.length+dir)%items.length;draw();goTo(pane)}
      bind('before',()=>turn(-1))
      bind('after',()=>turn(1))
      bind('more',()=>run({op:'read',walkBefore:items.at(-1).id}))
    }
    for(const b of $$('[data-instant]',pane))b.onclick=()=>{
      instant=+b.dataset.instant
      draw()
      $('[data-instant="'+instant+'"]',pane).focus({preventScroll:true})
    }
    bind('latest',()=>run({op:'read',walkBefore:null}))
  }
  function draw(){
    const mine=draft.some(part=>part.text.trim())?null:state.walks?.mine
    find('write').innerHTML=icon('square-pen',18)+(mine?own:edit)
    find('sync').hidden=!state.walks
    for(const name of ['write','read'])find(name).setAttribute('aria-pressed',String(name===mode))
    picture(mode==='read'?instant:mine||step===3?2:step)
    if(mode==='read')reader()
    else if(mine)author(mine)
    else if(step===3)preview()
    else writer()
  }
  function reset(){
    draft=fresh()
    step=0
    active=0
    mode='read'
    instant=0
    chorus=false
    previous=null
    signin=false
  }
  draw()
  return {reset,display(next,action,after){
    const was=state.me
    if(was&&was.id!==next.me?.id)reset()
    if(action==='walk_submit'||action==='walk_remove'){reset();mode='write'}
    // Keep the open story through a refresh, never across accounts or
    // pages. When a report hides a story, the next response is authoritative.
    const cursor=after??null
    const saved=was&&was.id===next.me?.id&&cursor===previous?state.walks?.items?.[active]?.id:null
    active=saved?Math.max(0,next.walks?.items?.findIndex(row=>row.id===saved)??-1):0
    previous=cursor
    state=next
    draw()
    if(action==='walk_close')notify(t('Nouvelles demandes fermées.','New requests closed.','Nuevas solicitudes cerradas.'))
    if(action==='walk_report')notify(t('Récit masqué et signalé.','Story hidden and reported.','Relato oculto y denunciado.'))
    if(action==='walk_block')notify(t('Membre bloqué.','Member blocked.','Miembro bloqueado.'))
    if(action==='walk_remove')notify(t('Récit supprimé.','Story deleted.','Relato eliminado.'))
    if(signin&&state.me){goTo(pane);signin=false}
    else if(action==='walk_invite')goTo($('#rooms summary',host))
    else if(action?.startsWith('walk_')||after!==undefined)goTo(pane)
  }}
}
