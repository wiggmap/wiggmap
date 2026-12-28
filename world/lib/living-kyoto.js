// A Tuesday in Kyoto. Prices with a `source` were read on the page shown.
// Prices without one are story assumptions and the interface says so.
import {t} from './catalog.js'
import {src,rate,wage} from './kyoto-facts.js'
import {sheet,decor,thereAt,extremes,missed,told} from './living-kit.js'

const scene=id=>decor('kyoto',id)
const call=c=>thereAt('20:00',c),cooked=c=>c.picks.market==='cook'
const low=c=>c.numeric(extremes(c.climate)[0]),high=c=>c.numeric(extremes(c.climate)[1])

export const script=sheet({
  sign:'¥',rate,wage:{value:wage,place:t('préfecture de Kyoto','Kyoto Prefecture','prefectura de Kioto')},
  daily:{amount:392,at:'river'},
  assumed:t('Le petit-déjeuner et le bento maison sont comptés à 392 ¥ chacun, un repas dehors à 1 243 ¥. Les courses à 900 ¥, les temps de trajet et les rencontres sont imaginés. L’achat du vélo n’est pas compté.','Breakfast and the homemade bento are counted at ¥392 each, a meal out at ¥1,243. The ¥900 groceries, travel times and encounters are fictional. Buying the bike is not included.','El desayuno y el bento casero se cuentan a 392 ¥ cada uno, una comida fuera a 1243 ¥. La compra de 900 ¥, los tiempos de viaje y los encuentros son ficticios. No se incluye la compra de la bici.'),
  ask:{
    near:t('Je pense vivre au centre de Kyoto et tout faire à vélo. C’est tenable l’été et les jours de pluie ? Et trouver un bail en étant étranger, ça s’est passé comment pour toi ?','I am thinking of living in central Kyoto and cycling everywhere. Does that hold up in summer and on rainy days? And how did finding a lease as a foreigner go for you?','Pienso vivir en el centro de Kioto e ir a todas partes en bici. ¿Se aguanta en verano y con lluvia? ¿Y cómo te fue al buscar piso siendo extranjero?'),
    far:t('Je regarde du côté de Fushimi pour payer moins. À quoi ressemble la vie de quartier là-bas ? Et trouver un bail en étant étranger, ça s’est passé comment pour toi ?','I am looking at Fushimi to pay less. What is daily life like there? And how did finding a lease as a foreigner go for you?','Miro por Fushimi para pagar menos. ¿Cómo es la vida de barrio allí? ¿Y cómo te fue al buscar piso siendo extranjero?')
  },
  scenes:[
    {id:'home',hour:'06:45',...scene('home'),look:.55,steam:[.843,.78,.25,.42],sound:['room','birds'],
      place:t('Chez toi','Your place','Tu casa'),
      title:t('La lumière entre par le jardin.','Light comes in from the garden.','La luz entra por el jardín.'),
      text:t('Du riz, une soupe, personne qui se presse. Reste à décider où tu te réveilles le reste de l’année.','Rice, soup, nobody in a hurry. Now decide where you wake up the rest of the year.','Arroz, sopa, nadie con prisa. Falta decidir dónde despiertas el resto del año.'),
      options:[
        {id:'near',rent:59400,label:t('Un studio au centre, à Nakagyō','A studio in central Nakagyō','Un estudio en el centro, en Nakagyō'),short:t('Au centre','Central','Centro'),cost:t('59 400 ¥ par mois · 12 min à vélo','¥59,400 a month · 12 min by bike','59 400 ¥ al mes · 12 min en bici'),
          after:t('Tout tient dans un quart d’heure de vélo.','Everything fits within a fifteen-minute ride.','Todo cabe en un cuarto de hora en bici.')},
        {id:'far',rent:49600,label:t('Un studio au sud, à Fushimi','A studio in the south, in Fushimi','Un estudio al sur, en Fushimi'),short:t('À Fushimi','Fushimi','Fushimi'),cost:t('49 600 ¥ par mois · 35 min à vélo','¥49,600 a month · 35 min by bike','49 600 ¥ al mes · 35 min en bici'),
          after:t('Le loyer baisse à peine. La route, elle, s’allonge.','The rent barely drops. The ride gets longer.','El alquiler apenas baja. El camino se alarga.')}],
      facts:[
        {at:[.6,.42,.08],label:t('Le prix du jardin','The price of the garden','El precio del jardín'),big:'59 400 ¥',text:t('C’est la moyenne d’un studio avec cuisine au centre. Une maison de bois avec jardin comme celle-ci est une autre histoire : ton vrai logement sera plus petit.','That is the average for a studio with a kitchen in the centre. A wooden house with a garden like this one is another story: your real place will be smaller.','Es la media de un estudio con cocina en el centro. Una casa de madera con jardín como esta es otra historia: tu piso real será más pequeño.'),source:src.rent},
        {at:[.09,.42,.25],label:t('Le poêle','The stove','La estufa'),big:c=>c.climate?low(c)+' → '+high(c)+' °C':'',text:t('La moyenne du mois le plus froid et celle du mois le plus chaud, nuits comprises. Il te faudra de quoi chauffer, puis de quoi refroidir.','The average of the coldest month and of the hottest, nights included. You will need heating, then cooling.','La media del mes más frío y la del más cálido, noches incluidas. Necesitarás calefacción y luego aire acondicionado.'),source:src.climate}]},
    {id:'river',hour:'07:30',...scene('lane'),look:.62,sound:['birds','street'],
      place:t('Dans la ruelle','In the lane','En el callejón'),
      title:t('La rue se réveille avant les visiteurs.','The street wakes before the visitors.','La calle despierta antes que los visitantes.'),
      text:t('Un commerçant accroche son store. Dans deux heures, tu ne reconnaîtras plus l’endroit. Comment tu vas travailler ?','A shopkeeper hangs his blind. In two hours you will not recognise the place. How do you get to work?','Un comerciante cuelga su persiana. En dos horas no reconocerás el lugar. ¿Cómo vas a trabajar?'),
      options:[
        {id:'bike',fare:0,minutes:{near:12,far:35},label:t('À vélo, par les petites rues','By bike, through the back streets','En bici, por las callejuelas'),short:t('Le vélo','The bike','La bici'),cost:c=>c.picks.home==='far'?t('0 ¥ · 35 min, au bord de l’eau','¥0 · 35 min, along the river','0 ¥ · 35 min, junto al río'):t('0 ¥ · 12 min, au ras des façades','¥0 · 12 min, close to the façades','0 ¥ · 12 min, a ras de fachada'),
          story:t('Tu as traversé la ville à vélo avant les groupes.','You crossed the city by bike before the tour groups.','Cruzaste la ciudad en bici antes que los grupos.'),
          after:t('Le vieux monsieur au store te fait un signe de tête.','The old man with the blind gives you a nod.','El señor de la persiana te saluda con la cabeza.')},
        {id:'bus',fare:230,minutes:{near:25,far:50},label:t('En bus, au sec','By bus, in the dry','En autobús, a cubierto'),short:t('Le bus','The bus','El autobús'),cost:c=>c.picks.home==='far'?t('230 ¥ · 50 min, souvent debout','¥230 · 50 min, often standing','230 ¥ · 50 min, a menudo de pie'):t('230 ¥ · 25 min, souvent debout','¥230 · 25 min, often standing','230 ¥ · 25 min, a menudo de pie'),
          story:t('Tu as partagé ton bus avec les valises.','You shared your bus with the suitcases.','Compartiste el autobús con las maletas.'),
          after:t('Personne ne parle. Le chauffeur remercie chaque passager.','Nobody talks. The driver thanks every passenger.','Nadie habla. El conductor da las gracias a cada pasajero.')}],
      facts:[
        {at:[.43,.52,.35],label:t('Celui qui ouvre sa boutique','The man opening his shop','Quien abre su tienda'),big:'366 800 ¥',text:t('La paie moyenne d’un salarié dans la préfecture, par mois, avant primes. À ce niveau, un studio au centre prend environ un sixième du salaire brut.','The average monthly pay of an employee in the prefecture, before bonuses. At that level a central studio takes about a sixth of gross pay.','La paga media mensual de un asalariado en la prefectura, sin primas. A ese nivel, un estudio céntrico se lleva cerca de una sexta parte del sueldo bruto.'),source:src.wage},
        {at:[.84,.55,.35],label:t('Pourquoi tant de vélos','Why so many bikes','Por qué tantas bicis'),big:'230 ¥',text:t('Le prix d’un trajet en bus dans la zone à tarif unique, le même pour tout le monde. La ville prépare un tarif réduit réservé aux habitants.','The price of one bus ride in the flat-fare zone, the same for everyone. The city is preparing a lower fare for residents.','El precio de un viaje en autobús en la zona de tarifa única, igual para todos. La ciudad prepara una tarifa reducida para residentes.'),source:src.bus}]},
    {id:'street',hour:'12:20',...scene('tea'),look:.5,steam:[.472,.72,.3,.5],sound:['room','street'],
      place:t('À midi','At noon','A mediodía'),
      title:t('Une place au comptoir.','A seat at the counter.','Un sitio en la barra.'),
      text:t('Elle verse l’eau sans lever les yeux. Tu t’assois, ou tu ouvres ton bento sur un banc ?','She pours the water without looking up. Do you sit down, or open your bento on a bench?','Vierte el agua sin levantar la vista. ¿Te sientas o abres tu bento en un banco?'),
      options:[
        {id:'counter',food:1243,label:t('M’asseoir au comptoir','Sit at the counter','Sentarme en la barra'),short:t('Le comptoir','The counter','La barra'),cost:t('1 243 ¥ · et le silence des habitués','¥1,243 · and the quiet of the regulars','1243 ¥ · y el silencio de los habituales'),
          story:t('Au comptoir, on connaît maintenant ta place.','At the counter, they now know your seat.','En la barra ya conocen tu sitio.'),
          after:t('Elle repousse un bol vers toi. Tu n’avais rien demandé.','She slides a bowl towards you. You had not asked for anything.','Te acerca un cuenco. No habías pedido nada.')},
        {id:'bento',food:392,label:t('Manger mon bento dehors','Eat my bento outside','Comer mi bento fuera'),short:t('Le bento','The bento','El bento'),cost:t('392 ¥ · préparé ce matin','¥392 · made this morning','392 ¥ · preparado esta mañana'),
          story:t('Tu as mangé ton bento seul, sur un banc.','You ate your bento alone, on a bench.','Comiste tu bento a solas, en un banco.'),
          after:t('Un héron, deux lycéens, le bruit de l’eau. C’est très bien aussi.','A heron, two students, the sound of water. That is fine too.','Una garza, dos estudiantes, el ruido del agua. También está muy bien.')}],
      facts:[
        {at:[.47,.78,.85],label:t('Le prix du déjeuner','What lunch costs','Lo que cuesta comer'),big:'1 243 ¥',text:t('Ce que dépensent les actifs pour un déjeuner en salle. Le même repas fait maison leur revient à 392 ¥ : le bento n’est pas une coquetterie.','What working people spend on a sit-down lunch. The homemade version costs them ¥392: a bento is not just for show.','Lo que gastan los trabajadores en un almuerzo en local. La versión casera les sale a 392 ¥: el bento no es un capricho.'),source:src.lunch},
        {at:[.655,.6,.4],label:t('Une tasse de matcha','A cup of matcha','Una taza de matcha'),big:'972 ¥',text:t('Le prix d’une tasse à emporter dans une grande maison de thé de la ville. Un petit luxe, pas une habitude de tous les jours.','The price of a cup to go at one of the city’s great tea houses. A small luxury, not a daily habit.','El precio de una taza para llevar en una gran casa de té de la ciudad. Un pequeño lujo, no un hábito diario.'),source:src.tea}]},
    {id:'market',hour:'17:50',...scene('market'),look:.52,sound:['crowd'],
      place:t('Au marché couvert','In the covered market','En el mercado cubierto'),
      title:t('Trois légumes que tu ne connais pas.','Three vegetables you have never seen.','Tres verduras que no conoces.'),
      text:t('Le vendeur t’en explique un avec les mains. Ton voisin t’a prêté un parapluie la semaine dernière : tu pourrais le remercier.','The seller explains one with his hands. Your neighbour lent you an umbrella last week: you could thank him.','El vendedor te explica una con las manos. Tu vecino te prestó un paraguas la semana pasada: podrías darle las gracias.'),
      options:[
        {id:'cook',food:900,label:t('Cuisiner et inviter mon voisin','Cook and invite my neighbour','Cocinar e invitar a mi vecino'),short:t('Cuisiner pour deux','Cook for two','Cocinar para dos'),cost:t('Environ 900 ¥ de courses · tu oses','About ¥900 of groceries · you dare','Unos 900 ¥ de compra · te atreves'),
          story:c=>c.picks.night==='table'?t('Ton voisin est venu dîner, puis t’a montré son bar.','Your neighbour came for dinner, then showed you his bar.','Tu vecino vino a cenar y luego te enseñó su bar.'):t('Ton voisin est venu dîner, avec des mandarines.','Your neighbour came for dinner, with mandarins.','Tu vecino vino a cenar, con mandarinas.'),
          after:t('Il refuse deux fois, par politesse. Puis il apporte des mandarines.','He declines twice, out of politeness. Then he turns up with mandarins.','Rechaza dos veces, por cortesía. Luego llega con mandarinas.')},
        {id:'later',food:1243,label:t('Garder ma soirée libre','Keep my evening free','Dejar la noche libre'),short:t('Soirée libre','Free evening','Noche libre'),cost:t('Tu mangeras dehors · 1 243 ¥','You will eat out · ¥1,243','Cenarás fuera · 1243 ¥'),
          story:c=>c.picks.night==='table'?t('Le cuisinier t’a appris un mot nouveau.','The cook taught you a new word.','El cocinero te enseñó una palabra nueva.'):t('Tu as dîné seul, au chaud.','You had dinner alone, in the warm.','Cenaste a solas, al calor.'),
          after:t('Les rideaux de fer descendent un par un. Il est à peine six heures.','The shutters come down one by one. It is barely six.','Las persianas bajan una a una. Son apenas las seis.')}],
      facts:[
        {at:[.15,.72,.62],label:t('Le panier','The basket','La cesta'),big:'+7,0 %',text:t('La hausse des prix alimentaires à Kyoto en 2025, sur un an. Le riz et les autres céréales ont pris 21 %.','How much food prices rose in Kyoto in 2025, year on year. Rice and other cereals went up 21%.','Lo que subieron los alimentos en Kioto en 2025, en un año. El arroz y los demás cereales subieron un 21 %.'),source:src.prices}]},
    {id:'night',hour:'20:00',...scene('night'),look:.6,sound:['rain','night'],
      place:t('Sous la pluie','In the rain','Bajo la lluvia'),
      title:c=>cooked(c)?t('Il connaît une porte sans enseigne.','He knows a door with no sign.','Conoce una puerta sin letrero.'):t('Une seule porte est encore ouverte.','Only one door is still open.','Solo queda una puerta abierta.'),
      text:c=>cooked(c)?t(`Huit places, un cuisinier, ton voisin qui parle pour deux. Ton téléphone vibre : il est ${call(c)} à ${c.home.name}.`,`Eight seats, one cook, your neighbour talking for two. Your phone buzzes: it is ${call(c)} in ${c.home.name}.`,`Ocho asientos, un cocinero, tu vecino que habla por dos. Vibra tu teléfono: son las ${call(c)} en ${c.home.name}.`):t(`Huit places, un cuisinier, de la vapeur. Ton téléphone vibre : il est ${call(c)} à ${c.home.name}.`,`Eight seats, one cook, steam. Your phone buzzes: it is ${call(c)} in ${c.home.name}.`,`Ocho asientos, un cocinero, vapor. Vibra tu teléfono: son las ${call(c)} en ${c.home.name}.`),
      options:[
        {id:'table',label:c=>cooked(c)?t('Pousser la porte avec lui','Go in with him','Entrar con él'):t('Pousser la porte','Push the door open','Empujar la puerta'),short:t('La porte','The door','La puerta'),cost:t('Une heure · et peut-être une habitude','An hour · and maybe a habit','Una hora · y quizá una costumbre'),story:missed,
          after:t('Tu ne comprends pas la blague. Tu comprends qu’on t’a gardé une place.','You do not get the joke. You do get that they saved you a seat.','No entiendes el chiste. Entiendes que te guardaron un sitio.')},
        {id:'call',label:t('Rentrer et appeler la maison','Go home and call','Volver y llamar a casa'),short:t('Appeler la maison','Call home','Llamar a casa'),cost:c=>t(`Il est ${call(c)} là-bas`,`It is ${call(c)} there`,`Allí son las ${call(c)}`),story:told,
          after:t('Tu racontes la pluie sur les lanternes. On t’écoute mieux que d’habitude.','You describe the rain on the lanterns. They listen more closely than usual.','Cuentas la lluvia sobre los faroles. Te escuchan mejor que de costumbre.')}],
      facts:[
        {at:[.605,.3,.35],label:t('Six mois, puis la porte','Six months, then the door','Seis meses, y la puerta'),big:'10 000 000 ¥',text:t('Le revenu annuel demandé pour venir travailler à distance. Le séjour s’arrête à six mois, sans prolongation. Pour rester, il faut un autre statut : emploi, études, famille.','The yearly income required to come and work remotely. The stay ends after six months, with no extension. To remain you need another status: job, studies, family.','Los ingresos anuales exigidos para venir a teletrabajar. La estancia termina a los seis meses, sin prórroga. Para quedarte necesitas otro estatus: empleo, estudios, familia.'),source:src.visa}]}
  ],
  hard:[
    {label:t('Le droit de rester','The right to stay','El derecho a quedarte'),text:t('À distance, six mois au maximum, avec 10 millions de yens de revenus par an. Au-delà, il faut un employeur, une école ou une famille sur place.','Working remotely: six months at most, with ¥10 million a year in income. Beyond that you need an employer, a school or family there.','A distancia, seis meses como máximo, con 10 millones de yenes al año. Más allá necesitas un empleador, una escuela o familia allí.'),source:src.visa},
    {label:t('Deux saisons dures','Two hard seasons','Dos estaciones duras'),text:c=>c.climate?t(`${low(c)} °C de moyenne le mois le plus froid, ${high(c)} °C le plus chaud, nuits comprises.`,`An average of ${low(c)} °C in the coldest month and ${high(c)} °C in the hottest, nights included.`,`${low(c)} °C de media el mes más frío y ${high(c)} °C el más cálido, noches incluidas.`):t('Donnée manquante.','Missing data.','Dato no disponible.'),source:src.climate},
    {label:t('La langue','The language','El idioma'),text:t('Le bail, le médecin, la mairie : tout se passe en japonais. Sans quelqu’un pour t’aider au début, chaque démarche prend des semaines d’énergie.','Lease, doctor, city hall: everything happens in Japanese. Without someone to help you at first, every errand takes real energy.','Contrato, médico, ayuntamiento: todo en japonés. Sin alguien que te ayude al principio, cada trámite desgasta.'),source:src.language}
  ]
})
