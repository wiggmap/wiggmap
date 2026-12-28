// Licensed, dated archives. Paths are relative to /world/ and no remote
// media are fetched. Credit the author, source, changes and licence for
// each work, including its poster. See project-brain/documents-visuels.md.
const tr=(fr,en,es)=>({fr,en,es})
const by={license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/'}
const sa={license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/'}
const cc0={license:'CC0 1.0',licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/'}
const resized=tr('Redimensionnement et conversion WebP.','Resized and converted to WebP.','Redimensionada y convertida a WebP.')
const excerpt=tr('Extrait muet en MP4 et affiche WebP.','Silent MP4 excerpt and WebP poster.','Fragmento sin sonido en MP4 y carátula WebP.')
const cropped=tr('Extrait muet recadré en MP4 et affiche WebP.','Cropped silent MP4 excerpt and WebP poster.','Fragmento recortado sin sonido en MP4 y carátula WebP.')

// Cuts are individual works. Dates and licences must remain visible.
export const programs={
  kyoto:{
    cuts:['sagano','fushimi','nishiki','sanjo','kamogawa'],
    label:tr('Kyoto en cinq plans','Kyoto in five shots','Kioto en cinco planos'),
    seconds:43
  }
}

export const documentary=[
  {
    id:'kamogawa',city:'kyoto',place:'Kamo',type:'video',
    src:'media/documentary/kamogawa.mp4',poster:'media/documentary/kamogawa.webp',
    title:tr('Le vol des oiseaux en janvier',
      'January flight over the Kamo',
      'El vuelo de las aves en enero'),
    alt:tr('À Kyoto, le regard descend vers la Kamo. Des oiseaux frôlent l’eau entre les deux berges où l’on marche au soleil.',
      'The camera moves down towards the Kamo in Kyoto. Birds skim the water between the sunny riverside paths.',
      'La cámara baja hacia el río Kamo, en Kioto. Unas aves rozan el agua entre los paseos soleados de ambas orillas.'),
    author:'Nesnad',date:'2022-01-02',...sa,changes:excerpt,
    originalTitle:'Kamogawa - scenes - 2022 01 02.ogg',
    url:'https://commons.wikimedia.org/wiki/File:Kamogawa_-_scenes_-_2022_01_02.ogg'
  },
  {
    id:'yasaka',city:'kyoto',place:'Higashiyama',type:'photo',
    src:'media/documentary/yasaka.webp',
    title:tr('La première lumière sur Yasaka-dōri',
      'First light on Yasaka-dōri',
      'La primera luz en Yasaka-dōri'),
    alt:tr('Les lanternes de la rue sont encore allumées sous la pagode de Hōkan-ji.',
      'Street lanterns are still glowing beneath the Hōkan-ji pagoda.',
      'Los faroles de la calle siguen encendidos al pie de la pagoda de Hōkan-ji.'),
    author:'Basile Morin',date:'2019-06-12',...sa,changes:resized,
    originalTitle:'Yasaka-dori early morning with street lanterns and the Tower of Yasaka (Hokan-ji Temple), Kyoto, Japan.jpg',
    url:'https://commons.wikimedia.org/wiki/File:Yasaka-dori_early_morning_with_street_lanterns_and_the_Tower_of_Yasaka_(Hokan-ji_Temple),_Kyoto,_Japan.jpg'
  },
  {
    id:'nishiki',city:'kyoto',place:'Nishiki',type:'video',
    src:'media/documentary/nishiki.mp4',poster:'media/documentary/nishiki.webp',
    title:tr('Sous le toit du marché',
      'Under the market canopy',
      'Bajo la cubierta del mercado'),
    alt:tr('Dans le marché couvert de Nishiki, des bandes rouges, jaunes et vertes se répètent au-dessus des étals.',
      'Bands of red, yellow and green stretch above the stalls inside Nishiki Market.',
      'Franjas rojas, amarillas y verdes se repiten sobre los puestos del mercado de Nishiki.'),
    author:'Nesnad',date:'2022-12-30',...by,changes:cropped,
    originalTitle:'Nishiki Market 2022 Dec 30.webm',
    url:'https://commons.wikimedia.org/wiki/File:Nishiki_Market_2022_Dec_30.webm'
  },
  {
    id:'gion',city:'kyoto',place:'Gion',type:'photo',
    src:'media/documentary/gion.webp',
    title:tr('À hauteur de store',
      'Eye level with the blinds',
      'A la altura de las persianas'),
    alt:tr('Des stores de bambou et des façades de bois bordent une ruelle pavée de Gion.',
      'Bamboo blinds and wooden fronts line a stone-paved alley in Gion.',
      'Persianas de bambú y fachadas de madera bordean una callejuela empedrada de Gion.'),
    author:'Basile Morin',date:'2019-06-12',...sa,changes:resized,
    originalTitle:'Wooden and bamboo facades of dwellings with sudare in a cobbled street of Gion, perspective effect with vanishing point, Kyoto, Japan.jpg',
    url:'https://commons.wikimedia.org/wiki/File:Wooden_and_bamboo_facades_of_dwellings_with_sudare_in_a_cobbled_street_of_Gion,_perspective_effect_with_vanishing_point,_Kyoto,_Japan.jpg'
  },
  {
    id:'fushimi',city:'kyoto',place:'Fushimi Inari',type:'video',
    src:'media/documentary/fushimi.mp4',poster:'media/documentary/fushimi.webp',
    title:tr('Dans le sillage des visiteurs',
      'Following the visitors',
      'Tras los pasos de los visitantes'),
    alt:tr('La caméra suit des visiteurs de dos entre les portiques vermillon du sanctuaire Fushimi Inari.',
      'The camera follows visitors as they walk under vermilion gates at Fushimi Inari Shrine.',
      'La cámara sigue a unos visitantes que pasan bajo los pórticos bermellón del santuario Fushimi Inari.'),
    author:'Nesnad',date:'2015-12-29',...sa,changes:excerpt,
    originalTitle:'Fushimi Inari-taisha Senbon torii - one section - 2015-12-29.webm',
    url:'https://commons.wikimedia.org/wiki/File:Fushimi_Inari-taisha_Senbon_torii_-_one_section_-_2015-12-29.webm'
  },
  {
    id:'sagano',city:'kyoto',place:'Sagano',type:'video',
    src:'media/documentary/sagano.mp4',poster:'media/documentary/sagano.webp',
    title:tr('L’arrivée du train',
      'The train pulls in',
      'La llegada del tren'),
    alt:tr('Un train rouge et jaune de la ligne touristique de Sagano avance le long du quai.',
      'A red and yellow train on the Sagano Scenic Railway approaches along the platform.',
      'Un tren rojo y amarillo de la línea turística de Sagano avanza junto al andén.'),
    author:'Nesnad',date:'2017-08',...by,changes:cropped,
    originalTitle:'Sagano Scenic Railway - Aug 2017.webm',
    url:'https://commons.wikimedia.org/wiki/File:Sagano_Scenic_Railway_-_Aug_2017.webm'
  },
  {
    id:'katsura',city:'kyoto',place:'Arashiyama',type:'panorama',
    src:'media/documentary/katsura.webp',
    title:tr('Sur l’eau de la Katsura',
      'On the Katsura River',
      'Sobre el río Katsura'),
    alt:tr('Panorama sphérique sur la Katsura. Des collines boisées se reflètent dans l’eau verte.',
      'Spherical panorama on the Katsura. Wooded hills are reflected in green water.',
      'Panorámica esférica sobre el Katsura. Las colinas boscosas se reflejan en el agua verde.'),
    author:'AsPJT',date:'2021-11-14',...cc0,changes:resized,
    originalTitle:'Kyoto Katsura-gawa, Arashiyama 360-degree.jpg',
    url:'https://commons.wikimedia.org/wiki/File:Kyoto_Katsura-gawa,_Arashiyama_360-degree.jpg'
  },
  {
    id:'togetsu',city:'kyoto',place:'Arashiyama',type:'photo',
    src:'media/documentary/togetsu.webp',
    title:tr('L’or du pont Togetsu-kyō',
      'Togetsu-kyō in golden light',
      'El dorado del puente Togetsu-kyō'),
    alt:tr('La lumière rasante découpe les piliers du pont Togetsu-kyō sur le fond sombre de la colline.',
      'Low light picks out the pillars of Togetsu-kyō Bridge against the shaded hill.',
      'La luz rasante destaca los pilares del puente Togetsu-kyō sobre la colina en sombra.'),
    author:'Basile Morin',date:'2019-06-10',...sa,changes:resized,
    originalTitle:'Togetsu-kyō bridge at golden hour, Kyoto, Japan.jpg',
    url:'https://commons.wikimedia.org/wiki/File:Togetsu-ky%C5%8D_bridge_at_golden_hour,_Kyoto,_Japan.jpg'
  },
  {
    id:'sanjo',city:'kyoto',place:'Sanjō',type:'video',
    src:'media/documentary/sanjo.mp4',poster:'media/documentary/sanjo.webp',
    title:tr('Fin août, depuis le pont Sanjō',
      'Late August from Sanjō Bridge',
      'Finales de agosto desde el puente Sanjō'),
    alt:tr('Des silhouettes marchent ou s’assoient au bord de la Kamo, sous les terrasses.',
      'People walk or sit by the Kamo below the terraces.',
      'Hay gente caminando y sentada junto al río Kamo, bajo las terrazas.'),
    author:'Kamigata0',date:'2014-08-30',...sa,changes:excerpt,
    originalTitle:'Sanjyo O-hashi Bridge, Kyoto, Japan.webm',
    url:'https://commons.wikimedia.org/wiki/File:Sanjyo_O-hashi_Bridge,_Kyoto,_Japan.webm'
  },
  {
    id:'arpoador',city:'rio-de-janeiro',place:'Arpoador',type:'video',
    src:'media/documentary/arpoador.mp4',poster:'media/documentary/arpoador.webp',
    title:tr('La courbe d’Ipanema',
      'The curve of Ipanema',
      'La curva de Ipanema'),
    alt:tr('Depuis Arpoador, la caméra longe la plage d’Ipanema et rejoint la foule et ses parasols.',
      'From Arpoador, the camera pans along Ipanema Beach towards the crowds and their umbrellas.',
      'Desde Arpoador, la cámara recorre la playa de Ipanema hasta llegar a la multitud y sus sombrillas.'),
    author:'Poiana11',date:'2025-02-17',...by,changes:cropped,
    originalTitle:'IpanemaLife.webm',
    url:'https://commons.wikimedia.org/wiki/File:IpanemaLife.webm'
  },
  {
    id:'ipanema',city:'rio-de-janeiro',place:'Ipanema',type:'photo',
    src:'media/documentary/ipanema.webp',
    title:tr('Quand les crêtes passent au noir',
      'When the ridges turn black',
      'Cuando las cumbres se oscurecen'),
    alt:tr('La silhouette des montagnes se détache dans le ciel orange au bout de la plage d’Ipanema.',
      'At the far end of Ipanema Beach, the mountains stand out against an orange sky.',
      'Al fondo de la playa de Ipanema, las montañas se recortan contra el cielo anaranjado.'),
    author:'chensiyuan',date:'2010',...sa,changes:resized,
    originalTitle:'1 ipanema beach vidigal sunset.jpg',
    url:'https://commons.wikimedia.org/wiki/File:1_ipanema_beach_vidigal_sunset.jpg'
  }
]
