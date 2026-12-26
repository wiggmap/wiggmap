import { $, $$, names as n, t, icon, esc, mark, parent, db, cities, countries, photo, normalize, fetchJSON, lang } from './catalog.js'
import {signal,ref,climate,context,latest,numeric,language,money,missing,citation,label} from './facts.js'
import {distance} from './planet.js'
import {sectorQuery} from './work.js'
import {plan,profiles,costRatio,budget,priceLevel} from './plan.js'
import {compareFits,alternatives,discoveryPaths} from './decision.js'
import {pivots,warmerPivot} from './pivot.js'
import {field} from './result-map.js'
import {together,togetherTitle,street,walk} from './together.js'
import {intention} from './direction.js'
import {prompt,attachSearch} from './life-search.js'
import {recordKyotoMatch,forgetMatchAmounts,kyotoInvitation} from './match-kyoto.js'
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
 explore:t('Découvrir','Explore','Explorar'),work:t('Trouver un emploi','Find a job','Buscar empleo'),
 remote:t('Télétravailler','Remote work','Teletrabajar'),study:t('Étudier','Study','Estudiar'),retire:profiles.retire
}
const labels={
 base:t('Ville de départ','Home city','Ciudad de origen'),goal:t('Projet','Goal','Proyecto'),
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
 explain:t('Pourquoi ces villes ?','Why these cities?','¿Por qué estas ciudades?'),
 weights:t('Mes priorités','My priorities','Mis prioridades'),
 flags:t('Droit de séjour et de travail à vérifier','Residence and work rights to verify','Verificar residencia y permiso de trabajo'),
 entry:t('Périmètre administratif','Administrative scope','Ámbito administrativo'),
 pick:t('Ajouter un pays autorisé','Add an eligible country','Añadir un país autorizado'),
 basket:t('Panier national indicatif · WDI 2024','Indicative national basket · WDI 2024','Cesta nacional indicativa · WDI 2024'),
 reason:t('Pourquoi cette ville ?','Why this city?','¿Por qué esta ciudad?')
}
const relativeOptions={
  '':t('Pas de limite relative','No relative limit','Sin límite relativo'),
  same:t('Prix ≤ pays de départ','Prices ≤ home country','Precios ≤ país de origen'),
  less:t('Prix < pays de départ','Prices < home country','Precios < país de origen')
}
const settings={relative:'',goal:'explore',partial:false,income:null,langs:[lang],job:'',budget:'',max:'',cold:5,hot:30,call:18,scope:'all',allow:[],required:false,allCalls:false,light:8,weight:{}}
export function clearMatchBudget(){settings.budget='';settings.max='';forgetMatchAmounts()}
const option=(values,sel)=>Object.entries(values).map(([v,text])=>`<option value="${v}" ${v===sel?'selected':''}>${text}</option>`).join('')
const tiers=[t('Ignorer','Ignore','Omitir'),t('Bonus','Bonus','Extra'),t('Souhait','Preference','Preferencia'),t('Important','Important','Importante'),t('Prioritaire','Top priority','Prioritario')]
const proof=t('On regarde tes priorités de la plus forte à la plus faible. À chaque niveau, on retient d’abord le plus de critères confirmés, puis le moins de désaccords. Les inconnues restent ouvertes. À égalité, la ville la plus proche passe devant. Modifie les priorités proposées pour ton projet et ton foyer.',
 'We check your preferences from highest to lowest priority. Within each level, most confirmed matches come first, then fewest conflicts. Unknowns remain unresolved. Distance breaks ties. Adjust the suggested priorities for your goals and household.',
 'Revisamos de mayor a menor prioridad. En cada nivel se prefieren más coincidencias confirmadas y luego menos discrepancias. Los datos ausentes siguen pendientes. Desempata la distancia. Ajusta las prioridades sugeridas para tu proyecto y hogar.')
const status=ok=>ok===true?t('Oui','Yes','Sí'):ok===false?t('Non','No','No'):t('À vérifier','Check','Por verificar')
const abroad=t('Changer de pays','Move abroad','Cambiar de país')
const exact=t('Sans compromis mesuré','All measured checks pass','Sin concesiones medidas')
const budgetHint=t('Remplis les deux montants mensuels pour comparer les niveaux de prix.','Enter both monthly amounts to compare price levels.','Indica ambos importes mensuales para comparar los precios.')
const method=t('Budget actuel × rapport des niveaux de prix nationaux (PPA de consommation / taux de change officiel, Banque mondiale 2024). Ce repère ne prévoit pas le loyer local. Les pourcentages nationaux décrivent un contexte, pas une école, une assurance ou une vitesse de connexion. Le critère métier exige un mot présent dans le guide national.',
 'Current spending × relative national price levels (household PPP / official exchange rate, World Bank 2024). This cannot predict local rent. National percentages describe context, not a particular school, insurance policy or internet speed. The job signal uses text in the national guide.',
 'Gasto actual × relación entre niveles de precios nacionales (PPA de consumo / tipo de cambio oficial, Banco Mundial 2024). No predice el alquiler local. Los porcentajes nacionales describen un contexto, no una escuela, seguro o velocidad de conexión. El criterio laboral busca palabras en la guía nacional.')
function baseWeight(key){
  if(settings.searching&&['climate','light','language','call','near'].includes(key))return 0
  if(key==='net'&&settings.goal==='remote'||key==='school'&&(settings.goal==='study'||plan.style==='family')||key==='health'&&(plan.style==='retire'||settings.goal==='retire')||key==='job'&&settings.goal==='work')return 4
  if(['net','health','school','sea','relief','air','renewables','homicide'].includes(key))return 0
  if(key==='call'||key==='near')return plan.style==='family'?2:0
  return {cost:4,climate:3,language:2,job:3,light:1}[key]
}
let sectorIndex,outdoors
// Like the profile, these two reversible experiments survive a trip to a city
// and back in the same document. Nothing enters the URL or browser storage.
let decisive='',previousCold=null
// The common WDI year covers households nationally. Never label this a
// local price or use it to predict a salary, rent or individual job offer.
function priceIndex(ratio){
  if(ratio==null)return missing
  if(ratio===1)return t('Identiques','Same level','Iguales')
  return (ratio<1?'−':'+')+numeric(Math.abs(1-ratio)*100,1)+' %'
}
export function evaluate(p,dates,home){
  const s=settings,scope=parent(p)
  if(s.scope==='verified'&&!s.allow.includes(scope.id)||s.scope==='eu'&&!eu.has(scope.iso))return
  const lines=[]
  function add(key,ok,detail,source){
    const w=s.weight[key]??baseWeight(key)
    if(w)lines.push({key,w,ok,detail,source})
  }
  const ratio=priceLevel(home)&&priceLevel(p)?costRatio(home,p):null
  if(+s.budget>0&&+s.max>0){
    const projected=ratio?+s.budget*ratio:null
    add('cost',projected===null?null:projected<=s.max,projected?'≈ '+money(projected,plan.currency)+' / '+money(+s.max,plan.currency):missing,labels.basket)
  }else if(s.relative){
    const same=s.relative==='same'
    add('cost',ratio==null?null:same?ratio<=1:ratio<1,priceIndex(ratio)+' · '+relativeOptions[s.relative],labels.basket)
  }
  const temp=climate(p)?.months
  // No station here: a measured city close by can rule the place out when it
  // misses by a wide margin. It can never confirm it.
  const beside=temp?null:cities.filter(c=>c!==p&&climate(c)).map(c=>({c,km:distance(p,c)})).sort((a,b)=>a.km-b.km)[0]
  const there=beside?.km<=250?climate(beside.c).months:null
  if(there&&(Math.max(...there)>s.hot+4||Math.min(...there)<s.cold-4))add('climate',false,numeric(Math.min(...there))+' – '+numeric(Math.max(...there))+' °C · '+t('d’après','based on','según')+' '+beside.c.name+', '+numeric(beside.km,0)+' km','NOAA · 1991–2020')
  else add('climate',temp?Math.min(...temp)>=s.cold&&Math.max(...temp)<=s.hot:null,
    temp?numeric(Math.min(...temp))+' – '+numeric(Math.max(...temp))+' °C':missing,'NOAA · 1991–2020'+(temp?' · '+climate(p).station+' · '+numeric(climate(p).distance)+' km':''))
  const ls=context(p).languages
  if(s.langs.length)add('language',ls.length?ls.some(l=>s.langs.includes(l)):null,ls.map(language).join(', ')||missing,'CLDR 49')
  if(normalize(s.job)){
    const hit=sectorIndex[scope.id]?.find(line=>normalize(line).includes(normalize(s.job)))
    if(!hit&&s.required)return
    add('job',hit?true:null,hit||t('Secteur non cité','Sector unmentioned','Sector no citado'),t('Mention éditoriale sans garantie d’embauche','Editorial mention, no promise of work','Mención editorial sin garantía de empleo')+' · WiggMap · '+scope.name)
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
  add('light',length>=s.light*60,h(length)+' · ≥ '+s.light+' h',t('Solstice à horizon plat','Level horizon at solstice','Solsticio en horizonte plano'))
  const at=s.allCalls||(s.weight.call??baseWeight('call'))?dates.map(ts=>times(p.zone).format(ts)):[]
  const ok=at.filter(time=>time>='08:00'&&time<'22:00').length
  if(s.allCalls&&ok<12)return
  add('call',ok===12,ok+'/12 · '+[...new Set(at)].join(' / '),'IANA · 08–22')
  lines.sort((a,b)=>b.w-a.w)
  return {p,lines,at,ok,km,ratio}
}
export async function compass({stage,search,go,popup,notify,phrase=''}){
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
  holder.innerHTML=`<section class="page-heading match-lead"><div class="match-question"><div class="eyebrow">WiggMatch</div>
    <h1>${t('Où poser <em>tes valises ?</em>','Where could you <em>feel at home?</em>','¿Dónde te sentirías <em>en casa?</em>')}</h1>
    ${prompt()}</div><div id="match-focus"><div id="try-panel"></div><div id="city-field"></div><button id="panel-switch" class="text" hidden></button></div></section>
    <div id="life-receipt" role="status"></div>
    <div class="life-layout matchmaking">
    <aside class="surface stack" id="calculator" tabindex="-1">
    <div class="stack match-profile"><h3>${t('Mon point de départ','My starting point','Mi punto de partida')}</h3>
    <button class="pill" id="origin"></button>
    <label class="flex"><input type="checkbox" id="abroad" ${s.abroad?'checked':''}>${abroad}</label>
    <div class="money-grid"><label>${labels.goal}<select id="goal">${option(purposes,s.goal)}</select></label><label>${labels.lives}<select id="family">${option(profiles,plan.style)}</select></label></div>
    <label>${labels.keywords}<input id="profession" maxlength="60" autocomplete="off" placeholder="${t('Robotique','Robotics','Robótica')}" value="${esc(s.job)}"></label>
    <label class="flex"><input type="checkbox" id="industry" ${s.required?'checked':''}>${labels.only}</label></div>
    <div class="stack"><div class="spread"><h3>${criterion.cost} · ${plan.currency}</h3><button class="text accent" id="life">WiggLife →</button></div>
    <div class="money-grid">${[['budget',labels.goods],['max',labels.limit]].map(([k,l])=>`<label>${l}<input type="number" id="${k}" autocomplete="off" inputmode="decimal" step="0.01" min="0.01" max="99999999" value="${esc(s[k])}" placeholder="—"></label>`).join('')}</div>
    <label>${t('À défaut de deux montants','Without both amounts','Si faltan importes')}<select id="relative">${option(relativeOptions,s.relative)}</select></label>
    <small>${labels.basket}</small><small id="cost-hint">${budgetHint}</small>
    ${currentBudget.ready&&currentBudget.total>0&&spendable>0?`<button id="copy-life" class="chip">${t('Utiliser le budget commun','Use shared budget','Usar presupuesto común')} · WiggLife</button>`:''}</div>
    <div class="stack"><h3>${t('Mes préférences','My preferences','Mis preferencias')}</h3>
    <details><summary>${criterion.language} · <span id="lang-list"></span></summary><div class="wrap">${langOptions}</div></details>
    <details open><summary>${criterion.climate} · °C</summary><div class="stack">${range('cold',labels.cold,-20,22)}${range('hot',labels.hot,12,42)}${range('light',criterion.light,6,12)}</div></details>
    <details id="permits"><summary>${labels.entry}</summary><div class="stack">
    <select id="scope" aria-label="${labels.entry}">${option({all:labels.all,eu:labels.mobility,verified:labels.verified},s.scope)}</select>
    <div id="allowances" class="wrap"></div>
    <a class="text accent" rel="noopener" target="_blank" href="https://europa.eu/youreurope/citizens/work/work-abroad/index_${lang}.htm">Your Europe ↗</a><small>${labels.flags}</small></div></details>
    <details id="sundays"><summary>${criterion.call}</summary><div class="stack">${range('call',t('Appel le dimanche','Sunday call','Llamada dominical'),7,22)}
    <small>${t('Heure au départ · premier dimanche des 12 prochains mois, entre 8 h et 22 h à destination.','Home hour · first Sunday of the next 12 months, 08:00 to 22:00 at destination.','Hora de origen · primer domingo de los próximos 12 meses, de 8 a 22 en destino.')}</small>
    <label class="flex"><input type="checkbox" id="every" ${s.allCalls?'checked':''}>12/12</label></div></details>
    <details id="priorities"><summary>${labels.weights}</summary><small>${proof}</small><div id="weights"></div></details>
    </div><button class="chip" id="jump-results"></button></aside>
    <section class="life-right stack"><div class="spread wrap" id="match-toolbar"><h3 id="match-count" aria-live="polite" tabindex="-1"></h3><button class="text" id="tune">${icon('sliders-horizontal',17)}${labels.weights}</button><button class="chip" id="profile-jump">${t('Mon profil','My profile','Mi perfil')}</button>
    <button class="pill" id="together">${icon('users',17)}<span>${togetherTitle}<span id="pair-total"></span></span></button>
    <button class="round" id="method" aria-label="${labels.explain}" title="${labels.explain}">${icon('info',17)}</button></div>
    <div id="forks"></div>
    <div id="matches"></div></section></div>`
  // Keep the result first for keyboard users too.
  $('.matchmaking').append($('#calculator'))
  const pair=together({popup,notify,go})
  const drawField=field($('#city-field'),id=>{
    display(fork,id)
    if(id)jump('#picked-city')
    else jump('#match-count')
  })
  function weights(){
    $('#weights').innerHTML=priorities.map(k=>{
      const w=s.weight[k]??baseWeight(k)
      return `<label>${criterion[k]} · <output>${tiers[w]}</output><input type="range" min="0" max="4" value="${w}" aria-valuetext="${tiers[w]}" data-weight="${k}"></label>`
    }).join('')
    $$('[data-weight]').forEach(el=>el.oninput=()=>{s.weight[el.dataset.weight]=+el.value;$('output',el.parentElement).textContent=tiers[el.value];el.setAttribute('aria-valuetext',tiers[el.value]);display()})
  }
  function allowances(){
    const node=$('#allowances')
    node.innerHTML=s.scope==='verified'?`<button class="chip" id="authorize">+ ${labels.pick}</button>`+s.allow.map(id=>`<button data-remove="${id}" class="chip">${esc(db[id].name)} ×</button>`).join(''):''
    if($('#authorize'))$('#authorize').onclick=()=>search(p=>{s.allow.push(p.id);allowances();display()},{pool:countries.filter(p=>!s.allow.includes(p.id))})
    $$('[data-remove]').forEach(el=>el.onclick=()=>{s.allow=s.allow.filter(id=>id!==el.dataset.remove);allowances();display()})
  }
  // Detailed explanations are scoped to one city. The same 12 observations
  // feed the sparkline, the comfort range and the accessible text alternative.
  const month=new Intl.DateTimeFormat(lang,{month:'short',timeZone:'UTC'})
  const monthName=i=>month.format(Date.UTC(2020,i,1))
  const average=t('Moyennes mensuelles','Monthly averages','Medias mensuales')
  function highlights(p,lines,ratio){
    const requested=k=>lines.some(l=>l.key===k)
    const temp=climate(p)?.months
    const coast=outdoors[p.id]?.sea
    const facts=[]
    const item=(title,value,source)=>facts.push(`<div><small>${title}</small><b>${esc(value)}</b><small>${esc(source)}</small></div>`)
    if(requested('sea'))item(t('Distance à la mer','Coast distance','Distancia al mar'),coast==null?'—':coast>50?'> 50 km':'≈ '+numeric(coast)+' km','Natural Earth')
    if(requested('climate'))item(average,temp?numeric(Math.min(...temp))+' – '+numeric(Math.max(...temp))+' °C':'—','NOAA · 1991–2020')
    item(t('Prix nationaux','National prices','Precios nacionales')+' vs '+esc(parent(base).name),priceIndex(ratio),'WDI · 2024')
    if(s.income&&ratio)item(t('Ton revenu, si tu le gardes','Your income, if you keep it','Tus ingresos, si los conservas'),
      '≈ '+money(s.income.value/ratio,s.income.currency)+' '+t('de pouvoir d’achat','in buying power','de poder adquisitivo'),t('Prix nationaux','National prices','Precios nacionales')+' · WDI 2024')
    if(s.goal==='work'||s.job){
      const unemployed=latest(p,'jobless')
      item(t('Chômage national','National unemployment','Desempleo nacional'),label('jobless',unemployed),t('OIT','ILO','OIT')+' · WDI 2024')
    }else if(requested('language'))item(criterion.language,context(p).languages.map(language).join(', ')||'—','CLDR 49')
    return `<section class="local-season">${facts.join('')}</section>`
  }
  function nextChecks(p,ratio){
    const work=s.goal==='work'||s.job
    const net=+s.budget>0&&ratio?money(+s.budget*ratio,plan.currency):null
    return `<div class="match-checks">
      <small>${net?t('Net mensuel pour le même panier national, hors épargne','Monthly take-home for an equivalent national basket before savings','Neto mensual para una cesta nacional equivalente sin ahorro')+' ≈ '+net+'. '+t('Loyer local à vérifier.','Check local rent.','Verificar el alquiler local.'):t('Revenu nécessaire inconnu. Vérifie le loyer et ton budget local.','Income needed is unknown. Check rent and your local budget.','Ingreso necesario desconocido. Comprueba el alquiler y tu presupuesto local.')} ${!s.budget&&ratio?`<button class="text accent" data-adjust="budget">${t('Estimer avec mes dépenses','Estimate from my spending','Estimar según mis gastos')} ↗</button>`:''}</small>
      ${work?`<small>${t('Le chômage national ne dit rien des postes ouverts dans ta ville.','National unemployment does not measure local openings.','El desempleo nacional no mide las vacantes locales.')} <button class="text accent" data-sector="${parent(p).id}">${t('Secteurs cités','Listed sectors','Sectores citados')} ↗</button></small>`:''}
      <button class="text" data-adjust="scope">${s.scope==='verified'?labels.verified:labels.flags} ↗</button></div>`
  }
  const tempYear=p=>{
    const station=climate(p)
    if(!station)return ''
    const values=station.months
    const inRange=v=>v>=s.cold&&v<=s.hot
    const low=Math.min(-10,s.cold,...values),high=Math.max(35,s.hot,...values)
    const y=v=>9+47*(high-v)/(high-low)
    const x=i=>13+24*i
    const description=values.map((v,i)=>monthName(i)+' '+numeric(v)+' °C').join(', ')
    return `<section class="temp-year"><div class="spread"><small>${average} · °C</small><b>${values.filter(inRange).length}/12 · ${s.cold}–${s.hot} °C</b></div>
      <svg viewBox="0 0 290 76" role="img" aria-label="${esc(description)}">
        <rect y="${y(s.hot)}" width="290" height="${y(s.cold)-y(s.hot)}" fill="#ffc53a38"/>
        <polyline stroke="currentColor" stroke-width="1.5" points="${values.map((v,i)=>x(i)+','+y(v)).join(' ')}" fill="none"/>
        ${values.map((v,i)=>`<g><title>${monthName(i)} · ${numeric(v)} °C</title><circle cx="${x(i)}" cy="${y(v)}" r="3" fill="${inRange(v)?'#0b6750':'#c26a0a'}"/><text x="${x(i)}" y="71" text-anchor="middle" fill="#c8d7e4" font-size="9">${monthName(i).slice(0,4)}</text></g>`).join('')}
      </svg><small>NOAA · 1991–2020 · ${numeric(station.distance)} km</small></section>`
  }
  const batch=matchMedia('(max-width:760px)').matches?3:8
  let limit=batch,fork='',preview=''
  const trial=t('Journée d’essai','Trial day','Día de prueba')
  const undo=t('Annuler l’essai','Undo change','Deshacer cambio')
  const whatIf=t('Qu’est-ce qui changerait mon choix ?','What would change my choice?','¿Qué cambiaría mi elección?')
  const asGroup=group=>esc(group[0].p.name)+(group.length<2?'':` <small>(+${group.length-1} ${t('à égalité','tied','en empate')})</small>`)
  function pivotPanel(choices,active,baseline){
    const choice=active||choices.find(x=>x.key===preview)||choices[0]
    const title=`<h3>${whatIf}</h3>`
    if(!choice){
      const higher=previousCold===null?warmerPivot(baseline,s.cold,s.hot,climate):null
      if(higher===null)return s.searching?'':`<section id="pivot"><div class="spread wrap">${title}<button class="text accent" id="pivot-adjust">${labels.weights} →</button></div></section>`
      return `<section id="pivot"><div class="spread wrap">${title}<button class="text accent" id="pivot-adjust">${labels.weights} →</button></div>
        <div class="wrap"><button class="chip" id="winter-trial" data-low="${higher}">${t('Tester un hiver plus doux','Try a milder winter','Probar un invierno más suave')} · ≥ ${higher} °C</button>
        <small>${t('Moyenne du mois le plus froid','Coldest monthly average','Media del mes más frío')}</small></div></section>`
    }
    const {key,current,next}=choice
    const first=next[0],base=current[0]
    const detail=r=>esc(r.lines.find(l=>l.key===key).detail.split(' · ')[0])
    const lost=first.lines.filter(l=>l.ok===false&&base.lines.some(a=>a.key===l.key&&a.ok===true))
    const unknown=first.lines.filter(l=>l.ok===null)
    const select=choices.length>1&&!active?`<select id="pivot-select" aria-label="${labels.weights}">${option(Object.fromEntries(choices.map(c=>[c.key,criterion[c.key]])),key)}</select>`:''
    const instead=t('D’abord les villes qui remplissent ce critère. Tes autres préférences restent inchangées.',
      'Put confirmed matches for this criterion first. Keep your other preferences unchanged.',
      'Primero, las ciudades que cumplen este criterio. Tus demás preferencias se mantienen.')
    return `<section id="pivot"><div class="spread wrap">${title}${select}</div>
      <div class="wrap pivot-turn"><span>${asGroup(current)}</span>${icon('arrow-right',18)}<strong>${asGroup(next)}</strong></div>
      <small><b>${criterion[key]}</b> · ${esc(base.p.name)} (${detail(base)}) → ${esc(first.p.name)} (${detail(first)})</small>
      ${lost.length?`<small class="negative">${t('Compromis à','Trade-offs in','Concesiones en')} ${esc(first.p.name)} · ${lost.map(x=>criterion[x.key]).join(', ')}</small>`:''}
      ${unknown.length?`<small>${status(null)} · ${esc(first.p.name)} · ${unknown.map(x=>criterion[x.key]).join(', ')}</small>`:''}
      <small>${instead}</small>
      <div class="wrap"><button id="pivot-try" class="chip" data-key="${key}" aria-pressed="${!!active}">${active?undo:t('Essayer cette priorité','Try this priority','Probar esta prioridad')}</button>
      <button class="text" data-try-city="${first.p.id}">${trial} · ${esc(first.p.name)} ↗</button></div></section>`
  }
  function pathsAcross(rows,selected){
    const routes=discoveryPaths(rows)
    if(!routes.length)return ''
    const titles={
      near:t('Au plus près','Closest to home','Más cerca'),
      lower:t('Prix nationaux les plus bas¹','Lowest national prices¹','Precios nacionales más bajos¹'),
      far:t('Au plus loin','Furthest away','Más lejos')
    }
    const note=t('¹ Parmi les pays renseignés, panier national WDI 2024. Le loyer local peut changer le résultat.','¹ Among countries with data, WDI 2024 national basket. Local rent can change the result.','¹ Entre países con datos, cesta nacional WDI 2024. El alquiler local puede cambiar el resultado.')
    return `<section class="match-paths">
      <h3>${t('Même recherche, autres horizons','Same search, different horizons','Misma búsqueda, otros horizontes')}</h3>
      <div>${routes.map(({key,row:{p,ratio,km}})=>`<button data-path="${p.id}" aria-pressed="${selected===p.id}">
        ${photo(p)}<span><small>${titles[key]}</small><b>${esc(p.name)}</b>
        <small>${key==='lower'?priceIndex(ratio)+' vs '+esc(parent(base).name):numeric(km,0)+' km · '+esc(base.name)}</small></span>${icon('arrow-up-right',19)}</button>`).join('')}</div>
      ${routes.some(x=>x.key==='lower')?`<small>${note}</small>`:''}</section>`
  }
  const switcher=$('#panel-switch'),panel=$('#try-panel'),map=$('#city-field')
  let seeMap=false
  function switchPanel(){
    const canTry=!!panel.firstElementChild
    switcher.hidden=!canTry
    panel.hidden=canTry&&seeMap
    map.hidden=canTry&&!seeMap
    switcher.innerHTML=map.hidden?`${icon('map',16)} ${t('Voir la carte des résultats','Show results map','Ver mapa de resultados')}`:
      `${icon('arrow-left',16)} ${t('Revenir à Kyoto','Return to Kyoto','Volver a Kioto')}`
  }
  switcher.onclick=()=>{seeMap=!seeMap;switchPanel()}
  const focus=$('#match-focus'),layout=$('.matchmaking')
  function pause(){
    // An unanswered query has no score, no map, no stale result, even after
    // an earlier successful submission. Leave the text available for edits.
    focus.hidden=true
    layout.hidden=true
    holder.classList.add('match-wait')
    $('#matches').replaceChildren()
    $('#forks').replaceChildren()
    panel.replaceChildren()
    drawField([],base)
    $('#match-count').textContent=''
  }
  function display(next='',inspect=''){
    const home=base,dates=s.allCalls||(s.weight.call??baseWeight('call'))?sundays(home.zone,s.call):[]
    $('#origin').innerHTML=labels.base+' · '+esc(home.name)+icon('chevron-down',17)
    $('#lang-list').textContent=s.langs.map(language).join(', ')||tiers[0]
    $('#relative').disabled=Boolean(+s.budget&&+s.max)
    $('#cost-hint').hidden=$('#relative').disabled||!!s.relative
    $$('[data-quality]').forEach(b=>b.ariaPressed=String((s.weight[b.dataset.quality]??baseWeight(b.dataset.quality))>0))
    const assumptions={cold:average+' · '+s.cold+'–'+s.hot+' °C',relative:$('#relative').disabled?labels.limit:relativeOptions[s.relative]}
    for(const [k,text] of Object.entries(assumptions)){
      const el=$('#life-receipt [data-adjust='+k+']')
      if(el)el.firstChild.textContent=text+' '
    }
    const baseline=cities.filter(p=>p!==home&&!(s.excludeKyoto&&p.id==='kyoto')&&(!s.abroad||parent(p)!==parent(home))).map(p=>evaluate(p,dates,home)).filter(Boolean).sort(compareFits)
    focus.hidden=false
    layout.hidden=false
    holder.classList.remove('match-wait')
    if(s.searching&&(!baseline.length||baseline.some(v=>!v.lines.length)||baseline.every(v=>v.lines.every(l=>l.ok===null)))){
      pause()
      // Keep advanced filters reachable if someone manually disabled the
      // last active preference, or their own restrictions excluded everyone.
      layout.hidden=false
      $('#match-count').textContent=t('Aucun critère comparable. Ajuste tes choix.','No comparable criteria. Adjust your filters.','Sin criterios comparables. Ajusta tus filtros.')
      $('#jump-results').textContent=labels.weights
      if($('#life-conclusion'))$('#life-conclusion').textContent=$('#match-count').textContent
      return
    }
    const candidate=baseline.find(r=>r.p.id==='kyoto')
    // A national proxy can sort broad possibilities but cannot prove a
    // service is available at a particular address in the scene.
    const national=new Set(['health','homicide','school','air','renewables','net','language','job','cost'])
    const evidence=({key,ok,detail,source})=>{
      const country=national.has(key)
      const area=country?parent(candidate.p).name+' · '+t('pays','country','país')+' · ':''
      const note=key==='net'?t('Demande un test de débit dans la pièce où tu travaillerais.','Ask for a speed test in the room where you would work.','Pide una prueba de velocidad en la habitación donde trabajarías.'):
        country?t('Repère national','National reference','Referencia nacional')+' · '+detail:detail
      return {key,ok:country?null:ok,detail:note,source:area+source,
        label:key==='net'?t('Wi-Fi du logement','Home internet','Internet en casa'):criterion[key]}
    }
    const snapshot={
      origin:s.userOrigin||home.id!=='paris'?home.id:null,goal:s.goal,style:plan.style,
      currency:plan.currency,max:+s.max||null,budget:+s.budget||null,dayYen:s.dayYen||null,
      blocked:!candidate,criteria:(candidate?.lines||[]).map(evidence)
    }
    // Offer the Kyoto trial only when asked for, or when nothing requested
    // speaks against it. Someone looking for the sea should not see it first.
    const suits=candidate?.lines.length&&candidate.lines.every(l=>l.ok!==false)
    panel.innerHTML=s.searching&&(s.selectedKyoto||suits)?kyotoInvitation(snapshot,s.selectedKyoto):''
    if($('#try-kyoto'))$('#try-kyoto').onclick=()=>{
      if(!recordKyotoMatch(snapshot))notify(t('Profil conservé dans cet onglet seulement.','Profile kept only in this tab.','Perfil guardado solo en esta pestaña.'))
      go('place','kyoto',false,{full:1})
    }
    switchPanel()
    const choices=pivots(baseline)
    const active=choices.find(c=>c.key===decisive)
    if(!active)decisive=''
    const all=active?.order||baseline
    const perfect=all.filter(row=>row.lines.length&&row.lines.every(x=>x.ok===true))
    const clean=all.filter(row=>row.lines.length&&row.lines.every(x=>x.ok!==false)).length
    const conclusion=$('#life-conclusion')
    if(conclusion)conclusion.textContent=all[0]?.lines.length?
      perfect.length?t(`${perfect.length} villes sur ${all.length} répondent à tout ce que j’ai pu vérifier`,`${perfect.length} of ${all.length} cities meet everything I could check`,`${perfect.length} de ${all.length} ciudades cumplen todo lo que he podido comprobar`):
      clean?t(`${clean} villes sur ${all.length} sans point contraire. Il reste des choses à vérifier sur place.`,`${clean} of ${all.length} cities with nothing against them. Some points still need checking on the spot.`,`${clean} de ${all.length} ciudades sin nada en contra. Quedan cosas por comprobar allí.`):
      t('Aucune ville ne répond à tout. Voici les plus proches.','No city meets everything. These come closest.','Ninguna ciudad lo cumple todo. Estas son las más cercanas.'):
      t('Aucune comparaison possible avec ces critères','No comparison available for these criteria','No hay comparación posible con estos criterios')
    const groups=alternatives(all)
    const options=new Map([['',all],['ok',perfect],...groups])
    if(fork!==next)limit=batch
    fork=options.get(next)?.length?next:''
    const subset=options.get(fork)
    const picked=subset.find(r=>r.p.id===inspect)
    const list=picked?[picked]:subset
    drawField(subset,home,picked?.p.id)
    $('#match-count').textContent=list.length+' '+(list.length===1?t('destination','destination','destino'):n.trip.toLocaleLowerCase(lang))
    $('#profile-jump').textContent=t('Départ','From','Desde')+' · '+base.name+' ↘'
    $('#jump-results').textContent=t('Voir les résultats','See results','Ver resultados')+' · '+list.length
    const filter=(key,name)=>`<button class="chip" data-fork="${key}" aria-pressed="${fork===key}">${name} <b>${options.get(key).length}</b></button>`
    $('#forks').innerHTML=all.length?`<div class="wrap">${filter('',t('Toutes','All','Todas'))}${perfect.length?filter('ok',exact):''}
      ${groups.size?`<small>${t('Un seul compromis','Just one trade-off','Una sola concesión')}</small>${[...groups.keys()].map(k=>filter(k,k==='cost'&&s.relative&&!(+s.budget&&+s.max)?t('Prix nationaux','National prices','Precios nacionales'):criterion[k])).join('')}`:''}</div>`:''
    $$('[data-fork]').forEach(b=>b.onclick=()=>{
      const key=b.dataset.fork
      display(key)
      $('[data-fork="'+key+'"]').focus({preventScroll:true})
    })
    if(active){
      $('#forks').insertAdjacentHTML('beforeend',`<button class="text accent" id="pivot-undo">${t('En premier','First priority','Primero')} · ${criterion[active.key]} · ${undo} ×</button>`)
      $('#pivot-undo').onclick=()=>{decisive='';display();jump('#match-count')}
    }
    if(picked){
      $('#forks').insertAdjacentHTML('beforeend',`<div class="spread wrap" id="picked-city" tabindex="-1"><small>${t('Ville examinée','Selected city','Ciudad seleccionada')} · ${esc(picked.p.name)}</small>
        <button id="leave-city" class="text accent">${t('Retour au classement','Back to results','Volver a los resultados')} ×</button></div>`)
      $('#leave-city').onclick=()=>{display(fork);jump('#match-count')}
    }
    $('#matches').innerHTML=list.slice(0,limit).map(({p,lines,at,ok,km,ratio},index)=>{
      const hit=lines.filter(l=>l.ok)
      const unresolved=lines.filter(l=>l.ok===null).map(l=>criterion[l.key])
      const fail=lines.filter(l=>l.ok===false)
      const requested=key=>key==='climate'?s.cold+'–'+s.hot+' °C':key==='language'?s.langs.map(language).join(', '):''
      const preference=key=>requested(key)?' · '+tiers[2]+' '+esc(requested(key)):''
      const overview=index===0
      const other=all[0].p
      const price=lines.find(l=>l.key==='cost')
      const priceOnly=!!s.relative&&!(+s.budget&&+s.max)
      const matched=l=>l.key==='cost'&&priceOnly?t('Prix nationaux','National prices','Precios nacionales'):criterion[l.key]
      return `<article class="match ${overview?'spotlight':''}"><div class="portrait">${photo(p,'',overview)}${mark(p)}
        <div class="choice-city"><small>${esc(parent(p).name)} · ${numeric(km,0)} km</small><button data-open="${p.id}"><h3>${esc(p.name)}</h3>${icon('arrow-up-right',19)}</button></div></div>
        <div class="stack">
        ${!lines.length?`<small>${t('Aucun critère mesurable. Tri par distance.','No measurable criteria. Sorted by distance.','Sin criterios medibles. Orden por distancia.')}</small>`:''}
        <div class="wrap fits">${hit.map(l=>`<small class="fit">${icon('check',14)} ${matched(l)}</small>`).join('')}</div>
        ${fail.length?`<small class="match-barrier">${t('Ce qui coince','What gets in the way','Qué dificulta el cambio')}</small>
          ${fail.map(l=>`<small class="negative">${l.key==='cost'?labels.basket:criterion[l.key]} · ${esc(l.detail)}${preference(l.key)}</small>`).join('')}`:''}
        ${unresolved.length?`<small>${status(null)} · ${unresolved.join(', ')}</small>`:''}
        ${price?.ok!==false&&price&&+s.max&&+s.budget?`<small>${labels.basket} · ${esc(price.detail)}</small>`:''}
        ${overview?highlights(p,lines,ratio):''}
        ${overview&&(s.goal==='work'||s.job||s.relative||+s.budget)?nextChecks(p,ratio):''}
        <details><summary>${labels.reason}</summary><div class="stack">
          ${overview?'':highlights(p,lines,ratio)}
          ${!overview||!(s.goal==='work'||s.job||s.relative||+s.budget)?nextChecks(p,ratio):''}
          ${lines.some(l=>l.key==='climate')?tempYear(p):''}
          ${lines.map(l=>`<small><b class="${l.ok?'accent':l.ok===false?'negative':''}">${criterion[l.key]} · ${status(l.ok)}</b> · ${tiers[l.w]}<br>${esc(l.detail)}<br>${esc(l.source)}</small>`).join('')}
          <small>${s.scope==='verified'?labels.verified:labels.flags} · ${proof}</small>
          ${s.allCalls||lines.some(l=>l.key==='call')?`<small>${criterion.call} · ${s.call} h · ${esc(home.name)}</small>
          <div class="flex"><div class="matrix">${at.map(time=>`<i class="${time>='08:00'&&time<'22:00'?'ok':''}" title="${time}"></i>`).join('')}</div><small>${ok}/12</small></div>`:''}
          <button class="text" data-live="${p.id}" data-origin="${home.id}">${icon('sunrise',17)}${t('Rythme quotidien','Daily rhythm','Ritmo diario')}</button>
          <button class="text" data-hub="${p.id}">Connect ↗</button>
        </div></details>
        <div class="wrap choices-actions"><button class="text accent" data-nav="reperage" data-id="${p.id}">${icon('map-pinned',17)}${intention()==='visit'?t('Préparer mes vacances','Plan my holiday','Preparar mis vacaciones'):t('Faire un repérage','Try this city','Preparar mi visita')}</button>
        ${street(p.id)?`<button class="text accent" data-city-walk="${p.id}">${walk} →</button>`:''}<button class="text accent" data-pair="${p.id}">${t('Comparer les budgets','Compare budgets','Comparar presupuestos')} →</button>
        <button class="text" data-try-city="${p.id}">${trial} ↗</button>
        ${pair.button(p.id)}
        <button class="text" data-duo="${p.id}">${n.compare}</button>
        ${other!==p?`<button class="text" data-vs="${p.id}">${icon('scale',16)}${t('Comparer avec','Compare with','Comparar con')} ${esc(other.name)}</button>`:''}</div>
        </div></article>${overview?pathsAcross(subset,p.id):''}${overview&&!fork&&!picked&&all.length>1?pivotPanel(choices,active,baseline):''}`
    }).join('')||`<p class="surface">${t('Aucun résultat. Vérifie le périmètre, le métier et tes priorités.','No results. Check scope, sector and priorities.','Sin resultados. Revisa el ámbito, el sector y tus prioridades.')}</p>`
    const openKyoto=$('#matches [data-open=kyoto]')
    if(openKyoto&&s.searching)openKyoto.addEventListener('click',()=>recordKyotoMatch(snapshot))
    $$('[data-path]').forEach(b=>b.onclick=()=>{
      const id=b.dataset.path
      display(fork,id)
      jump('#picked-city')
    })
    if(list.length>limit){
      $('#matches').insertAdjacentHTML('beforeend',`<button class="pill" id="further">+ ${t('Voir plus','Show more','Ver más')}</button>`)
      $('#further').onclick=()=>{limit+=batch;display(fork);$$('.match')[limit-batch].querySelector('[data-open]').focus()}
    }
    if($('#pivot-adjust'))$('#pivot-adjust').onclick=()=>$('#tune').click()
    const coldChange=value=>{
      s.cold=value
      $('#cold').value=value;$('#out-cold').textContent=value
      decisive='';preview='';display()
    }
    if($('#winter-trial'))$('#winter-trial').onclick=e=>{
      previousCold=s.cold
      coldChange(+e.currentTarget.dataset.low)
      $('#pivot-try')?.focus({preventScroll:true})
      $('#pivot')?.scrollIntoView({block:'center'})
    }
    if(previousCold!==null){
      $('#forks').insertAdjacentHTML('beforeend',`<button class="text accent" id="winter-undo">${t('Rétablir mon hiver','Restore my winter setting','Restablecer mi invierno')} · ${previousCold} °C ×</button>`)
      $('#winter-undo').onclick=()=>{const value=previousCold;previousCold=null;coldChange(value);jump('#match-count')}
    }
    if($('#pivot-select'))$('#pivot-select').onchange=e=>{preview=e.target.value;display();$('#pivot-select').focus({preventScroll:true})}
    if($('#pivot-try'))$('#pivot-try').onclick=e=>{
      preview=e.currentTarget.dataset.key
      decisive=active?'':preview
      display();jump('#match-count')
    }
    $$('[data-try-city]',holder).forEach(b=>b.onclick=()=>go('place',b.dataset.tryCity,false,{scene:'trial'}))
    $$('[data-city-walk]',holder).forEach(b=>b.onclick=()=>go('place',b.dataset.cityWalk,false,{scene:'street'}))
    pair.bind()
    $$('#matches [data-adjust]').forEach(b=>b.onclick=()=>adjust(b.dataset.adjust))
    $$('#matches [data-sector]').forEach(b=>b.onclick=()=>go('work',b.dataset.sector))
    $$('[data-hub]').forEach(b=>b.onclick=()=>go('community',b.dataset.hub))
    $$('[data-duo]').forEach(b=>b.onclick=()=>go('compare',home.id,false,{to:b.dataset.duo}))
    $$('[data-pair]').forEach(b=>b.onclick=()=>go('compare',home.id,false,{to:b.dataset.pair}))
    $$('[data-vs]').forEach(b=>b.onclick=()=>go('compare',all[0].p.id,false,{to:b.dataset.vs}))
  }
  const jump=selector=>{$(selector).focus({preventScroll:true});$(selector).scrollIntoView({block:'start'})}
  function adjust(key){
    const node=$('#'+key)
    node.closest('details')?.setAttribute('open','')
    jump(node.disabled?'#max':'#'+key)
  }
  $('#jump-results').onclick=()=>jump('#match-count')
  $('#profile-jump').onclick=()=>jump('#calculator')
  $('#abroad').onchange=e=>{s.abroad=e.target.checked;display()}
  $('#method').onclick=()=>popup(labels.explain,`<div class="stack"><p>${proof}</p><p>${method}</p><p>${labels.flags}</p>
   <details><summary>${n.source}</summary>${['climate','languages','ppp','fx','jobless','net','homicide','school','health','air','renewables'].map(citation).join('')}</details></div>`)
  if($('#copy-life'))$('#copy-life').onclick=()=>{
    s.budget=currentBudget.total
    s.max=spendable
    $('#budget').value=s.budget;$('#max').value=s.max
    notify(t('Dépenses hors installation. Plafond après épargne et hausse prévue.','Spending excludes moving costs. Cap after savings and expected cost increase.','Gastos sin mudanza. Límite tras el ahorro y la subida prevista.'))
    display()
  }
  $('#life').onclick=()=>go('compare',plan.origin)
  $('#origin').onclick=()=>search(p=>{base=p;plan.origin=p.id;s.userOrigin=true;display()},{title:labels.base,pool:cities})
  $('#tune').onclick=()=>{$('#priorities').open=true;jump('#priorities summary')}
  $('#relative').onchange=e=>{s.relative=e.target.value;display()}
  $('#goal').onchange=e=>{s.goal=e.target.value;weights();display()}
  $('#family').onchange=e=>{plan.style=e.target.value;weights();display()}
  $('#scope').onchange=e=>{s.scope=e.target.value;allowances();display()}
  $('#profession').oninput=e=>{s.job=e.target.value;display()}
  $('#industry').onchange=e=>{s.required=e.target.checked;display()}
  $('#every').onchange=e=>{s.allCalls=e.target.checked;display()}
  $$('[data-speech]').forEach(el=>el.onclick=()=>{
    const k=el.dataset.speech
    if(s.langs.includes(k))s.langs=s.langs.filter(code=>code!==k)
    else s.langs.push(k)
    if(s.searching&&s.weight.language==null){s.weight.language=2;weights()}
    el.ariaPressed=String(s.langs.includes(k));display()
  })
  for(const k of ['cold','hot','light','call','budget','max'])$('#'+k).oninput=e=>{
    if(k==='cold'||k==='hot')previousCold=null
    const key={cold:'climate',hot:'climate',light:'light'}[k]
    if(key&&s.searching&&s.weight[key]==null){s.weight[key]=3;weights()}
    s[k]=e.target.validity.valid&&e.target.value!==''?+e.target.value:''
    if(s.cold>s.hot){
      const other=k==='cold'?'hot':'cold'
      s[other]=s[k]
      $('#'+other).value=s[k]
      $('#out-'+other).textContent=s[k]
    }
    if($('#out-'+k))$('#out-'+k).textContent=s[k]
    display()
  }
  attachSearch({s,criterion,labels,purposes,adjust,relativeOptions,pause,sync(){
    seeMap=false
    if(db[plan.origin]?.zone)base=db[plan.origin]
    previousCold=null;decisive='';preview='';limit=batch
    for(const k of ['cold','hot','budget','max','goal','relative']){
      $('#'+k).value=s[k]
      if($('#out-'+k))$('#out-'+k).textContent=s[k]
    }
    $('#family').value=plan.style
    $('#abroad').checked=!!s.abroad
    $('#profession').value=s.job
    $$('[data-speech]').forEach(el=>el.ariaPressed=String(s.langs.includes(el.dataset.speech)))
    weights();display()
  }})
  weights();allowances()
  if(!phrase)display()
  if(phrase){
    const words=$('#life-words',holder)
    words.value=phrase
    words.oninput()
    words.form.requestSubmit()
  }
}
