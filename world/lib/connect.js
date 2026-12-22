import { $, $$, names as n, t, icon, esc, button, db, parent, photo, lang, clock, places } from './catalog.js'
import {distance,project} from './planet.js'
import {copyPhrase} from './correspondence.js'
import {intention} from './direction.js'
import {kyotoLetter,backToDay} from './kyoto-letter.js'
import {segments, localMinute, minuteLabel, atDate} from './rhythm.js'
const topics={
  paper:t('Visas et démarches','Visas & paperwork','Visados y trámites'),
  home:t('Logement','Housing','Vivienda'),
  work:t('Travail','Work','Empleo'),school:t('École et famille','School & family','Escuela y familia'),
  social:t('Vie locale','Local life','Vida local'),cost:t('Budget','Budget','Presupuesto'),transit:t('Transports','Getting around','Transporte')
}
// The ordinary picker downloads a photo for every visible result. Avoid
// leaking an origin through requests for thumbnails or the selected cover.
export const privateOrigins=except=>places.filter(p=>p!==except).map(p=>({...p,photo:'media/brand.svg'}))
function originMap(place){
  const marks=places.flatMap(p=>{
    const [x,y,z]=project(p,place.lat,place.lon)
    return z>0?[`<circle cx="${(x*95).toFixed(1)}" cy="${(-y*95).toFixed(1)}" r="1.25"/>`]:[]
  })
  return `<svg class="origin-map" aria-hidden="true" viewBox="-100 -100 200 200" fill="currentColor">
    <g fill="none" stroke="currentColor" stroke-width=".5" opacity=".55">${[20,45,70,95].map(r=>`<circle r="${r}"/>`).join('')}</g>
    <g opacity=".56">${marks.join('')}</g><circle r="4"/></svg>`
}
// Carry the origin across one in-app navigation only. No URL or storage.
let handoff,timer
export function prepareMirror(from,to,topic){
  clearTimeout(timer)
  handoff={from,to,topic}
  timer=setTimeout(()=>{handoff=null},15000)
}
const matchTopics={housing:'home',transport:'transit',budget:'cost',school:'school',paper:'paper',work:'work'}
const starters={
  paper:t('Quelle démarche commencerais-tu avant même le départ, et où la vérifier ?','Which paperwork would you start before leaving, and where would you check the requirements?','¿Qué trámite empezarías antes de salir y dónde consultarías los requisitos?'),
  home:t('Avant de signer un bail, à quelle heure reviendrais-tu voir la rue et pourquoi ?','Before signing a lease, what time would you go back to see the street, and why?','Antes de firmar un alquiler, ¿a qué hora volverías a ver la calle y por qué?'),
  work:t('Pour rencontrer des gens de ton métier, par où commencerais-tu ?','Where would you start if you wanted to meet people in your field?','¿Por dónde empezarías para conocer a gente de tu profesión?'),
  school:t('Qu’aurais-tu aimé savoir avant la première rentrée ?','What do you wish you’d known before the first day of school?','¿Qué te habría gustado saber antes del primer día de clase?'),
  social:t('Si je pouvais partager deux heures de ton quotidien, où irions-nous ?','If I could join you for two hours of a normal day, where would we go?','Si pudiera compartir dos horas de tu día a día, ¿adónde iríamos?'),
  cost:t('Quelle dépense ordinaire surprend le plus quand on arrive ?','Which everyday expense most surprises newcomers?','¿Qué gasto cotidiano sorprende más al llegar?'),
  transit:t('Pour rentrer le soir, quelle correspondance éviterais-tu et pourquoi ?','On the way home at night, which connection would you avoid, and why?','Para volver por la noche, ¿qué transbordo evitarías y por qué?')
}
function starter({from,to,ask,offer},question){
  const origin=db[from].name,destination=db[to].name,subject=topics[offer].toLocaleLowerCase(lang)
  return [t(`Bonjour ! Je me renseigne sur ${destination}.`,`Hi! I’m curious about ${destination}.`,`¡Hola! Me interesa conocer ${destination}.`),question||starters[ask],
    t(`En retour, je peux te parler de mon expérience (${origin} · ${subject}).`,`In return, I can share my experience (${origin} · ${subject}).`,`A cambio, puedo contarte mi experiencia (${origin} · ${subject}).`)].join(' ')
}
const sectors={'':t('Non précisé','Undisclosed','Sin especificar'),tech:'Tech',education:t('Éducation','Education','Educación'),
  health:t('Santé','Healthcare','Salud'),creative:t('Création','Creative','Creatividad'),trade:t('Commerce','Trade','Comercio'),
  tourism:t('Tourisme','Tourism','Turismo'),other:t('Autre','Other','Otro')}
const languages='fr en es de ar it pt zh ja hi ko tr ru'.split(' ')
const offer=t('Je connais','I can help with','Puedo ayudar con')
const ask=t('Je cherche de l’aide','I need help with','Necesito ayuda con')
const origins=[t('Je vis à','I live in','Vivo en'),t('Je vise','Heading to','Destino')]
const refresh=t('Actualiser','Refresh','Actualizar')
const stop=t('Bloquer','Block','Bloquear')
const report=t('Signaler et bloquer','Report & block','Denunciar y bloquear')
const remove=t('Effacer mon trajet et mes échanges','Delete my route and chats','Eliminar mi ruta y mis chats')
const yes=t('Confirmer','Confirm','Confirmar')
const sector=t('Secteur facultatif','Optional industry','Sector opcional')
const empty=t('Aucun trajet inverse pour le moment.','No reverse routes yet.','Todavía no hay rutas inversas.')
const joined=t('Trajet actif dans ce navigateur','Active route in this browser','Ruta activa en este navegador')
const closed=t('Pilote indisponible. Tes informations ne sont pas publiées depuis ce formulaire.','Pilot unavailable. This form cannot publish your information.','Piloto no disponible. El formulario no puede publicar tus datos.')
const notice=t('Pilote privé · Les trajets sont distincts du compte communautaire. Reviens ici et actualise pour lire les réponses.', 'Private pilot · Routes are separate from community accounts. Return here and refresh for replies.', 'Piloto privado · Las rutas son independientes de la cuenta comunitaria. Vuelve y actualiza para leer respuestas.')
const deletion=t('Cette action supprime la conversation des deux côtés.','This deletes the conversation for both sides.','Esta acción borra la conversación de ambos lados.')
const privacy=t('Seuls les trajets inverses voient ta carte. Les messages sont lisibles par le serveur pilote. Aucune coordonnée ni donnée sensible. Suppression sous 24 h ou au redémarrage.','Only reverse routes can see your card. The pilot server can read messages. Do not share contact or sensitive details. Deleted within 24h or on restart.','Solo las rutas inversas ven tu tarjeta. El servidor piloto puede leer los mensajes. No compartas datos sensibles o de contacto. Se borran en 24 h o al reiniciar.')
const labels={
 request:t('Proposer un échange','Request exchange','Proponer intercambio'),
 accept:t('Accepter','Accept','Aceptar'),
 sent:t('Invitation envoyée','Request sent','Invitación enviada'),
 thanks:t('Cette réponse m’a aidé','This answer helped me','Esta respuesta me ayudó'),
 thanked:t('Ton aide a été utile','Your help mattered','Tu ayuda fue útil'),
 helped:t('Aide confirmée','Help confirmed','Ayuda confirmada'),
 send:t('Envoyer','Send','Enviar')
}
const opts=(items,selected)=>Object.entries(items).map(([k,v])=>`<option value="${k}" ${k===selected?'selected':''}>${esc(v)}</option>`).join('')
async function request(payload){
  const res=await fetch('./api/mirror',{method:'POST',headers:{'Content-Type':'application/json','X-Wigg-Request':'mirror'},body:JSON.stringify(payload),cache:'no-store'})
  if(!res.ok)throw Error(String(res.status))
  const data=await res.json()
  if(!data||!Object.hasOwn(data,'me')||!Array.isArray(data.matches))throw Error('offline')
  return data
}
function fit(a,b){
  const common=a.langs.filter(code=>b.langs.includes(code)).map(code=>code.toUpperCase())
  const same=a.sector&&a.sector===b.sector&&!['other'].includes(a.sector)
  const hits=[a.from===b.to,a.to===b.from,a.offer===b.ask,a.ask===b.offer,!!common.length,!!same]
  return {hits,common,rank:hits.filter(Boolean).length}
}
// Each column represents 30 elapsed minutes. A clock change therefore
// shortens or lengthens the strip, keeping local times paired correctly.
function sharedClock(host,a,b,go){
  if(a.id===b.id){host.replaceChildren();return}
  const allowed=a.zone&&b.zone
  const hint=t('Une demi-heure pour se parler','Half an hour to talk','Media hora para hablar')
  const guide=t('Demain à','Tomorrow in','Mañana en')
  const desc=t('En vert, les créneaux entre 8 h et 21 h dans les deux villes. Disponibilités à confirmer ensemble.', 'Green marks slots between 08:00 and 21:00 in both cities. Agree on availability together.', 'En verde, horarios entre las 8 y las 21 en ambas ciudades. Confirmad juntos la disponibilidad.')
  host.innerHTML=`${allowed?`<section class="pair-clock">
    <h3>${hint}</h3>
    <p class="small">${guide} ${esc(a.name)}. ${desc}</p>
    <div class="spread pair-label"><span>${esc(a.name)}</span><b></b></div>
    <div class="pair-track" aria-hidden="true"></div>
    <input type="range" min="0" aria-label="${hint}" step="1">
    <div class="pair-track" aria-hidden="true"></div>
    <div class="spread pair-label"><span>${esc(b.name)}</span><b></b></div>
    <button class="text accent">${icon('clock-3',17)}${t('Comparer nos journées','Compare our days','Comparar los días')}</button>
  </section>`:''}
  <button class="text accent pair-hub">${icon('messages-square',17)}${t('Parler de','Discuss','Hablar de')} ${esc(b.name)}</button>`
  $('.pair-hub',host).onclick=()=>go('community',b.id)
  if(!allowed)return
  const tom=Math.floor(localMinute(Math.floor(Date.now()/60000),a.zone)/1440)+1
  const spans=segments(tom,a.zone,b.zone)
  const starts=spans[0].start,ends=spans.at(-1).end
  const fmt=new Intl.DateTimeFormat(lang,{timeZone:'UTC',day:'numeric',month:'short'})
  const slots=[]
  const civil=m=>fmt.format(new Date(atDate(Math.floor(m/1440))))+' · '+minuteLabel(m)
  for(let m=starts;m+30<=ends;m+=30){
    const times=[a,b].map(p=>localMinute(m,p.zone))
    const light=times.map(h=>h%1440>=480&&h%1440+30<=1260)
    slots.push({hours:times.map(civil),light,both:light.every(Boolean)})
  }
  const range=$('input',host),clocks=$$('.pair-label b',host),bars=$$('.pair-track',host)
  range.max=slots.length-1
  const overlap=slots.flatMap((s,i)=>s.both?[i]:[])
  range.value=overlap[Math.floor(overlap.length/2)]??Math.floor(slots.length/2)
  bars.forEach((bar,i)=>bar.innerHTML=slots.map(s=>`<i class="${s.both?'both':s.light[i]?'one':''}"></i>`).join(''))
  const sync=()=>{
    const choice=slots[range.valueAsNumber]
    range.setAttribute('aria-valuetext',[a,b].map((p,i)=>p.name+' '+choice.hours[i]).join(' · '))
    clocks.forEach((el,i)=>{
      el.textContent=choice.hours[i]
      for(const [j,key] of Array.from(bars[i].children).entries())key.classList.toggle('picked',j===range.valueAsNumber)
    })
  }
  sync()
  range.oninput=sync
  $('.pair-clock button',host).onclick=()=>go('parallel',a.id,false,{to:b.id})
}
export function connect({stage,current,search,notify,popup,go}){
  const letter=kyotoLetter(current)
  const picked=handoff?.to===current?.id?handoff:null
  handoff=null
  clearTimeout(timer)
  let to=current?.id,from=letter?letter.from:picked?.from||(to&&parent(db[to]).id==='france'?'tokyo':'paris')
  let example=!picked&&!letter
  let session,ready=false,busy=false,expiry
  const topic=letter?.topic||picked?.topic||new URL(location.href).searchParams.get('topic')
  const askTopic=topic?(Object.hasOwn(matchTopics,topic)?matchTopics[topic]:'social'):!db[to]?.parent?'paper':({move:'home',visit:'transit',curious:'social'})[intention()]
  const prefs={ask:askTopic,offer:'social',sector:'',langs:[lang]}
  stage.innerHTML=`<section class="page-heading spread">
    <div><div class="eyebrow">WiggMap Connect</div><h1>${t('Trajets <em>miroirs.</em>','Mirror <em>routes.</em>','Rutas <em>espejo.</em>')}</h1></div>
    <p>${t('Et si quelqu’un préparait le trajet inverse ? Ta routine pourrait répondre à sa première question.','What feels routine to you might answer the first question of someone heading the other way.','Lo que para ti es cotidiano puede resolver la primera duda de alguien que hace el viaje inverso.')}</p>
    <button class="pill" id="back-hub">${icon('users-round',17)}${t('Les communautés','Communities','Comunidades')}</button>
    </section><div id="connect-area"></div>`
  const area=$('#connect-area')
  const active=()=>area.isConnected
  const back=$('#back-hub')
  if(letter){
    back.before(backToDay(go))
    back.textContent=t('Ma question à Kyoto','My Kyoto question','Mi pregunta en Kioto')
  }
  back.onclick=()=>letter?go('community','kyoto',false,letter.params):go('community',to)
  function writeExample(root,card){
    const same=card.from===card.to
    const box=$('.mirror-note',root)
    box.hidden=same
    if(same)return
    const sameProject=letter&&card.to==='kyoto'&&(!letter.from||letter.from===card.from)
    const text=starter(card,sameProject&&card.ask===askTopic&&letter.text.trim())
    $('p',box).textContent=text
    $('button',box).onclick=()=>copyPhrase(box,text,notify)
  }
  const note=`<section class="mirror-note">
    <div class="eyebrow">${t('Brouillon · premier contact','Draft · first contact','Borrador · primer contacto')}</div>
    <p></p>
    <button type="button" class="text">${icon('copy',16)}${t('Copier sans publier','Copy without posting','Copiar sin publicar')}</button>
  </section>`
  function picture(){
    const pair=[db[from],db[to]]
    return `<div class="mirror-route">
      ${pair.map((p,i)=>`<button data-stop="${i}" ${session?.me?'data-open="'+p.id+'"':''}>${i?photo(p):originMap(p)}<span>${origins[i]}</span><b>${esc(p.name)} ${icon(session?.me?'arrow-up-right':'chevron-down',18)}</b>
      <small>${esc(p.parent?parent(p).name:n.country)}${p.zone?' · '+clock(p.zone):''}</small></button>`).join('')}
      <div class="bridge">${icon('arrow-left-right',23)}<small>${distance(...pair).toLocaleString(lang)} km</small></div>
    </div>`
  }
  function editor(){
    if(letter&&!from){
      area.innerHTML=`<section class="surface stack" id="kyoto-origin">
        <h2>${t('Kyoto, depuis où ?','To Kyoto from where?','¿Desde dónde irías a Kioto?')}</h2>
        <p>${t('Choisis la ville ou le pays que tu pourrais faire découvrir en retour. Ce choix reste privé tant que tu ne confirmes pas le trajet.','Pick the city or country you could introduce in return. Your choice stays private until you confirm your route.','Elige la ciudad o el país que podrías dar a conocer a cambio. Tu elección es privada hasta que confirmes la ruta.')}</p>
        <button class="cta">${icon('search',17)}${t('Choisir mon départ','Select my starting point','Elegir mi origen')}</button></section>`
      $('#kyoto-origin button',area).onclick=()=>search(p=>{
        letter.from=from=p.id
        editor()
      },{title:origins[0],pool:privateOrigins(db.kyoto)})
      return
    }
    if(!to){
      area.innerHTML=`<section class="surface stack"><p>${ready?t('Aucun trajet actif dans ce navigateur.','No active route in this browser.','No hay ruta activa en este navegador.'):closed}</p>
        <button class="cta" id="connect-start">${icon('search',17)}${t('Choisir ma destination','Choose a destination','Elegir mi destino')}</button></section>`
      $('#connect-start').onclick=()=>search(p=>go('community',p.id))
      return
    }
    area.innerHTML=`<div id="route-example" ${example?'':'hidden'}>${t('Exemple de départ. Clique sur le lieu de gauche pour choisir le tien.','Example origin. Select the place on the left to change it.','Origen de ejemplo. Selecciona el lugar de la izquierda para cambiarlo.')}</div>
      ${picture()}<div class="mirror-grid">
      <form class="surface stack" id="join">
        <h3>${t('Ton échange','Your exchange','Tu intercambio')}</h3>
        <div class="split-fields"><label>${offer}<select name="offer">${opts(topics,prefs.offer)}</select></label>
        <label>${ask}<select name="ask">${opts(topics,prefs.ask)}</select></label></div>
        <label>${sector}<select name="sector">${opts(sectors,prefs.sector)}</select></label>
        <div class="stack"><label>${t('Langues parlées · 1 à 6','Languages · 1 to 6','Idiomas · 1 a 6')}</label>
          <div class="wrap">${languages.map(l=>`<button type="button" class="chip" data-speak="${l}" aria-pressed="${prefs.langs.includes(l)}" title="${esc(new Intl.DisplayNames(lang,{type:'language'}).of(l))}">${l.toUpperCase()}</button>`).join('')}</div>
        </div>
        <p id="route-copy" aria-live="polite"></p>
        <p class="small accent" id="pilot-status" role="status">${ready?notice:closed}</p>
        ${ready?`<small>${privacy}</small>`:''}
        <label class="flex consent" ${ready?'':'hidden'}><input type="checkbox" autocomplete="off" required><span></span></label>
        <button class="cta" id="publish" disabled>${icon('radio-tower',18)}${t('Activer mon trajet','Activate my route','Activar mi ruta')}</button>
      </form>
      <aside class="surface stack">
        <h3 class="flex">${icon('handshake',24)}${t('À double sens','Both ways','En ambas direcciones')}</h3>
        ${note}
        <p class="small">${t('Les villes, les sujets, les langues et le secteur servent à classer les trajets. La discussion privée commence après accord mutuel.','Cities, topics, languages and industry help order routes. Private chat requires mutual agreement.','Las ciudades, los temas, los idiomas y el sector ordenan las rutas. El diálogo privado requiere aceptación mutua.')}</p>
        <div id="meet-time"></div>
      </aside></div>`
    const consent=$('#join input',area)
    $('#publish',area).hidden=!ready
    function valid(){
      $('#publish').disabled=!ready||!consent.checked||!prefs.langs.length||from===to||busy
      $('#route-example').hidden=!example
      const country=parent(db[from]),abroad=parent(db[to])
      const reverse=country===abroad?[db[to],db[from]]:[abroad,country]
      $('#route-copy').textContent=from===to?t('Choisis deux lieux différents.','Choose two different places.','Elige dos lugares distintos.'):
        t('Trajet recherché','Looking for','Ruta buscada')+' · '+reverse.map(p=>p.name).join(' → ')
      const route=db[from].name+' → '+db[to].name
      $('#join .consent span').textContent=t(`Je confirme mon trajet ${route} et j’accepte de montrer ma carte à mes miroirs pendant 24 h maximum.`,`I confirm my ${route} route and agree to show my card to matches for up to 24h.`,`Confirmo mi ruta ${route} y acepto mostrar mi tarjeta a mis contactos durante un máximo de 24 h.`)
      writeExample(area,{from,to,...prefs})
      const match=$('#meet-time')
      if(match.dataset.pair!==from+'/'+to){
        match.dataset.pair=from+'/'+to
        sharedClock(match,db[from],db[to],go)
      }
    }
    function bind(){
      $$('[data-stop]',area).forEach(b=>b.onclick=()=>search(p=>{
        if(b.dataset.stop==='0'){from=p.id;example=false;if(letter)letter.from=from}
        else to=p.id
        $('.mirror-route').outerHTML=picture()
        $('#join input').checked=false;bind();valid()
      },{title:origins[Number(b.dataset.stop)],pool:b.dataset.stop==='0'?privateOrigins():undefined}))
    }
    consent.onchange=valid
    bind();valid()
    $$('#join select').forEach(el=>el.onchange=()=>{prefs[el.name]=el.value;consent.checked=false;valid()})
    $$('[data-speak]').forEach(b=>b.onclick=()=>{
      const k=b.dataset.speak
      if(prefs.langs.includes(k))prefs.langs=prefs.langs.filter(l=>l!==k)
      else if(prefs.langs.length<6)prefs.langs.push(k)
      b.ariaPressed=String(prefs.langs.includes(k))
      consent.checked=false
      valid()
    })
    $('#join').onsubmit=e=>{
      e.preventDefault()
      if(!$('#publish').disabled)run({op:'join',from,to,...prefs,consent:true})
    }
  }
  function renderExchange(){
    const {me,matches}=session
    from=me.from;to=me.to;example=false
    const sorted=matches.sort((a,b)=>fit(me,b).rank-fit(me,a).rank)
    area.innerHTML=`${picture()}<div class="spread wrap connection-heading">
      <div><h3>${joined}</h3><p class="small">${topics[me.offer]} ⇄ ${topics[me.ask]} · ${me.langs.join(', ').toUpperCase()} · ${new Date(me.expires*1000).toLocaleString(lang)}</p></div>
      <button class="pill" data-op="read">${icon('refresh-cw',16)}${refresh}</button></div>
      <div class="stack">${!sorted.length?`<div class="surface stack"><h3>${empty}</h3><p>${notice}</p>${note}<div id="meet-time"></div></div>`:sorted.map(p=>{
        const {hits,common}=fit(me,p)
        const tags=[...(hits[0]?[db[from].name]:[]),...(hits[1]?[db[to].name]:[]),...(hits[2]?[topics[p.ask]]:[]),...(hits[3]?[topics[p.offer]]:[]),...common,...(hits[5]?[sectors[p.sector]]:[])]
        const act=(op,label=labels[op],cls='chip')=>`<button class="${cls}" data-op="${op}" data-id="${p.id}">${label}</button>`
        return `<article class="surface stack exchange"><div class="spread wrap">
          <h3>${esc(db[p.from].name)} → ${esc(db[p.to].name)} · ${p.id.slice(0,4)}</h3>
          ${p.state==='new'?act('request',labels.request,'cta'):p.state==='received'?act('accept',labels.accept,'cta'):p.state==='sent'?labels.sent:icon('messages-square')}</div>
          <p>${offer} · ${topics[p.offer]}<br>${ask} · ${topics[p.ask]}</p>
          <div class="wrap"><small>${t('En commun','In common','En común')}</small>${[...new Set(tags)].map(s=>`<span class="chip on">${esc(s)}</span>`).join('')||t('Pays inversés','Reverse countries','Países inversos')}</div>
          ${p.state==='active'?`<div class="chat">${p.messages.map(m=>`<p class="${m.by===me.id?'own':''}">${esc(m.text)}<small>${clock(undefined,m.ts*1000)}</small></p>`).join('')}</div>
          <form class="flex" data-recipient="${p.id}"><input type="text" name="text" required maxlength="500" autocomplete="off" placeholder="${esc(topics[me.ask])}" aria-label="Message"><button class="cta" aria-label="${labels.send}">${icon('send')}</button></form>
          <div class="wrap">${p.thanked?labels.thanked:''}${p.helped?labels.helped:p.messages.some(m=>m.by===p.id)?act('thanks'):''}</div>`:''}
          <div class="wrap">${act('block',stop,'text')}${act('report',report,'text negative')}</div>
        </article>`
      }).join('')}
      <p class="small">${privacy}</p><div class="wrap"><button class="text negative" data-op="erase">${icon('trash-2',17)}${remove}</button></div></div>`
    if(letter&&(to!=='kyoto'||letter.from&&letter.from!==from)){
      const notice=document.createElement('p')
      notice.setAttribute('role','status')
      notice.textContent=t('Tu as déjà un autre trajet actif. Il reste inchangé. Ta question à Kyoto est toujours dans ton brouillon.', 'A different route is already active. It remains unchanged. Your Kyoto question is still in your draft.', 'Ya hay otra ruta activa. Sigue sin cambios. Tu pregunta para Kioto sigue en tu borrador.')
      area.prepend(notice)
    }
    if(!sorted.length){
      writeExample(area,me)
      sharedClock($('#meet-time',area),db[from],db[to],go)
    }
    $$('.chat').forEach(el=>el.scrollTop=el.scrollHeight)
    $$('[data-op]').forEach(el=>el.onclick=()=>{
      const op=el.dataset.op
      const submit=()=>run({op,other:el.dataset.id})
      if(['report','block','erase'].includes(op)){
        popup(el.textContent,`<div class="stack"><p>${deletion}</p><button class="cta" id="confirm">${yes}</button></div>`)
        $('#confirm').onclick=()=>{$('#modal').close();submit()}
      }else submit()
    })
    $$('[data-recipient]').forEach(form=>form.onsubmit=e=>{
      e.preventDefault();run({op:'send',other:form.dataset.recipient,text:form.elements.text.value})
    })
  }
  async function run(body){
    if(busy)return
    busy=true
    try{
      session=await request(body)
      if(body.op==='join'){
        session=await request({op:'read'})
        if(!session.me)throw Error('cookie')
      }
      ready=true
      if(!active())return
      busy=false
      clearTimeout(expiry)
      if(session.me){
        renderExchange()
        const end=Math.min(session.me.expires,...session.matches.map(m=>m.expires))
        expiry=setTimeout(()=>{
          if(!active())return
          area.replaceChildren()
          session=null
          run({op:'read'})
        },Math.max(5000, end*1000-Date.now()+1000))
      }
      else editor()
    }catch(err){
      if(!active())return
      if(!session||err.message==='cookie'){
        ready=false;editor()
        if(err.message==='cookie'&&$('#pilot-status'))$('#pilot-status').textContent=t('Session inaccessible. Les cookies sécurisés sont nécessaires.','Session inaccessible. Secure cookies are required.','Sesión inaccesible. Se necesitan cookies seguras.')
      }
      else notify(err.message==='422'?t('Retire les liens et coordonnées.','Remove links and contact details.','Elimina enlaces y datos personales.'):
        err.message==='429'?t('Limite atteinte.','Limit reached.','Límite alcanzado.'):t('Action impossible. Actualise le trajet.','Action unavailable. Refresh your route.','Acción no disponible. Actualiza la ruta.'))
    }finally{busy=false}
  }
  area.innerHTML=`<div class="surface">Connect…</div>`
  run({op:'read'})
}
