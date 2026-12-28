import {t} from './catalog.js'
import {sets} from './street-places.js'

// Only normalized points in the artwork. A cut never implies physical adjacency.
// The optional last key picks the nearest documentary counterpoint by subject.
const tea=t('Pousser le rideau','Step inside','Cruzar la cortina')
const river=t('Gagner la rive','To the river','Ir al río')
const lane=t('Dans la rue','Outside','Salir a la calle')
const night=t('À la nuit tombée','After dark','Al anochecer')
const market=t('Au marché','To the market','Al mercado')
const docs=t('Photo d’archive','Archive photo','Foto de archivo')
const panorama=t('Arashiyama à 360°','Arashiyama in 360°','Arashiyama en 360°')
const home=t('Chez soi','At home','En casa')
const beach=t('Sur le sable','To the beach','A la playa')
const days=t('Vivre ici','Live here','Vivir aquí')
const scenes={
  kyoto:[
    ['lane','Higashiyama','東山','07:10',.733,
     t('Une boutique ouvre. Plus haut, une tour porte deux noms.','A shop opens. Uphill, a tower goes by two names.','Abre una tienda. Cuesta arriba, una torre tiene dos nombres.'),
     [[.19,.47,'tea',tea],[.77,.33,'culture',t('La pagode','The pagoda','La pagoda')]],'yasaka'],
    ['tea',t('Au comptoir','At the counter','En la barra'),'東山','09:20',.62,
     t('D’ici, sans bouger, on voit passer toute la rue.','From this seat, the whole street comes to you.','Desde aquí, sin moverte, ves pasar toda la calle.'),
     [[.32,.42,'market',market],[.69,.55,'home',home]],'gion'],
    ['market',t('Marché de Nishiki','Nishiki Market','Mercado de Nishiki'),'錦市場','12:40',.51,
     t('Que reste-t-il de la promenade, les bras chargés de courses ?','How does the walk feel with both hands full of groceries?','¿Cómo cambia el paseo con las manos llenas de bolsas?'),
     [[.28,.53,'archive',t('Façades de Gion','Gion façades','Fachadas de Gion')],[.55,.45,'river',river]],'gion'],
    ['river',t('Rivière Kamo','Kamo River','Río Kamo'),'鴨川','17:50',.46,
     t('Ici, la Kamo traverse la ville. À l’ouest, découvre une autre rivière, la Katsura.','The Kamo runs through the city here. Head west for a different river, the Katsura.','Aquí el Kamo cruza la ciudad. Al oeste te espera otro río, el Katsura.'),
     [[.25,.4,'night',night],[.62,.55,'archive',panorama]],'katsura'],
    ['night','Pontochō','先斗町','19:30',.52,
     t('La pluie brouille les reflets. Imagine le dernier trajet de la journée.','Rain blurs the reflections. Picture your last trip of the day.','La lluvia desdibuja los reflejos. Imagina tu último trayecto del día.'),
     [[.49,.46,'home',home],[.77,.54,'transit',t('Le trajet','Getting around','El trayecto')]],'gion'],
    ['home',t('Côté jardin','Garden side','Al jardín'),'京都','06:45',.57,
     t('Un autre matin. Et si demain, la journée était à toi ?','A new morning. What if tomorrow were yours?','Amanece otra vez. ¿Y si mañana eligieras tú?'),
     [[.49,.44,'lane',lane],[.73,.54,'day',days]],'katsura']
  ],
  'rio-de-janeiro':[
    ['beach','Ipanema','Rio','08:30',.57,
     t('Les pieds dans le sable, jusqu’où irais-tu avant de travailler ?','Feet in the sand, how far would you walk before work?','Con los pies en la arena, ¿hasta dónde irías antes de trabajar?'),
     [[.27,.49,'archive',docs],[.76,.46,'street',t('Prendre un jus','Stop for juice','Tomar un zumo')]],'ipanema'],
    ['street',t('Au coin de la rue','On the corner','En la esquina'),'Ipanema','12:15',.43,
     t('Un jus au comptoir, puis quelques rues pour passer du marché au métro.','A juice at the counter. From the market, which way to the metro?','Un zumo en la barra. Y del mercado, ¿por dónde se va al metro?'),
     [[.26,.5,'culture',t('Le dimanche','On Sunday','El domingo')],[.66,.47,'transit',t('Le métro','The metro','El metro')]],'ipanema'],
    ['night',t('Le front de mer','Seafront','Paseo marítimo'),'Ipanema','18:50',.51,
     t('Le ciel s’éteint avant les kiosques. Tu restes encore un peu ?','The sky goes dark before the kiosks do. Stay a little longer?','El cielo se apaga antes que los quioscos. ¿Te quedas un poco más?'),
     [[.26,.5,'home',home],[.57,.43,'beach',beach]],'ipanema'],
    ['home',t('Au balcon','The balcony','El balcón'),'Ipanema','07:10',.52,
     t('Les fenêtres sont ouvertes. Qu’aimerais-tu entendre au réveil ?','The windows are open. What would you like to wake up to?','Ventanas abiertas. ¿Qué te gustaría oír al despertar?'),
     [[.45,.46,'beach',beach],[.74,.55,'day',days]],'ipanema']
  ]
}
export function sequence(city){
  return scenes[city].map(([key,title,area,time,focus,line,points,archive])=>{
    const file='media/cinema/'+sets[city].back+'-'+key
    return {key,title,area,time,focus,line,points,archive,compare:sets[city].compare?.[key],src:file+'.webp',thumb:file+'-sm.webp'}
  })
}
