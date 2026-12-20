// A spare hour, shared between four detours and one evening.
// Times and decisions belong to the story. Only the sourced margin is factual.
import {$,$$,t,esc,icon,names,lang} from './catalog.js'
import {streetSources,streetChecked} from './street-sources.js'
import {release,numeric} from './facts.js'
import {sequence} from './film-journey.js'
import {hasStreet} from './street-places.js'

const roles=[
  [t('Télétravail','Remote work','Teletrabajo'),
   t('La dernière visio attendra','The next call can wait','La videollamada puede esperar'),
   t('Tu viens de passer trois heures au casque. Le prochain appel est confidentiel. Où trouver du calme derrière une porte qui ferme ?',
     'Three hours in headphones. Your next call is confidential. Where can you shut the door and find some quiet?',
     'Tres horas con los auriculares puestos. La próxima llamada es confidencial. ¿Dónde puedes cerrar la puerta y encontrar silencio?'),
   t('Visiter un bureau partagé','Visit a coworking space','Visitar un espacio de trabajo'),
   t('Tester le son chez moi','Test the sound at home','Probar el sonido en casa'),
   t('Peut-on réserver une cabine à l’heure de mes appels ?','Can I book a booth when I have calls?','¿Puedo reservar una cabina cuando tenga llamadas?')],
  [t('Salariat','Office work','Trabajo asalariado'),
   t('La pause de midi','Lunch break','La pausa para comer'),
   t('Ton badge tape contre la table. À côté, tes collègues enfilent leurs vestes. Tu as apporté ton déjeuner. Tu les suis ?',
     'Your badge taps against the table. Your colleagues are getting their coats. You packed your lunch. Join them?',
     'Tu acreditación choca con la mesa. Tus colegas se ponen la chaqueta. Has traído comida. ¿Vas con ellos?'),
   t('Déjeuner avec l’équipe','Join the team for lunch','Comer en equipo'),
   t('Ouvrir ma boîte repas','Eat my packed lunch','Abrir mi fiambrera'),
   t('Quelle amplitude horaire le contrat prévoit-il, pauses comprises ?','How long is my contracted workday including breaks?','¿Cuánto dura la jornada del contrato con las pausas?')],
  [t('Études','Student life','Estudios'),
   t('Des notes à rattraper','Catching up','Apuntes pendientes'),
   t('Le cours s’est terminé trop vite. Deux pages de notes, un gros blanc au milieu. Un groupe se retrouve à la sortie.',
     'The lecture flew by. Two pages of notes, a big gap in the middle. A group is gathering by the door.',
     'La clase ha pasado volando. Dos páginas de apuntes y un hueco enorme en medio. Hay un grupo en la puerta.'),
   t('Revoir le cours à plusieurs','Compare notes together','Repasar en grupo'),
   t('Réviser en solo','Study solo','Repasar a solas'),
   t('Où étudier sans devoir consommer après les cours ?','Where can I study after class without buying anything?','¿Dónde puedo estudiar después de clase sin consumir?')],
  [t('En famille','Family life','En familia'),
   t('La roue de travers','A wobbly wheel','Una rueda torcida'),
   t('La poussette grince. En la pliant, tu te demandes comment se passerait le même trajet sous la pluie, enfant dans les bras.',
     'The buggy squeaks. As you fold it, you wonder how this trip would feel in the rain with a child in your arms.',
     'El carrito chirría. Mientras lo pliegas imaginas el mismo trayecto bajo la lluvia con tu bebé en brazos.'),
   t('Chercher un chemin plat','Look for a level route','Buscar un camino llano'),
   t('Continuer à pied','Carry on walking','Seguir a pie'),
   t('Quel trajet sans marches relie le logement au lieu de garde ?','Is there a step-free route from home to childcare?','¿Qué ruta sin escalones va de casa a la guardería?')],
  [t('À deux','As a couple','En pareja'),
   t('Deux agendas','Two calendars','Dos agendas'),
   t('Une seule pause en commun cette semaine. Un message propose de se retrouver à mi-chemin. De quoi avez-vous le plus envie ?',
     'Just one shared break this week. A message suggests meeting halfway. What would you both prefer?',
     'Solo coincidís en una pausa esta semana. Un mensaje propone quedar a medio camino. ¿Qué os apetece más?'),
   t('Se retrouver à midi','Meet at noon','Quedar a mediodía'),
   t('Garder du temps pour ce soir','Save time for tonight','Guardar tiempo para esta noche'),
   t('Quels jours nos horaires nous permettent-ils de dîner ensemble ?','Which days could we have dinner together?','¿Qué días podemos cenar juntos?')],
  [t('Retraite','Retirement','Jubilación'),
   t('Une place à table','A seat at the table','Sitio en la mesa'),
   t('Un atelier de dessin ouvre ses portes. Sur la table commune, une feuille blanche. Tu connais à peine les mots pour demander un crayon.',
     'A drawing class opens its doors. A blank page lies on the shared table. You barely know how to ask for a pencil.',
     'Abre un taller de dibujo. En la mesa común hay una hoja en blanco. Apenas sabes pedir un lápiz.'),
   t('Prendre place','Take a seat','Sentarme'),
   t('Emporter un programme','Take a schedule','Llevarme el programa'),
   t('Quelles activités de quartier sont accessibles dans ma langue ?','Which local activities can I join in my language?','¿Qué actividades del barrio puedo hacer en mi idioma?')],
  [t('À mon compte','Self-employed','Por cuenta propia'),
   t('Un premier devis','A first quote','El primer presupuesto'),
   t('Le devis est prêt. Reste la question de la facture à un client local. Tu suspends l’envoi le temps de vérifier les règles.',
     'The quote is ready. Can you invoice a local client here? You hold off sending it while you check the rules.',
     'El presupuesto está listo. ¿Puedes facturar a un cliente local? Esperas a comprobar las normas antes de enviarlo.'),
   t('Préparer un rendez-vous','Prepare for an appointment','Preparar una cita'),
   t('Classer mes documents','Sort my documents','Ordenar mis documentos'),
   t('Quel statut et quelles autorisations faut-il pour facturer ici ?','What status and permits do I need to invoice here?','¿Qué régimen y permisos necesito para facturar aquí?')]
]
const chapters={
  kyoto:{
    path:'kyoto',
    images:['home',['tea','lane'],'lane','market','river','night'],
    start:t('Le bruit du bois','The sound of wood','El sonido de la madera'),
    line:t('Un vélo passe derrière la cloison. L’eau frémit. Tu as une heure à répartir entre les détours de la journée et ta soirée.',
      'A bike rolls past the wooden wall. Water simmers. You have an hour to split between detours and your evening.',
      'Pasa una bici tras la pared de madera. Hierve el agua. Tienes una hora para repartir entre los desvíos del día y la noche.'),
    breakfast:t('Prendre le thé au comptoir','Have tea at the counter','Tomar té en la barra'),
    short:t('Manger du riz chez moi','Have rice at home','Comer arroz en casa'),
    paths:[
      [t('Les deux mains au chaud','Warm hands','Las manos calientes'),
       t('Tu reposes ta tasse. Par la porte ouverte, la rue grimpe entre les façades. Un dernier thé avant de filer ?',
         'You put down your cup. Through the open door the street rises between houses. One more tea before leaving?',
         'Dejas la taza. Por la puerta abierta ves la cuesta entre las casas. ¿Otro té antes de irte?'),
       t('Demander une autre infusion','Ask for a second brew','Pedir otra infusión')],
      [t('La montée','The climb','La subida'),
       t('Au bout de la rue, une pagode entre deux toits. À pied, la pente change tout. Quel chemin prendrais-tu chaque matin ?',
         'At the end of the lane, a pagoda between two roofs. On foot the slope changes everything. Which way would you go every morning?',
         'Al fondo de la calle, una pagoda entre dos tejados. A pie la pendiente lo cambia todo. ¿Por dónde pasarías cada mañana?'),
       t('Remonter vers la pagode','Climb towards the pagoda','Subir hacia la pagoda')]
    ],
    stop:[t('Sous la verrière','Under the arcade','Bajo la cubierta'),
      t('À Nishiki, tu hésites devant deux variétés de légumes en saumure. Tu as chez toi juste assez de riz pour ce soir.',
        'At Nishiki, two kinds of pickled vegetables catch your eye. You have just enough rice at home for tonight.',
        'En Nishiki dudas entre dos tipos de encurtidos. En casa te queda justo el arroz para esta noche.'),
      t('Composer mon dîner','Pick out dinner','Elegir mi cena')],
    end:t('Au bord de la Kamo','Beside the Kamo','A orillas del Kamo'),
    out:t('Longer la rivière','Follow the river','Pasear junto al río'),
    late:t('La lumière des lanternes','Lantern light','Luz de faroles'),
    facts:[
      ['hokan',t('La pagode de Yasaka appartient au temple Hōkan-ji, entre Kiyomizu-dera et le sanctuaire de Yasaka.',
        'Yasaka Pagoda is part of Hōkan-ji Temple, between Kiyomizu-dera and Yasaka Shrine.',
        'La pagoda Yasaka forma parte del templo Hōkan-ji, entre Kiyomizu-dera y el santuario Yasaka.')],
      ['transit',t('Pour rejoindre Higashiyama depuis la gare de Kyoto, la ville suggère le métro avec changement à Karasuma Oike.',
        'To reach Higashiyama from Kyoto Station the city suggests changing subway lines at Karasuma Oike.',
        'Para llegar a Higashiyama desde la estación de Kioto, la ciudad propone cambiar de metro en Karasuma Oike.')],
      ['kcrowd',t('Le guide municipal signale des marches entre Ninenzaka et Sannenzaka. À vérifier avant d’y passer chargé.',
        'The city guide notes steps between Ninenzaka and Sannenzaka. Check the route before carrying groceries there.',
        'La guía municipal indica escalones entre Ninenzaka y Sannenzaka. Comprueba el camino antes de llevar bolsas.')]
    ]
  },
  'rio-de-janeiro':{
    path:'rio',
    images:['home',['street','beach'],'street','market','beach','night'],
    start:t('Avant le bruit','Before the noise','Antes del ruido'),
    line:t('Un ballon rebondit en bas. Tu ouvres en grand. Tu as une heure à répartir entre les détours de la journée et ta soirée.',
      'A ball bounces downstairs. You throw the window wide open. You have an hour to split between detours and your evening.',
      'Abajo rebota una pelota. Abres de par en par. Tienes una hora para repartir entre los desvíos del día y la noche.'),
    breakfast:t('Prendre un jus au comptoir','Stop for juice at the counter','Tomar un zumo en la barra'),
    short:t('Café maison, puis la plage','Coffee at home, then the beach','Café en casa y luego la playa'),
    paths:[
      [t('Derrière la plage','One block inland','Detrás de la playa'),
       t('Le verre est encore givré quand tu règles. Deux rues plus loin, tu aperçois les arbres d’une place. Un raccourci vers le métro ?',
         'The glass is still frosty when you pay. Two blocks away you spot the trees of a square. A shortcut to the metro?',
         'El vaso sigue helado cuando pagas. Dos calles más allá ves los árboles de una plaza. ¿Un atajo al metro?'),
       t('Explorer la place','Explore the square','Explorar la plaza')],
      [t('De sable et de sel','Sand and salt','Arena y sal'),
       t('Le jour commence à peine et tu as déjà du sable entre les orteils. Tu pourrais quitter les chaussures et marcher dans l’eau.',
         'The day has barely begun and there is already sand between your toes. You could slip off your shoes and wade in.',
         'Apenas amanece y ya tienes arena entre los dedos. Podrías quitarte los zapatos y mojarte los pies.'),
       t('Marcher dans les vagues','Walk in the surf','Caminar entre las olas')]
    ],
    stop:[t('La dernière mangue','The last mango','El último mango'),
      t('À la fruiterie, tu reconnais les mangues de ton jus préféré. Le sac est déjà lourd. Tu as envie d’une salade de fruits pour deux.',
        'At the fruit stand you recognise the mangoes in your favourite juice. Your bag is heavy already. How about fruit salad for two?',
        'En la frutería reconoces los mangos de tu zumo favorito. La bolsa ya pesa. Te apetece preparar una ensalada de frutas para dos.'),
      t('Choisir les fruits','Choose the fruit','Elegir la fruta')],
    end:t('Les pieds dans le sable','Feet in the sand','Los pies en la arena'),
    out:t('Retrouver les joueurs','Join the players','Ir a jugar en la playa'),
    late:t('La nuit d’Ipanema','Ipanema after dark','La noche de Ipanema'),
    facts:[
      ['osorio',t('À General Osório, l’accès A donne sur la place. MetrôRio indique des ascenseurs à l’accès E, côté Lagoa.',
        'At General Osório, exit A leads to the square. MetrôRio lists lifts at exit E on the Lagoa side.',
        'En General Osório, la salida A da a la plaza. MetrôRio indica ascensores en la salida E, hacia Lagoa.')],
      ['paz',t('Nossa Senhora da Paz est aussi une station de métro à Ipanema. Repère les sorties Joana Angélica et Maria Quitéria.',
        'Nossa Senhora da Paz is another metro station in Ipanema. Look for Joana Angélica and Maria Quitéria exits.',
        'Nossa Senhora da Paz es otra estación de metro en Ipanema. Busca las salidas Joana Angélica y Maria Quitéria.')],
      ['riofood',t('Le dimanche, la place General Osório accueille une foire d’art et d’artisanat dont les débuts remontent à la fin des années 1960.',
        'On Sundays, General Osório Square hosts an arts and crafts fair that dates back to the late 1960s.',
        'Los domingos, la plaza General Osório acoge una feria de arte y artesanía nacida a finales de los años sesenta.')]
    ]
  },
  bangkok:{
    path:'bangkok',
    images:['home',['street','river'],'home','market','river','night'],
    start:t('Rideaux ouverts','Curtains wide','Cortinas abiertas'),
    line:t('Un rectangle de soleil glisse sur la table. Dehors, un moteur démarre. Tu as une heure à répartir entre les détours de la journée et ta soirée.',
      'A sliver of sunlight crosses the table. An engine starts outside. You have an hour to split between detours and your evening.',
      'Un rectángulo de sol recorre la mesa. Fuera arranca un motor. Tienes una hora para repartir entre los desvíos del día y la noche.'),
    breakfast:t('Un bol de jok au stand','Stop for a bowl of jok','Un bol de jok en el puesto'),
    short:t('Manger chez moi, puis le quai','Eat at home, then the pier','Comer en casa e ir al muelle'),
    paths:[
      [t('Le fond du bol','The last spoonful','La última cucharada'),
       t('La bouillie de riz fume encore sous le gingembre. À la table voisine, on te montre sur un plan comment rejoindre le fleuve.',
         'Rice porridge steams under slivers of ginger. Someone at the next table points out the way to the river on a map.',
         'Las gachas de arroz humean bajo las tiras de jengibre. En la mesa de al lado te muestran en un plano cómo llegar al río.'),
       t('Repérer l’embarcadère','Find the pier','Buscar el embarcadero')],
      [t('Le bateau orange','The orange flag','La bandera naranja'),
       t('Tu prends le bateau sur le Chao Phraya. Depuis le pont tu repères un débarcadère plus loin que le tien. Et si tu descendais là-bas ?',
         'You take the boat on the Chao Phraya. From the deck you spot a pier beyond your stop. What if you got off there?',
         'Tomas el barco por el Chao Phraya. Desde la cubierta ves un muelle más allá de tu parada. ¿Y si te bajas allí?'),
       t('Essayer un autre arrêt','Try another stop','Probar otra parada')]
    ],
    stop:[t('Les mains pleines','Hands full','Las manos ocupadas'),
      t('Le parfum du basilic passe sous le store. Il te reste du riz chez toi. Quelques œufs, une botte d’herbes, et tu as de quoi faire dîner deux personnes.',
        'The smell of basil drifts under the awning. There is rice at home. A few eggs, a bunch of herbs and you have dinner for two.',
        'El olor a albahaca se cuela bajo el toldo. Queda arroz en casa. Con unos huevos y un manojo de hierbas tienes cena para dos.'),
      t('Faire les courses','Buy the ingredients','Comprar los ingredientes')],
    end:t('Le fleuve au couchant','River at dusk','El río al atardecer'),
    out:t('Flâner près du quai','Wander by the pier','Pasear por el muelle'),
    late:t('À feu vif','Over a high flame','A fuego vivo'),
    facts:[
      ['bts',t('Sur le plan du BTS, cherche le code S6 pour la station Saphan Taksin.',
        'On the BTS map, look for S6 to find Saphan Taksin station.',
        'En el plano del BTS, busca el código S6 para localizar la estación de Saphan Taksin.')],
      ['boat',t('L’opérateur affiche 18 THB le trajet sur la ligne orange de Nonthaburi à Rajsingkorn, du lundi au vendredi. Vérifie ton arrêt et ton horaire.',
        'The operator lists a flat fare of THB 18 on the orange line from Nonthaburi to Rajsingkorn, Monday to Friday. Check your stop and departure.',
        'El operador indica una tarifa de 18 THB en la línea naranja entre Nonthaburi y Rajsingkorn, de lunes a viernes. Confirma la parada y el horario.')],
      ['boat',t('Les bateaux ne font pas tous le même trajet. La ligne jaune relie Nonthaburi à Sathorn. La ligne verte et jaune part de Pakkret.',
        'Boats follow different routes. The yellow line runs from Nonthaburi to Sathorn. The green and yellow line starts at Pakkret.',
        'Las rutas varían. La línea amarilla va de Nonthaburi a Sathorn. La verde y amarilla sale de Pakkret.')]
    ]
  }
}
const sources={
  ...streetSources,
  bts:{label:'BTS · Routes & Fares',href:'https://www.bts.co.th/eng/routemap.html'},
  boat:{label:'Chao Phraya Express Boat',date:'2026-11-23',href:'https://www.chaophrayaexpressboat.com/chaophrayaexpressboat?lang=en'}
}
export const hasDay=p=>Object.hasOwn(chapters,p?.id)
const times=['06:45','08:00','12:00','16:00','17:20','20:30']
const make=t('Scénario fictif · Images générées par IA','Fictional day · AI-generated images','Día ficticio · Imágenes generadas por IA')
const profile=t('Ma vie ici','My life here','Mi vida aquí')
const allowance=t('Temps disponible','Spare time','Tiempo disponible')
const previous=t('Revenir sur mon choix','Change my choice','Cambiar mi elección')
const retry=t('Essayer une autre vie','Try another life','Probar otra vida')
const calculator=t('Chiffrer ma journée','Budget for my day','Calcular mi presupuesto')
const toCheck=t('À vérifier sur place','To check in person','Por comprobar allí')
const guide=t('Repère local','Local insight','Dato local')
const from=t('Consulté le','Accessed','Consulta')
const endLabel=t('Ma soirée','My evening','Mi noche')
const notes=t('Télécharger ma journée','Download my day','Descargar mi día')
const minLeft=t('min libres','min left','min libres')
const detour=15
const kept=t('15 min gardées pour ce soir','Save 15 min for tonight','Guardar 15 min para esta noche')
const themes={
  kyoto:[t('La pagode','The pagoda','La pagoda'),t('Le métro','Subway','El metro'),t('Les marches','Steps','Escaleras')],
  rio:[t('Les ascenseurs','Lifts','Ascensores'),t('Le métro','Subway','El metro'),t('Le marché','Market','Mercado')],
  bangkok:[t('Le BTS','BTS','El BTS'),t('Prix du bateau','Boat fare','Tarifa de barco'),t('Les lignes','Boat routes','Líneas de barco')]
}
const rule=t('Les quatre détours prennent chacun 15 min dans ce récit. Chaque détour choisi réduit d’autant ta soirée libre. Horaires, rencontres et logement sont imaginés. Le loyer et les trajets réels restent à vérifier.',
  'Each of four optional detours uses 15 minutes of your free evening in this story. Times, encounters and housing are fictional. Check rent and travel times separately.',
  'Cada uno de los cuatro desvíos opcionales resta 15 minutos a tu noche libre en este relato. Horarios, encuentros y vivienda son imaginarios. Comprueba el alquiler y los trayectos aparte.')
const route=t('Mes choix','My choices','Mis decisiones')
const dateLabel=iso=>new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(iso))
const factText=([k,line])=>{
  const source=sources[k]
  return `<p>${line}</p><a href="${esc(source.href)}" target="_blank" rel="noopener noreferrer">${esc(source.label)} ↗</a>
    <small>${source.date?dateLabel(source.date)+' · ':''}${from} ${dateLabel(streetChecked)}</small>`
}
function localClimate(p){
  const c=release?.climate[p.id],s=release?.sources.climate
  if(!c||!s)return ''
  const months=t(['Janvier','Août'],['January','August'],['Enero','Agosto'])
  const temperatures=[0,7].map((m,i)=>months[i]+' '+numeric(c.months[m])+' °C').join(' · ')
  const method=t('Moyennes mensuelles en station, relevés retenus sur au moins 24 ans. Distance au point de l’atlas.',
    'Monthly station averages based on at least 24 years of data. Distance from atlas point.',
    'Medias mensuales de la estación con datos de al menos 24 años. Distancia al punto del atlas.')
  return `<p>${temperatures}</p><a href="${esc(s.href)}" target="_blank" rel="noopener noreferrer">${esc(s.source)} · ${s.basis} ↗</a>
     <small>${method} ${esc(c.station)} · ${numeric(c.distance)} km</small>`
}

const less=t('Aller directement à destination','Head straight there','Ir directamente')
const skip=t('Passer mon chemin','Keep walking','Seguir de largo')
const stay=t('Rentrer tranquillement','Spend the evening at home','Volver a casa con calma')
const brief=t('S’arrêter un instant','Pause for a moment','Parar un momento')
const minute=t('de détour','detour','de desvío')
const later=t('pour ce soir','for tonight','para esta noche')
const title=t('Une heure à toi','An hour of your own','Una hora para ti')
const check=t('Demander sur Connect','Ask on Connect','Preguntar en Connect')

function story(city,role,path,free){
  const [,heading,text,first,second]=role
  const [place,line,walk]=city.paths[path[0]??0]
  const [grocery,basket,buy]=city.stop
  const plan=path[3]===0
    ?t('Tes courses en main, tu reçois une invitation à sortir. Et si tu proposais plutôt un dîner à la maison ?',
       'An invitation to go out arrives as you carry your groceries home. How about inviting someone over instead?',
       'Con la compra en la mano te invitan a salir. ¿Y si propones una cena en casa?')
    :t('Un message. On te propose de se retrouver dehors avant de manger. Le temps que tu as gardé est à toi.',
       'A message. Someone wants to meet outside before dinner. The time you saved is yours now.',
       'Un mensaje. Te proponen quedar fuera antes de cenar. El tiempo que has guardado es tuyo.')
  return [
    [city.start,city.line,city.breakfast,city.short],
    [place,line,walk,less],
    [heading,text,first,second],
    [grocery,basket,buy,skip],
    free?[city.end,plan,free>15?city.out:brief,path[3]===0?t('Inviter à dîner','Host dinner','Invitar a cenar'):stay]
      :[city.end,t('Tu as pris les quatre détours. Il est temps de rentrer. Lequel referais-tu, même si cela raccourcit ta soirée ?',
        'You took all four detours. Time to head home. Which would you take again, even if it meant a shorter evening?',
        'Elegiste los cuatro desvíos. Toca volver a casa. ¿Cuál repetirías aunque acortara tu tarde?'),stay]
  ]
}
function ending(path,free){
  if(!free)return t('Tu as glissé quatre pauses dans une journée ordinaire. Pour garder une demi-heure ce soir, il aurait fallu renoncer à deux d’entre elles.',
    'Four breaks woven into an ordinary day. Keeping half an hour for tonight would have meant giving up two of them.',
    'Cuatro pausas en un día corriente. Para guardar media hora para esta noche habrías tenido que renunciar a dos.')
  if(path[4]===0)return t('Tu as gardé du temps pour retrouver quelqu’un dehors. Le trajet du retour reste à tester à cette heure.',
    'You kept time to meet someone outside. Try the route back home at this hour.',
    'Has guardado tiempo para ver a alguien fuera. Falta probar el trayecto de vuelta a esta hora.')
  if(path[3]===0)return t('Ce soir, une chaise de plus à table. En visitant un logement, regarde où tu la mettrais.',
    'One more chair at the table tonight. When viewing a home, see where you would put it.',
    'Esta noche, una silla más a la mesa. Cuando visites una vivienda, mira dónde la pondrías.')
  return t('Tu as gardé la fin de la journée pour toi. Avant de signer un bail, reviens écouter la rue à cette heure.',
    'You kept the end of the day for yourself. Before signing a lease, come back to hear this street at this hour.',
    'Has reservado el final del día para ti. Antes de firmar un alquiler, vuelve para escuchar la calle a esta hora.')
}

function download(p,role,record,free,conclusion,city){
  const lines=['WiggMap · '+p.name+' · '+role[0],make,'',rule,'',route,...record,
    free+' min '+later,conclusion,'',toCheck,role[5],'',guide]
  for(const [key,line] of city.facts){
    const src=sources[key]
    lines.push(line,src.label+' · '+(src.date||'')+' '+src.href,from+' '+streetChecked,'')
  }
  const link=document.createElement('a')
  link.download='WiggMap-'+p.id+'.txt'
  link.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}

export function lived({mount,p,go,popup}){
  const city=chapters[p.id]
  const day=document.createElement('article')
  day.id='lived'
  day.dataset.city=city.path
  let path=[],role=roles[0],photo,generation=0,galleryExit
  const track=hasStreet(p.id)?sequence(p.id):null
  const archiveLabel=t('Images réelles','Archive images','Imágenes reales')
  day.innerHTML=`<div class="ld-film" aria-hidden="true"></div>
    <header>
      <button class="ld-exit" aria-label="${names.back} · ${esc(p.name)}">${icon('arrow-left',20)}${esc(p.name)}</button>
      <span>${title}</span>
      <div class="ld-windows">
        ${track?`<button class="ld-archive" aria-label="${archiveLabel}" title="${archiveLabel}">${icon('images',18)}<span>${archiveLabel}</span></button>`:''}
        <button class="ld-local">${icon('book-open',18)}${guide}</button>
      </div>
    </header>
    <section class="ld-panel"></section>`
  mount.replaceChildren(day)
  document.body.classList.add('in-lived')
  const film=$('.ld-film',day),panel=$('.ld-panel',day)
  $('.ld-exit',day).onclick=()=>go('place',p.id)
  // The cutaway belongs to the story. Closing it restores the decision in
  // progress. Shared links point to the public archive, never the chosen role.
  const watch=$('.ld-archive',day)
  if(watch)watch.onclick=async()=>{
    watch.disabled=true
    try{
      const [{gallery},{documentary},{cityWindow}]=await Promise.all([
        import('./projection.js'),import('./documentary.js'),import('./window-city.js')])
      if(!day.isConnected)return
      const scene=track.find(s=>s.key===photo?.dataset.image)||track[0]
      galleryExit=gallery({mount:document.body,p,scene,day:true,stand:track.indexOf(scene),
        files:documentary.filter(d=>d.city===p.id),cityWindow:()=>cityWindow(p,popup),
        share:text=>popup(names.link,`<input readonly value="${esc(text)}" aria-label="${names.link}">`),
        onDismiss:()=>{galleryExit=null;watch.focus({preventScroll:true})}})
    }catch{if(day.isConnected)popup(archiveLabel,t('Archives indisponibles.','Archive unavailable.','Archivo no disponible.'))}
    finally{watch.disabled=false}
  }
  function showPhoto(step){
    const firstRoute=city.images[1][path[0]]
    let key=step===1?firstRoute:city.images[step]
    // Return indoors between outings instead of freezing on the previous street.
    if(step===2&&(key===firstRoute||role===roles[0]))key='home'
    const version=++generation
    if(photo?.dataset.image===key)return
    const img=new Image()
    img.alt=''
    img.dataset.image=key
    img.fetchPriority='high'
    img.decoding='async'
    img.src='media/cinema/'+city.path+'-'+key+'.webp'
    img.onerror=()=>{if(version===generation){film.replaceChildren();photo=null}}
    img.onload=()=>{
      if(version!==generation)return
      const old=photo
      photo=img
      film.append(img)
      if(!old||matchMedia('(prefers-reduced-motion: reduce)').matches||!img.animate){old?.remove();return}
      img.animate([{opacity:0},{opacity:1}],{duration:480,easing:'ease-in-out'}).onfinish=()=>old.remove()
    }
  }
  function draw(focus=true){
    const i=path.length,finished=i===5
    const spent=path.slice(0,4).reduce((sum,choice)=>sum+(choice===0?detour:0),0)
    const free=60-spent
    const scenes=story(city,role,path,free)
    const record=path.map((answer,j)=>times[j]+'  '+scenes[j][2+answer])
    const [heading,line,...labels]=finished?[city.late,ending(path,free)]:scenes[i]
    showPhoto(i)
    day.dataset.step=i
    const sourceIndex=[0,1,0,2,1,1][i]
    const local=city.facts[sourceIndex]
    const weather=i===0&&localClimate(p)
    const topic=finished?guide:weather?t('Climat','Climate','Clima'):themes[city.path][sourceIndex]
    $('.ld-local',day).innerHTML=icon('book-open',18)+topic
    $('.ld-local',day).hidden=finished
    $('.ld-local',day).onclick=()=>{
      const note=finished?city.facts.map(factText).join(''):weather||factText(local)
      popup(guide+' · '+p.name,`<div class="ld-info">${note}<hr><b>${title}</b><p>${rule}</p></div>`)
    }
    const back=`<button class="ld-prev" title="${previous}">${icon('undo-2',17)}${previous}</button>`
    const options=labels.map((label,j)=>{
      const hint=i===4?(free?free+' min':t('Voir mon bilan','See my day','Ver mi balance')):j===0?detour+' min '+minute:kept
      return `<button class="ld-option" data-path="${j}"><span>${label}<small>${hint}</small></span>${icon('arrow-right',19)}</button>`
    }).join('')
    const change=i===0&&`<label class="ld-profile">${profile}
      <select aria-label="${profile}">${roles.map(([roleName],j)=>`<option value="${j}" ${roles[j]===role?'selected':''}>${roleName}</option>`).join('')}</select>
    </label>`
    const summary=finished&&`<div class="ld-summary">
      <div class="ld-totals">${spent} min · ${t('Détours','Detours','Desvíos')}<span>${free} min · ${endLabel}</span></div>
      <p>${line}</p><p><strong>${toCheck}</strong> · ${role[5]}</p>
      <button class="ld-proof">${icon('book-open',17)}${t('Vérifier mes repères locaux','Check local facts','Consultar datos locales')} ${icon('arrow-up-right',16)}</button>
      <details><summary>${route} · ${role[0]}</summary><ol>${record.map((line,k)=>`<li><button data-revisit="${k}">${line} ${icon('undo-2',16)}</button></li>`).join('')}</ol>
        <small>${rule}</small></details>
      <div class="ld-actions"><button class="ld-budget">${icon('wallet',18)}${calculator}</button>
        <button class="ld-download">${icon('file-text',17)}${notes}</button>
        <button class="ld-ask">${check} ${icon('arrow-up-right',16)}</button></div>
    </div>`
    panel.innerHTML=`<div class="ld-main">
      <div class="ld-print"><time>${times[i]}</time> <span>${esc(p.name)} · ${role[0]}</span></div>
      <h1 tabindex="-1">${heading}</h1>
      ${finished?summary:`<p>${line}</p>`}
    </div>
    ${finished?'':`<div class="ld-decision">
      ${i===0?change:`<div class="ld-free"><span>${allowance}</span>${free} ${minLeft}</div>`}
      ${options}</div>`}
    <footer>
      <div class="ld-bars" aria-hidden="true">${times.map((_,j)=>`<i class="${j<=i?'lit':''}"></i>`).join('')}</div>
      ${finished?`<button class="ld-retry">${icon('rotate-ccw',17)} ${retry}</button>`:i?back:`<button class="ld-budget">${icon('wallet',17)}${calculator}</button>`}
      <span>${make}</span>
    </footer>`
    if(i===0)$('select',panel).onchange=e=>{
      role=roles[+e.target.value]
      $('.ld-print span',panel).textContent=p.name+' · '+role[0]
    }
    for(const button of $$('[data-path]',panel))button.onclick=()=>{path.push(+button.dataset.path);draw()}
    if(i&&!finished)$('.ld-prev',panel).onclick=()=>{path.pop();draw()}
    if(finished){
      $('.ld-proof',panel).onclick=$('.ld-local',day).onclick
      $('.ld-retry',panel).onclick=()=>{path=[];draw()}
      $('.ld-download',panel).onclick=()=>download(p,role,record,free,line,city)
      $('.ld-ask',panel).onclick=()=>go('community',p.id,false,{topic:['work','work','culture','transport','culture','culture','work'][roles.indexOf(role)]})
      for(const button of $$('[data-revisit]',panel))button.onclick=()=>{path.length=+button.dataset.revisit;draw()}
    }
    const budget=$('.ld-budget',panel)
    if(budget)budget.onclick=()=>go('place',p.id,false,{scene:'calculator'})
    if(focus){
      $('h1',panel).focus({preventScroll:true})
      window.scrollTo({top:0,behavior:'instant'})
    }
  }
  draw(false)
  return ()=>{++generation;galleryExit?.();document.body.classList.remove('in-lived')}
}
