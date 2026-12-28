// What a day adds up to. One figure first, then what moves it: an address, an
// hour of travel, the life the visitor has today. No score, no hidden cost.
import {$,$$,t,lang,icon,esc,saved,store} from './catalog.js'
import {numeric} from './facts.js'
import {myIncome,myNow,askLater} from './my-life.js'

const MARGIN=.3,HOURS=35*52/12
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
// "1 825,50" is a number for everybody but the browser.
export function amount(text){
  const clean=String(text??'').replace(/[\s\u00a0\u202f€]/g,'')
  if(!clean)return null
  const dot=clean.replace(/[.,](?=\d{3}(?:\D|$))/g,'').replace(',','.')
  const value=Number(dot)
  return Number.isFinite(value)&&value>=0&&value<=999999?value:NaN
}
const hours=h=>{const m=Math.round(h*60);return Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'')}

export function ending({card,p,script,picks,context,read,cite,remember,wallet,again,go,notify,share}){
  const {cash,euro}=context
  const eur=(n,d=0)=>n.toLocaleString(lang,{style:'currency',currency:'EUR',maximumFractionDigits:d,minimumFractionDigits:0})
  const told=myIncome()?.currency==='EUR'?myIncome():null
  // One form for the whole sheet. Values live in this tab only.
  if(myNow.income==null&&told)myNow.income=String(told.value).replace('.',lang==='en'?'.':',')
  let local=false
  const fields=[
    ['income',t('Ton revenu par mois','Your monthly income','Tus ingresos al mes'),'1 800','€'],
    ['rent',t('Ton loyer','Your rent','Tu alquiler'),'750','€'],
    ['food',t('Tes repas, par jour','Your meals, per day','Tus comidas, al día'),'14','€'],
    ['travel',t('Tes transports, par mois','Your transport, per month','Tu transporte, al mes'),'60','€'],
    ['minutes',t('Ton trajet, aller-retour','Your commute, both ways','Tu trayecto, ida y vuelta'),'50','min']
  ]
  card.className='lv-card lv-end'
  card.innerHTML=`<div class="lv-verdict"><div><small class="lv-hour">${t('Fin de ta journée','End of your day','Fin de tu día')}</small>
    <h1 tabindex="-1">${esc(script.closing)}</h1><p class="lv-story"></p></div>
    <section class="lv-need"></section></div>
    <section><h2>${t('Change une décision','Change a decision','Cambia una decisión')}</h2>
      <div class="lv-rewind">${script.scenes.map(s=>`<div role="group" aria-label="${esc(read(s.title))}"><small>${s.hour}</small>${s.options.map(o=>`<button data-swap="${s.id}" data-to="${o.id}" aria-pressed="${picks[s.id]===o.id}">${esc(read(o.short))}</button>`).join('')}</div>`).join('')}</div></section>
    <section class="lv-hourly"></section>
    <section class="lv-now"><h2>${t('Et ta vie d’aujourd’hui ?','And your life today?','¿Y tu vida de hoy?')}</h2>
      <p>${t('Remplis ce que tu veux. Rien n’est envoyé ni enregistré.','Fill in what you like. Nothing is sent or saved.','Rellena lo que quieras. No se envía ni se guarda nada.')}</p>
      <div class="lv-fields lv-income">${fields.map(([k,label,hint,unit])=>`<label>${label}<span><input data-now="${k}" inputmode="decimal" autocomplete="off" maxlength="12" placeholder="${hint}" value="${esc(myNow[k]||'')}" aria-describedby="lv-wrong"> ${unit}</span></label>`).join('')}</div>
      <p id="lv-wrong" class="lv-wrong" role="alert" hidden></p>
      <div class="lv-pay" role="group" aria-label="${t('Revenu là-bas','Income there','Ingresos allí')}"><button data-local="0" aria-pressed="true">${t('Je garde mon revenu','I keep my income','Mantengo mis ingresos')}</button><button data-local="1" aria-pressed="false">${t('Je gagne le salaire moyen local','I earn the average local wage','Gano el salario medio local')}</button></div>
      <div class="lv-compare" aria-live="polite"></div></section>
    <section><h2>${t('Ce qui peut coincer','What could get in the way','Lo que puede complicarlo')}</h2>
      <ul class="lv-hard">${script.hard.map(f=>`<li><b>${esc(read(f.label))}</b><p>${esc(read(f.text))}</p>${cite(f)}</li>`).join('')}</ul></section>
    <section class="lv-ask"><h2>${t('La question à poser à quelqu’un de là-bas','The question to ask someone there','La pregunta para alguien de allí')}</h2>
      <textarea rows="4" maxlength="600" aria-label="${t('Ta question','Your question','Tu pregunta')}"></textarea>
      <button class="lv-main" data-answer="ask">${t('Garder cette question','Keep this question','Guardar esta pregunta')} ${icon('arrow-right',18)}</button></section>
    <section><h2>${t('Alors, tu te vois ici ?','So, can you see yourself here?','Entonces, ¿te ves aquí?')}</h2>
      <div class="lv-answers"><button class="lv-main" data-answer="yes">${t('Oui, je prépare un séjour','Yes, I’ll plan a visit','Sí, preparo una visita')}</button><button data-answer="no">${t('Non, une autre ville','No, another city','No, otra ciudad')}</button><button data-again>${icon('rotate-ccw',15)}${t('Recommencer la journée','Start the day again','Empezar el día de nuevo')}</button></div>
      <details class="lv-foot"><summary>${t('Comment je calcule','How this works','Cómo lo calculo')}</summary><p>${esc(script.method(context))}</p></details></section>`

  const text=$('textarea',card)
  let edited=false
  text.oninput=()=>{edited=true}
  const line=(label,here,there,better)=>`<tr><th scope="row">${label}</th><td>${here}</td><td class="${better?'good':''}">${there}</td></tr>`
  function draw(){
    const s=script.sums(picks),need=s.month/script.rate,swap=script.trade(picks)
    $('.lv-story',card).textContent=script.story(context)
    if(!edited)text.value=script.question(picks)
    $('.lv-need',card).innerHTML=`<p>${t('Pour vivre comme ça, il te faut','To live like this, you need','Para vivir así, necesitas')}</p>
      <b class="lv-big">${eur(need)}</b><p>${t('par mois','a month','al mes')} · ≈ ${cash(s.month)}</p>
      <ul><li><span>${t('Loyer','Rent','Alquiler')}</span><b>${euro(s.rent)}</b></li><li><span>${t('Repas','Meals','Comidas')}</span><b>${euro(s.food)}</b></li><li><span>${t('Trajets','Travel','Trayectos')}</span><b>${euro(s.travel)}</b></li></ul>
      <p class="lv-small">${t(`Sans l’électricité, la santé, le visa, les sorties ni les vols. En gardant 30 % de marge pour ça : ${eur(need*(1+MARGIN))}.`,`Electricity, healthcare, visa, going out and flights are not included. With a 30% margin for those: ${eur(need*(1+MARGIN))}.`,`Sin electricidad, salud, visado, ocio ni vuelos. Con un margen del 30 % para eso: ${eur(need*(1+MARGIN))}.`)}</p>
      <button class="lv-share">${icon('share-2',17)}${t('Partager mon mardi','Share my Tuesday','Compartir mi martes')}</button>`
    $('.lv-share',card).onclick=()=>{
      const link=new URL(location.pathname,location.origin)
      link.search=new URLSearchParams({lang,view:'place',id:p.id,scene:'living'})
      share?.(t(`Mon mardi à ${p.name} : il me faudrait ${eur(need)} par mois pour le loyer, les repas et les trajets. Et toi ? `,`My Tuesday in ${p.name}: I would need ${eur(need)} a month for rent, meals and travel. What about you? `,`Mi martes en ${p.name}: necesitaría ${eur(need)} al mes para alquiler, comidas y trayectos. ¿Y tú? `)+link.href)
    }
    const v=Object.fromEntries(fields.map(([k])=>[k,amount(myNow[k])]))
    const wrong=fields.filter(([k])=>Number.isNaN(v[k]))
    for(const [k] of fields)$(`[data-now=${k}]`,card).setAttribute('aria-invalid',String(Number.isNaN(v[k])))
    $('#lv-wrong',card).hidden=!wrong.length
    $('#lv-wrong',card).textContent=wrong.length?t('Écris un nombre, par exemple 1 825 : ','Enter a number, such as 1,825: ','Escribe un número, por ejemplo 1.825: ')+wrong.map(f=>f[1].toLowerCase()).join(', ')+'.':''
    for(const [k] of fields)if(Number.isNaN(v[k]))v[k]=null

    const price=swap.money/swap.hours/script.rate,work=v.income>0?v.income/HOURS:null,far=picks.home==='far'
    const [mine,other]=['near','far'].map(id=>esc(read(script.scenes[0].options.find(o=>o.id===id).short)))
    $('.lv-hourly',card).innerHTML=`<h2>${t('Le prix d’une heure','The price of an hour','El precio de una hora')}</h2>
      <p>${far?t(`« ${other} » plutôt que « ${mine} » : tu économises ${euro(swap.money)} par mois et tu passes ${hours(swap.hours)} de plus dans les transports.`,`“${other}” rather than “${mine}”: you save ${euro(swap.money)} a month and spend ${hours(swap.hours)} more travelling.`,`«${other}» en vez de «${mine}»: ahorras ${euro(swap.money)} al mes y pasas ${hours(swap.hours)} más en transporte.`):
        t(`« ${mine} » plutôt que « ${other} » : tu paies ${euro(swap.money)} de plus par mois et tu gagnes ${hours(swap.hours)} de temps.`,`“${mine}” rather than “${other}”: you pay ${euro(swap.money)} more a month and gain ${hours(swap.hours)}.`,`«${mine}» en vez de «${other}»: pagas ${euro(swap.money)} más al mes y ganas ${hours(swap.hours)}.`)}</p>
      <b class="lv-big">${eur(price)}</b><p>${far?t('C’est ce que te rapporte chaque heure de trajet.','That is what each hour of commuting pays you.','Es lo que te aporta cada hora de trayecto.'):t('C’est ce que te coûte chaque heure gagnée.','That is what each hour gained costs you.','Es lo que te cuesta cada hora ganada.')}
      ${work?t(`Ton heure de travail, elle, vaut environ ${eur(work)}.`,`An hour of your work is worth about ${eur(work)}.`,`Una hora de tu trabajo vale unos ${eur(work)}.`):''} ${t('Tu ferais l’échange ?','Would you make that trade?','¿Harías el cambio?')}</p>`

    // Today against there. Only rows the visitor filled in are compared.
    const wage=script.wage.value/script.rate,there=local?wage:v.income
    const spending=[v.rent,v.food==null?null:v.food*30,v.travel],complete=spending.every(x=>x!=null),here=spending.reduce((a,x)=>a+(x||0),0)
    const some=spending.some(x=>x!=null)||v.income!=null||v.minutes!=null||local
    const dash='—',gap=there==null?null:there-need
    $('.lv-compare',card).innerHTML=some?`<table><thead><tr><td></td><th scope="col">${t('Aujourd’hui','Today','Hoy')}</th><th scope="col">${esc(p.name)}</th></tr></thead><tbody>
      ${line(t('Loyer, repas, trajets','Rent, meals, travel','Alquiler, comidas, trayectos'),complete?eur(here):dash,eur(need),complete&&need<here)}
      ${line(t('Il te reste','You have left','Te queda'),complete&&v.income!=null?eur(v.income-here):dash,gap==null?dash:eur(gap),complete&&v.income!=null&&gap>v.income-here)}
      ${line(t('Temps de trajet par mois','Travel time per month','Tiempo de trayecto al mes'),v.minutes!=null?hours(v.minutes*22/60):dash,hours(s.hours),v.minutes!=null&&s.hours<v.minutes*22/60)}
      </tbody></table><p>${gap==null?t('Ajoute ton revenu pour voir ce qu’il te resterait.','Add your income to see what you would have left.','Añade tus ingresos para ver cuánto te quedaría.'):
        gap<0?t(`Il te manquerait ${eur(-gap)} par mois, avant même l’électricité et la santé.`,`You would be ${eur(-gap)} short each month, before electricity and healthcare.`,`Te faltarían ${eur(-gap)} al mes, sin contar electricidad ni salud.`):
        t(`Il te resterait ${eur(gap)} pour l’électricité, la santé, le visa, les sorties et les vols.`,`You would have ${eur(gap)} for electricity, healthcare, visa, going out and flights.`,`Te quedarían ${eur(gap)} para electricidad, salud, visado, ocio y vuelos.`)}
        ${local?t(`Salaire moyen brut${script.wage.place?` (${script.wage.place})`:` à ${p.name}`} : ${cash(script.wage.value)}, soit ${eur(wage)}.`,`Average gross wage${script.wage.place?` (${script.wage.place})`:` in ${p.name}`}: ${cash(script.wage.value)}, or ${eur(wage)}.`,`Salario medio bruto${script.wage.place?` (${script.wage.place})`:` en ${p.name}`}: ${cash(script.wage.value)}, es decir, ${eur(wage)}.`):''}</p>`:''
    wallet()
  }
  draw()
  card.scrollTop=0
  $('h1',card).focus({preventScroll:true})
  $$('[data-now]',card).forEach(input=>input.oninput=()=>{myNow[input.dataset.now]=input.value;draw()})
  $$('[data-swap]',card).forEach(b=>b.onclick=()=>{
    picks[b.dataset.swap]=b.dataset.to;remember()
    $$(`[data-swap="${b.dataset.swap}"]`,card).forEach(x=>x.ariaPressed=String(x===b))
    draw()
  })
  $$('[data-local]',card).forEach(b=>b.onclick=()=>{
    local=b.dataset.local==='1'
    $$('[data-local]',card).forEach(x=>x.ariaPressed=String(x===b));draw()
  })
  $$('[data-answer]',card).forEach(b=>b.onclick=()=>{
    const a=b.dataset.answer
    if(a==='yes'){saved.add(p.id);store.write('saved',[...saved]);notify(t('Ajoutée à Mon monde','Added to My world','Añadida a Mi mundo'));go('reperage',p.id,false,{mode:'move'})}
    if(a==='ask'){if(text.value.trim())askLater(p.id,text.value.trim());go('community',p.id,false,{topic:picks.home==='far'?'transport':'housing'})}
    if(a==='no')go('match')
  })
  $('[data-again]',card).onclick=again
}
