// A Tuesday in Rio. Prices with a `source` were read on the page shown.
// Prices without one are story assumptions and the interface says so.
import {t} from './catalog.js'
import {latest} from './facts.js'
import {src,rate,wage,NEAR,FAR} from './rio-facts.js'
import {sheet,decor,thereAt,extremes,missed,told} from './living-kit.js'

const scene=id=>decor('rio',id)
const call=c=>thereAt('19:30',c),cooked=c=>c.picks.market==='cook'
const low=c=>c.numeric(extremes(c.climate)[0]),high=c=>c.numeric(extremes(c.climate)[1])
const violence=c=>c.numeric(latest(c.p,'homicide'))

export const script=sheet({
  sign:'R$',rate,wage:{value:wage,place:t('État de Rio','state of Rio','estado de Río')},
  daily:{amount:37,at:'river'},
  assumed:t('Loyer calculé pour 45 m², sans les charges d’immeuble. Le déjeuner est compté à 37 R$. Le petit-déjeuner, les courses à 35 R$, les temps de trajet et les rencontres sont imaginés.','Rent worked out for 45 m², building fees excluded. Lunch is counted at R$37. Breakfast, the R$35 groceries, travel times and encounters are fictional.','Alquiler calculado para 45 m², sin gastos de comunidad. El almuerzo se cuenta a 37 R$. El desayuno, la compra de 35 R$, los tiempos de viaje y los encuentros son ficticios.'),
  ask:{
    near:t('Je pense vivre à Copacabana malgré le prix. À quelles heures et dans quelles rues tu fais attention ? Et les charges d’immeuble, tu paies combien ?','I am thinking of living in Copacabana despite the price. At what times and on which streets are you careful? And how much are your building fees?','Pienso vivir en Copacabana a pesar del precio. ¿A qué horas y en qué calles tienes cuidado? ¿Y cuánto pagas de comunidad?'),
    far:t('Je regarde Tijuca pour payer deux fois moins qu’à Copacabana. Tu t’y sens bien au quotidien ? Et le métro aux heures de pointe, ça donne quoi ?','I am looking at Tijuca to pay half of what Copacabana costs. Do you feel good there day to day? And what is the metro like at rush hour?','Miro Tijuca para pagar la mitad que en Copacabana. ¿Te sientes bien allí en el día a día? ¿Y cómo es el metro en hora punta?')
  },
  scenes:[
    {id:'home',hour:'06:50',...scene('home'),look:.5,steam:[.365,.78,.2,.4],sound:['room','birds'],
      place:t('Chez toi','Your place','Tu casa'),
      title:t('Le café passe, la montagne sort de la brume.','Coffee brews, the mountain clears.','El café sube, la montaña despeja.'),
      text:t('La mer ou le mètre carré : à Rio, l’adresse décide de tout le reste.','The sea or the space: in Rio, your address decides everything else.','El mar o los metros: en Río, la dirección decide todo lo demás.'),
      options:[
        {id:'near',rent:NEAR,label:t('Copacabana, à deux rues de la plage','Copacabana, two streets from the beach','Copacabana, a dos calles de la playa'),short:'Copacabana',cost:t('3 480 R$ par mois · 15 min de métro','R$3,480 a month · 15 min by metro','3480 R$ al mes · 15 min en metro'),
          after:t('Tu entends la mer quand la rue se tait. C’est rare, et c’est bon.','You hear the sea when the street goes quiet. It is rare, and it is good.','Oyes el mar cuando la calle calla. Es raro, y es bueno.')},
        {id:'far',rent:FAR,label:t('Tijuca, au pied de la forêt','Tijuca, below the forest','Tijuca, al pie del bosque'),short:'Tijuca',cost:t('1 750 R$ par mois · 35 min de métro','R$1,750 a month · 35 min by metro','1750 R$ al mes · 35 min en metro'),
          after:t('Deux fois moins cher. La plage devient un projet du dimanche.','Half the price. The beach becomes a Sunday plan.','La mitad de precio. La playa pasa a ser un plan de domingo.')}],
      facts:[
        {at:[.55,.3,.05],label:t('Le prix de la vue','The price of the view','El precio de las vistas'),big:'77 R$ / m²',text:t('Le loyer moyen affiché à Copacabana. À Tijuca, c’est 39 R$. Charges d’immeuble et taxe foncière s’ajoutent souvent.','The average asking rent in Copacabana. In Tijuca it is R$39. Building fees and property tax often come on top.','El alquiler medio anunciado en Copacabana. En Tijuca son 39 R$. A menudo se suman la comunidad y el impuesto de bienes inmuebles.'),source:src.rent},
        {at:[.88,.62,.4],label:t('L’hiver, ici','Winter, here','El invierno, aquí'),big:c=>c.climate?low(c)+' °C':'',text:c=>c.climate?t(`La moyenne du mois le plus frais. Le plus chaud monte à ${high(c)} °C, nuits comprises.`,`The average of the coolest month. The hottest reaches ${high(c)} °C, nights included.`,`La media del mes más fresco. El más cálido llega a ${high(c)} °C, noches incluidas.`):'',source:src.climate}]},
    {id:'street',hour:'07:30',...scene('street'),look:.32,sound:['street','birds'],
      place:t('Au coin de la rue','On the corner','En la esquina'),
      title:t('Il presse déjà tes oranges.','He is already pressing your oranges.','Ya está exprimiendo tus naranjas.'),
      text:t('Le bar à jus ne ferme presque jamais. On y parle foot, météo, loyer. Il reste un tabouret.','The juice bar hardly ever closes. People talk football, weather, rent. One stool is free.','El bar de zumos casi nunca cierra. Se habla de fútbol, del tiempo, del alquiler. Queda un taburete.'),
      options:[
        {id:'stall',food:18,label:t('Prendre le tabouret','Take the stool','Ocupar el taburete'),short:t('Le bar à jus','The juice bar','El bar de zumos'),cost:t('Environ 18 R$ · et deux prénoms','About R$18 · and two first names','Unos 18 R$ · y dos nombres'),
          story:t('Au bar à jus, on t’appelle déjà par ton prénom.','At the juice bar, they already use your first name.','En el bar de zumos ya te llaman por tu nombre.'),
          after:t('« Mon ami ! » Demain, tu n’auras plus besoin de commander.','“My friend!” Tomorrow you will not need to order.','«¡Mi amigo!» Mañana no hará falta pedir.')},
        {id:'skip',food:8,label:t('Café et papaye à la maison','Coffee and papaya at home','Café y papaya en casa'),short:t('À la maison','At home','En casa'),cost:t('Environ 8 R$ · face à la montagne','About R$8 · facing the mountain','Unos 8 R$ · frente a la montaña'),
          story:t('Tu as déjeuné chez toi, face à la montagne.','You had breakfast at home, facing the mountain.','Desayunaste en casa, frente a la montaña.'),
          after:t('Tu passes devant le bar. Quelqu’un te salue quand même.','You walk past the bar. Someone waves anyway.','Pasas delante del bar. Alguien te saluda igual.')}],
      facts:[
        {at:[.2,.42,.5],label:t('Manger dehors','Eating out','Comer fuera'),big:'36,89 R$',text:t('Ce que dépensent les salariés pour déjeuner à Rio. Un repas complet avec boisson, dessert et café monte à 51,61 R$.','What employees spend on lunch in Rio. A full meal with a drink, dessert and coffee comes to R$51.61.','Lo que gastan los empleados en almorzar en Río. Una comida completa con bebida, postre y café sube a 51,61 R$.'),source:src.lunch},
        {at:[.72,.52,.1],label:t('Ceux qui passent','People walking by','Los que pasan'),big:'4 086 R$',text:t('Le revenu moyen d’un travailleur dans l’État, par mois. L’appartement de Copacabana en prendrait 85 %.','The average monthly earnings of a worker in the state. The Copacabana flat would take 85% of it.','Los ingresos medios mensuales de un trabajador en el estado. El piso de Copacabana se llevaría el 85 %.'),source:src.wage}]},
    {id:'river',hour:'08:10',...scene('beach'),look:.45,sound:['sea','crowd'],
      place:t('Devant l’océan','Facing the ocean','Frente al océano'),
      title:t('Certains jouent avant d’aller travailler.','Some play before going to work.','Algunos juegan antes de ir a trabajar.'),
      text:t('Le bus suit la mer et prend son temps. Le métro passe dessous et n’a rien à montrer.','The bus follows the sea and takes its time. The metro runs below and has nothing to show.','El autobús sigue el mar y se toma su tiempo. El metro va por debajo y no enseña nada.'),
      options:[
        {id:'bus',fare:5,minutes:{near:30,far:65},label:t('Le bus, côté fenêtre','The bus, window seat','El autobús, junto a la ventana'),short:t('Le bus','The bus','El autobús'),cost:c=>c.picks.home==='far'?t('5 R$ · environ 65 min','R$5 · about 65 min','5 R$ · unos 65 min'):t('5 R$ · environ 30 min','R$5 · about 30 min','5 R$ · unos 30 min'),
          story:t('Tu as pris le bus, pour la mer.','You took the bus, for the sea.','Tomaste el autobús, por el mar.'),
          after:t('Les freins crient, la baie apparaît. Tu ranges ton téléphone pour regarder.','The brakes scream, the bay appears. You put your phone away to look.','Chirrían los frenos, aparece la bahía. Guardas el teléfono para mirar.')},
        {id:'metro',fare:7.9,minutes:{near:15,far:35},label:t('Le métro, sans surprise','The metro, no surprises','El metro, sin sorpresas'),short:t('Le métro','The metro','El metro'),cost:c=>c.picks.home==='far'?t('7,90 R$ · environ 35 min','R$7.90 · about 35 min','7,90 R$ · unos 35 min'):t('7,90 R$ · environ 15 min','R$7.90 · about 15 min','7,90 R$ · unos 15 min'),
          story:t('Tu as pris le métro, pour l’heure.','You took the metro, to be on time.','Tomaste el metro, por la hora.'),
          after:t('L’air froid, les écouteurs, l’heure juste. Tu gardes du sable dans la chaussure.','Cold air, headphones, right on time. There is still sand in your shoe.','Aire frío, auriculares, la hora justa. Aún llevas arena en el zapato.')}],
      facts:[
        {at:[.62,.42,.05],label:t('Le métro le plus cher du pays','The country’s priciest metro','El metro más caro del país'),big:'7,90 R$',text:t('Le prix d’un trajet simple. Le bus municipal, lui, coûte 5 R$.','The price of a single ride. The city bus costs R$5.','El precio de un viaje sencillo. El autobús municipal cuesta 5 R$.'),source:src.metro}]},
    {id:'market',hour:'17:20',...scene('market'),look:.4,sound:['crowd','birds'],
      place:t('Au marché de rue','At the street market','En el mercadillo'),
      title:t('Il coupe une tranche. Goûte d’abord.','He cuts a slice. Taste first.','Corta una rodaja. Prueba primero.'),
      text:t('Ici, on ne choisit pas un fruit sans le goûter. Ta voisine de palier chante le soir : tu pourrais l’inviter.','Nobody picks fruit here without tasting it. Your next-door neighbour sings at night: you could invite her.','Aquí nadie elige fruta sin probarla. Tu vecina de rellano canta por las noches: podrías invitarla.'),
      options:[
        {id:'cook',food:35,label:t('Cuisiner et inviter ma voisine','Cook and invite my neighbour','Cocinar e invitar a mi vecina'),short:t('Cuisiner pour deux','Cook for two','Cocinar para dos'),cost:t('Environ 35 R$ de courses · tu frappes','About R$35 of groceries · you knock','Unos 35 R$ de compra · llamas a su puerta'),
          story:c=>c.picks.night==='table'?t('Ta voisine a dîné chez toi, puis a chanté dehors.','Your neighbour had dinner at yours, then sang outside.','Tu vecina cenó en tu casa y luego cantó fuera.'):t('Ta voisine a dîné chez toi, et amené sa sœur.','Your neighbour had dinner at yours, and brought her sister.','Tu vecina cenó en tu casa y trajo a su hermana.'),
          after:t('Elle dit oui avant la fin de ta phrase. Et demande si sa sœur peut venir.','She says yes before you finish. And asks if her sister can come.','Dice que sí antes de que termines. Y pregunta si puede venir su hermana.')},
        {id:'later',food:37,label:t('Garder ma soirée libre','Keep my evening free','Dejar la noche libre'),short:t('Soirée libre','Free evening','Noche libre'),cost:t('Tu mangeras dehors · 37 R$','You will eat out · R$37','Cenarás fuera · 37 R$'),
          story:c=>c.picks.night==='table'?t('Des inconnus ont poussé une chaise vers toi.','Strangers pushed a chair towards you.','Unos desconocidos te acercaron una silla.'):t('Tu as gardé ta soirée pour toi.','You kept the evening to yourself.','Te guardaste la noche para ti.'),
          after:t('Tu repars avec une mangue, offerte. Rien d’autre n’est prévu.','You leave with a mango, on the house. Nothing else is planned.','Te vas con un mango, de regalo. No hay nada más previsto.')}],
      facts:[
        {at:[.33,.42,.3],label:t('Ta place ici','Your place here','Tu lugar aquí'),big:'1 500 $',text:t('Le revenu étranger demandé par mois pour le visa des nomades numériques, ou 18 000 $ d’épargne. Travailler pour une entreprise brésilienne relève d’un autre visa.','The foreign monthly income required for the digital nomad visa, or US$18,000 in savings. Working for a Brazilian company takes another visa.','Los ingresos extranjeros mensuales exigidos para el visado de nómada digital, o 18 000 $ de ahorros. Trabajar para una empresa brasileña requiere otro visado.'),source:src.visa}]},
    {id:'night',hour:'19:30',...scene('night'),look:.42,sound:['sea','crowd','night'],
      place:t('Sur le front de mer','On the seafront','En el paseo marítimo'),
      title:c=>cooked(c)?t('Elle connaît la chanson. Toi, bientôt.','She knows the song. You will soon.','Ella se sabe la canción. Tú, pronto.'):t('Une chaise est libre face à la mer.','One chair is free, facing the sea.','Hay una silla libre frente al mar.'),
      text:c=>cooked(c)?t(`Après le dîner, ta voisine t’a tiré dehors. On chante à la table d’à côté. Il est ${call(c)} à ${c.home.name}, et ton téléphone vibre.`,`After dinner your neighbour dragged you outside. The next table is singing. It is ${call(c)} in ${c.home.name}, and your phone buzzes.`,`Tras la cena tu vecina te sacó a la calle. En la mesa de al lado cantan. Son las ${call(c)} en ${c.home.name} y vibra tu teléfono.`):t(`On chante à la table d’à côté. Il est ${call(c)} à ${c.home.name}, et ton téléphone vibre : quelqu’un ne dort pas encore.`,`The next table is singing. It is ${call(c)} in ${c.home.name}, and your phone buzzes: someone is still awake.`,`En la mesa de al lado cantan. Son las ${call(c)} en ${c.home.name} y vibra tu teléfono: alguien sigue despierto.`),
      options:[
        {id:'table',label:t('Rester et chanter faux','Stay and sing off-key','Quedarme y desafinar'),short:t('Rester','Stay','Quedarme'),cost:t('Une heure · et peut-être des amis','An hour · and maybe friends','Una hora · y quizá amigos'),story:missed,
          after:t('Tu ne connais que le refrain. Ça suffit largement.','You only know the chorus. That is plenty.','Solo te sabes el estribillo. Es más que suficiente.')},
        {id:'call',label:t('Répondre à la maison','Answer the call from home','Contestar a casa'),short:t('Appeler la maison','Call home','Llamar a casa'),cost:c=>t(`Il est ${call(c)} là-bas`,`It is ${call(c)} there`,`Allí son las ${call(c)}`),story:told,
          after:t('Tu tournes le téléphone vers la mer. Là-bas, on ne dit plus rien pendant un moment.','You turn the phone towards the sea. Back home, nobody speaks for a while.','Giras el teléfono hacia el mar. Allí nadie dice nada durante un rato.')}],
      facts:[
        {at:[.75,.72,.35],label:t('Rentrer le soir','Getting home at night','Volver de noche'),big:c=>violence(c),text:t('Homicides pour 100 000 habitants, dans tout le Brésil. Les écarts entre quartiers sont énormes : demande à quelqu’un qui vit dans le tien quelles rues éviter, et à quelle heure.','Homicides per 100,000 people across Brazil. Neighbourhoods differ hugely: ask someone who lives in yours which streets to avoid, and when.','Homicidios por cada 100 000 habitantes en todo Brasil. Las diferencias entre barrios son enormes: pregunta a alguien del tuyo qué calles evitar y a qué hora.'),source:src.homicide}]}
  ],
  hard:[
    {label:t('La sécurité','Safety','La seguridad'),text:c=>t(`${violence(c)} homicides pour 100 000 habitants dans le pays. À Rio, tout dépend du quartier, de la rue et de l’heure.`,`${violence(c)} homicides per 100,000 people nationwide. In Rio, everything depends on the area, the street and the hour.`,`${violence(c)} homicidios por cada 100 000 habitantes en el país. En Río todo depende del barrio, la calle y la hora.`),source:src.homicide},
    {label:t('Vivre avec un salaire local','Living on a local wage','Vivir con un salario local'),text:t('4 086 R$ en moyenne par mois. Avec l’adresse de Copacabana, cette journée coûte plus que ce salaire.','R$4,086 a month on average. With the Copacabana address, this day costs more than that wage.','4086 R$ al mes de media. Con la dirección de Copacabana, este día cuesta más que ese sueldo.'),source:src.wage},
    {label:t('Le droit de rester','The right to stay','El derecho a quedarte'),text:t('Avec un revenu étranger de 1 500 $ par mois, le visa nomade couvre un an, renouvelable. Avec un emploi local, il faut un autre visa.','With US$1,500 a month in foreign income, the nomad visa covers one year, renewable. A local job takes another visa.','Con 1500 $ al mes de ingresos extranjeros, el visado nómada cubre un año, renovable. Un empleo local requiere otro visado.'),source:src.visa}
  ]
})
