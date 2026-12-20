import {$,$$,t,icon,esc,db,cities,names as n} from './catalog.js'
import {cityCode,decodeCities,maxCities,both} from './shared-cities.js'
import {hasStreet as street} from './street-places.js'

export const togetherTitle=t('Et nous ?','What about us?','¿Y nosotros?')
const add=t('Retenir à deux','Add to our list','Añadir a la lista')
const sent=t('Copier ma sélection','Copy my picks','Copiar mi lista')
const theirs=t('Sélection de l’autre personne','Their selection','Lista de la otra persona')
const clear=t('Effacer les deux sélections','Clear both lists','Borrar ambas listas')
const mine=t('Ma sélection','My picks','Mi selección')
const next=t('Passer l’écran','Pass the screen','Pasar la pantalla')
const meet=t('Voir nos villes en commun','See our shared cities','Ver coincidencias')
const invalid=t('Code non reconnu. Copie uniquement une sélection WiggMatch complète.','Unrecognized code. Paste one complete WiggMatch list.','Código no reconocido. Pega una lista completa de WiggMatch.')
export {street}
export const walk=t('Dans la rue','Street level','A pie')

export function together({popup,notify,go}){
  let a=[],b=[]
  const selected=id=>a.includes(id)
  const cap=t('8 villes au maximum.','Choose up to 8 cities.','Elige hasta 8 ciudades.')
  const button=id=>`<button class="text" data-pick-two="${id}" aria-pressed="${selected(id)}">${icon(selected(id)?'check':'users',16)}${selected(id)?togetherTitle:add}</button>`
  function sync(){
    $('#pair-total').textContent=a.length?' · '+a.length:''
    $$('[data-pick-two]').forEach(node=>{
      const on=selected(node.dataset.pickTwo)
      node.ariaPressed=String(on)
      node.innerHTML=icon(on?'check':'users',16)+(on?togetherTitle:add)
    })
  }
  function bind(){
    $$('[data-pick-two]').forEach(btn=>btn.onclick=()=>{
      const id=btn.dataset.pickTwo
      if(selected(id))a=a.filter(k=>k!==id)
      else if(a.length>=maxCities)return notify(cap)
      else a.push(id)
      sync()
    })
  }
  function close(){ $('#modal').close() }
  function render(mode='mine'){
    const second=mode==='other',result=mode==='result'
    const list=second?b:a,common=both(a,b)
    const head=second?theirs:mine
    const code=cityCode(a)
    const options=cities.filter(p=>!list.includes(p.id)).map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')
    const description=t('Chacun choisit jusqu’à huit villes. Comparez vos listes ici ou échangez vos codes. Le code révèle les villes choisies, sans vos revenus ni vos critères.',
      'Each person picks up to eight cities. Compare here or exchange codes. The code reveals selected cities, without earnings or preferences.',
      'Cada persona elige hasta ocho ciudades. Comparad aquí o intercambiad códigos. El código revela las ciudades, sin ingresos ni preferencias.')
    const people=`<section class="stack"><div class="spread wrap"><b>${head} · ${list.length}/${maxCities}</b>
      <select aria-label="${n.add}" id="both-pick" ${list.length>=maxCities?'disabled':''}><option value="">+ ${n.add}</option>${options}</select></div>
      <div class="wrap">${list.map(k=>`<button class="chip" data-drop-two="${k}" aria-label="${n.remove} · ${esc(db[k].name)}">${esc(db[k].name)} ×</button>`).join('')}</div>
      ${second?`<button id="submit-pair" class="cta" ${list.length?'':'disabled'}>${meet}</button>`:''}</section>`
    const exchange=`<section class="exchange stack">
      <div class="spread wrap"><input type="text" readonly id="pair-export" aria-label="${mine}" value="${a.length?esc(code):''}">
      <button id="pair-copy" class="pill" ${a.length?'':'disabled'}>${icon('copy',16)}${sent}</button></div>
      <label>${theirs}<input type="text" maxlength="260" id="pair-import" placeholder="WM1/…" autocomplete="off" spellcheck="false" autocorrect="off"></label>
      <div id="pair-status" role="status"></div>
      <div class="wrap"><button id="submit-code" class="cta" ${a.length?'':'disabled'}>${meet}</button>
      <button class="pill" id="pass-screen" ${a.length?'':'disabled'}>${next}</button></div></section>`
    const recap=`<section class="stack"><h3>${common.length} · ${t('Villes en commun','Shared cities','Ciudades en común')}</h3>
      ${common.length?common.map(k=>`<div class="spread wrap"><strong>${esc(db[k].name)}</strong>
        <div class="wrap"><button data-pair-visit="${k}" class="chip">${street(k)?walk:t('Journée d’essai','Trial day','Día de prueba')} ↗</button>
        <button data-open="${k}" class="text">${n.open} ↗</button></div></div>`).join(''):
        `<small>${t('Pas de ville en commun. Chacun peut encore ajouter un lieu à explorer ensemble.','No overlap. You can each add another place to explore together.','Sin coincidencias. Cada persona puede añadir otro lugar para explorar juntos.')}</small>`}
      ${common.length===2?`<button id="pair-budget" class="pill">WiggLife · ${n.compare} →</button>`:''}</section>`
    popup(togetherTitle,`<div class="stack together-sheet">
      ${result?recap:`<p>${second?t('Choisis tes villes sans consulter la première liste, puis invite l’autre personne à voir le résultat.',
        'Pick your cities independently, then invite the other person to view the result.',
        'Elige tus ciudades sin mirar la primera lista y luego invita a la otra persona a ver el resultado.'):description}</p>${people}${second?'':exchange}`}
      <small>${t('Dans cette vue uniquement. Sur un même écran, ce mode suppose une confiance mutuelle.',
        'Available in this view only. Sharing a screen requires mutual trust.',
        'Solo en esta vista. Compartir la pantalla requiere confianza mutua.')}</small>
      <div class="spread wrap">${mode!=='mine'?`<button class="text" id="pair-mine">← ${mine}</button>`:''}
        <button class="text negative" id="clear-pair">${clear}</button></div></div>`)
    const act=(id,fn)=>{if($(id))$(id).onclick=fn}
    act('#pair-copy',async()=>{
      try{await navigator.clipboard.writeText(code);notify(t('Sélection copiée','Picks copied','Selección copiada'))}
      catch{$('#pair-export').select();notify(t('Copie le texte sélectionné.','Copy the selected text.','Copia el texto seleccionado.'))}
    })
    act('#submit-code',()=>{
      const ids=decodeCities($('#pair-import').value,cities)
      if(!ids){$('#pair-status').textContent=invalid;return}
      b=ids;render('result')
    })
    act('#submit-pair',()=>render('result'))
    act('#pass-screen',()=>{b=[];render('other')})
    act('#pair-mine',()=>render())
    act('#pair-budget',()=>{close();go('compare',common[0],false,{to:common[1]})})
    act('#clear-pair',()=>{a=[];b=[];sync();render()})
    $$('[data-pair-visit]').forEach(btn=>btn.onclick=()=>{
      const id=btn.dataset.pairVisit
      close();go('place',id,false,{scene:street(id)?'street':'trial'})
    })
    const refresh=()=>{
      sync();render(mode)
      const pick=$('#both-pick')
      if(pick&&!pick.disabled)pick.focus({preventScroll:true})
    }
    if($('#both-pick'))$('#both-pick').onchange=e=>{
      if(!e.target.value||list.length>=maxCities)return
      list.push(e.target.value);refresh()
    }
    $$('[data-drop-two]').forEach(btn=>btn.onclick=()=>{list.splice(list.indexOf(btn.dataset.dropTwo),1);refresh()})
  }
  $('#together').onclick=()=>{
    render()
    $('#modal').addEventListener('close',()=>{$('#modal .together-sheet')?.remove()},{once:true})
  }
  return {button,bind}
}
