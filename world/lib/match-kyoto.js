// The sentence stays in the textarea. A Kyoto visit gets a narrow snapshot
// only after an explicit action. Never share credentials, user text or
// precise monthly spending through the URL, Connect or localStorage.
import {store,lang,t,esc,icon,db} from './catalog.js'

const storageKey='match-kyoto-v1'
const permitted=new Set(['cost','climate','language','job','call','school','net','health','homicide','air','renewables','sea','relief','light','near'])
const clean=x=>typeof x==='string'?x.slice(0,260):''
const amount=x=>Number.isFinite(x)&&x>0&&x<=99999999?x:null
let memory
function normalize(v){
  if(!v||!['explore','work','remote','study','retire'].includes(v.goal)||!['single','pair','family','retire'].includes(v.style))return null
  return {
    goal:v.goal,style:v.style,origin:db[v.origin]?.zone?v.origin:null,blocked:v.blocked===true,
    currency:/^[A-Z]{3}$/.test(clean(v.currency))?v.currency:'EUR',
    max:amount(v.max),budget:amount(v.budget),dayYen:Number.isInteger(v.dayYen)?amount(v.dayYen):null,
    criteria:v.lang===lang&&Array.isArray(v.criteria)?v.criteria.filter(c=>permitted.has(c?.key)).slice(0,permitted.size).map(c=>({
      key:c.key,ok:typeof c.ok==='boolean'?c.ok:null,label:clean(c.label),detail:clean(c.detail),source:clean(c.source)
    })):[]
  }
}

export function readKyotoMatch(){
  return normalize(memory===undefined?store.read(storageKey,null):memory)
}
export function clearKyotoMatch(){
  memory=null
  window.dispatchEvent(new Event('wigg-match-clear'))
  try{localStorage.removeItem('wm:world:'+storageKey)}catch{}
}
export function forgetMatchAmounts(){
  if(memory){
    memory.max=memory.budget=null
    memory.criteria=memory.criteria.filter(c=>c.key!=='cost')
  }
}
export function recordKyotoMatch(value){
  const v=normalize({...value,lang})
  if(!v)return false
  memory={...v,lang}
  const criteria=memory.criteria.filter(c=>!(c.key==='cost'&&(v.max||v.budget)))
  return store.write(storageKey,{...memory,criteria,max:null,budget:null})
}

// This is an invitation to test one place, never an endorsement or a
// promoted result. Its evidence comes from the same evaluation as the map.
export function kyotoInvitation({blocked,criteria,dayYen},explicit){
  if(blocked)return explicit?`<p class="match-off">${t('Kyoto reste hors du périmètre choisi. Vérifie ton point de départ et tes filtres.','Kyoto is outside the chosen scope. Check your starting point and filters.','Kioto queda fuera de tu selección. Revisa tu origen y tus filtros.')}</p>`:''
  const first=criteria.find(c=>c.ok), other=criteria.find(c=>c.ok===false)||criteria.find(c=>c.ok===null)
  const foot=dayYen&&dayYen.toLocaleString(lang)+' ¥ · '+t('ton enveloppe pour la journée','your day budget','tu presupuesto para el día')
  const ask=other?other.label:t('les trajets du quotidien','everyday travel','los desplazamientos diarios')
  return `<div class="match-scene">
    <div><small>${explicit?t('Ta destination','Your destination','Tu destino'):t('Une ville à l’essai · hors classement','City trial · independent of ranking','Ciudad de prueba · fuera de la clasificación')}</small>
      <h2>${esc(db.kyoto.name)} <em>${t('au quotidien','day to day','en el día a día')}</em></h2>
      <p>${first?t('En ta faveur','In your favour','A favor')+' · '+esc(first.label)+'<br>':''}${dayYen?esc(foot)+'<br>':''}${other?.ok===false?t('Compromis','Trade-off','Concesión'):t('À vérifier','Check','Por verificar')} · ${esc(ask)}</p>
      <button id="try-kyoto">${t('Essayer ma journée','Try my day','Probar mi día')} ${icon('arrow-up-right',19)}</button>
    </div><span>${t('Illustration IA','AI illustration','Ilustración IA')}</span>
  </div>`
}
