// Tiny entry points shared by the atlas, the day planner and the library.
// Keep the full edition and supporting documents off the initial load.
export const editionDate='2026-12-20'
const covers={
  'rio-de-janeiro':{
    fr:['Rio, donne-moi la lettre de ta sortie','Rendez-vous dimanche à General Osório. Tu sors du métro et tu ne vois ni les peintres ni leur marché. Tu as pourtant trouvé la bonne station. Quelle lettre as-tu suivie ?'],
    en:['Rio, tell me your exit letter','Meet at General Osório on Sunday. You come out of the metro. No painters, no market. You did get off at the right station. Which letter did you follow?'],
    es:['Río, dime la letra de tu salida','Quedamos el domingo en General Osório. Sales del metro y no ves ni a los pintores ni el mercado. Te has bajado en la estación correcta. ¿Qué letra seguiste?']
  },
  kyoto:{
    fr:['Kyoto, entre deux Yasaka','« On se retrouve à Yasaka. » Écris un mot de plus. À Higashiyama, la personne qui t’attend devant le sanctuaire ne te verra pas arriver au pied de la pagode.'],
    en:['Kyoto, between two Yasakas','“Meet me at Yasaka.” Add one word. In Higashiyama, your friend could be waiting at the shrine while you are looking up at the pagoda.'],
    es:['Kioto, entre dos Yasaka','«Nos vemos en Yasaka». Añade una palabra. En Higashiyama alguien podría esperarte en el santuario mientras tú miras hacia lo alto de la pagoda.']
  },
  bangkok:{
    fr:['Bangkok, le fleuve en deux couleurs','Sur les bateaux du Chao Phraya, le jaune et le rouge peuvent annoncer la même destination. Pour qui fait le trajet matin et soir, la différence finit par compter.'],
    en:['Bangkok, a river in two colours','On the Chao Phraya, yellow and red can mean the same destination. Take the boat to work and back and the difference adds up.'],
    es:['Bangkok, un río en dos colores','En el Chao Phraya, el amarillo y el rojo pueden indicar el mismo destino. Para quien viaja en barco de ida y vuelta al trabajo, la diferencia se acumula.']
  }
}
export const editionIds=Object.keys(covers)
export function cover(id,lang){
  if(!Object.hasOwn(covers,id))return
  const [title,lead]=covers[id][lang]
  return {title,lead,date:editionDate}
}
