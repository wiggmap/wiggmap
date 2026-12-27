// Short, independently sourced observations. Human-readable titles and credits
// stay next to the three versions so a correction reaches all locales.
import {t} from './catalog.js'
const sources={
  "paris": "https://www.paris.fr/pages/le-saviez-vous-les-fontaines-wallace-sont-une-des-richesses-patrimoniales-de-paris-6560",
  "lyon": "https://www.visiterlyon.com/decouvrir/sites-et-monuments/sites-et-monuments-remarquables/cours-et-traboules-du-vieux-lyon",
  "santo-domingo": "https://whc.unesco.org/pg.cfm?cid=31&id_site=526",
  "fukuoka": "https://www.city.fukuoka.lg.jp/keizai/yatai/shisei/documents/00_bosyuyokonado.pdf#page=4",
  "tokyo": "https://www.gotokyo.org/fr/see-and-do/history/index.html",
  "barcelona": "https://www.barcelonaturisme.com/newsletter/0609/bcn_newsletter_eng_print.html",
  "montreal": "https://www.mtl.org/en/experience/montreal-most-famous-icons",
  "buenos-aires": "https://turismo.buenosaires.gob.ar/en/otros-establecimientos/caminito?field_barrio_tid=All&field_categoria_general_tid_1=&page=1",
  "istanbul": "https://yerebatansarnici.gov.tr/en/"
}
function stop(id,credit,title,text){
  return [id,{title,text,source:{name:credit,url:sources[id],consulted:'2026-12-27'}}]
}
export const spotlights=Object.fromEntries([
  stop('paris','Ville de Paris',t('Le gobelet disparu','The missing cup','El vaso que desapareció'),
    t('À Paris, les premières fontaines Wallace avaient des gobelets en étain attachés à une chaîne. On y buvait à tour de rôle. Les gobelets ont disparu en 1952, pour des raisons d’hygiène.',
    'The first Wallace fountains in Paris had tin cups on chains. Passers-by took turns drinking from them. The city removed the cups in 1952 for hygiene reasons.',
    'Las primeras fuentes Wallace de París tenían vasos de estaño sujetos con cadenas. Los transeúntes bebían por turnos. La ciudad retiró los vasos en 1952 por higiene.')),
  stop('lyon','Office du tourisme de Lyon',t('Une rue derrière la porte','A street behind the door','Una calle detrás de la puerta'),
    t('Dans le Vieux Lyon, certaines portes ouvrent sur une autre rue. Ces passages traversent des immeubles et des cours habitées. Au 2, place du Gouvernement, seule la première cour côté rue du Gouvernement fait partie du parcours conventionné.',
    'In Vieux Lyon, some doorways lead through courtyards and homes to another street. At 2 place du Gouvernement, only the courtyard on the rue du Gouvernement side is covered by the public access agreement.',
    'En el Viejo Lyon, algunas puertas dan a otra calle a través de patios y edificios habitados. En el 2 de la place du Gouvernement, solo el patio del lado de la rue du Gouvernement forma parte del recorrido concertado.')),
  stop('santo-domingo','UNESCO',t('Le plan qui a traversé les mers','The city grid that travelled','Una cuadrícula que viajó'),
    t('Regarde les rues de la ville coloniale de Saint-Domingue. Ce quadrillage a servi de modèle aux urbanistes qui ont dessiné d’autres villes des Amériques. Le tracé se lit encore en suivant les carrefours à pied.',
    'Look at the intersecting streets of colonial Santo Domingo. Planners copied and adapted this grid in other cities across the Americas. You can still trace it on foot, one crossing at a time.',
    'Fíjate en las calles de la ciudad colonial de Santo Domingo. Su cuadrícula sirvió de modelo para otras ciudades de América. A pie, aún se distingue el trazado de cruce en cruce.')),
  stop('fukuoka','Ville de Fukuoka · 福岡市',t('Un restaurant sur roues','A restaurant on wheels','Un restaurante sobre ruedas'),
    t('Devant un yatai de Fukuoka, regarde sous le comptoir. La cuisine de rue tient sur une charrette. La Ville met même en avant la solidité des roues pour que le stand puisse être déplacé rapidement en cas d’urgence.',
    'Look under the counter of a Fukuoka yatai. The street kitchen fits on a cart. The city even specifies how sturdy the wheels need to be so the stall can be moved quickly in an emergency.',
    'Mira debajo de la barra de un yatai de Fukuoka. La cocina cabe en un carro. La ciudad incluso especifica la resistencia de las ruedas para que el puesto pueda moverse rápido en una emergencia.')),
  stop('tokyo','GO TOKYO',t('Le kilomètre zéro','Kilometre zero','El kilómetro cero'),
    t('Pour partir vers Kyoto à l’époque d’Edo, on pouvait prendre le pont Nihombashi comme point de départ. Cinq grandes routes partaient de ce pont. Il marque encore le kilomètre zéro des routes du Japon.',
    'On the way to Kyoto in the Edo period, you could start counting the distance at Nihombashi Bridge. Five main roads began here. The bridge still marks kilometre zero for Japan’s road network.',
    'Para ir a Kioto en la época de Edo, la distancia se podía contar desde el puente Nihombashi. De aquí partían cinco grandes caminos. El puente aún marca el kilómetro cero de las carreteras de Japón.')),
  stop('barcelona','Turisme de Barcelona',t('Avant les quartiers, des villages','Before the neighbourhoods','Cuando los barrios eran pueblos'),
    t('Sur un plan de Barcelone, suis la grille de l’Eixample jusqu’à Gràcia ou Sants. Ces quartiers étaient autrefois des localités distinctes. Le plan de Cerdà les a reliées à la vieille ville.',
    'Follow the Eixample grid towards Gràcia or Sants. These neighbourhoods were once separate towns. Cerdà’s plan connected them to the old city.',
    'Sigue la cuadrícula del Eixample hasta Gràcia o Sants. Estos barrios fueron localidades independientes. El plan de Cerdà los conectó con la ciudad antigua.')),
  stop('montreal','Tourisme Montréal',t('L’escalier passe dehors','Stairs on the outside','La escalera se queda fuera'),
    t('Sur le Plateau et dans le Mile End, le chemin du premier étage commence souvent sur le trottoir. Les escaliers extérieurs, courbes ou en colimaçon, libèrent de la place à l’intérieur des logements.',
    'In the Plateau and Mile End, the way upstairs often starts on the pavement. The curved and spiral staircases outside the buildings leave more space inside the homes.',
    'En el Plateau y Mile End, la subida al primer piso suele empezar en la acera. Las escaleras exteriores, curvas o de caracol, dejan más espacio dentro de las viviendas.')),
  stop('buenos-aires','Turismo Buenos Aires',t('La courbe de Caminito','The bend in Caminito','La curva de Caminito'),
    t('Dans La Boca, suis la courbe de Caminito. Un ruisseau passait là, puis une voie ferrée. Après la fermeture du chemin de fer, les voisins et le peintre Benito Quinquela Martín ont redonné des couleurs à la rue dans les années 1950.',
    'Follow the bend of Caminito in La Boca. A stream once ran here, then a railway. After the line closed, neighbours and painter Benito Quinquela Martín brought colour back to the street in the 1950s.',
    'Sigue la curva de Caminito en La Boca. Por aquí pasó un arroyo y después el ferrocarril. Tras el cierre de la línea, los vecinos y el pintor Benito Quinquela Martín devolvieron el color a la calle en los años cincuenta.')),
  stop('istanbul','Yerebatan Sarnıcı',t('Des colonnes en seconde vie','A second life for columns','Columnas con una segunda vida'),
    t('Sous la vieille ville, la Citerne Basilique aligne 336 colonnes. Si tu en compares les détails, tu verras des différences. La plupart viennent de bâtiments plus anciens, réutilisées pour soutenir les voûtes du réservoir.',
    'Beneath the old city, 336 columns support the Basilica Cistern. Compare their details and you can spot differences. Most came from older buildings and found a second use holding up the reservoir’s vaults.',
    'Bajo la ciudad antigua, 336 columnas sostienen la Cisterna Basílica. Compara los detalles de unas y otras. La mayoría proceden de edificios anteriores y se reutilizaron para sostener las bóvedas del depósito.'))
])
