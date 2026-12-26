// A Tuesday in Bangkok. Prices with a `source` were read on the page shown.
// Prices without one are story assumptions and the interface says so.
import {t,lang} from './catalog.js'
import {src,rate,wage} from './bangkok-facts.js'

const HOME_BREAKFAST=40,WORKDAYS=22,MEAL=65,BOAT=18,BTS_CORE=47,BTS_FAR=65,NEAR=26000,FAR=14000,GROCERIES=120
const scene=id=>({image:`./media/cinema/bangkok-${id}.webp`,depth:`./media/living/bangkok-${id}-depth.webp`})
const hourAt=(zone,utc)=>new Intl.DateTimeFormat(lang,{timeZone:zone,hour:'2-digit',minute:'2-digit'}).format(utc)
// 20:00 in Bangkok today, expressed in the visitor's home city.
const call=home=>{const d=new Date();return hourAt(home.zone,Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),13))}

export const script={
  sign:'฿',rate,
  closing:t('Voilà à quoi ressemblerait ton mardi.','This is what your Tuesday would look like.','Así sería tu martes.'),
  wage:{
    value:wage,label:t('Salaire moyen à Bangkok','Average wage in Bangkok','Salario medio en Bangkok'),
    over:x=>t(`Cette vie coûte ${x} fois le salaire moyen local. Confortable avec un revenu étranger, hors de portée pour beaucoup d’habitants.`,`This life costs ${x} times the average local wage. Comfortable on a foreign income, out of reach for many residents.`,`Esta vida cuesta ${x} veces el salario medio local. Cómoda con ingresos extranjeros, inalcanzable para muchos habitantes.`),
    under:x=>t(`Cette vie prend ${x} % du salaire moyen local, avant l’électricité, la santé et les loisirs.`,`This life takes ${x}% of the average local wage, before electricity, health and leisure.`,`Esta vida absorbe el ${x} % del salario medio local, sin electricidad, salud ni ocio.`)
  },
  sums(p){
    const ride=p.river==='boat'?BOAT:p.home==='far'?BTS_FAR:BTS_CORE
    const breakfast=p.street==='stall'?MEAL:HOME_BREAKFAST
    const evening=p.market==='cook'?GROCERIES:MEAL
    const at=(k,x)=>p[k]?x:0
    const spent=at('street',breakfast)+at('river',ride*2+MEAL)+at('market',evening)
    const minutes=!p.river?0:2*({near:{boat:35,train:15},far:{boat:65,train:50}}[p.home||'near'][p.river])
    const rent=p.home==='far'?FAR:NEAR,food=30*(breakfast+MEAL+evening),travel=WORKDAYS*2*ride
    return {spent,minutes,rent,food,travel,month:rent+food+travel,hours:WORKDAYS*minutes/60}
  },
  // The day told back, in the visitor's own decisions. No score.
  story:({picks:p,home})=>[
    p.street==='stall'?t('La cuisinière du coin retiendra ta commande.','The cook on the corner will remember your order.','La cocinera de la esquina recordará lo que pides.'):t('Tu as pris ton petit-déjeuner seul, à la fenêtre.','You had breakfast alone, by the window.','Desayunaste a solas, junto a la ventana.'),
    p.market==='cook'?(p.night==='table'?t('Ta voisine a goûté ta cuisine, puis t’a présenté à sa table.','Your neighbour tried your cooking, then introduced you to her table.','Tu vecina probó tu cocina y luego te presentó a su mesa.'):t('Ta voisine a goûté ta cuisine.','Your neighbour tried your cooking.','Tu vecina probó tu cocina.')):(p.night==='table'?t('Des inconnus t’ont fait une place.','Strangers made room for you.','Unos desconocidos te hicieron sitio.'):t('Ce soir, tu n’as parlé à personne du quartier.','Tonight you spoke to no one in the neighbourhood.','Esta noche no hablaste con nadie del barrio.')),
    p.night==='call'?t(`À ${home.name}, quelqu’un sait comment s’est passée ta journée.`,`In ${home.name}, someone knows how your day went.`,`En ${home.name}, alguien sabe cómo fue tu día.`):t(`Ton téléphone affiche un appel manqué de ${home.name}.`,`Your phone shows a missed call from ${home.name}.`,`Tu teléfono muestra una llamada perdida de ${home.name}.`)
  ].join(' '),
  // What the other address would change, everything else being equal.
  trade(p){
    const near=this.sums({...p,home:'near'}),far=this.sums({...p,home:'far'})
    return {money:near.month-far.month,hours:far.hours-near.hours}
  },
  question:p=>p.home==='far'?t('J’hésite entre habiter loin du centre pour payer moins, et me rapprocher du métro. Tu ferais ce trajet chaque matin, toi ? Quel quartier choisirais-tu ?','I am torn between living far out to pay less and moving closer to the Skytrain. Would you do that commute every morning? Which area would you pick?','Dudo entre vivir lejos del centro para pagar menos y acercarme al metro. ¿Harías ese trayecto cada mañana? ¿Qué barrio elegirías?'):
    t('Je pense payer plus cher pour habiter près du métro. Est-ce que ça vaut le coup à Bangkok, ou est-ce qu’un quartier plus loin se vit bien au quotidien ?','I am thinking of paying more to live near the Skytrain. Is it worth it in Bangkok, or is a quieter area further out just as good day to day?','Pienso pagar más por vivir cerca del metro. ¿Merece la pena en Bangkok o se vive bien en un barrio más alejado?'),
  method:({home})=>t(`Loyer choisi + 30 jours de repas (petit-déjeuner, déjeuner à 65 ฿, dîner) + 22 allers-retours. Le BTS est compté à son tarif maximal. Le petit-déjeuner maison à 40 ฿, les courses à 120 ฿, les temps de trajet et les rencontres sont imaginés. Une heure de travail est comptée sur 35 h par semaine. Change : 1 € = 36,267 ฿ (BCE, 24 déc. 2026). Ton revenu n’est ni envoyé ni enregistré. Heure de départ : ${home.name}.`,
    `Chosen rent + 30 days of meals (breakfast, a ฿65 lunch, dinner) + 22 return trips. The BTS is counted at its highest fare. The ฿40 breakfast at home, ฿120 groceries, travel times and encounters are fictional. An hour of work assumes a 35-hour week. Rate: €1 = ฿36.267 (ECB, 24 Dec 2026). Your income is neither sent nor saved. Home time: ${home.name}.`,
    `Alquiler elegido + 30 días de comidas (desayuno, almuerzo de 65 ฿, cena) + 22 viajes de ida y vuelta. El BTS se cuenta a su tarifa máxima. El desayuno en casa de 40 ฿, la compra de 120 ฿, los tiempos de viaje y los encuentros son ficticios. Una hora de trabajo supone 35 h semanales. Cambio: 1 € = 36,267 ฿ (BCE, 24 dic 2026). Tus ingresos no se envían ni se guardan. Hora de origen: ${home.name}.`),
  scenes:[
    {id:'home',hour:'06:40',...scene('home'),look:.5,sound:['room','birds','street'],
      place:t('Chez toi','Your place','Tu casa'),
      title:t('Le jour se lève sur les toits.','Daylight over the rooftops.','Amanece sobre los tejados.'),
      text:t('Une décision va changer toutes tes journées ici : l’endroit où tu habites.','One decision will shape every day here: where you live.','Una decisión cambiará todos tus días aquí: dónde vives.'),
      options:[
        {id:'near',label:t('Au centre, près du métro','Central, near the Skytrain','En el centro, junto al metro'),short:t('Au centre','Central','Centro'),cost:t('26 000 ฿ par mois · 15 min de trajet','฿26,000 a month · 15 min commute','26 000 ฿ al mes · 15 min de trayecto'),
          after:t('Tu gagnes plus d’une heure par jour. Tu la paies chaque mois.','You gain over an hour a day. You pay for it every month.','Ganas más de una hora al día. La pagas cada mes.')},
        {id:'far',label:t('Plus loin, dans un quartier calme','Further out, somewhere quiet','Más lejos, en un barrio tranquilo'),short:t('Plus loin','Further out','Más lejos'),cost:t('14 000 ฿ par mois · 50 min de trajet','฿14,000 a month · 50 min commute','14 000 ฿ al mes · 50 min de trayecto'),
          after:t('Le loyer fond. Le réveil avance.','The rent drops. So does your sleep.','Baja el alquiler. Suena antes el despertador.')}],
      facts:[
        {at:[.5,.2,0],label:t('Le prix de la vue','The price of a view','El precio de las vistas'),big:'12 000 – 50 000 ฿',text:t('Un logement moderne d’une chambre se loue environ 12 000 à 20 000 ฿ en périphérie, et 25 000 à 50 000 ฿ vers Sukhumvit et Sathorn.','A modern one-bedroom rents for roughly ฿12,000–20,000 in outer districts and ฿25,000–50,000 around Sukhumvit and Sathorn.','Un piso moderno de un dormitorio cuesta entre 12 000 y 20 000 ฿ en la periferia, y entre 25 000 y 50 000 ฿ hacia Sukhumvit y Sathorn.'),source:src.rent},
        {at:[.605,.72,.62],label:t('La chaleur','The heat','El calor'),big:({climate:c,numeric:n})=>c?n(Math.max(...c.months))+' °C':'',text:({climate:c})=>{const m=c?c.months.indexOf(Math.max(...c.months)):3;const name=new Intl.DateTimeFormat(lang,{month:'long',timeZone:'UTC'}).format(Date.UTC(2020,m,1));return t(`C’est la moyenne de ${name}, jour et nuit confondus. La climatisation devient une vraie ligne de ton budget.`,`That is the ${name} average, day and night combined. Air conditioning becomes a real line in your budget.`,`Es la media de ${name}, día y noche incluidos. El aire acondicionado se convierte en un gasto real.`)},source:src.climate}]},
    {id:'street',hour:'07:15',...scene('street'),look:.62,steam:[.655,.79,.46,.75],sound:['street','birds','wok'],
      place:t('En bas de chez toi','Downstairs','Abajo de tu casa'),
      title:t('Le bol fume déjà.','The bowl is already steaming.','El cuenco ya humea.'),
      text:t('Du jok, une bouillie de riz au gingembre. La cuisinière lève la tête : tu t’assois ?','Jok, rice porridge with ginger. The cook looks up: are you sitting down?','Jok, gachas de arroz con jengibre. La cocinera levanta la vista: ¿te sientas?'),
      options:[
        {id:'stall',label:t('M’asseoir au stand','Sit at the stall','Sentarme en el puesto'),short:t('Manger au stand','Eat at the stall','Comer en el puesto'),cost:t('65 ฿ · un visage de plus que tu connais','฿65 · one more face you know','65 ฿ · una cara más que conoces'),
          after:t('Demain, elle se souviendra de ta commande.','Tomorrow she will remember your order.','Mañana recordará lo que pediste.')},
        {id:'skip',label:t('Manger chez moi avant de partir','Eat at home before leaving','Comer en casa antes de salir'),short:t('Manger chez moi','Eat at home','Comer en casa'),cost:t('Environ 40 ฿ de courses · seul, au calme','About ฿40 of groceries · alone, in peace','Unos 40 ฿ de compra · a solas, con calma'),
          after:t('Tu passes devant le stand. L’odeur de gingembre te suit un moment.','You walk past. The smell of ginger follows you for a while.','Pasas de largo. El olor a jengibre te acompaña un rato.')}],
      facts:[
        {at:[.7,.86,.95],label:t('Le prix du bol','What the bowl costs','Lo que cuesta el cuenco'),big:'65,3 ฿',text:t('Prix moyen d’un plat simple autour de Silom en 2026. Il était de 31 ฿ en 2012 : manger dehors reste abordable, mais a doublé.','Average price of a simple dish around Silom in 2026. It was ฿31 in 2012: eating out is still affordable, but it has doubled.','Precio medio de un plato sencillo cerca de Silom en 2026. En 2012 costaba 31 ฿: sigue siendo asequible, pero se ha duplicado.'),source:src.meal},
        {at:[.3,.3,.12],label:t('Ceux qui partent travailler','People heading to work','Los que van a trabajar'),big:'19 932 ฿',text:t('Le salaire moyen à Bangkok, par mois. Garde-le en tête : beaucoup de prix « pas chers » pour toi ne le sont pas pour eux.','The average monthly wage in Bangkok. Keep it in mind: many prices that feel cheap to you do not to them.','El salario medio mensual en Bangkok. Tenlo presente: muchos precios baratos para ti no lo son para ellos.'),source:src.wage}]},
    {id:'river',hour:'07:50',...scene('river'),look:.5,sound:['water','engine'],
      place:t('Sur le Chao Phraya','On the Chao Phraya','En el Chao Phraya'),
      title:t('La ville passe des deux côtés.','The city slides by on both sides.','La ciudad pasa a ambos lados.'),
      text:t('Le vent sur le fleuve, ou la clim et la vitesse au-dessus des embouteillages. Tu referas ce trajet demain. Et après-demain.','The wind on the river, or air conditioning and speed above the traffic. You will do this again tomorrow. And the day after.','El viento del río, o el aire acondicionado y la velocidad sobre los atascos. Mañana repetirás el trayecto. Y pasado mañana.'),
      options:[
        {id:'boat',label:t('Rester sur le bateau','Stay on the boat','Quedarme en el barco'),short:t('Le bateau','The boat','El barco'),cost:t('18 ฿ · plus long, à l’air libre','฿18 · slower, open air','18 ฿ · más lento, al aire libre'),
          after:t('Tu arrives les cheveux en bataille, et la tête claire.','You arrive with messy hair and a clear head.','Llegas despeinado y con la mente despejada.')},
        {id:'train',label:t('Prendre le métro aérien','Take the Skytrain','Tomar el metro elevado'),short:t('Le métro aérien','The Skytrain','El metro elevado'),cost:({picks:p})=>p.home==='far'?t('Jusqu’à 65 ฿ · plus rapide, climatisé','Up to ฿65 · faster, air-conditioned','Hasta 65 ฿ · más rápido, climatizado'):t('Jusqu’à 47 ฿ · plus rapide, climatisé','Up to ฿47 · faster, air-conditioned','Hasta 47 ฿ · más rápido, climatizado'),
          after:t('Les portes se ferment sur l’air froid. Tu seras à l’heure.','The doors close on the cold air. You will be on time.','Las puertas se cierran con el aire frío. Llegarás a tiempo.')}],
      facts:[
        {at:[.6,.33,.08],label:t('Le drapeau orange','The orange flag','La bandera naranja'),big:'18 ฿',text:t('La ligne orange a un prix unique, du lundi au vendredi. La jaune coûte 23 ฿ : regarde la couleur du drapeau avant de monter.','The orange line has a flat fare, Monday to Friday. Yellow costs ฿23: check the flag before boarding.','La línea naranja tiene tarifa única de lunes a viernes. La amarilla cuesta 23 ฿: mira la bandera antes de subir.'),source:src.boat},
        {at:[.865,.17,0],label:t('Au-dessus des bouchons','Above the traffic','Por encima del tráfico'),big:'17 – 65 ฿',text:t('Le métro aérien coûte 17 à 47 ฿ sur le réseau central, et jusqu’à 65 ฿ avec les extensions.','The Skytrain costs ฿17–47 on the central network and up to ฿65 with the extensions.','El metro elevado cuesta entre 17 y 47 ฿ en la red central, y hasta 65 ฿ con las extensiones.'),source:src.bts}]},
    {id:'market',hour:'17:40',...scene('market'),look:.4,sound:['crowd','street'],
      place:t('Au marché','At the market','En el mercado'),
      title:t('Une botte de basilic, et après ?','A bunch of basil, and then what?','Un manojo de albahaca, ¿y después?'),
      text:t('Ta journée de travail est finie. Tu as croisé ta voisine en montant hier. Tu pourrais cuisiner pour deux.','Your workday is over. You passed your neighbour on the stairs yesterday. You could cook for two.','Tu jornada ha terminado. Ayer te cruzaste con tu vecina en la escalera. Podrías cocinar para dos.'),
      options:[
        {id:'cook',label:t('Cuisiner et inviter ma voisine','Cook and invite my neighbour','Cocinar e invitar a mi vecina'),short:t('Cuisiner pour deux','Cook for two','Cocinar para dos'),cost:t('Environ 120 ฿ de courses · tu tentes ta chance','About ฿120 of groceries · worth a try','Unos 120 ฿ de compra · pruebas suerte'),
          after:t('Elle dit oui. Et te corrige sur la quantité de piment.','She says yes. And corrects you on the chilli.','Dice que sí. Y te corrige con el picante.')},
        {id:'later',label:t('Garder ma soirée libre','Keep my evening free','Dejar la noche libre'),short:t('Soirée libre','Free evening','Noche libre'),cost:t('Tu mangeras dehors · 65 ฿','You will eat out · ฿65','Cenarás fuera · 65 ฿'),
          after:t('Tu repars les mains vides. La nuit tombe d’un coup.','You leave empty-handed. Night falls all at once.','Te vas con las manos vacías. La noche cae de golpe.')}],
      facts:[
        {at:[.455,.74,.62],label:t('Demander le prix','Asking the price','Preguntar el precio'),big:'เท่าไหร่',text:t('« Tao rai ? » : combien ? Le thaï a cinq tons et son propre alphabet. Quelques mots changent l’accueil, mais un bail ou une démarche se prépare avec quelqu’un qui le lit.','“Tao rai?” means how much. Thai has five tones and its own script. A few words change how you are welcomed, but get help from someone who reads it for a lease or paperwork.','«Tao rai?» significa cuánto cuesta. El tailandés tiene cinco tonos y su propio alfabeto. Unas palabras cambian la acogida, pero para un contrato o un trámite busca ayuda de quien lo lea.'),source:{name:'Northern Illinois University · SEAsite',href:'https://seasite.niu.edu/Thai/LLF/profile.htm',when:t('Repère linguistique','Language reference','Referencia lingüística')}},
        {at:[.9,.36,.1],label:t('Ta place ici','Your place here','Tu lugar aquí'),big:'500 000 ฿',text:t('Pour le visa DTV des télétravailleurs, un consulat demande au moins cette somme sur le compte, relevés de trois mois à l’appui. Travailler pour une entreprise thaïe relève d’autres règles.','For the DTV remote-work visa, one consulate asks for at least this balance, backed by three months of statements. Working for a Thai company follows other rules.','Para el visado DTV de teletrabajo, un consulado pide al menos este saldo con extractos de tres meses. Trabajar para una empresa tailandesa sigue otras reglas.'),source:src.visa}]},
    {id:'night',hour:'20:00',...scene('night'),look:.56,steam:[.558,.585,.34,.6],sound:['wok','crowd','night'],
      place:t('Au coin de ta rue','On your corner','En la esquina de tu calle'),
      title:({picks:p})=>p.market==='cook'?t('Elle t’entraîne dehors.','She takes you outside.','Ella te lleva fuera.'):t('Deux tabourets sont libres.','Two stools are free.','Hay dos taburetes libres.'),
      text:({home,picks:p})=>p.market==='cook'?t(`Le dîner est fini. Ta voisine connaît la table du coin, deux tabourets sont libres. Ton téléphone vibre : il est ${call(home)} à ${home.name}.`,`Dinner is over. Your neighbour knows the table on the corner, and two stools are free. Your phone buzzes: it is ${call(home)} in ${home.name}.`,`La cena ha terminado. Tu vecina conoce la mesa de la esquina y hay dos taburetes libres. Vibra tu teléfono: son las ${call(home)} en ${home.name}.`):t(`On te fait signe de venir. Ton téléphone vibre aussi : il est ${call(home)} à ${home.name}, quelqu’un pense à toi.`,`Someone waves you over. Your phone buzzes too: it is ${call(home)} in ${home.name}, and someone is thinking of you.`,`Te hacen señas para que vengas. También vibra tu teléfono: son las ${call(home)} en ${home.name} y alguien piensa en ti.`),
      options:[
        {id:'table',label:({picks:p})=>p.market==='cook'?t('La suivre','Go with her','Ir con ella'):t('M’asseoir avec eux','Sit with them','Sentarme con ellos'),short:t('La table','The table','La mesa'),cost:t('Une heure · et peut-être des amis','An hour · and maybe friends','Una hora · y quizá amigos'),
          after:t('Tu comprends un mot sur cinq. Tu ris quand même.','You understand one word in five. You laugh anyway.','Entiendes una palabra de cada cinco. Te ríes igual.')},
        {id:'call',label:({picks:p})=>p.market==='cook'?t('La remercier et appeler la maison','Thank her and call home','Darle las gracias y llamar a casa'):t('Appeler la maison','Call home','Llamar a casa'),short:t('Appeler la maison','Call home','Llamar a casa'),cost:({home})=>t(`Il est ${call(home)} là-bas`,`It is ${call(home)} there`,`Allí son las ${call(home)}`),
          after:t('Au bout du fil, on te demande si tu es bien, ici.','On the line, they ask if you are happy here.','Al otro lado te preguntan si estás bien aquí.')}],
      facts:[
        {at:[.53,.45,.4],label:t('Yaowarat, le soir','Yaowarat after dark','Yaowarat por la noche'),big:'',text:t('Quand les commerces ferment, les stands s’installent. L’office du tourisme recommande d’y manger le soir : c’est le quartier chinois.','When the shops close, the food stalls set up. The tourism authority recommends Chinatown for dinner.','Cuando cierran las tiendas, llegan los puestos. La oficina de turismo recomienda cenar en el barrio chino.'),source:src.food}]}
  ],
  hard:[
    {label:t('Le droit de rester','The right to stay','El derecho a quedarte'),text:t('Rien n’est automatique. Pour le DTV, un consulat demande 500 000 ฿ sur le compte. Vérifie ton cas auprès du consulat dont tu dépends.','Nothing is automatic. For the DTV, one consulate asks for a ฿500,000 balance. Check your case with your own consulate.','Nada es automático. Para el DTV, un consulado pide 500 000 ฿ de saldo. Consulta tu caso con tu consulado.'),source:src.visa},
    {label:t('La chaleur, toute l’année','Heat, all year round','Calor, todo el año'),text:({climate:c,numeric:n})=>c?t(`De ${n(Math.min(...c.months))} à ${n(Math.max(...c.months))} °C de moyenne selon le mois. Pas de vraie pause en hiver.`,`Monthly averages run from ${n(Math.min(...c.months))} to ${n(Math.max(...c.months))} °C. Winter brings no real break.`,`Medias mensuales de ${n(Math.min(...c.months))} a ${n(Math.max(...c.months))} °C. El invierno no da tregua.`):t('Donnée manquante.','Missing data.','Dato no disponible.'),source:src.climate},
    {label:t('Vivre avec un salaire local','Living on a local wage','Vivir con un salario local'),text:t('19 932 ฿ en moyenne par mois. Avec un contrat local, le logement du centre de cette histoire dépasse le salaire entier.','฿19,932 a month on average. On a local contract, the central flat in this story costs more than the whole wage.','19 932 ฿ al mes de media. Con un contrato local, el piso céntrico de esta historia supera el sueldo entero.'),source:src.wage}
  ]
}
