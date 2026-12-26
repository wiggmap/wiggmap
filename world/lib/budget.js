// "And on your budget?" The visitor types what they earn; the page answers with
// what is left once a studio is paid. The amount stays in the browser.
import {$,$$,t,esc,number,loadLegacy} from './catalog.js'
import {dollar,money} from './facts.js'
import {rentOf} from './essentials.js'
import {myIncome,tellIncome} from './my-life.js'

const euro=x=>money(x,'EUR'),span=(a,b)=>a===b?euro(a):t(`${euro(a)} à ${euro(b)}`,`${euro(a)} to ${euro(b)}`,`${euro(a)} a ${euro(b)}`)
// Checked listings when we have them, otherwise the older estimate, said as such.
export function studio(p){
  const checked=rentOf(p)
  if(checked)return {low:checked[0],high:checked[1],checked:true}
  const old=number(p,'rent')
  return old?{low:Math.round(old/dollar.rate/10)*10,high:Math.round(old/dollar.rate/10)*10}:null
}
export const budgetForm=`<h3>${t('Et avec ton budget ?','And on your budget?','¿Y con tu presupuesto?')}</h3>
  <label><span>${t('Ce que tu gagnes par mois, net','What you earn a month, after tax','Lo que ganas al mes, neto')}</span><span class="cy-field"><input type="number" inputmode="numeric" min="0" max="99999" step="50" placeholder="1800"> €</span></label>
  <output aria-live="polite"></output>`
export function bindBudget(node,places,notify){
  const input=$('input',node),out=$('output',node)
  const show=async()=>{
    const mine=+input.value
    if(!input.value||!(mine>0)){out.textContent='';tellIncome(null);return}
    tellIncome({value:mine,currency:'EUR'})
    await loadLegacy()
    if(!out.isConnected||+input.value!==mine)return
    const rows=places.map(p=>[p,studio(p)]),note=rows.some(([,r])=>r&&!r.checked)
    const keep=t(' Ton revenu reste dans ton navigateur.',' Your income stays in your browser.',' Tu ingreso se queda en tu navegador.')
    if(places.length===1){
      const r=rows[0][1]
      if(!r){out.textContent=t('Pas de loyer fiable pour cette ville. Regarde deux annonces récentes.','No reliable rent for this city. Look at two recent listings.','Sin alquiler fiable para esta ciudad. Mira dos anuncios recientes.');return}
      out.innerHTML=mine>r.low?`<b>${mine>r.high?span(mine-r.high,mine-r.low):t('Jusqu’à ','Up to ','Hasta ')+euro(mine-r.low)}</b> ${t(`par mois une fois payé un studio (${span(r.low,r.high)}). Il reste à te nourrir, te déplacer, te soigner.`,`a month once a studio is paid (${span(r.low,r.high)}). Food, transport and healthcare still to come.`,`al mes tras pagar un estudio (${span(r.low,r.high)}). Faltan comida, transporte y salud.`)}`
        :t(`Un studio coûte ${span(r.low,r.high)} : plus que ton revenu. Ici, il faudrait une colocation ou un salaire local.`,`A studio costs ${span(r.low,r.high)}: more than you earn. Here you would need a shared flat or a local salary.`,`Un estudio cuesta ${span(r.low,r.high)}: más de lo que ganas. Aquí harían falta un piso compartido o un sueldo local.`)
    }else out.innerHTML=`<p>${t('Ce qu’il te reste par mois, une fois le studio payé :','What you have left each month, once the studio is paid:','Lo que te queda al mes, una vez pagado el estudio:')}</p><ul class="bd-list">${rows.filter(([,r])=>r).map(([p,r])=>`<li><button data-open="${p.id}">${esc(p.name)}</button><i style="--w:${Math.max(0,Math.round((mine-r.high)/mine*100))}%"></i><b>${mine>r.high?euro(mine-r.high):t('trop cher','too expensive','demasiado caro')}</b></li>`).join('')}</ul>`
    out.insertAdjacentHTML('beforeend',`<small>${note?t('Loyers : anciennes estimations WiggMap, à confirmer avec deux annonces.','Rents: older WiggMap estimates, check them against two listings.','Alquileres: estimaciones antiguas de WiggMap, confírmalas con dos anuncios.'):t('Loyer : annonces vérifiées en décembre 2026.','Rent: listings checked in December 2026.','Alquiler: anuncios comprobados en diciembre de 2026.')}${keep}</small>`)
  }
  input.oninput=()=>show().catch(()=>notify(t('Calcul indisponible.','Calculation unavailable.','Cálculo no disponible.')))
  if(myIncome()?.currency==='EUR'&&myIncome().value){input.value=myIncome().value;input.oninput()}
}
