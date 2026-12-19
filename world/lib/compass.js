import { $, $$, names as n, t, icon, esc, mark, parent, db, cities, countries, photo, normalize, fetchJSON, lang } from './catalog.js'
import {signal,ref,climate,context,latest,numeric,language,money,missing} from './facts.js'
import {distance} from './planet.js'
import {sectorQuery} from './work.js'
import {plan,profiles,costRatio,budget} from './plan.js'
const calcs=new Map()
const h=m=>Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')
function times(zone){
  if(!calcs.has(zone))calcs.set(zone,new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}))
  return calcs.get(zone)
}
export function sundays(zone,hour){
  const now=new Date()
  const dates=[]
  const local=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',hourCycle:'h23'})
  for(let i=1;i<=12;i++){
    const date=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+i,1,hour))
    date.setUTCDate(1+(7-date.getUTCDay())%7)
    // Resolve the local afternoon time in its own zone; correct for DST.
    let utc=date.getTime()
    for(let k=0;k<3;k++){
      const parts=Object.fromEntries(local.formatToParts(utc).map(p=>[p.type,+p.value]))
      const delta=date.getTime()-Date.UTC(parts.year,parts.month-1,parts.day,parts.hour,parts.minute)
      if(!delta)break
      utc+=delta
    }
    dates.push(utc)
  }
  return dates
}
const eu=new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' '))
const criterion={
  cost:t('Budget','Budget','Presupuesto'),climate:t('Climat','Climate','Clima'),language:t('Langues','Languages','Idiomas'),
  job:t('Secteur professionnel','Professional field','Sector profesional'),call:t('Lien avec les proches','Keeping in touch','Cercanía familiar'),
  school:t('Éducation','Education','Educación'),net:t('Connexion','Connectivity','Conectividad'),
  health:t('Couverture des frais de santé','Health cost coverage','Cobertura de gastos de salud'),
  homicide:t('Faible taux d’homicides','Low homicide rate','Tasa baja de homicidios'),
  air:t('Qualité de l’air','Air quality','Calidad del aire'),renewables:t('Énergies renouvelables','Renewable energy','Energías renovables'),
  sea:t('Vivre près de la mer','Live near the sea','Vivir cerca del mar'),relief:t('Relief marqué','Hilly landscape','Relieve pronunciado'),
  light:t('Lumière en hiver','Winter daylight','Luz en invierno'),near:t('Proximité','Proximity','Proximidad')
}
const priorities=Object.keys(criterion)
const purposes={
 explore:t('Découvrir','Explore','Explorar'),work:t('Changer de travail','Change jobs','Cambiar de trabajo'),
 remote:t('Télétravailler','Remote work','Teletrabajar'),study:t('Étudier','Study','Estudiar'),retire:profiles.retire
}
const labels={
 base:t('Où vis-tu ?','Where do you live?','¿Dónde vives?'),goal:t('Projet','Goal','Proyecto'),
 goods:t('Budget actuel du foyer','Current household spending','Gasto actual del hogar'),
 limit:t('Maximum à destination','Spending limit abroad','Límite en destino'),
 lives:t('Foyer','Household','Hogar'),
 keywords:t('Secteur ou mot du métier','Industry or job keyword','Sector o palabra profesional'),
 hot:t('Mois le plus chaud · maximum','Warmest month · maximum','Mes más cálido · máximo'),
 cold:t('Mois le plus froid · minimum','Coldest month · minimum','Mes más frío · mínimo'),
 only:t('Exiger une mention du secteur','Require a sector mention','Exigir una mención del sector'),
 all:t('Tous les pays','All countries','Todos los países'),
 verified:t('Mes droits de travail confirmés','My confirmed work rights','Mis permisos confirmados'),
 mobility:t('Mobilité dans l’UE pour citoyen UE','EU mobility for EU nationals','Movilidad en la UE de ciudadanos UE'),
 explain:t('Comment lire les points ?','How do points work?','¿Cómo leer los puntos?'),
 weights:t('Mes priorités','My priorities','Mis prioridades'),
 flags:t('Droit de séjour et de travail à vérifier','Residence and work rights to verify','Verificar residencia y permiso de trabajo'),
 entry:t('Périmètre administratif','Administrative scope','Ámbito administrativo'),
 pick:t('Ajouter un pays autorisé','Add an eligible country','Añadir un país autorizado'),
 basket:t('Panier national indicatif · WDI 2024','Indicative national basket · WDI 2024','Cesta nacional indicativa · WDI 2024'),
 reason:t('Pourquoi cette ville ?','Why this city?','¿Por qué esta ciudad?')
}
const settings={goal:'explore',langs:[lang],job:'',budget:'',max:'',cold:5,hot:30,call:18,scope:'all',allow:[],required:false,allCalls:false,light:8,weight:{}}
const option=(values,sel)=>Object.entries(values).map(([v,text])=>`<option value="${v}" ${v===sel?'selected':''}>${text}</option>`).join('')
const proof=t('Les points sont les préférences satisfaites, pondérées sur 100. Une donnée absente ne rapporte rien et reste signalée. La fourchette indique le maximum possible si toutes les inconnues convenaient. Aucun score ne garantit une embauche ou un visa.',
 'Points reflect fulfilled preferences, weighted out of 100. Unknowns earn no points and remain visible. The upper bound assumes all unknowns match. No score guarantees employment or a visa.',
 'Los puntos reflejan las preferencias cumplidas, ponderadas sobre 100. Los datos ausentes no suman. El máximo supone que todos los datos desconocidos encajan. No se garantiza empleo ni visado.')
const method=t('Budget actuel × rapport des niveaux de prix nationaux (PPA de consommation / taux de change officiel, Banque mondiale 2024). Ce repère ne prévoit pas le loyer local. Les pourcentages nationaux décrivent un contexte, pas une école, une assurance ou une vitesse de connexion. Le critère métier exige un mot présent dans le guide national.',
 'Current spending × relative national price levels (household PPP / official exchange rate, World Bank 2024). This cannot predict local rent. National percentages describe context, not a particular school, insurance policy or internet speed. The job signal uses text in the national guide.',
 'Gasto actual × relación entre niveles de precios nacionales (PPA de consumo / tipo de cambio oficial, Banco Mundial 2024). No predice el alquiler local. Los porcentajes nacionales describen un contexto, no una escuela, seguro o velocidad de conexión. El criterio laboral busca palabras en la guía nacional.')
function baseWeight(key){
  if(key==='net'&&settings.goal==='remote'||key==='school'&&(settings.goal==='study'||plan.style==='family')||key==='health'&&(plan.style==='retire'||settings.goal==='retire')||key==='job'&&settings.goal==='work')return 4
  if(['net','health','school','sea','relief','air','renewables','homicide'].includes(key))return 0
  if(key==='call'||key==='near')return plan.style==='family'?2:0
  return {cost:4,climate:3,language:2,job:3,light:1}[key]
}
let sectorIndex,outdoors
export function evaluate(p,dates,home){
  const s=settings,scope=parent(p)
  if(s.scope==='verified'&&!s.allow.includes(scope.id)||s.scope==='eu'&&!eu.has(scope.iso))return
  const lines=[]
  function add(key,ok,detail,source){
    const w=s.weight[key]??baseWeight(key)
    if(w)lines.push({key,w,ok,detail,source})
  }
  const ratio=costRatio(home,p)
  if(+s.budget>0&&+s.max>0){
    const projected=ratio?+s.budget*ratio:null
    add('cost',projected===null?null:projected<=s.max,projected?'≈ '+money(projected,plan.currency)+' / '+money(+s.max,plan.currency):missing,labels.basket)
  }
  const temp=climate(p)?.months
  add('climate',temp?Math.min(...temp)>=s.cold&&Math.max(...temp)<=s.hot:null,
    temp?numeric(Math.min(...temp))+' – '+numeric(Math.max(...temp))+' °C':missing,'NOAA · 1991–2020')
  const ls=context(p).languages
  if(s.langs.length)add('language',ls.length?ls.some(l=>s.langs.includes(l)):null,ls.map(language).join(', ')||missing,'CLDR 49')
  if(s.job.trim()){
    const hit=sectorIndex[scope.id]?.find(line=>normalize(line).includes(normalize(s.job)))
    if(!hit&&s.required)return
    add('job',hit?true:null,hit||t('Secteur non cité','Sector unmentioned','Sector no citado'),'WiggMap · '+scope.name)
  }
  const limits={homicide:[3,false],air:[10,false],renewables:[25,true],school:[5,true],net:[90,true],health:[25,false]}
  for(const [k,[x,more]] of Object.entries(limits)){
    const value=latest(p,k)
    const unit={air:' µg/m³',homicide:' /100 000'}[k]||' %'
    add(k,value===null?null:more?value>=x:value<=x,(value==null?missing:numeric(value)+unit)+' · '+signal[k]+' '+(more?'≥ ':'≤ ')+x+unit,ref(k))
  }
  const {sea,relief}=outdoors[p.id]||{}
  add('sea',sea==null?null:sea<=25,(sea==null?missing:sea>50?'> 50 km':'≈ '+numeric(sea)+' km')+' · ≤ 25 km','Natural Earth · 1:10m')
  add('relief',relief==null?null:relief>=500,(relief==null?missing:numeric(relief)+' m')+' · ≥ 500 m','Mapzen · '+t('Écart sur la coupe ouest–est de 80 km','Range over the 80 km west–east section','Desnivel del corte oeste–este de 80 km'))
  const km=distance(home,p)
  add('near',km<=3000,numeric(km)+' km · ≤ 3 000 km',t('À vol d’oiseau','Great circle','En línea recta'))
  const rad=Math.PI/180
  const length=Math.round(1440/Math.PI*Math.acos(Math.min(1,Math.tan(rad*Math.abs(p.lat))*Math.tan(rad*23.44))))
  add('light',length>=s.light*60,h(length)+' ≥ '+s.light+' h',t('Solstice à horizon plat','Level horizon at solstice','Solsticio en horizonte plano'))
  const at=dates.map(ts=>times(p.zone).format(ts))
  const ok=at.filter(time=>time>='08:00'&&time<'22:00').length
  if(s.allCalls&&ok<12)return
  add('call',ok===12,ok+'/12 · '+[...new Set(at)].join(' / '),'IANA · 08–22')
  const weight=rows=>rows.reduce((sum,r)=>sum+r.w,0)
  const total=weight(lines)
  const percent=rows=>total?Math.round(weight(rows)*100/total):0
  const score=percent(lines.filter(r=>r.ok===true)),high=percent(lines.filter(r=>r.ok!==false))
  return {p,score,high,lines,total,at,ok,km,ratio}
}
export async function compass({stage,search,go,popup,notify}){
  const s=settings
  const job=sectorQuery()
  if(job){s.job=job;s.required=true;s.goal='work'}
  let base=db[plan.origin]
  if(!base.zone)base=base.children[0]||db.paris
  const holder=document.createElement('section')
  stage.replaceChildren(holder)
  try{sectorIndex??=await fetchJSON('./lib/sectors-'+lang+'.json')}catch{sectorIndex={}}
  try{outdoors??=await fetchJSON('./data/outdoors.json')}catch{outdoors={}}
  if(!holder.isConnected)return
  const currentBudget=budget(base,{...plan,changes:{},index:false})
  const spendable=Math.floor((currentBudget.net-currentBudget.values.saving)/(1+plan.shock/100))
  const range=(key,title,a,b)=>`<label>${title} · <output id="out-${key}">${s[key]}</output><input id="${key}" type="range" min="${a}" max="${b}" value="${s[key]}"></label>`
  const languages=[...new Set(cities.flatMap(p=>context(p).languages))].sort()
  const langOptions=languages.map(l=>`<button class="chip" data-speech="${l}" aria-pressed="${s.langs.includes(l)}">${esc(language(l))}</button>`).join('')
  holder.innerHTML=`<section class="page-heading spread"><div><div class="eyebrow">WiggMatch</div>
    <h1>${t('Où te sentir <em>chez toi ?</em>','Where feels like <em>home?</em>','¿Dónde sentirte <em>en casa?</em>')}</h1></div>
    <button class="pill" id="method">${icon('info',17)}${labels.explain}</button></section>
    <div class="life-layout matchmaking">
    <aside class="surface stack" id="calculator"><button class="pill" id="origin"></button>
    <button class="chip" id="jump-results"></button>
    <div class="money-grid"><label>${labels.goal}<select id="goal">${option(purposes,s.goal)}</select></label><label>${labels.lives}<select id="family">${option(profiles,plan.style)}</select></label></div>
    <div class="stack"><div class="spread"><b>${criterion.cost} · ${plan.currency}</b><button class="text accent" id="life">WiggLife →</button></div>
    <div class="money-grid">${[['budget',labels.goods],['max',labels.limit]].map(([k,l])=>`<label>${l}<input type="number" id="${k}" min="1" max="99999999" value="${esc(s[k])}" placeholder="—"></label>`).join('')}</div>
    <small>${labels.basket}</small>
    ${currentBudget.ready&&currentBudget.total>0&&spendable>0?`<button id="copy-life" class="chip">${t('Utiliser le budget commun','Use shared budget','Usar presupuesto común')} · WiggLife</button>`:''}</div>
    <label>${labels.keywords}<input id="profession" maxlength="60" autocomplete="off" placeholder="${t('Robotique','Robotics','Robótica')}" value="${esc(s.job)}"></label>
    <label class="flex"><input type="checkbox" id="industry" ${s.required?'checked':''}>${labels.only}</label>
    <details open><summary>${criterion.language} · CLDR</summary><div class="wrap">${langOptions}</div></details>
    <details open><summary>${criterion.climate} · °C</summary><div class="stack">${range('cold',labels.cold,-20,22)}${range('hot',labels.hot,12,42)}${range('light',criterion.light,6,12)}</div></details>
    <details id="permits"><summary>${labels.entry}</summary><div class="stack">
    <select id="scope" aria-label="${labels.entry}">${option({all:labels.all,eu:labels.mobility,verified:labels.verified},s.scope)}</select>
    <div id="allowances" class="wrap"></div>
    <a class="text accent" rel="noopener" target="_blank" href="https://europa.eu/youreurope/citizens/work/work-abroad/index_${lang}.htm">Your Europe ↗</a><small>${labels.flags}</small></div></details>
    <details id="sundays"><summary>${criterion.call}</summary><div class="stack">${range('call',t('Appel le dimanche','Sunday call','Llamada dominical'),7,22)}
    <small>${t('Heure au départ · premier dimanche des 12 prochains mois, entre 8 h et 22 h à destination.','Home hour · first Sunday of the next 12 months, 08:00 to 22:00 at destination.','Hora de origen · primer domingo de los próximos 12 meses, de 8 a 22 en destino.')}</small>
    <label class="flex"><input type="checkbox" id="every" ${s.allCalls?'checked':''}>12/12</label></div></details>
    <details id="priorities"><summary>${labels.weights} · 0–4</summary><div id="weights"></div></details>
    <small>${method}</small></aside>
    <section class="life-right stack"><div class="spread wrap"><h3 id="match-count" aria-live="polite"></h3><button class="text" id="tune">${icon('sliders-horizontal',17)}${labels.weights}</button></div>
    <div id="matches"></div></section></div>`
  function weights(){
    $('#weights').innerHTML=priorities.map(k=>`<label>${criterion[k]} · <output>${s.weight[k]??baseWeight(k)}</output><input type="range" min="0" max="4" value="${s.weight[k]??baseWeight(k)}" data-weight="${k}"></label>`).join('')
    $$('[data-weight]').forEach(el=>el.oninput=()=>{s.weight[el.dataset.weight]=+el.value;$('output',el.parentElement).textContent=el.value;display()})
  }
  function allowances(){
    const node=$('#allowances')
    node.innerHTML=s.scope==='verified'?`<button class="chip" id="authorize">+ ${labels.pick}</button>`+s.allow.map(id=>`<button data-remove="${id}" class="chip">${esc(db[id].name)} ×</button>`).join(''):''
    if($('#authorize'))$('#authorize').onclick=()=>search(p=>{s.allow.push(p.id);allowances();display()},{pool:countries.filter(p=>!s.allow.includes(p.id))})
    $$('[data-remove]').forEach(el=>el.onclick=()=>{s.allow=s.allow.filter(id=>id!==el.dataset.remove);allowances();display()})
  }
  let limit=8
  function display(){
    const home=base,dates=sundays(home.zone,s.call)
    $('#origin').innerHTML=esc(home.name)+icon('chevron-down',17)
    $('#origin').title=labels.base
    const list=cities.filter(p=>p!==home).map(p=>evaluate(p,dates,home)).filter(r=>r?.total).sort((a,b)=>b.score-a.score||a.high-b.high||a.km-b.km)
    $('#match-count').textContent=list.length+' · '+n.cities
    $('#jump-results').textContent=t('Voir les résultats','See results','Ver resultados')+' · '+list.length+' ↓'
    $('#matches').innerHTML=list.slice(0,limit).map(({p,lines,score,high,total,at,ok})=>{
      const hit=lines.filter(l=>l.ok).sort((a,b)=>b.w-a.w)
      const unresolved=lines.filter(l=>l.ok===null).map(l=>criterion[l.key])
      const fail=lines.filter(l=>l.ok===false).map(l=>criterion[l.key])
      return `<article class="surface match"><div class="portrait">${photo(p)}${mark(p)}</div><div class="stack">
        <div class="spread wrap"><div><button data-open="${p.id}"><h3>${esc(p.name)}</h3>${icon('arrow-up-right',16)}</button><small class="block">${esc(parent(p).name)}</small></div>
        <strong class="accent score">${score}${high>score?'–'+high:''}<small> / 100</small></strong></div>
        ${lines.some(l=>l.key==='cost')?`<small>${labels.basket} · ${esc(lines.find(l=>l.key==='cost').detail)}</small>`:''}
        <div class="wrap">${hit.slice(0,3).map(l=>`<small class="fit">${icon('check',14)} ${criterion[l.key]}</small>`).join('')}</div>
        ${fail.length?`<small class="negative">${t('Compromis','Trade-offs','Concesiones')} · ${fail.join(', ')}</small>`:''}
        ${unresolved.length?`<small>${missing} · ${unresolved.join(', ')}</small>`:''}
        <details><summary>${labels.reason}</summary><div class="stack">
          ${lines.map(l=>`<small><b class="${l.ok?'accent':l.ok===false?'negative':''}">${criterion[l.key]} · ${l.ok===null?'?':l.ok?l.w:0}/${l.w}</b> · ${esc(l.detail)}<br>${esc(l.source)}</small>`).join('')}
          <small>${s.scope==='verified'?labels.verified:labels.flags} · ${proof}</small>
          <div class="flex"><div class="matrix">${at.map(time=>`<i class="${time>='08:00'&&time<'22:00'?'ok':''}" title="${time}"></i>`).join('')}</div><small>${ok}/12</small></div>
        </div></details>
        <div class="wrap"><button class="text" data-hub="${p.id}">Connect ↗</button><button class="text accent" data-pair="${p.id}">WiggLife →</button>
        <button class="text" data-live="${p.id}" data-origin="${home.id}">${icon('sunrise',17)}${n.live}</button>
        <button class="text" data-duo="${p.id}">${t('Vies parallèles','Parallel lives','Vidas paralelas')}</button></div>
        </div></article>`
    }).join('')||`<p class="surface">${t('Aucun résultat. Vérifie le périmètre, le métier et tes priorités.','No results. Check scope, sector and priorities.','Sin resultados. Revisa el ámbito, el sector y tus prioridades.')}</p>`
    if(list.length>limit){
      $('#matches').insertAdjacentHTML('beforeend',`<button class="pill" id="further">+ ${t('Voir plus','Show more','Ver más')}</button>`)
      $('#further').onclick=()=>{limit+=8;display()}
    }
    $$('[data-hub]').forEach(b=>b.onclick=()=>go('community',b.dataset.hub))
    $$('[data-duo]').forEach(b=>b.onclick=()=>go('parallel',home.id,false,{to:b.dataset.duo}))
    $$('[data-pair]').forEach(b=>b.onclick=()=>go('compare',home.id,false,{to:b.dataset.pair}))
  }
  $('#jump-results').onclick=()=>$('#match-count').scrollIntoView()
  $('#method').onclick=()=>popup(labels.explain,`<div class="stack"><p>${proof}</p><p>${method}</p><p>${labels.flags}</p></div>`)
  if($('#copy-life'))$('#copy-life').onclick=()=>{
    s.budget=Math.ceil(currentBudget.total)
    s.max=spendable
    $('#budget').value=s.budget;$('#max').value=s.max
    notify(t('Dépenses hors installation. Plafond après épargne et hausse prévue.','Spending excludes moving costs. Cap after savings and expected cost increase.','Gastos sin mudanza. Límite tras el ahorro y la subida prevista.'))
    display()
  }
  $('#life').onclick=()=>go('compare',plan.origin)
  $('#origin').onclick=()=>search(p=>{base=p;plan.origin=p.id;display()},{title:labels.base,pool:cities})
  $('#tune').onclick=()=>{$('#priorities').open=true;$('#priorities').scrollIntoView()}
  $('#goal').onchange=e=>{s.goal=e.target.value;s.weight={};weights();display()}
  $('#family').onchange=e=>{plan.style=e.target.value;s.weight={};weights();display()}
  $('#scope').onchange=e=>{s.scope=e.target.value;allowances();display()}
  $('#profession').oninput=e=>{s.job=e.target.value;display()}
  $('#industry').onchange=e=>{s.required=e.target.checked;display()}
  $('#every').onchange=e=>{s.allCalls=e.target.checked;display()}
  $$('[data-speech]').forEach(el=>el.onclick=()=>{
    const k=el.dataset.speech
    if(s.langs.includes(k))s.langs=s.langs.filter(code=>code!==k)
    else s.langs.push(k)
    el.ariaPressed=String(s.langs.includes(k));display()
  })
  for(const k of ['cold','hot','light','call','budget','max'])$('#'+k).oninput=e=>{
    s[k]=e.target.validity.valid?+e.target.value:''
    if($('#out-'+k))$('#out-'+k).textContent=s[k]
    display()
  }
  weights();allowances();display()
}
