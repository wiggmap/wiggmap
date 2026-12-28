// A personal scouting trip. Only the visitor's actions count as observations.
// Drafts never enter links, the account, Connect or the budget simulator.
import {$,$$,t,esc,icon,lang,names as n,store,db,cities,parent,fetchJSON} from './catalog.js'
import {release,climate,numeric,citation,context,language,latest,signal} from './facts.js'
import {tracks,realityURL} from './reality-cities.js'

const key='field-trips-v1'
const intents={move:t('M’installer','Move here','Vivir aquí'),holiday:t('Partir en vacances','Take a holiday','Ir de vacaciones')}
const topics={
  walk:[t('Le quartier','Neighbourhood','El barrio'),'map-pinned'],
  cost:[t('Le budget','Budget','El presupuesto'),'wallet'],
  social:[t('Les rencontres','People','La gente'),'messages-square']
}
const marks={
  yes:[t('Atout','A plus','A favor'),'heart'],
  unknown:[t('À vérifier','Unsure','Por comprobar'),'circle-help'],
  no:[t('Frein','An obstacle','En contra'),'shield-alert']
}
const orders={walk:['walk','cost','social'],cost:['cost','walk','social'],social:['social','walk','cost']}
const title=t('Mon séjour de repérage','My scouting trip','Mi viaje de exploración')
const reset=t('Effacer ce séjour','Delete this trip','Borrar este viaje')
const done=t('Mon bilan','My takeaways','Mi balance')
const guide=t('Guide de la ville','City guide','Guía de la ciudad')
const unavailable=t('Enregistrement impossible. Les modifications seront perdues en quittant cette page.','Unable to save. Changes will be lost on leaving this page.','No se puede guardar. Los cambios se perderán al salir de esta página.')
const options=(value,dict)=>typeof value==='string'&&Object.hasOwn(dict,value)
const brief=s=>typeof s==='string'?s.slice(0,320):''
const list=()=>{
  const records=store.read(key,[])
  return Array.isArray(records)?records.filter(v=>typeof v?.id==='string'&&db[v.id]?.parent&&options(v.mode,intents)&&options(v.priority,topics)):[]
}
export const visits=()=>[...new Set(list().map(v=>v.id))]
export function readVisit(id,mode){
  const v=list().find(x=>x.id===id&&(!mode||x.mode===mode))
  if(!v)return null
  const notes={},choices={}
  const order=orders[v.priority]
  for(const name of order){
    notes[name]=brief(v.notes?.[name])
    if(options(v.choices?.[name],marks))choices[name]=v.choices[name]
  }
  const done=Object.keys(choices).length,total=order.length
  const open=done===total?total:order.findIndex(k=>!choices[k])
  const step=Number.isInteger(v.step)&&v.step>=0&&v.step<=open?v.step:open
  const tickets=Number.isInteger(v.tickets)&&v.tickets>0&&v.tickets<=14?v.tickets:undefined
  return {id,done,total,mode:v.mode,priority:v.priority,step,notes,choices,tickets}
}

const illustrations={
  kyoto:'kyoto-lane',bangkok:'bangkok-market','rio-de-janeiro':'rio-beach',
  lisbon:'lisbon-horizon','new-york':'new-york-horizon'
}
const credit=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`
function front(p){
  const artwork=illustrations[p.id]
  if(artwork)return `<img class="rp-art" src="./media/cinema/${artwork}.webp" alt=""><small class="rp-source">${t('Illustration IA','AI illustration','Ilustración de IA')}</small>`
  const track=tracks[p.id]
  if(track)return `<img class="rp-art" src="./media/reality/${p.id}/cover.webp" alt="">
    <small class="rp-source">${credit(track.source,'© '+track.credit+' · '+track.date)} · ${t('recadrage','crop','recorte')} · ${credit('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')}</small>`
  // The atlas uses an equirectangular map. Keep the coordinate centred even at the date line.
  const x=600-(180+p.lon)*8
  const y=Math.max(-440,Math.min(0,450-(90-p.lat)*8))
  const markerY=y+(90-p.lat)*8
  return `<svg class="rp-art rp-cartography" viewBox="0 0 1200 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    ${[-2880,0,2880].map(shift=>`<image href="./media/daymap-small.webp" x="${x+shift}" y="${y}" width="2880" height="1440" preserveAspectRatio="none"/>`).join('')}
    <g transform="translate(600 ${markerY})" fill="none" stroke="#fafff6" stroke-width="2">
      <path d="M-600 0h1200M0 -450v1000" opacity=".35"/><circle r="116" stroke-dasharray="3 12"/><circle r="40"/><circle r="15" fill="#91ffcb"/>
    </g></svg><small class="rp-source">${credit('https://www.solarsystemscope.com/textures/','Solar System Scope')} · ${t('recadrage','crop','recorte')} · ${credit('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')}</small>`
}

// A station normal, never a forecast. Present confidence and scope next to the value.
function monthPanel(p){
  const c=release&&climate(p)
  if(!c)return ''
  const months=new Intl.DateTimeFormat(lang,{month:'long',timeZone:'UTC'})
  const date=new Intl.DateTimeFormat('en',{month:'numeric',timeZone:p.zone}).format(new Date())
  return `<details class="rp-proof"><summary>${icon('cloud-sun',17)}${t('Quel mois choisir ?','Which month to visit?','¿En qué mes ir?')}</summary>
    <div><select aria-label="${t('Mois','Month','Mes')}" id="rp-month">${c.months.map((v,i)=>`<option value="${i}" ${i+1===+date?'selected':''}>${months.format(Date.UTC(2020,i))}</option>`).join('')}</select>
    <output for="rp-month"></output></div><p>${t('Température moyenne mensuelle','Monthly mean temperature','Temperatura media mensual')} · ${esc(c.name)} · ${numeric(c.distance)} km · 1991–2020</p>
    ${citation('climate')}</details>`
}

const questions={
  move:{
    walk:[t('Un mardi ordinaire','An ordinary Tuesday','Un martes cualquiera'),
      t('Pars de la rue où tu aimerais habiter. Peux-tu acheter du pain ou rentrer avec des courses sous la pluie sans reprendre la voiture ?',
        'Start on a street you might live on. Could you pick up bread or carry groceries back in the rain without a car?',
        'Sal de la calle donde te gustaría vivir. ¿Podrías ir por pan o volver con la compra bajo la lluvia sin usar el coche?')],
    cost:[t('Le prix de la distance','The price of distance','El coste de la distancia'),
      t('Un loyer plus bas, mais un trajet plus long. Compare le coût des allers-retours et le temps perdu avec ce que tu économiserais sur le logement.',
        'Lower rent, longer commute. Weigh the cost and time of the return trip against what you would save on housing.',
        'Menos alquiler y más trayecto. Compara el coste de los viajes de ida y vuelta y el tiempo que perderías con el ahorro en vivienda.')],
    social:[t('Après le premier mois','After the first month','Después del primer mes'),
      t('Imagine que tu viens de finir ta journée. Où irais-tu chaque semaine pour retrouver les mêmes personnes ? Demande comment on rejoint le groupe et dans quelle langue.',
        'Imagine the end of your workday. Where could you go each week to see the same faces? Ask how to join in and what language people use.',
        'Acaba de terminar tu jornada. ¿Adónde irías cada semana para ver a la misma gente? Pregunta cómo unirte al grupo y qué idioma hablan.')]
  },
  holiday:{
    walk:[t('Une heure sans programme','An hour without plans','Una hora sin planes'),
      t('Choisis une rue à l’écart de ta visite préférée. Est-ce que tu aurais envie d’y prendre ton temps même si le lieu que tu voulais voir était fermé ?',
        'Pick a side street near the place you most want to see. Would you still linger there if that attraction were closed?',
        'Elige una calle cerca del lugar que más te apetece visitar. ¿Te quedarías un rato aunque ese lugar estuviera cerrado?')],
    cost:[t('La dernière soirée','One last evening','La última noche'),
      t('Imagine la dernière soirée de ton séjour. Après les visites et le dîner, quelle marge te reste-t-il pour rentrer si tu rates le dernier transport ?',
        'Picture the last night of your trip. After sightseeing and dinner, what could you afford to spend on the way back if you missed the last ride?',
        'Imagina la última noche de tu viaje. Después de las visitas y la cena, ¿qué margen te queda para volver si pierdes el último transporte?')],
    social:[t('En dehors du guide','Off the itinerary','Fuera de la guía'),
      t('Quelle petite habitude du quartier aimerais-tu découvrir ? Demande où un habitant emmènerait un ami de passage et ce qu’il faudrait éviter pour respecter les voisins.',
        'Which neighbourhood ritual would you like to discover? Ask where a local would take a visiting friend and how to be considerate of the neighbours.',
        '¿Qué pequeña costumbre del barrio te gustaría descubrir? Pregunta adónde llevarían a un amigo de visita y qué evitar para respetar a los vecinos.')]
  }
}

function regional(p,name){
  if(!release)return ''
  if(name==='walk')return monthPanel(p)
  const k=name==='social'?'languages':'travel'
  const value=k==='languages'?context(p)?.languages?.map(language).join(', '):latest(p,k)
  if(value==null||value==='')return ''
  const header=k==='languages'?signal.languages:t('Indice des prix des transports','Transport price index','Índice de precios del transporte')+' · '+release.sources[k].basis
  return `<details class="rp-proof"><summary>${esc(parent(p).name)} · ${header}</summary>
    <p>${k==='languages'?esc(value):numeric(value)+' · '+t('UE','EU','UE')+'‑27 = 100'}</p>${citation(k)}</details>`
}

function ticket(fare){
  const wanted=t('Tickets au plein tarif','Full-fare tickets','Billetes a tarifa completa')
  return `<label class="rp-fare"><span>${esc(fare.label[lang])} · ${wanted}</span>
    <input id="rp-tickets" type="range" min="1" max="14" value="2"><output for="rp-tickets"></output></label>`
}

const local=t('Dans ce navigateur uniquement. Évite les informations sensibles.','Only on this browser. Avoid sensitive details.','Solo en este navegador. Evita información confidencial.')
const stopText=t('Halte','Stop','Parada')
const pathButton=(action,text,glyph='arrow-right',primary=false)=>`<button type="button" class="${primary?'rp-primary':'rp-link'}" data-rp="${action}">${esc(text)}${icon(glyph,17)}</button>`
const openAir=(area,url)=>`<a class="rp-link" href="${esc(url)}">${icon('navigation',16)} 360° · ${esc(area)} ${icon('arrow-up-right',16)}</a>`
const rec=t('Ma note personnelle','My personal note','Mi nota personal')
const intent=(text)=>`<span class="rp-kicker">${text}</span>`
const routes=t('Trois haltes à essayer','Three stops to try','Tres paradas para probar')
function linkFor(name){
  if(name==='walk')return pathButton('reader',n.read,'book-open')
  if(name==='social')return pathButton('connect',t('Chercher un trajet miroir','Look for a mirror route','Buscar una ruta espejo'),'arrow-left-right')
  return pathButton('compare',t('Comparer avec WiggLife','Compare with WiggLife','Comparar con WiggLife'),'scale')
}
export function reperage({stage,p,go,notify,search}){
  if(!p?.parent)throw Error('A scouting trip requires a city')
  const id=p.id,track=tracks[id]
  const swap=t('Changer de ville','Change city','Cambiar de ciudad')
  const mode=new URL(location.href).searchParams.get('mode')
  const fresh=choice=>({id,mode:choice==='holiday'?'holiday':'move',priority:'walk',step:0,choices:{},notes:{}})
  let draft=readVisit(id,options(mode,intents)?mode:null),editing=!draft,book=[],confirm=false,storageOK=true
  draft??=fresh(mode)
  const opposite=()=>draft.mode==='holiday'?'move':'holiday'
  const otherTrip=()=>readVisit(id,opposite())
  function rememberMode(){
    const url=new URL(location.href)
    if(url.searchParams.get('view')==='reperage'&&url.searchParams.get('id')===id){
      url.searchParams.set('mode',draft.mode)
      history.replaceState(history.state,'',url)
    }
  }
  const root=document.createElement('article')
  root.className='rp'
  root.innerHTML=`
    <div class="rp-cover">
      ${front(p)}
      <div class="rp-cover-text">
        <button data-rp="city" aria-label="${esc(parent(p).name)} · ${swap}" title="${swap}">${icon('map-pin',15)}${esc(parent(p).name)} ${icon('chevrons-up-down',16)}</button>
        <h1>${esc(p.name)}</h1>
        ${pathButton('place',guide,'arrow-up-right')}
      </div>
    </div>
    <section class="rp-page" aria-label="${title}"></section>`
  stage.replaceChildren(root)
  const page=$('.rp-page',root)
  const ids=()=>orders[draft.priority]
  const progress=()=>ids().filter(k=>draft.choices[k]).length
  function save(remove=false,refresh=false){
    const others=list().filter(v=>v.id!==id||v.mode!==draft.mode)
    storageOK=store.write(key,remove?others:[draft,...others])
    const state=$('.rp-storage',page)
    const status=storageOK?local:unavailable
    if(state&&state.textContent!==status)state.textContent=status
    if(refresh&&storageOK)window.dispatchEvent(new Event('wigg-visits'))
    if(!storageOK&&refresh)notify(unavailable)
    return storageOK
  }
  function setup(){
    return `
    ${intent(title)}
    <h2 tabindex="-1"></h2>
    <p>${t('Prépare trois haltes, puis note ce qui te plaît et ce qui te ferait hésiter.','Plan three stops. Jot down what draws you in and what gives you pause.','Prepara tres paradas y apunta qué te atrae y qué te hace dudar.')}</p>
    <div class="rp-modes" role="group" aria-label="${title}">${Object.entries(intents).map(([v,label])=>`<button data-mode-choice="${v}" aria-pressed="${v===draft.mode}">${icon(v==='holiday'?'plane':'house',18)}${label}</button>`).join('')}</div>
    <fieldset class="rp-order"><legend>${t('Par quoi veux-tu commencer ?','Where would you start?','¿Por dónde quieres empezar?')}</legend>
      ${Object.entries(topics).map(([k,[text,glyph]])=>`<button data-priority="${k}" aria-pressed="${k===draft.priority}">${icon(glyph,19)}${text}</button>`).join('')}
    </fieldset>
    <div class="rp-plan" aria-live="polite"></div>
    ${pathButton('begin',t('Commencer mon repérage','Start exploring','Empezar mi recorrido'),'arrow-right',true)}
    ${monthPanel(p)}`
  }
  function plan(){
    $('h2',page).innerHTML=draft.mode==='move'?
      t('Et si tu essayais <em>la vie ici ?</em>','Try life <em>here.</em>','¿Y si pruebas <em>vivir aquí?</em>'):
      t('Une escapade <em>à ton rythme.</em>','A break <em>at your pace.</em>','Una escapada <em>a tu ritmo.</em>')
    const prior=readVisit(id,draft.mode)
    const begin=$('[data-rp=begin]',page)
    begin.innerHTML=(prior?t('Reprendre ce repérage','Resume this trip','Retomar esta visita'):t('Commencer mon repérage','Start exploring','Empezar mi recorrido'))+icon('arrow-right',18)
    $('.rp-order',page).hidden=Boolean(prior)
    if(prior)draft.priority=prior.priority
    for(const b of $$('[data-mode-choice]',page))b.ariaPressed=String(b.dataset.modeChoice===draft.mode)
    for(const b of $$('[data-priority]',page))b.ariaPressed=String(b.dataset.priority===draft.priority)
    $('.rp-plan',page).innerHTML=`<span>${routes}</span>`+ids().map((k,i)=>`<div><b>0${i+1}</b>${questions[draft.mode][k][0]}</div>`).join('')
  }
  function evidence(){
    const node=$('.rp-context',page)
    if(!node)return
    const name=ids()[draft.step]
    const note=book.find(x=>x.kind===({walk:'culture',cost:'transit',social:'daily'})[name])
    if(!track&&!note){
      node.innerHTML=regional(p,name)
      return
    }
    const url=realityURL(id,lang)+(note?'&at='+note.stop:'')
    node.innerHTML=`${note?`<details class="rp-proof">
        <summary>${icon('book-open',17)}${esc(note.title[lang])}</summary>
        <p>${esc(note.text[lang])}</p>
        <small>${credit(note.url,note.source)} · ${t('Vérifié le','Checked','Consulta')} ${esc(note.checked)}</small>
        ${note.fare?ticket(note.fare):''}
      </details>`:''}
      ${track?openAir(track.area,url):pathButton("cinema",t("Entrer dans l’illustration","Step into the illustration","Entrar en la ilustración"),"navigation")}`
    if(note?.fare){
      const f=note.fare,slider=$('#rp-tickets',node)
      const format=new Intl.NumberFormat(lang,{style:'currency',currency:f.currency})
      if(draft.tickets)slider.value=draft.tickets
      const update=()=>{
        const amount=+slider.value*f.unit
        const charge=Math.min(f.cap??Infinity,amount)
        $('output',node).textContent=slider.value+' × '+format.format(f.unit)+(amount>charge?' → ':' = ')+format.format(charge)
      }
      slider.oninput=()=>{
        draft.tickets=+slider.value
        update()
        save()
      }
      update()
    }
  }
  function stop(){
    const name=ids()[draft.step],[head,body]=questions[draft.mode][name]
    const current=draft.choices[name]
    return `
      ${intent(intents[draft.mode]+' · '+stopText+' '+(draft.step+1)+' / 3')}
      <h2 tabindex="-1">${head}</h2>
      <p>${body}</p>
      <div class="rp-stop-links">${linkFor(name)}${name==='social'?pathButton('community',t('Préparer ma question','Prepare my question','Preparar mi pregunta'),'send'):''}</div>
      <div class="rp-context"></div>
      <fieldset class="rp-marks"><legend>${t('Pour moi, c’est…','For me, this is…','Para mí es…')}</legend>
        ${Object.entries(marks).map(([k,[text,glyph]])=>`<button type="button" data-mark-choice="${k}" aria-pressed="${current===k}">${icon(glyph,17)}${text}</button>`).join('')}
      </fieldset>
      <label class="rp-notes">${rec}
        <textarea maxlength="320" id="rp-note" rows="2" placeholder="${esc(t('Un détail à retenir, une question…','Something to remember, a question…','Un detalle que recordar, una pregunta…'))}">${esc(draft.notes[name]||'')}</textarea>
      </label>
      <div class="rp-next">${draft.step?pathButton('back',n.back,'arrow-left'):''}
        <button class="rp-primary" data-rp="advance" ${current?'':'disabled'}>${draft.step===ids().length-1||progress()===ids().length?done:t('Halte suivante','Next stop','Siguiente parada')} ${icon('arrow-right',17)}</button>
      </div>`
  }
  function secondLook(){
    const other=otherTrip()
    const label=draft.mode==='holiday'?t('Et pour y vivre ?','What about moving here?','¿Y para vivir aquí?'):t('Et pour quelques jours ?','What about a few days away?','¿Y para unos días?')
    const copy=t('Garde ce bilan et regarde la même ville avec d’autres priorités.','Keep these notes and try the same city with different priorities.','Conserva este balance y prueba la misma ciudad con otras prioridades.')
    return `<section class="rp-again">
      ${pathButton('other',label,'arrow-left-right')}
      ${other?`<small>${intents[other.mode]} · ${other.done}/${other.total}</small>`:`<p>${copy}</p>`}
    </section>`
  }
  function result(){
    const remaining=ids().filter(k=>draft.choices[k]!=='yes')
    const key=remaining.find(k=>draft.choices[k]==='no')||remaining[0]
    const caution={
      walk:t('Reviens à une autre heure. Choisirais-tu toujours cette rue au retour le soir ?','Come back at a different hour. Would you still pick this street on the way home at night?','Vuelve a otra hora. ¿Elegirías la misma calle al regresar por la noche?'),
      cost:t('Refais le calcul avec le trajet le plus coûteux et une marge pour les imprévus.','Try your budget again with the most expensive route and a cushion for surprises.','Recalcula con el viaje más caro y un margen para imprevistos.'),
      social:t('Demande une piste à quelqu’un qui connaît le quartier. Vérifie la langue et le coût de l’activité.','Ask someone who knows the area for a lead. Check the language and cost of the activity.','Pide una recomendación a alguien que conozca el barrio. Comprueba el idioma y el coste de la actividad.')
    }
    const summary=key?caution[key]:draft.mode==='move'?
      t('Avant de t’engager, vérifie le logement, le droit de séjour et tes ressources sur place.',
        'Before committing, check housing, residency rules and income.',
        'Antes de decidir, verifica vivienda, residencia e ingresos.'):
      t('Avant de réserver, vérifie les dates d’ouverture et les conditions d’entrée.',
        'Before booking, check opening dates and entry rules.',
        'Antes de reservar, comprueba los días de apertura y los requisitos de entrada.')
    return `${intent(done+' · '+intents[draft.mode])}
      <h2 tabindex="-1">${key?t('À creuser','Worth a closer look','Por investigar')+'<br><em>'+topics[key][0]+'</em>':t('Les trois haltes <em>te plaisent.</em>','Three stops <em>you liked.</em>','Tres paradas <em>que te gustan.</em>')}</h2>
      <p>${summary}</p>
      <div class="rp-findings">${ids().map((k,i)=>{
        const mark=draft.choices[k]
        return `<button data-rp-step="${i}"><span>${topics[k][0]}<small data-status="${mark}">${marks[mark][0]}</small></span><span>${esc(draft.notes[k]||'')}</span>${icon('pencil',17)}</button>`
      }).join('')}</div>
      <div class="rp-next">${key?linkFor(key):pathButton('country',parent(p).name,'globe')}
        ${pathButton('city',t('Essayer une autre ville','Try another city','Probar otra ciudad'),'arrow-right',true)}
      </div>${secondLook()}${monthPanel(p)}`
  }
  function render(focus=true){
    const summary=!editing&&draft.step===ids().length
    page.innerHTML=(editing?setup():summary?result():stop())+`
      <div class="rp-settings">
        <small class="rp-storage" role="status">${storageOK?local:unavailable}</small>
        ${editing?'':confirm?`<div class="rp-confirm">${pathButton('erase',t('Confirmer la suppression','Confirm deletion','Confirmar eliminación'),'trash-2')}${pathButton('cancel',t('Annuler','Cancel','Cancelar'),'x')}</div>`:
          pathButton('clear',reset,'trash-2')}
      </div>`
    if(editing)plan()
    else evidence()
    const m=$('#rp-month',page)
    if(m){
      m.onchange=()=>{$('.rp-proof output',page).textContent=numeric(climate(p).months[+m.value])+' °C'}
      m.onchange()
    }
    const note=$('#rp-note',page)
    if(note)note.oninput=()=>{
      draft.notes[ids()[draft.step]]=note.value
      save()
    }
    if(focus){
      $('h2',page).focus({preventScroll:true})
      window.scrollTo(0,0)
    }
  }
  function next(step){
    draft.step=step
    confirm=false
    save(false,true)
    render()
  }
  root.onclick=e=>{
    const button=e.target.closest('button')
    if(!button||button.disabled)return
    const {rp,modeChoice,priority,markChoice,rpStep}=button.dataset
    if(modeChoice){draft.mode=modeChoice;plan();return}
    if(priority){draft.priority=priority;plan();return}
    if(markChoice){
      draft.choices[ids()[draft.step]]=markChoice
      for(const b of $$('[data-mark-choice]',page))b.ariaPressed=String(b===button)
      $('[data-rp=advance]',page).disabled=false
      save(false,true)
      return
    }
    if(rpStep!==undefined)return next(+rpStep)
    if(rp==='city')return search(dest=>go('reperage',dest.id,false,{mode:draft.mode}),{pool:cities,title:n.cities})
    if(rp==='country')return go('place',p.parent)
    if(rp==='cinema')return go('place',id,false,{scene:'street'},true)
    if(rp==='reader')return go('reader','',false,{story:id})
    if(['place','community','connect','compare'].includes(rp))return go(rp,id)
    if(rp==='other')return go('reperage',id,false,{mode:opposite()})
    if(rp==='begin'){
      rememberMode()
      const previous=readVisit(id,draft.mode)
      if(previous)draft=previous
      editing=false
      next(draft.step)
    }
    if(rp==='advance')next(progress()===ids().length?ids().length:draft.step+1)
    if(rp==='back')next(draft.step-1)
    if(rp==='erase'&&save(true,true)){
      confirm=false
      draft=fresh(draft.mode)
      editing=true
      render()
    }
    if(rp==='clear'||rp==='cancel'){
      confirm=rp==='clear'
      render(false)
      $(confirm?'[data-rp=cancel]':'[data-rp=clear]',page).focus()
    }
  }
  render(false)
  const source=track?.local?'references/tracks/'+id+'.json':track?'references/reality.json':
    id==='rio-de-janeiro'?'references/local-life.json':null
  if(source)fetchJSON(source).then(data=>{
    if(!root.isConnected)return
    const entries=track?.local?data:data[id]
    if(!Array.isArray(entries))return
    const kinds={'rio-sunday':'culture','rio-metro':'transit','rio-wall':'daily'}
    book=(track?entries:entries.map(x=>({...x,kind:kinds[x.id],url:x.source.url,checked:x.source.consulted,source:x.source.name})))
      .filter(x=>x.title?.[lang]&&x.text?.[lang]&&x.source&&x.checked&&/^https:\/\//.test(x.url))
    if(!editing)evidence()
  }).catch(()=>{}) // A missing reference must never be replaced with a made-up fare.
}
