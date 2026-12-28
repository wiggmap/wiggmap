import {$,$$,t,lang,esc,icon,names as n,photo,button,cities,db,mark,parent,store,fmt} from './catalog.js'
import {climate,numeric,citation} from './facts.js'
import {arc,distance} from './planet.js'

export const seasonsTitle=t('Un an à 20 °C','A year at 20°C','Un año a 20 °C')
const month=(m,format='long')=>new Intl.DateTimeFormat(lang,{month:format,timeZone:'UTC'}).format(Date.UTC(2020,m,1))
const span=t('Tolérance','Tolerance','Margen')
const pin=t('Fixer une escale','Pin a stop','Fijar escala')
const short=t('Moins de kilomètres','Shorter trip','Menos kilómetros')
const exact=t('Au plus près des degrés','Closest temperature','Temperatura más cercana')
const pair=t('Deux villes max.','Up to two cities','Dos ciudades máx.')
const settledRule=t('Un seul aller-retour au maximum. Chaque séjour dure au moins trois mois consécutifs, y compris à cheval sur le Nouvel An. Priorité au nombre de mois dans la marge, puis à l’écart moyen, puis aux kilomètres. Une seule ville peut gagner.',
 'At most one round trip. Each stay lasts at least three consecutive months and may span New Year. We maximize months in range, then minimize mean temperature error, then distance. A single city can win.',
 'Como máximo un viaje de ida y vuelta. Cada estancia dura al menos tres meses seguidos y puede cruzar el Año Nuevo. Se maximizan los meses dentro del margen, luego se minimizan la desviación media y la distancia. Puede ganar una sola ciudad.')
const notes=t('La température est la moyenne du mois, nuits comprises. Elle provient des stations NOAA en 1991–2020. À défaut de valeur dans la marge, la ville la plus proche de la cible est indiquée en orange. L’escale fixée est toujours conservée.',
 'The monthly mean includes nights, using 1991–2020 NOAA station records. Where no city falls within the chosen range, the closest available temperature is shown in amber. A pinned stop always stays.',
 'La media mensual incluye las noches y procede de estaciones NOAA de 1991 a 2020. Si ningún destino entra en el margen, se muestra en ámbar la temperatura disponible más cercana. Una escala fijada siempre se mantiene.')
const math=t('Le trajet court minimise les kilomètres cumulés, retour compris, parmi les villes disponibles dans la marge. Le mode précis réduit d’abord les écarts de température. Calcul à vol d’oiseau entre repères arrondi au kilomètre. Frontières, visas et liaisons réelles à vérifier.',
 'The short route minimizes total distance including the return among eligible cities in range. Precision mode first minimizes temperature differences. Great-circle legs rounded to the nearest kilometre. Verify borders, visas and actual connections.',
 'La ruta corta minimiza los kilómetros con la vuelta entre ciudades dentro del margen. El modo preciso reduce primero las diferencias térmicas. Distancias en línea recta redondeadas al kilómetro. Comprueba fronteras, visados y conexiones reales.')
const temperature=v=>numeric(v)+' °C'
const currentMonth=()=>new Date().getUTCMonth()
const measured=()=>cities.filter(c=>climate(c)).sort((a,b)=>a.id<b.id?-1:1)
let graph
function distances(pool){
  if(!graph)graph=pool.map(a=>pool.map(b=>distance(a,b)))
  return graph
}
// Layered shortest cycle. Hold a candidate of the smallest layer fixed, solve
// the chain and close it. The integer cost puts distance before tenths of °C.
// The maximum annual error in this catalog fits strictly below 100000.
export function solveCycle(layers,km){
  const first=layers.reduce((i,layer,j)=>layer.length<layers[i].length?j:i,0)
  const n=layers.length
  let best=Infinity,order
  for(const start of layers[first]){
    let queue=[{row:start,cost:start.gap,prev:null}]
    for(let i=1;i<n;i++){
      const rows=layers[(first+i)%n]
      queue=rows.map(row=>{
        let cost=Infinity,prev
        for(const candidate of queue){
          const value=candidate.cost+100000*km[candidate.row.index][row.index]+row.gap
          if(value<cost){cost=value;prev=candidate}
        }
        return {row,cost,prev}
      })
    }
    for(const end of queue){
      const cost=end.cost+100000*km[end.row.index][start.index]
      if(cost>=best)continue
      best=cost;order=[]
      let back=end
      for(let i=n-1;i>=0;i--){
        order[(first+i)%n]=back.row
        back=back.prev
      }
    }
  }
  return {order,km:Math.floor(best/100000)}
}
// One circular stay per city. Prefix sums let us evaluate every split without
// allocating a calendar per candidate. One missed month outweighs all 12 gaps.
export function solveSeasons(rows,km,pinned=-1,start=0,limit=Infinity){
  const size=km.length
  const sums=km.map((_,i)=>{
    const a=[0]
    for(let m=0;m<24;m++){
      const r=rows[m%12][i]
      a.push(a[m]+r.gap+(r.inside?0:100000))
    }
    return a
  })
  let score=Infinity,best
  for(let i=0;i<size;i++){
    const a=sums[i]
    if((pinned<0||i===pinned)&&(a[12]<score||(a[12]===score&&best.km>0))){
      score=a[12]
      best={i,j:i,from:0,len:12,km:0}
    }
    for(let j=i+1;j<size;j++){
      if(pinned>=0&&pinned!==i&&pinned!==j)continue
      const b=sums[j],trip=km[i][j]+km[j][i]
      if(trip>limit)continue
      for(let from=0;from<12;from++){
        const fixed=b[12]-a[from]+b[from]
        for(let len=3;len<=9;len++){
          if(pinned>=0&&(((start-from+12)%12<len?i:j)!==pinned))continue
          const value=fixed+a[from+len]-b[from+len]
          if(value<score||(value===score&&trip<best.km)){
            score=value
            best={i,j,from,len,km:trip}
          }
        }
      }
    }
  }
  const order=rows.map((r,m)=>r[(m-best.from+12)%12<best.len?best.i:best.j])
  return {order,km:best.km}
}
export function annualRoute({temp,band,id,start,precise,pair,limit}){
  const pool=measured(),km=distances(pool)
  const calendar=Array.from({length:12},(_,m)=>pool.map((p,index)=>{
      const value=climate(p).months[m]
      const gap=Math.abs(Math.round(value*10)-temp*10)
      return {p,index,value,gap,inside:gap<=band*10}
  }))
  const pinned=pool.findIndex(p=>p.id===id)
  const result=pair?solveSeasons(calendar,km,pinned,start,limit):solveCycle(calendar.map((rows,m)=>{
    if(pinned>=0&&m===start)return [rows[pinned]]
    const minimum=Math.min(...rows.map(r=>r.gap))
    return rows.filter(r=>r.gap===minimum||(!precise&&r.inside))
  }),km)
  result.count=pool.length
  result.inRange=result.order.filter(r=>r.inside).length
  result.error=result.order.reduce((s,r)=>s+r.gap,0)/120
  return result
}
function parse(url){
  const value=(key,lo,hi,fallback)=>{
    const raw=url.get(key),v=Number(raw)
    return raw!==null&&raw!==''&&Number.isInteger(v)&&v>=lo&&v<=hi?v:fallback
  }
  const m=value('m',0,11,currentMonth()),band=value('band',1,4,2)
  const p=db[url.get('id')]
  return {m,temp:value('temp',-5,32,20),band:[1,2,4].includes(band)?band:2,precise:url.get('pace')==='exact',pair:url.get('pace')==='pair',
    id:p&&climate(p)?p.id:'',start:value('start',0,11,m),limit:value('limit',0,40032,Infinity)}
}
export function storedRoute(){
  const raw=store.read('season',null)
  if(typeof raw!=='string')return null
  return parse(new URLSearchParams(raw))
}
function params(s){
  const values={m:s.m,temp:s.temp,band:s.band,pace:s.pair?'pair':s.precise?'exact':'short'}
  if(Number.isFinite(s.limit))values.limit=s.limit
  if(s.id){values.id=s.id;values.start=s.start}
  return values
}
export function seasonalPlan(query){
  const s=parse(query)
  if(!s.pair)return null
  const route=annualRoute(s)
  return {params:params(s),ids:route.order.map(r=>r.p.id)}
}
export function routeLink(){
  const s=storedRoute()
  if(!s)return ''
  return `<section class="surface spread wrap"><h3>${headline(s.temp)}</h3>
    <div class="wrap"><button id="unsave-season" class="text">${n.remove}</button>
    <a class="pill" href="?lang=${lang}&amp;view=seasons&amp;${esc(new URLSearchParams(params(s)).toString())}">${n.open} ↗</a></div></section>`
}
function headline(temp){
  return t('Un an à','A year at','Un año a')+' <em>'+temperature(temp)+'.</em>'
}

let positions=[],legs=[],chosen=null
export function drawSeason(model){
  const labels=$('#pins').children,seen=[]
  let path='',markers=''
  for(const line of legs){
    let visible=false
    for(const p of line){
      const [x,y,z]=model.xy(p)
      if(z>0)path+=(visible?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)
      visible=z>0
    }
  }
  const tracks=`<path d="${path}" fill="none" stroke="#071d2cbf" stroke-width="4"/><path d="${path}" fill="none" stroke="#bffff1" stroke-width="1.7" stroke-dasharray="4 4"/>`
  for(let i=0;i<positions.length;i++){
    const p=positions[i].p,el=labels[i]
    if(!el)return
    const [x,y,z]=model.xy(p),size=model.size,left=x>size*.6,cx=x+(left?-61:61)
    if(z>.01)markers+='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="3.6" stroke="#092438" stroke-width="1.5" fill="#90ffda"/>'
    el.hidden=z<.15||x<10||x>size-10||y<20||y>size-20||seen.some(([a,b])=>Math.abs(a-cx)<115&&Math.abs(b-y)<40)
    if(el.hidden)continue
    el.classList.toggle('left',left)
    el.style.left=x+'px';el.style.top=y+'px'
    seen.push([cx,y])
  }
  $('#paths').innerHTML=tracks+markers
}

export function seasons({stage,earth,search,popup,go,notify}){
  const s=parse(new URL(location.href).searchParams)
  let result,precise,compact,settled
  const label=t('Une année en mouvement','A year in motion','Un año en movimiento')
  const target=t('Moyenne souhaitée','Target mean','Media deseada')
  const archive=t('Moyennes mensuelles','Monthly means','Medias mensuales')
  const outside=t('Hors marge','Outside range','Fuera del margen')
  const saved=t('Parcours enregistré','Route saved','Ruta guardada')
  stage.innerHTML=`<div class="season-design"><section class="season-controls">
    <div class="spread"><div class="eyebrow">${label}</div><div class="flex">${button('share','share-2',n.link)}
    <button class="round" id="season-info" aria-label="${n.source}">${icon('info')}</button></div></div>
    <h1 id="year-title"></h1>
    <label class="sr-season" for="degrees">${target}</label>
    <div class="temp-slider"><span>−5°</span><input id="degrees" min="-5" max="32" value="${s.temp}" type="range"><span>32°</span></div>
    <div class="spread wrap"><div class="wrap" aria-label="${span}" role="group">${[1,2,4].map(v=>`<button class="chip" data-band="${v}">± ${v}°</button>`).join('')}</div>
    <select id="pace" aria-label="${t('Priorité','Priority','Prioridad')}"><option value="short">${short}</option><option value="pair">${pair}</option><option value="exact">${exact}</option></select></div>
    <div id="weather-post" aria-live="polite"></div>
    <div id="season-links" class="spread wrap"></div>
    </section>
    <div class="orbit-buttons flex"><button class="pill" id="fixed">${icon('map-pin',16)}${pin}</button>
     <button id="fit-path" class="round" aria-label="${t('Recentrer','Recenter','Centrar')}">${icon('crosshair',19)}</button></div></div>
    <section class="season-year">
    <div class="spread wrap"><div id="stats-year" class="wrap"></div>
     <button class="text" id="save-season">${icon('bookmark',16)}${n.saved}</button></div>
    <div id="year-months"></div>
    <div class="spread wrap"><small id="mileage"></small>
    <small>${archive} · NOAA 1991–2020</small></div>
    <div id="change-year" class="spread wrap"></div>
    <div class="wrap" id="range-limit">
      <label for="km-limit">${t('Aller-retour maximal','Round-trip limit','Límite de ida y vuelta')} · km</label>
      <input id="km-limit" type="number" step="1" min="0" max="40032" inputmode="numeric" placeholder="${t('Sans limite','No limit','Sin límite')}" value="${Number.isFinite(s.limit)?s.limit:''}">
      <button class="text" id="unlimited">${t('Sans limite','No limit','Sin límite')}</button>
    </div></section>`
  $('#pace').value=params(s).pace
  function present(){
    const {p,value,inside}=result.order[s.m]
    chosen=p
    const url=new URL(location.href)
    url.search=new URLSearchParams({lang,view:'seasons',...params(s),...(url.searchParams.has('lite')?{lite:''}:{})})
    history.replaceState(history.state,'',url)
    document.title=temperature(s.temp)+' · '+p.name+' · WiggMap'
    $('#year-title').innerHTML=headline(s.temp)
    $$('[data-band]').forEach(b=>b.ariaPressed=String(+b.dataset.band===s.band))
    $('#weather-post').innerHTML=`<div class="season-photo">${photo(p)}
      <div class="spread"><div class="month-word"><button class="round" id="past-month" aria-label="${month((s.m+11)%12)}">${icon('chevron-left',17)}</button><b>${month(s.m)}</b>
      <button class="round" id="future-month" aria-label="${month((s.m+1)%12)}">${icon('chevron-right',17)}</button></div>${mark(p)}</div>
      <div class="spread wrap"><div><small>${esc(parent(p).name)}</small><button data-open="${p.id}">${esc(p.name)} ↗</button></div>
      <div class="season-number ${inside?'accent':'negative'}">${temperature(value)}</div></div></div>`
    if(!inside)$('#weather-post .season-number').insertAdjacentHTML('beforeend','<small class="block">'+outside+'</small>')
    $('#season-links').innerHTML=`<button class="text" data-read="${p.lead?p.id:parent(p).id}">${icon('book-open',16)}${p.lead?n.read:n.guide}</button>
      <button class="text accent" data-live="${p.id}" data-season-month="${s.m+1}">${n.live} ↗</button>
      <button class="text" id="season-money">WiggLife ↗</button><button class="text" id="season-talk">Connect ↗</button>`
    $('#season-talk').onclick=()=>go('community',p.id)
    $('#season-money').onclick=()=>{
      if(s.pair)return go('compare',s.id,false,params(s))
      const other=result.order.slice(s.m+1).concat(result.order.slice(0,s.m)).find(r=>r.p!==p)?.p
      go('compare',p.id,false,other?{to:other.id}:{})
    }
    $('#fixed').innerHTML=icon('map-pin',16)+(s.id?esc(db[s.id].name)+' · '+month(s.start,'short')+' ×':pin)
    $('#past-month').onclick=()=>step((s.m+11)%12,'past-month')
    $('#future-month').onclick=()=>step((s.m+1)%12,'future-month')
    const count=new Set(result.order.map(r=>r.p)).size
    const places=count===1?n.city:n.cities
    $('#stats-year').innerHTML=`<b>${fmt(result.km)} km</b> <span>· ${count} ${places.toLowerCase()} · ${result.inRange}/12 ${t('dans la marge','in range','en el margen')}</span>`
    $('#year-months').innerHTML=result.order.map((r,i)=>`<button data-period="${i}" aria-label="${esc(month(i)+' · '+r.p.name+' · '+temperature(r.value)+(r.inside?'':' · '+outside))}" aria-pressed="${s.m===i}" class="${r.inside?'':'outside'}">
      <small>${month(i,'short')}</small><strong>${numeric(r.value)}°</strong><span>${esc(r.p.name)}</span></button>`).join('')
    $$('[data-period]').forEach(b=>b.onclick=()=>step(+b.dataset.period))
    const difference=s.pair?0:precise.km-compact.km
    $('#mileage').textContent=(s.pair?pair:s.precise?exact:short)+' · '+t('Écart moyen','Mean deviation','Desviación media')+' '+temperature(result.error)+(difference>0?' · '+fmt(difference)+' km '+t('de différence entre les deux parcours','between the two routes','de diferencia entre las rutas'):'')
    const bases=[...new Set(settled.order.map(row=>row.p))]
    const split=bases.map(city=>esc(city.name)+' · '+settled.order.filter(r=>r.p===city).length+' '+t('mois','mo.','meses')).join('  /  ')
    $('#range-limit').hidden=!s.pair
    $('#change-year').innerHTML=`<div aria-live="polite"><div class="eyebrow">${t('Un aller-retour maximum','One round trip at most','Como máximo una ida y vuelta')}</div>
     <h2>${split}</h2><small>${s.pair?settledRule:fmt(settled.km)+' km · '+settled.inRange+'/12 '+t('mois dans la marge','months in range','meses dentro del margen')}</small></div>
     <button id="try-pair" class="pill">${s.pair?t('Chiffrer mon année','Budget my year','Calcular mi año'):t('Essayer ce rythme','Try this pace','Probar este ritmo')} ${icon('arrow-right',16)}</button>`
    $('#try-pair').onclick=()=>{
      if(s.pair)return $('#season-money').click()
      $('#pace').value='pair';choose()
      $('#year-months').scrollIntoView({block:'center'})
      $('#try-pair').focus({preventScroll:true})
    }
    positions=[result.order[s.m],...result.order.filter(r=>r.p!==p)].filter((r,i,rows)=>rows.findIndex(x=>x.p===r.p)===i)
    legs=result.order.flatMap(({p},i)=>{
      const other=result.order[(i+1)%12].p
      return p===other?[]:[arc(p,other)]
    })
    $('#pins').innerHTML=positions.map((r,i)=>`<button class="${i?'':'selected'}" data-month-index="${i?result.order.indexOf(r):s.m}">${esc(r.p.name)}</button>`).join('')
    $$('[data-month-index]').forEach(b=>b.onclick=()=>step(+b.dataset.monthIndex))
    earth.highlight=parent(p).value
    earth.fly(p,1.05,820)
  }
  function step(m,key){
    s.m=m;present()
    if(!key&&$('#weather-post').getBoundingClientRect().top<0)$('#weather-post').scrollIntoView({block:'center'})
    $(key?'#'+key:'[data-period="'+m+'"]').focus({preventScroll:true})
  }
  function choose(){
    s.pair=$('#pace').value==='pair'
    s.precise=$('#pace').value==='exact'
    result=s.pair?settled:s.precise?precise:compact
    present()
  }
  function compute(){
    compact=annualRoute({...s,pair:false,precise:false})
    precise=annualRoute({...s,pair:false,precise:true})
    settled=annualRoute({...s,pair:true})
    choose()
  }
  $('#season-info').onclick=()=>popup(n.source,`<div class="stack"><p>${s.pair?settledRule:notes}</p><p>${math}</p>
   <b>${result.count} / ${cities.length} · ${n.cities}</b>
   <p>${esc(chosen.name)} · ${esc(climate(chosen).name)} · ${numeric(climate(chosen).distance)} km · ${climate(chosen).samples[s.m]}/30</p>${citation('climate')}</div>`)
  let requested
  $('#degrees').oninput=e=>{
    s.temp=+e.target.value
    if(!requested)requested=requestAnimationFrame(()=>{
      requested=0
      if(e.target.isConnected)compute()
    })
  }
  $('#pace').onchange=choose
  const limit=$('#km-limit')
  limit.onchange=()=>{
    if(limit.validity.valid)return
    limit.value=Number.isFinite(s.limit)?s.limit:''
    $('#try-pair').disabled=false
  }
  limit.oninput=()=>{
    if(!limit.validity.valid){limit.reportValidity();$('#try-pair').disabled=true;return}
    s.limit=limit.value===''?Infinity:+limit.value
    settled=annualRoute({...s,pair:true})
    choose()
  }
  $('#unlimited').onclick=()=>{limit.value='';limit.oninput();limit.focus()}
  $$('[data-band]').forEach(b=>b.onclick=()=>{s.band=+b.dataset.band;compute()})
  $('#fit-path').onclick=()=>earth.fly(chosen,1.05,500)
  $('#fixed').onclick=()=>{
    if(s.id){s.id='';compute();return}
    search(p=>{s.id=p.id;s.start=s.m;compute()},{title:pin+' · '+month(s.m),pool:measured()})
  }
  $('#save-season').onclick=()=>notify(store.write('season',new URLSearchParams(params(s)).toString())?saved:t('Stockage indisponible','Storage unavailable','Almacenamiento no disponible'))
  compute()
}
