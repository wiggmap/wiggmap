// Turns one city sheet into a playable Tuesday. A sheet holds pictures, words,
// decisions and prices; every total is worked out here, the same way everywhere.
//
// An option may carry:
//   rent     monthly rent                     (the first scene, ids near / far)
//   food     cost of that meal, per day
//   fare     one ride                         number, or {near,far}
//   minutes  one ride, door to door           number, or {near,far}
//   story    one sentence for the summary
// `daily` is the meal everybody pays, counted at the scene named in `at`.
import {t} from './catalog.js'
export const WORKDAYS=22
const by=(x,home)=>typeof x==='object'&&x?x[home]:x??0

export function sheet(city){
  const {scenes,daily}=city
  const script={
    ...city,
    closing:city.closing||t('Voilà à quoi ressemblerait ton mardi.','This is what your Tuesday would look like.','Así sería tu martes.'),
    sums(p){
      const home=p.home||'near'
      let spent=0,minutes=0,rent=0,food=daily.amount,travel=0
      for(const s of scenes){
        // Until a decision is made, the month assumes its last option.
        const o=s.options.find(o=>o.id===p[s.id])||s.options.at(s.id==='home'?0:-1),made=!!p[s.id]
        const fare=by(o.fare,home)
        rent+=o.rent||0;food+=o.food||0;travel+=WORKDAYS*2*fare
        if(!made)continue
        spent+=(o.food||0)+2*fare+(daily.at===s.id?daily.amount:0)
        minutes+=2*by(o.minutes,home)
      }
      return {spent,minutes,rent,food:food*30,travel,month:rent+food*30+travel,hours:WORKDAYS*minutes/60}
    },
    // What the other address would change, everything else being equal.
    trade(p){
      const near=script.sums({...p,home:'near'}),far=script.sums({...p,home:'far'})
      return {money:near.month-far.month,hours:far.hours-near.hours}
    },
    // The day told back, in the visitor's own decisions. No score.
    story:context=>scenes.map(s=>s.options.find(o=>o.id===context.picks[s.id])?.story).map(x=>typeof x==='function'?x(context):x).filter(Boolean).join(' '),
    question:p=>city.ask[p.home==='far'?'far':'near'],
    method:context=>t(`Loyer choisi + 30 jours de repas + ${WORKDAYS} allers-retours. ${city.assumed} Une heure de travail est comptée sur 35 h par semaine. Change : 1 € = ${context.numeric(city.rate,3)} ${city.sign} (BCE, 24 déc. 2026). Ton revenu n’est ni envoyé ni enregistré. Heure de départ : ${context.home.name}.`,
      `Chosen rent + 30 days of meals + ${WORKDAYS} return trips. ${city.assumed} An hour of work assumes a 35-hour week. Rate: €1 = ${context.numeric(city.rate,3)} ${city.sign} (ECB, 24 Dec 2026). Your income is neither sent nor saved. Home time: ${context.home.name}.`,
      `Alquiler elegido + 30 días de comidas + ${WORKDAYS} viajes de ida y vuelta. ${city.assumed} Una hora de trabajo supone 35 h semanales. Cambio: 1 € = ${context.numeric(city.rate,3)} ${city.sign} (BCE, 24 dic 2026). Tus ingresos no se envían ni se guardan. Hora de origen: ${context.home.name}.`)
  }
  return script
}

export const decor=(city,id,depth=`${city}-${id}`)=>({image:`./media/cinema/${city}-${id}.webp`,depth:`./media/living/${depth}-depth.webp`})
// What time it is at home when it is `hour` in the city.
export function thereAt(hour,{p,home}){
  const now=new Date(),clock=zone=>{const [h,m]=new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit'}).format(now).split(':');return +h*60+ +m}
  const [h,m]=hour.split(':'),x=(+h*60+ +m+clock(home.zone)-clock(p.zone)+2880)%1440
  return String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0')
}
export const extremes=c=>c?[Math.min(...c.months),Math.max(...c.months)]:null
// How the evening ends for the people back home. Shared by every city.
export const missed=({home})=>t(`Ton téléphone affiche un appel manqué de ${home.name}.`,`Your phone shows a missed call from ${home.name}.`,`Tu teléfono muestra una llamada perdida de ${home.name}.`)
export const told=({home})=>t(`À ${home.name}, quelqu’un sait comment s’est passée ta journée.`,`In ${home.name}, someone knows how your day went.`,`En ${home.name}, alguien sabe cómo fue tu día.`)
