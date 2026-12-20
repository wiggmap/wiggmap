// A second person can signal where they are in the set. We never move
// the local camera without a click and never transmit device coordinates.
import {lang,t,icon,esc} from './catalog.js'
import {byId} from './kyoto-plan.js'
import {name,number} from './kyoto-names.js'

export const together=t('Marcher à deux','Walk together','Pasear en pareja')
const token=/^[A-Za-z0-9_-]{43}$/
const closed=t('Invitation expirée, déjà utilisée ou promenade terminée.','Invitation expired, already used or walk ended.','La invitación caducó, ya se usó o terminó el paseo.')
const offline=t('Liaison indisponible sur ce serveur.','Pairing unavailable on this server.','La conexión no está disponible en este servidor.')
const waiting=t('En attente de ton invité','Waiting for your guest','Esperando a tu acompañante')
const caution=t('Le lien ouvre une place unique. Garde-le entre vous. Il faut avoir accès à cette prévisualisation privée.','This link admits one guest. Keep it private. Both people need access to this private preview.','El enlace admite a una sola persona. Guárdalo en privado. Ambas personas necesitan acceso a esta vista previa privada.')
const terms=t('Chacun partage sa dernière halte dans le décor et son angle de vue. Aucune localisation réelle. Ces deux valeurs restent en mémoire sur le pilote pendant 20 min au maximum. La promenade se termine pour vous deux dès que l’un quitte la rue ou après 90 s sans signal.',
 'Each person shares their latest stop in the set and viewing direction. No real location. The pilot holds only that latest view in memory for up to 20 min. The walk ends for both when either leaves the street or after 90 s without a signal.',
 'Cada persona comparte su última parada en el escenario y el ángulo de visión. Sin ubicación real. El piloto guarda estos dos datos en memoria hasta 20 min. El paseo termina para ambos al salir de la calle o tras 90 s sin señal.')
const join=t('Accepter et partager ma vue','Accept and share my view','Aceptar y compartir mi vista')
const create=t('Partager ma vue et créer le lien','Share my view and create link','Compartir mi vista y crear enlace')
const end=t('Terminer pour nous deux','End for both of us','Terminar para ambos')
const meet=t('Voir ce que tu vois','See your view','Ver lo que tú ves')
const copy=t('Copier l’invitation','Copy invitation','Copiar invitación')
const copied=t('Invitation copiée','Invitation copied','Invitación copiada')
const late=t('Signal interrompu','Signal lost','Señal interrumpida')
const keepWalking=t('Continuer à marcher','Keep walking','Seguir el paseo')

async function request(payload){
  const res=await fetch('./api/walk',{method:'POST',credentials:'same-origin',cache:'no-store',
    redirect:'error',referrerPolicy:'no-referrer',keepalive:payload.op==='end',
    headers:{'Content-Type':'application/json','X-Wigg-Request':'walk'},
    body:JSON.stringify(payload),signal:AbortSignal.timeout?.(6500)})
  if(!res.headers.get('Content-Type')?.includes('application/json'))throw Error()
  if(res.status===404)throw Error('expired')
  if(!res.ok)throw Error()
  return res.json()
}
export function pair({view,change,notify}){
  let incoming=new URLSearchParams(location.hash.slice(1)).get('walk')
  if(incoming!==null)history.replaceState(history.state,'',location.pathname+location.search)
  if(!token.test(incoming))incoming=null
  let key,link,peer=null,failed='',timer,lost=false,busy=false,dead=false
  const report=()=>change({active:!!key,peer,lost})
  function terminate(){
    clearTimeout(timer)
    if(key)request({op:'end',key}).catch(()=>{})
    key=null;peer=null;link=null;lost=false;incoming=null
  }
  async function poll(){
    if(!key||dead)return
    const id=key
    try{
      const data=await request({op:'step',key,...view()})
      if(id!==key||dead)return
      const other=data.peer
      if(other){
        if(!byId[other.at]||!Number.isInteger(other.look)||other.look<0||other.look>=360)throw Error()
        peer={...other,point:byId[other.at]};link=null
      }
      lost=!!peer&&peer.age>8
    }catch(error){
      if(id!==key||dead)return
      if(error.message==='expired'){
        key=null;terminate();failed=closed;notify(closed);report();return
      }
      lost=true
    }
    report()
    timer=setTimeout(poll,lost?3500:1500)
  }
  async function open(){
    if(busy||key||dead)return
    busy=true;failed='';report()
    try{
      const data=await request(incoming?{op:'join',invite:incoming,...view()}:{op:'create',...view()})
      if(!token.test(data.key)||(!incoming&&!token.test(data.invite)))throw Error()
      key=data.key
      if(dead){terminate();return}
      if(!incoming){
        const url=new URL(location.pathname,location.origin)
        url.search=new URLSearchParams({lang,view:'place',id:'kyoto',scene:'street'})
        url.hash='walk='+data.invite
        link=url.href
      }
      incoming=null
      timer=setTimeout(poll,500)
    }catch(error){
      if(error.message==='expired')incoming=null
      failed=error.message==='expired'?closed:offline
    }finally{
      busy=false
      if(!dead)report()
    }
  }
  async function copyLink(input){
    if(!link||!input)return
    try{await navigator.clipboard.writeText(link);notify(copied)}
    catch{input.focus();input.select()}
  }
  const status=()=>lost?late:!peer?waiting:number(peer.point)+' · '+name(peer.point)
  function body(){
    return `<p>${terms}</p>${failed?`<p role="alert">${failed}</p>`:''}
      ${key?`<strong class="k-online" aria-live="polite">${esc(status())}</strong>
         ${link?`<p>${caution}</p>
          <input readonly value="${esc(link)}" aria-label="${copy}">
          <button data-k="copyduo" class="k-ok">${icon('copy',17)}${copy}</button>
          <small>${t('Invitation valable 3 minutes','Invitation valid for 3 minutes','Invitación válida durante 3 minutos')}</small>`:''}
         <button data-k="meet" class="k-ok" ${!peer||lost?'hidden':''}>${icon('eye',17)}${meet}</button>
         <button data-k="close" class="k-row">${keepWalking} ${icon('arrow-right',16)}</button>
         <button data-k="endduo" class="k-row">${end} ${icon('x',16)}</button>`
        :`<p>${incoming?t('Une personne t’invite à la rejoindre. Tu peux aussi explorer en solo en fermant cette fenêtre.','Someone has invited you. Close this panel to walk solo.','Alguien te ha invitado. Cierra la ventana para pasear a solas.'):caution}</p>
         <button data-k="openduo" class="k-ok" ${busy?'disabled':''}>${busy?'…':incoming?join:create}</button>`}`
  }
  const leave=()=>{terminate();if(!dead)report()}
  window.addEventListener('pagehide',leave)
  return {invited:!!incoming,body,open,copyLink,status,leave,peer:()=>!lost&&peer,
    dispose(){dead=true;window.removeEventListener('pagehide',leave);terminate()}}
}
