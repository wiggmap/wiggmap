// The existing Kyoto scene owns movement, collision, the map and audio.
// This layer links the apartment, cup and crossing to one reversible ledger.
import {t,esc,icon,lang} from './catalog.js'
import {readKyotoMatch,clearKyotoMatch} from './match-kyoto.js'
import {todaysPlan,keepDay,forgetDay,yen} from './kyoto-thread.js'
import {clearKyotoLetter,handoffKyoto} from './kyoto-letter.js'
import {receipts,housingFor} from './kyoto-receipts.js'
import {tally,clock,leave,wake} from './kyoto-math.js'
import {byId} from './kyoto-plan.js'

const wards=['higashiyama','sakyo','kita','kyoto']
const teaKeys=['matcha','sencha','hojicha']
const close=t('Fermer','Close','Cerrar')
const fiction=t('Décor IA · Scénario fictif','AI scene · Fiction','Escena IA · Ficción')
const simulation=t('Horaires simulés','Simulated times','Horarios simulados')
const pocket=t('Thé et trajet','Tea and travel','Té y transporte')
const minutes=n=>Math.abs(n)+' min'
const arrow=icon('arrow-right',19)
const month=t('/ mois','/ month','/ mes')
const oneWay=t('Aller simple','One way','Solo ida')
const walk=t('À pied','On foot','A pie')
const cup=t('Choisir mon thé','Pick a tea','Elegir mi té')
const cross=t('Choisir mon trajet','Choose a route','Elegir mi trayecto')
const blank=t('Sans thé','No tea','Sin té')
const guide=t('Vers le salon','To the tea room','A la casa de té')
const towards=t('Vers le carrefour','To the crossing','Al cruce')
const housing=t('Explorer les loyers','Explore rents','Explorar alquileres')
const setting=t('Mon enveloppe','My allowance','Mi presupuesto')
const story=t('Le détail du lieu','The story here','Historia del lugar')
const source=(x,tip=false)=>`<a href="${esc(tip?x.tipHref:x.href)}" target="_blank" rel="noopener noreferrer">${esc(x.source)} ${icon('external-link',13)}</a>`
const observed=x=>`<span>${t('Consulté le','Accessed','Consulta del')} <time datetime="${x.checked}">${new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(x.checked))}</time></span>`
const proof=x=>`<div class="kd-proof">${x.scope} ${source(x)} · ${observed(x)}</div>`
const act=(id,txt,cls='')=>`<button data-kd="${id}" class="${cls}">${txt}</button>`
const cta=(id,txt)=>act(id,txt+arrow,'kd-primary')
const bar=(id,txt)=>`<header>${act(id,icon('arrow-left',18)+'Kyoto','kd-back')}<span>${txt}</span></header>`
const art=key=>`<img class="kd-art" alt="" fetchpriority="high" src="./media/cinema/kyoto-${key}.webp">`
const chip=(glyph,txt)=>icon(glyph,17)+txt
const diff=x=>x<0?t('Dépassement','Over budget','Exceso')+' '+yen(-x):t('Reste','Left','Quedan')+' '+yen(x)
const timing=n=>n===0?t('Juste à l’heure','Right on time','Justo a tiempo'):minutes(n)+' '+(n>0?t('d’avance','early','de margen'):t('de retard','late','de retraso'))
const appointmentName=goal=>({
  remote:t('ton appel en visio','your video call','tu videollamada'),
  work:t('ton entretien','your interview','tu entrevista'),
  study:t('ton premier cours','your first class','tu primera clase'),
  retire:t('ton atelier de dessin','your drawing class','tu taller de dibujo')
})[goal]||t('ta visite d’appartement','your apartment viewing','tu visita al piso')

export function kyotoDay({mount,go,notify,share}){
  const profile=readKyotoMatch()
  const plan=todaysPlan()||{phase:'home',at:'lantern',look:null,cap:profile?.dayYen??1200,
    personal:!!profile?.dayYen,ward:'higashiyama',size:1,late:false,tea:null,draft:'matcha',transport:null}
  const event=appointmentName(profile?.goal)
  // Reuse a new, explicit day amount from Match only once. Never reset
  // a budget subsequently edited during the walk.
  if(profile?.dayYen&&plan.startCap!==profile.dayYen){
    plan.cap=profile.dayYen;plan.personal=true;plan.startCap=plan.cap
    keepDay(plan)
  }
  if(!Object.hasOwn(byId,plan.at))plan.at='lantern'
  let gone=false,disposeWalk,driver,scene,warning=false
  const save=()=>{
    if(!keepDay(plan)&&!warning){
      warning=true
      notify(t('Stockage bloqué. Cette journée reste en mémoire tant que la page reste ouverte.','Storage blocked. This day lasts until you close the page.','Almacenamiento bloqueado. El día durará hasta cerrar la página.'))
    }
  }
  const $=s=>mount.querySelector(s)
  const rent=()=>housingFor(plan.ward,plan.size)
  const panel=()=>$('#kd-panel')
  const timer=()=>plan.transport?tally(plan).arrival:plan.tea?tally(plan).depart:plan.phase==='home'?wake:leave(plan)+5
  const current=()=>`<small>${simulation}</small><strong>${clock(timer())}</strong>`
  const ask=()=>profile?.goal==='remote'?t(
    'À Kyoto, où passes-tu tes appels vidéo au calme le matin si la connexion de ton logement te lâche ?',
    'In Kyoto, where can you make a quiet video call in the morning if your home internet goes down?',
    'En Kioto, ¿dónde puedes hacer una videollamada con tranquilidad por la mañana si falla internet en casa?'):
    plan.transport==='bus'?
    t('À Kyoto, quelle marge prends-tu pour arriver à 9 h en bus, et quel est ton plan B quand il est plein ?',
      'How much extra time do you allow for a 9 am arrival by bus in Kyoto, and what do you do if it is full?',
      'En Kioto, ¿cuánto margen dejas para llegar en autobús a las nueve y qué haces si va lleno?'):
    t('Pour un trajet à pied le matin à Kyoto, quelles rues choisirais-tu quand il pleut et comment rentrerais-tu le soir ?',
      'For a morning walk in Kyoto, which streets would you take in the rain and how would you get home at night?',
      'Para ir a pie por Kioto por la mañana, ¿qué calles elegirías si llueve y cómo volverías por la noche?')
  const focus=el=>el?.focus({preventScroll:true})
  function base(html){
    disposeWalk?.();disposeWalk=null
    driver=null
    mount.className='kd-screen'
    mount.innerHTML=html+'<dialog id="kd-panel" aria-labelledby="kd-panel-title"></dialog>'
    panel().oncancel=e=>{e.preventDefault();dismiss()}
    focus($('.kd-main h1'))
  }
  function show(title,html,refresh=false){
    const sheet=panel()
    sheet.innerHTML=`<div class="kd-head"><h2 id="kd-panel-title" tabindex="-1">${title}</h2><button data-kd="close" aria-label="${close}">${icon('x',20)}</button></div>${html}`
    if(!sheet.open)sheet.showModal()
    if(!refresh)focus($('#kd-panel-title'))
  }
  function dismiss(){
    const part=plan.phase
    if(part==='tea'||part==='transport'){plan.phase='walk';save()}
    panel().close()
    if(driver)drawTask()
  }
  function apartment(){
    plan.phase='home';save()
    base(`<div class="kd-room">
      ${art('home')}${bar('exit',fiction)}
      <div class="kd-anchor">${act('rent',chip('house',housing)+'<b>'+yen(rent().value)+' '+month+'</b><small>'+rent().area+' · '+rent().size+' · 2023 · e-Stat</small>')}</div>
      <section class="kd-main">
        <p class="kd-over">${clock(wake)} &nbsp; / &nbsp; ${t('Chez toi à Kyoto','Home in Kyoto','En casa en Kioto')}</p>
        <h1 tabindex="-1">${t('Encore dix minutes ?','Ten more minutes?','¿Diez minutos más?')}</h1>
        <p>${t('À 9 h,','At 9 am,','A las 9,')} ${event}. ${t('Entre ici et le rendez-vous, il y a un salon de thé.','There’s a tea room on the way.','De camino hay una casa de té.')}</p>
        <div class="kd-choices">${cta('leave',t('Sortir maintenant','Leave now','Salir ahora'))}
        ${act('linger',t('Rester 10 min','Stay 10 min','Quedarme 10 min'),'kd-plain')}</div>
        <div class="kd-settings">${act('money',chip('wallet',pocket+' · '+yen(plan.cap))+icon('pencil',15))}
        <span>${plan.personal?t('Ton choix','Your choice','Tu elección'):t('Exemple modifiable','Editable example','Ejemplo editable')} · ${simulation}</span></div>
        <small class="kd-save">${t('Reprise sur cet appareil','Resumes on this device','Se guarda en este dispositivo')} · ${act('clear',t('Effacer','Clear','Borrar'))}</small>
      </section>
    </div>`)
  }
  function housingPanel(){
    const options=(xs,k)=>xs.map(([value,txt])=>`<option value="${value}" ${plan[k]===value?'selected':''}>${txt}</option>`).join('')
    show(housing,`<div class="kd-select">
      <label>${t('Secteur','Area','Zona')}<select id="kd-ward">${options(wards.map(w=>[w,housingFor(w).area]),'ward')}</select></label>
      <label>${t('Surface','Floor area','Superficie')}<select id="kd-size">${options([0,1,2].map(n=>[n,housingFor(plan.ward,n).size]),'size')}</select></label>
      </div><div id="kd-rent" aria-live="polite"></div>
      <p class="kd-small">${t('Le logement illustré est fictif. Le loyer reste hors du budget du matin.','This illustrated home is fictional. Rent is separate from the morning budget.','El piso ilustrado es ficticio. El alquiler no se carga al presupuesto de la mañana.')}</p>
      ${cta('close',t('Retenir ce repère','Keep this reference','Guardar la referencia'))}`)
    function draw(){
      const h=rent()
      $('#kd-rent').innerHTML=`<p>${h.name}</p><strong class="kd-price">${yen(h.value)}</strong>
        <div class="kd-rents">${wards.map(w=>{
          const x=housingFor(w,plan.size)
          return `<button data-kd="ward-${w}" aria-pressed="${w===plan.ward}"><span>${x.area}</span><b style="--width:${100*x.value/Math.max(...wards.map(k=>housingFor(k,plan.size).value))}%"></b>${yen(x.value)}</button>`
        }).join('')}</div>
        ${proof(h)}<p class="kd-small">${h.method}</p>`
      const pin=$('.kd-anchor button')
      if(pin){pin.querySelector('b').textContent=yen(h.value)+' '+month;pin.querySelector('small').textContent=h.area+' · '+h.size+' · 2023 · e-Stat'}
    }
    draw()
    $('#kd-size').onchange=e=>{plan.size=+e.target.value;save();draw()}
    $('#kd-ward').onchange=e=>{plan.ward=e.target.value;save();draw()}
  }
  function budget(){
    show(setting,`<form id="kd-cash"><label>${pocket} · JPY<input name="yen" type="number" inputmode="numeric" min="0" max="99999999" step="1" required value="${plan.cap}"></label>
      <p>${t('Une personne, une boisson et un aller. Le plafond de départ est un exemple ou le montant du jour que tu as donné en yens. Aucun revenu mensuel n’est converti.',
        'One person, a drink and a one-way journey. The initial limit is an example or the daily amount you gave in yen. No monthly income is converted.',
        'Una persona, una bebida y un viaje de ida. El límite es un ejemplo o el importe diario indicado en yenes. No se convierte ningún ingreso mensual.')}</p>
      <button class="kd-primary">${t('Appliquer','Apply','Aplicar')} ${arrow}</button></form>`)
    $('#kd-cash').onsubmit=e=>{
      e.preventDefault();plan.cap=+e.target.elements.yen.value;plan.personal=true;save()
      dismiss()
      if(plan.phase==='home')apartment()
      else if(plan.phase==='result')report()
      else drawTask()
    }
  }
  function drawTask(){
    const at=plan.at
    const here=at===scene.goal
    const task=here?(plan.tea?cross:cup):plan.tea?towards:at==='door'?t('Au comptoir','To the counter','Al mostrador'):at==='curtain'?t('Entrer au salon','Enter tea room','Entrar al salón'):guide
    const button=$('#kd-next')
    button.innerHTML=chip(here?(plan.tea?'ticket-check':'coffee'):'route',task)+arrow
    button.disabled=false
    $('#kd-watch').innerHTML=current()+`<span>${diff(tally(plan).remaining)}</span>`
    $('.k-walk').dataset.now=here?'goal':'street'
  }
  async function walkScene(){
    const {street}=await import('./kyoto-walk.js')
    if(gone)return
    const busTag=t('Bus','Bus','Autobús')+' · '+yen(receipts.bus.value)
    scene={
      crossHint:[88,-7,busTag],
      at:plan.at,look:plan.look,goal:plan.tea?'cross':'tea',
      caption(id,locked){return locked&&id===this.goal?(plan.tea?busTag:cup):null},
      remember(id,look){if(!gone&&driver&&plan.at===id){plan.look=Math.round(look);save()}},
      inspect(id){
        if(id!==this.goal)return false
        if(id==='tea')teaPanel()
        else ticketPanel()
        return true
      },
      arrive(id,api){
        if(gone)return
        const first=!driver
        driver=api
        if(id!==plan.at)plan.look=null
        plan.at=id
        save();drawTask()
        if(first){
          if(plan.phase==='tea')teaPanel()
          if(plan.phase==='transport')ticketPanel()
        }else if(id===scene.goal){
          // Turn towards the pour after crossing the threshold. No head
          // movement is forced when resuming or free-looking elsewhere.
          requestAnimationFrame(()=>{if(!gone&&driver===api)api.face()})
        }
      }
    }
    mount.className='kd-screen kd-walking'
    disposeWalk=street({mount,go,notify,share,day:scene})
    mount.insertAdjacentHTML('beforeend','<dialog id="kd-panel" aria-labelledby="kd-panel-title"></dialog>')
    panel().oncancel=e=>{e.preventDefault();dismiss()}
    $('.k-titles').insertAdjacentHTML('afterbegin','<button id="kd-watch" data-kd="money"></button>')
    $('.k-actions').insertAdjacentHTML('beforebegin','<button data-kd="next" id="kd-next" disabled>Kyoto</button>')
    // Keep the walk's original controls in the scene. The price discovery
    // opens the ledger. The editorial text stays available through the book.
    $('#kd-watch').title=setting
    $('#kd-watch').setAttribute('aria-live','polite')
    $('.k-walk').classList.add('kd-route')
    if(driver)drawTask()
  }
  function launch(){
    walkScene().catch(e=>{
      if(gone)return
      console.error(e)
      base(`<div class="kd-room">${art('lane')}${bar('exit',fiction)}<div class="kd-main">
        <h1 tabindex="-1">${t('Rue indisponible','Street unavailable','Calle no disponible')}</h1>
        ${cta('retry',t('Réessayer','Retry','Reintentar'))}</div></div>`)
    })
  }
  function teaPanel(){
    plan.phase='tea';save()
    show(cup,`<div class="kd-options" role="group" aria-label="${cup}">
      ${teaKeys.map(k=>`<button data-kd="tea-${k}" aria-pressed="${plan.draft===k}">${receipts[k].name}<b>${yen(receipts[k].value)}</b></button>`).join('')}
      </div>
      <div id="kd-flavour" aria-live="polite"></div>
      ${proof(receipts.matcha)}
      <p class="kd-small">${t('Prix réel à emporter, décor fictif. Le temps de pause est simulé.','Real takeaway price in a fictional scene. Break time is simulated.','Precio real para llevar en una escena ficticia. Pausa simulada.')}</p>
      ${cta('order',t('Emporter ce thé','Get this tea','Llevar este té'))}
      ${act('skip',t('Continuer sans thé','Go without tea','Seguir sin té'),'kd-txt')}
      ${act('story',chip('book-open',story),'kd-txt')}`)
    updateTea()
  }
  function updateTea(){
    const key=plan.draft
    const x=receipts[key]
    const cost=tally(plan,key,null)
    panel().querySelectorAll('[data-kd^="tea-"]').forEach(b=>b.ariaPressed=String(b.dataset.kd==='tea-'+key))
    $('#kd-flavour').innerHTML=`<p>${x.tip} ${source(x,true)}</p>
      <div class="kd-effect">${minutes(cost.stop)} · ${diff(cost.remaining)}</div>`
  }
  function takeTea(choice){
    plan.tea=choice;plan.transport=null;plan.phase='walk'
    scene.goal='cross'
    dismiss();save()
    driver.guide('cross')
    focus($('#kd-next'))
  }
  function ticketPanel(){
    plan.phase='transport';save()
    const {bus}=receipts
    show(cross,`<p>${t('Il est','It’s','Son las')} ${clock(tally(plan).depart)}. ${t('À 9 h,','At 9 am,','A las 9,')} ${event}.</p>
      <div class="kd-routes">
      ${['bus','foot'].map(id=>{
        const x=tally(plan,plan.tea,id)
        return act('route-'+id,`<span><b>${id==='bus'?bus.name:walk} · ${yen(x.fare)}</b>
          <small>${minutes(x.ride)} · ${diff(x.remaining)}</small></span><span>${clock(x.arrival)}<small>${timing(x.margin)}</small></span>${arrow}`)
      }).join('')}
      </div><p class="kd-small">${simulation} · ${oneWay}. ${t('Le carrefour et les durées font partie du scénario.','The crossing and travel times are fictional.','El cruce y los tiempos son ficticios.')}</p>
      ${proof(bus)}
      <details><summary>${t('Un vrai trajet à Kyoto','A real trip in Kyoto','Un trayecto real en Kioto')}</summary><p>${bus.tip} ${source(bus,true)} · ${observed(bus)}</p></details>
      ${act('story',chip('book-open',story),'kd-txt')}`)
  }
  function report(){
    plan.phase='result';save()
    const x=tally(plan)
    const other=plan.transport==='bus'?'foot':'bus'
    const alt=tally(plan,plan.tea,other)
    const h=rent()
    const choice=plan.tea==='skip'?blank:receipts[plan.tea].name
    const bus=plan.transport==='bus'
    const recap=x.margin<0?t('Trop juste.','Running late.','Llegas tarde.'):x.remaining<0?t('Le prix du temps.','The price of time.','El precio del tiempo.'):
      x.margin===0?t('Pile à l’heure.','Right on time.','En punto.'):t('Un peu de marge.','Time to spare.','Tiempo de sobra.')
    const line=(time,label,price)=>`<div><time>${clock(time)}</time><span>${label}</span><b>${price}</b></div>`
    base(`<div class="kd-report">
      ${art('river')}${bar('exit',fiction)}
      <section class="kd-main">
        <p class="kd-over">${t('Kyoto · Ton bilan','Kyoto · Your morning','Kioto · Tu balance')}</p>
        <h1 tabindex="-1">${recap}</h1>
        <p>${t('Tu arrives à','You arrive at','Llegas a las')} ${clock(x.arrival)} · ${timing(x.margin)}. ${diff(x.remaining)}.</p>
        <div class="kd-slip">
          ${line(leave(plan),t('Départ','Out the door','Salida'),plan.late?'+10 min':'')}
          ${line(leave(plan)+x.firstLeg,choice+(x.stop?' · '+minutes(x.stop):''),yen(x.drink))}
          ${line(x.depart,(bus?receipts.bus.name:walk)+' · '+minutes(x.ride),yen(x.fare))}
          <div>${act('money',chip('wallet',pocket)+icon('pencil',14))}<strong>${yen(x.spent)} / ${yen(plan.cap)}</strong></div>
        </div>
        <p class="kd-small">${simulation} · ${t('Trajet initial de 5 min, pause et temps de trajet fictifs. Hors logement et repas.','The initial five minutes, the break and travel times are fictional. Rent and meals excluded.','Cinco minutos iniciales, pausa y trayecto ficticios. Sin alquiler ni comidas.')}</p>
        ${act('swap',`<span>${icon('arrow-left-right',17)} ${t('Et si tu changeais ?','What if you switched?','¿Y si cambias?')}</span><b>${bus?walk:receipts.bus.name} · ${clock(alt.arrival)} · ${yen(alt.spent)}</b>`,'kd-swap')}
        <details><summary>${t('D’où viennent ces prix ?','Where did the prices come from?','¿De dónde salen los precios?')}</summary>
          ${plan.tea!=='skip'?proof(receipts[plan.tea]):''}${proof(receipts.bus)}
          <p>${h.name} · ${yen(h.value)}</p>${proof(h)}
        </details>
        <div class="kd-letter">
          <h2>${t('Et en vrai ?','What about real life?','¿Y en la vida real?')}</h2>
          <blockquote>${ask()}</blockquote>
          <div class="kd-choices">${cta('question',t('Préparer ma question','Draft my question','Preparar mi pregunta'))}
          ${act('mirror',t('Mon trajet miroir','My reverse route','Mi ruta espejo'),'kd-plain')}</div>
          <small>${t('Rien ne sera envoyé. Ta journée reste sur cet appareil.','Nothing will be sent. Your day stays on this device.','No se enviará nada. Tu día se queda en este dispositivo.')}</small>
        </div>
        <footer>${act('revise',chip('undo-2',t('Changer mes choix','Change my choices','Cambiar mis decisiones')))}
         ${act('scout',t('Mon repérage','My scouting trip','Mi visita'))}
         ${act('clear',t('Effacer','Clear','Borrar'))}</footer>
      </section>
    </div>`)
  }
  function clear(){
    show(t('Effacer cette journée ?','Clear this day?','¿Borrar este día?'),`<p>${t('Tes choix à Kyoto, le contexte de recherche lié et le brouillon de cette journée seront effacés de ce navigateur. Les autres projets restent intacts.',
    'Your Kyoto choices, linked search context and draft for this day will be cleared from this browser. Other projects stay intact.',
    'Se borrarán las decisiones de Kioto, el contexto de búsqueda asociado y el borrador del día de este navegador. Los otros proyectos se conservan.')}</p>
      ${cta('erase',t('Effacer la journée','Clear my day','Borrar el día'))}${act('close',t('Annuler','Cancel','Cancelar'),'kd-txt')}`)
  }
  function click(e){
    const button=e.target.closest('button[data-kd]')
    if(!button||button.disabled)return
    const id=button.dataset.kd
    if(id.startsWith('tea-')){plan.draft=id.slice(4);save();updateTea();return}
    if(id.startsWith('ward-')){
      const select=$('#kd-ward')
      select.value=id.slice(5);select.onchange({target:select});focus($('[data-kd="'+id+'"]'));return
    }
    switch(id){
      case 'leave':case 'linger':
        plan.late=id==='linger';plan.phase='walk';plan.at='lantern';plan.look=null
        plan.tea=plan.transport=null
        save();launch();break
      case 'next':
        if(!scene.inspect(plan.at))driver.step()
        break
      case 'order':case 'skip':takeTea(id==='order'?plan.draft:'skip');break
      case 'route-bus':case 'route-foot':plan.transport=id.slice(6);report();break
      case 'swap':plan.transport=plan.transport==='bus'?'foot':'bus';report();focus($('[data-kd=swap]'));break
      case 'question':case 'mirror':{
        const topic=profile?.goal==='remote'?'work':'transport'
        handoffKyoto({question:ask(),topic,origin:profile?.origin})
        go(id==='question'?'community':'connect','kyoto',false,{via:'kyoto-day',topic})
        break
      }
      case 'story':dismiss();driver.story();break
      case 'revise':apartment();break
      case 'scout':go('reperage','kyoto',false,{mode:'move'});break
      case 'rent':housingPanel();break
      case 'clear':clear();break
      case 'erase':forgetDay();clearKyotoMatch();clearKyotoLetter();go('place','kyoto',true);break
      case 'money':budget();break
      case 'retry':launch();break
      case 'exit':go('place','kyoto');break
      case 'close':dismiss();break
    }
  }
  mount.addEventListener('click',click,true)
  if(plan.phase==='home')apartment()
  else if(plan.phase==='result')report()
  else launch()
  return ()=>{gone=true;disposeWalk?.();mount.removeEventListener('click',click,true)}
}
