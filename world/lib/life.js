import { $, $$, names as n, t, icon, esc, button, mark, parent, kind, field, number, db, places, countries, cities, saved, store, fmt, usd, clock, photo } from './catalog.js'

const incomeTitle=t('Revenu disponible par mois','Monthly take-home income','Ingreso mensual disponible')
const otherTitle=t('Autres dépenses mensuelles','Other monthly expenses','Otros gastos mensuales')
const available=t('Après loyer et dépenses saisies','After rent and entered costs','Tras alquiler y gastos indicados')
const replace=t('Changer de destination','Change destination','Cambiar destino')
const lack=t('Montant manquant ou à vérifier','Missing or disputed figure','Importe ausente o por verificar')
const sample=t('Utiliser le salaire indiqué sur chaque fiche','Use each guide’s salary figure','Usar el salario de cada ficha')
const labelClock=t('Une heure en commun','An hour in common','Una hora en común')
const dated=t('Estimation · voir la fiche pour la date et les hypothèses.','Estimate · see the guide for dates and assumptions.','Estimación · consulta la ficha para ver fechas y supuestos.')
const keep=t('Garder cette sélection','Save this selection','Guardar esta selección')
const eligible=t('Parcourir les options','Explore options','Explorar opciones')
const safeList=items=>Array.isArray(items)?[...new Set(items.filter(id=>typeof id==='string'&&db[id]))].slice(0,4):[]
export function shortlist(){return safeList(store.read('shortlist',[]))}
let selection=[],income='',costs='',local=false,shift=0,mode='cities'
export function amounts(p,local,income,costs){
  const pay=local?number(p,'salary'):income!==''?Number(income):null
  const rent=number(p,'rent')
  const valid=pay!==null&&Number.isFinite(pay)&&pay>=0&&rent!==null&&Number(costs)>=0
  return {pay,rent,left:valid?pay-rent-Number(costs):null}
}
function outcome(p){return amounts(p,local,income,costs)}
export function life({stage,current,search,notify}){
  if(!selection.length||new URL(location.href).searchParams.has('resume')){
    const previous=shortlist()
    selection=previous.length?previous:saved.size?[...saved].slice(0,4):['lisbon','kyoto','bali']
  }
  const second=db[new URL(location.href).searchParams.get('to')]
  if(current&&second&&current!==second)selection=[current.id,second.id]
  if(current&&(!selection.includes(current.id)||selection.length===1)){
    if(current.parent && parent(current).children.length>1){
      selection=[current.id,...parent(current).children.map(x=>x.id).filter(k=>k!==current.id)].slice(0,3)
    }else{
      selection=[current.id,...(current.parent?selection:['portugal','japan','brazil']).filter(k=>k!==current.id)].slice(0,3)
    }
  }
  stage.innerHTML=`<section class="page-heading spread">
    <div><div class="eyebrow">WiggLife</div><h1>${t('Vivre où','Where to live','Dónde vivir')}<em>${t(' demain ?',' next?',' mañana?')}</em></h1></div>
    <div class="wrap"><button class="pill" data-action="about">${icon('info',17)}${n.source}</button><button class="cta" id="keep">${icon('bookmark',17)}${keep}</button></div>
    </section>
    <div class="life-layout">
      <aside class="surface stack" id="calculator"><h3 class="flex">${icon('wallet',22)} ${n.budget} · USD</h3>
      <label>${incomeTitle}<input type="number" step="1" min="0" max="99999999" inputmode="numeric" id="pay" placeholder="${t('Ton revenu en USD','Your income in USD','Tus ingresos en USD')}" value="${income}" ${local?'disabled':''}></label>
      <label class="flex"><input type="checkbox" id="local" ${local?'checked':''}>${sample}</label>
      <label>${otherTitle}<input type="number" inputmode="numeric" step="1" min="0" max="99999999" id="costs" value="${costs}" placeholder="0"></label>
      <p class="small">${t('Le calcul retire uniquement le loyer affiché et tes dépenses. Les salaires peuvent être bruts ou nets et les logements diffèrent. Aucune conversion automatique.','Only the listed rent and your costs are subtracted. Pay may be gross or net and housing types vary. No automatic currency conversion.','Solo se restan el alquiler indicado y tus gastos. Los salarios pueden ser brutos o netos y las viviendas varían. Sin conversión automática.')}</p>
      <button class="text accent" data-nav="match">${icon('sparkles',16)}WiggMatch →</button><button class="text accent" id="browse">${eligible}${icon('arrow-down',16)}</button>
      </aside>
      <div class="stack life-right">
        <div id="short"></div>
        <div class="surface stack" id="bars"></div>
        <div class="surface stack" id="hours"></div>
        <div class="surface stack" id="options"><div class="spread wrap"><h2>${eligible}</h2><div class="flex">
        ${[['cities',n.cities],['countries',n.country]].map(([key,title])=>`<button class="chip" data-pool="${key}" aria-pressed="${mode===key}">${title}</button>`).join('')}</div></div>
        <p class="small">${t('Par solde décroissant si un revenu est indiqué, sinon par loyer croissant. Seules les fiches chiffrées sont classées.','Sorted by remaining income, or by lowest rent when income is blank. Only guides with figures are ranked.','Por saldo decreciente si hay ingresos, si no, por alquiler creciente. Solo se clasifican las fichas con datos.')}</p>
        <div id="ranking"></div></div>
      </div>
    </div>`
  function rebuild(){
    $('#short').style.setProperty('--count',Math.min(selection.length+1,4))
    $('#short').innerHTML=selection.map(id=>{
      const p=db[id]
      return `<article class="tile">${photo(p)}<button class="tilelink" data-open="${p.id}"><b>${esc(p.name)}</b><span>${esc(kind(p))}</span></button>
        ${button('drop','x',n.remove,'round mark-remove','data-key="'+id+'"')}
        ${button('swap','arrow-left-right',replace,'round swap','data-key="'+id+'"')}</article>`
    }).join('')+(selection.length<4?`<button class="add-tile" id="add">${icon('plus',23)}${n.add}</button>`:'')
    $('#keep').disabled=!selection.length
    if($('#add'))$('#add').onclick=()=>pick()
    $$('[data-key]').forEach(b=>b.onclick=()=>{
      if(b.dataset.action==='drop'){selection=selection.filter(id=>id!==b.dataset.key);rebuild()}
      else pick(b.dataset.key)
    })
    update();hours()
  }
  function pick(id){
    search(p=>{
      if(id)selection[selection.indexOf(id)]=p.id
      else selection.push(p.id)
      rebuild()
    },{pool:places.filter(p=>!selection.includes(p.id)),title:id?replace:n.add})
  }
  function hours(){
    const group=selection.map(id=>db[id]).filter(p=>p.zone)
    const panel=$('#hours')
    panel.hidden=group.length<2
    if(panel.hidden)return
    panel.innerHTML=`<div class="spread wrap"><h3>${labelClock}</h3><span class="accent" id="overlap"></span></div>
      <p class="small">${t('Déplace le curseur pour trouver un créneau entre 8 h et 20 h dans toutes les villes sélectionnées.','Slide to find a time between 08:00 and 20:00 in all selected cities.','Desliza para encontrar una hora entre las 8 y las 20 en todas las ciudades elegidas.')}</p>
      <div class="clock-list"></div><label><output id="relative"></output><input id="shift" type="range" min="0" max="1440" step="15" value="${shift}"></label>`
    function refresh(){
      const time=Date.now()+shift*60000
      let overlap=true
      $('.clock-list').innerHTML=group.map(p=>{
        const text=clock(p.zone,time),h=Number(text.slice(0,2)),day=h>=8&&h<20
        overlap=overlap&&day
        return `<div><small>${esc(p.name)}</small><b class="flex">${icon(day?'sun':'moon',16)}${text}</b></div>`
      }).join('')
      $('#relative').textContent=clock('UTC',time)+' UTC · +'+Math.floor(shift/60)+' h '+shift%60+' min'
      $('#overlap').textContent=overlap?t('Créneau commun','Shared time','Hora común'):t('Horaires décalés','Outside shared hours','Fuera de horario')
    }
    $('#shift').oninput=e=>{shift=Number(e.target.value);refresh()}
    refresh()
  }
  function update(){
    const bad=[$('#pay'),$('#costs')].find(input=>!input.disabled&&!input.validity.valid)
    if(bad){
      $('#bars').innerHTML='<p>'+esc(bad.validationMessage)+'</p>'
      $('#ranking').replaceChildren()
      return
    }
    const basis=local||income!==''
    const list=selection.map(id=>db[id])
    const max=Math.max(1,...list.map(p=>number(p,'rent')||0))
    $('#bars').innerHTML=`<div class="spread wrap"><h3>${basis?available:n.rent}</h3><small>USD / ${t('mois','month','mes')}</small></div>
      ${list.map(p=>{
        const {pay,rent,left}=outcome(p)
        const percent=Math.round(100*(rent||0)/(basis&&pay>0?pay:max))
        const negative=left!==null&&left<0
        return `<div class="bar-item"><div class="spread">
        <button data-open="${p.id}">${esc(p.name)} ${icon('arrow-up-right',15)}</button>
        <strong class="${negative?'negative':'accent'}">${usd(basis?left:rent)}</strong></div>
        <div class="track"><div style="width:${Math.min(100,percent)}%"></div></div>
        <small>${rent===null||basis&&left===null?lack:n.rent+' · '+usd(rent)+(basis&&pay>0?' / '+usd(pay)+' · '+fmt(percent)+' %':'')}</small></div>`
      }).join('')}
      <p class="small">${dated}</p>`
    const pool=mode==='cities'?cities:countries
    const values=pool.map(p=>({p,...outcome(p)})).filter(a=>a.rent!==null&&(!basis||a.left!==null))
    values.sort((a,b)=>basis?b.left-a.left:a.rent-b.rent)
    $('#ranking').innerHTML=values.map(({p,rent,left},i)=>`<div class="rank">
      <small>${i+1}</small><button data-open="${p.id}">${photo(p)}<span>${esc(p.name)}<small>${esc(kind(p))}</small></span></button>
      <b class="${left<0?'negative':''}">${usd(basis?left:rent)}</b>
      <button class="round" data-rank="${p.id}" aria-label="${selection.includes(p.id)?n.remove:n.add} · ${esc(p.name)}">${icon(selection.includes(p.id)?'minus':'plus',17)}</button></div>`).join('')
    $$('[data-rank]').forEach(b=>b.onclick=()=>{
      const k=b.dataset.rank
      if(selection.includes(k))selection=selection.filter(a=>a!==k)
      else if(selection.length<4)selection.push(k)
      else return search(p=>{selection[selection.indexOf(p.id)]=k;rebuild()},{title:replace,pool:selection.map(id=>db[id])})
      rebuild()
      notify(t('Sélection modifiée','Selection updated','Selección actualizada'))
    })
  }
  for(const key of ['pay','costs']){
    $('#'+key).oninput=e=>{
      if(!e.target.validity.valid)return update()
      if(key==='pay')income=e.target.value
      else costs=e.target.value
      update()
    }
  }
  $('#local').onchange=e=>{local=e.target.checked;$('#pay').disabled=local;update()}
  $('#keep').onclick=()=>notify(store.write('shortlist',selection)?
    t('Lieux enregistrés dans ton carnet, sans montants.','Saved to your journal without amounts.','Lugares guardados sin importes.'):
    t('Stockage indisponible','Storage unavailable','Almacenamiento no disponible'))
  $('#browse').onclick=()=>$('#options').scrollIntoView({block:'start'})
  $$('[data-pool]').forEach(b=>b.onclick=()=>{
    mode=b.dataset.pool
    $$('[data-pool]').forEach(el=>el.ariaPressed=String(el===b))
    update()
  })
  rebuild()
}
