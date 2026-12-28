import {t} from './catalog.js'

// The scene is fictional. Each stop points to a separately documented place
// or practice in Kyoto. Dates record source checks, not publication dates.
const date='2026-12-20'

export const stories={
  tea:{
    title:t('Un carrosse à croquer','A carriage in one bite','Una carroza de un bocado'),
    body:t(
      'À Nishijin, la maison Oimatsu façonne le Gosho-Guruma, « carrosse impérial ». Pour donner sa forme à ce petit cube de pâte de haricots rouges, il faut un moule en bois en trois pièces.',
      'In Nishijin, the confectioner Oimatsu makes Gosho-Guruma, the “imperial carriage”. A three-piece wooden mould gives this little cube of red bean paste its shape.',
      'En Nishijin, la confitería Oimatsu prepara el Gosho-Guruma, la «carroza imperial». Un molde de madera de tres piezas da forma a este cubito de pasta de judías rojas.'),
    question:t(
      'En cette saison, quelle douceur offrirais-tu avec le thé ?',
      'Which sweet would you serve with tea this time of year?',
      '¿Qué dulce servirías con el té en esta época del año?'),
    source:t('Kyoto Travel · Confiseries de Nishijin','Kyoto Travel · Traditional sweets of Nishijin','Kyoto Travel · Dulces de Nishijin'),
    url:'https://kyoto.travel/en/travel-inspiration/traditional-sweets/',
    date
  },
  lane:{
    title:t('La maison familiale','A house in the family','La casa familiar'),
    body:t(
      'Les enfants sont partis. Que faire de la machiya familiale ? À Kyoto, le centre KCCC conseille les propriétaires qui hésitent entre louer, vendre et financer la rénovation de leur maison de ville.',
      'The children have moved out. What becomes of the family machiya? Kyoto’s KCCC offers advice on renting out or selling a townhouse and on paying for renovations.',
      'Los hijos se han ido de casa. ¿Qué hacer con la machiya familiar? En Kioto, el centro KCCC asesora a quienes se plantean alquilar su casa urbana, venderla o financiar las obras.'),
    question:t(
      'D’après le bail, qui paierait les réparations du toit ?',
      'Under the lease, who would pay for roof repairs?',
      'Según el contrato, ¿quién pagaría la reparación del tejado?'),
    source:t('KCCC · Conseils sur les machiya','KCCC · Kyo-machiya consultation','KCCC · Consultas sobre las machiya'),
    url:'https://kyoto-machisen.jp/en/machiya/',
    date
  },
  tower:{
    title:t('Quel Yasaka ?','Which Yasaka?','¿Cuál de los dos Yasaka?'),
    body:t(
      'Un rendez-vous « à Yasaka » peut te faire attendre longtemps. Yasaka-no-tō désigne la pagode de 46 mètres du temple Hōkan-ji. Elle se dresse entre le sanctuaire Yasaka-jinja et le temple Kiyomizu-dera.',
      '“Meet at Yasaka” could leave you waiting. Yasaka-no-tō is the 46-metre pagoda of Hōkan-ji Temple. It stands between Yasaka-jinja Shrine and Kiyomizu-dera Temple.',
      '«Nos vemos en Yasaka» puede suponer una larga espera. Yasaka-no-tō es la pagoda de 46 metros del templo Hōkan-ji. Se alza entre el santuario Yasaka-jinja y el templo Kiyomizu-dera.'),
    question:t(
      'Tu m’attends à la pagode ou au sanctuaire ?',
      'Are you waiting by the pagoda or at the shrine?',
      '¿Me esperas en la pagoda o en el santuario?'),
    source:t('Kyoto Travel · Pagode de Yasaka','Kyoto Travel · Yasaka Pagoda','Kyoto Travel · Pagoda de Yasaka'),
    url:'https://kyoto.travel/en/destinations/hokanji-templeyasaka-pagoda/',
    date
  },
  water:{
    title:t('Le lac derrière le ruisseau','The lake behind the stream','El lago detrás del arroyo'),
    body:t(
      'Dans le jardin de Murin-an, le ruisseau arrive de loin. Il reçoit l’eau du canal du lac Biwa. Les montagnes de Higashiyama entrent aussi dans la composition, par un jeu de « paysage emprunté ».',
      'The stream in Murin-an’s garden has a long journey behind it. Water flows in from the Lake Biwa Canal. The design draws in the Higashiyama mountains too, a technique called “borrowed scenery”.',
      'El arroyo del jardín de Murin-an recibe agua del canal del lago Biwa. Las montañas de Higashiyama también forman parte de la composición gracias a la técnica del «paisaje prestado».'),
    question:t(
      'Depuis ta fenêtre idéale, quel paysage emprunterais-tu ?',
      'What view would you borrow for your ideal window?',
      '¿Qué paisaje tomarías prestado para tu ventana ideal?'),
    source:t('Murin-an · Le jardin de Higashiyama','Murin-an · Garden in Higashiyama','Murin-an · El jardín de Higashiyama'),
    url:'https://murin-an.jp/en/',
    date
  },
  garden:{
    title:t('Une porte devenue jardin','A gate becomes a garden','Una puerta hecha jardín'),
    body:t(
      'Au nord du pavillon Hōjō du Tōfuku-ji, un damier irrégulier se dessine dans la mousse. Les cases de pierre soutenaient autrefois la porte principale du temple.',
      'In the north garden of Tōfuku-ji’s Hōjō, stone squares form an uneven checkerboard in the moss. They once supported the temple’s front gate.',
      'En el jardín norte del Hōjō de Tōfuku-ji, la piedra y el musgo dibujan un tablero irregular. Las piedras sostenían la puerta principal del templo.'),
    question:t(
      'Si tu rénovais une maison, que garderais-tu pour le jardin ?',
      'If you renovated a house, what would you keep for the garden?',
      'Si reformaras una casa, ¿qué guardarías para el jardín?'),
    source:t('Tōfuku-ji · Jardins du Hōjō (PDF)','Tōfuku-ji · Hōjō gardens (PDF)','Tōfuku-ji · Jardines del Hōjō (PDF)'),
    url:'https://tofukuji.jp/wordpress/wp-content/uploads/2023/08/tofukuji_hojogarden.pdf',
    date
  },
  craft:{
    title:t('Une rue au musée','A street in the museum','Una calle en el museo'),
    body:t(
      'Lis une façade de haut en bas. Les tuiles de Kyoto, les enseignes en bois et les lanternes en papier ont chacune leur place parmi les 74 catégories d’artisanat réunies au musée des métiers d’art de Kyoto.',
      'Read a shopfront from the roof down. Kyoto roof tiles, wooden signs and paper lanterns each have a place among the 74 craft categories on display at the Kyoto Museum of Crafts and Design.',
      'Lee una fachada de arriba abajo. Las tejas de Kioto, los rótulos de madera y los faroles de papel figuran entre las 74 categorías de artesanía del Museo de Artesanía y Diseño de Kioto.'),
    question:t(
      'Quel geste aimerais-tu apprendre auprès d’un artisan ?',
      'Which technique would you like to learn from a craftsperson?',
      '¿Qué técnica te gustaría aprender de alguien que practica el oficio?'),
    source:t('Kyoto Museum of Crafts and Design · Collection','Kyoto Museum of Crafts and Design · Permanent exhibition','Kyoto Museum of Crafts and Design · Exposición permanente'),
    url:'https://kmtc.jp/en/display-en/exhibition/',
    date
  },
  transit:{
    title:t('Gion, quel jour ?','Gion, on which day?','¿Qué día vas a Gion?'),
    body:t(
      'Depuis la gare de Kyoto, l’express touristique EX100 dessert Gion le week-end et les jours fériés. Le guide de la ville indique 500 ¥ par adulte pour ce bus au 20 décembre 2026.',
      'From Kyoto Station, the EX100 sightseeing express serves Gion on weekends and public holidays. The city guide lists a fare of ¥500 per adult for this bus as of 20 December 2026.',
      'Desde la estación de Kioto, el exprés turístico EX100 llega a Gion los fines de semana y festivos. A 20 de diciembre de 2026, la guía municipal indica 500 ¥ por adulto para este autobús.'),
    question:t(
      'En semaine, combien de temps mettrais-tu à pied depuis le métro Higashiyama ?',
      'On a weekday, how long would the walk from Higashiyama subway station take you?',
      'Entre semana, ¿cuánto tardarías a pie desde la estación de metro Higashiyama?'),
    source:t('Kyoto Travel · Accès à Gion','Kyoto Travel · Access to Gion','Kyoto Travel · Cómo llegar a Gion'),
    url:'https://kyoto.travel/en/getting-around/comfortable-access-to-gion-yasaka-jinja-shrine/',
    date
  },
  shop:{
    title:t('Le froid sous les étals','Cool air beneath the stalls','El frío bajo los puestos'),
    body:t(
      'Au marché de Nishiki, on descendait autrefois dans des puits pour garder les produits au frais. L’eau souterraine, précieuse pour conserver le poisson, reste entre 15 et 18 °C toute l’année selon le marché.',
      'At Nishiki Market, traders once stored fresh produce in wells they could climb down into. The market says the groundwater, once prized for keeping fish cool, stays between 15 and 18 °C year-round.',
      'En el mercado de Nishiki se bajaba a los pozos para conservar los alimentos frescos. Según el mercado, el agua subterránea, tan útil para guardar el pescado, se mantiene entre 15 y 18 °C todo el año.'),
    question:t(
      'Dans le quartier, que reste-t-il de ces anciens puits ?',
      'What remains of those old wells in the neighbourhood?',
      '¿Qué queda de aquellos pozos en el barrio?'),
    source:t('Marché de Nishiki · Histoire','Nishiki Market · History','Mercado de Nishiki · Historia'),
    url:'https://www.kyoto-nishiki.or.jp/en/about/',
    date
  },
  night:{
    title:t('Le souvenir sans photo','A memory without a photo','Un recuerdo sin foto'),
    body:t(
      'À Gionmachi Sud, les habitants demandent de laisser passer les geiko et les maiko sans les arrêter ni les suivre. Pour les photographier ou les filmer, il faut leur accord. Laisse le trottoir libre.',
      'In southern Gionmachi, residents ask visitors to let geiko and maiko pass without stopping or following them. Taking their photo or filming them requires permission. Keep the pavement clear.',
      'En el sur de Gionmachi, los vecinos piden que dejes pasar a las geiko y maiko sin detenerlas ni seguirlas. Necesitas permiso para fotografiarlas o grabarlas. Deja libre la acera.'),
    question:t(
      'Quel son de la rue raconterais-tu en rentrant ?',
      'Which sound from the street would you describe when you got home?',
      '¿Qué sonido de la calle describirías al volver a casa?'),
    source:t('Gionmachi Sud · Message des habitants','Southern Gionmachi · Residents’ message','Gionmachi Sur · Mensaje vecinal'),
    url:'https://kyoto.travel/en/responsible-travel/gion-manner-message-from-southern-gionmachi/',
    date
  }
}
