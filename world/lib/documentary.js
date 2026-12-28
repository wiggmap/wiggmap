// Licensed, dated archives. Paths are relative to /world/ and no remote
// media are fetched. See project-brain/documents-visuels.md for rights.
const tr=(fr,en,es)=>({fr,en,es})
const sa={license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/'}
const cc0={license:'CC0 1.0',licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/'}
const resized=tr('Redimensionnement et conversion WebP.','Resized and converted to WebP.','Redimensionada y convertida a WebP.')
// A retired item can only resolve to an explicitly identified alternative
// within its own city. The gallery discloses a substitution on first opening.
export const alternative={
  kyoto:{kamogawa:'togetsu',sanjo:'togetsu',nishiki:'gion',sagano:'katsura',fushimi:'yasaka'},
  'rio-de-janeiro':{arpoador:'ipanema'}
}

export const documentary=[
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
