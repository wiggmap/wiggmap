// Local observations for the fictional day. See project-brain/kyoto-justificatifs.md.
// checked is the date the source was read. Only housing has a dated observation period.
import {t} from './catalog.js'

const checked='2026-12-22'
const tea=(name,value,tip)=>({
  name,value,unit:'JPY',checked,source:'Ippodo · Kyoto',
  href:'https://www.ippodo-tea.co.jp/pages/store-kyoto',
  scope:t('Une tasse à emporter, boutique principale de Kyoto.','One cup to go, Kyoto main shop.','Una taza para llevar en la tienda principal de Kioto.'),
  tip,tipHref:'https://www.ippodo-tea.co.jp/pages/%E3%81%8A%E8%8C%B6%E3%81%AE%E7%A8%AE%E9%A1%9E'
})

// Statistics Bureau of Japan, Housing and Land Survey, table 130. Sheet e130, column AA.
// All building types, private rentals used solely as dwellings, zero rents excluded.
const wards={
  higashiyama:['Higashiyama','26105',49948,71585,95182],
  sakyo:['Sakyō','26103',51146,66130,99794],
  kita:['Kita','26101',45692,61457,89069],
  kyoto:[t('Kyoto entière','Kyoto citywide','Todo Kioto'),'26100',50784,67112,86520]
}
const sizes=['≤ 29 m²','30–49 m²','50–69 m²']
export function housingFor(ward,size=1){
  if(!Object.hasOwn(wards,ward)||!Number.isInteger(size)||size<0||size>=sizes.length)return null
  const [area,code,...values]=wards[ward]
  return {
    area,code,size:sizes[size],value:values[size],unit:'JPY',checked,
    period:'2023-10',published:'2024-09-25',
    name:t('Loyer moyen par mois','Average monthly rent','Alquiler mensual medio'),
    scope:[area,sizes[size],t('oct. 2023 · privé, hors charges et loyers nuls','Oct 2023 · private, excluding fees and zero rents','oct. 2023 · privado, sin gastos comunes ni alquileres nulos')].join(' · '),
    source:'e-Stat · Housing and Land Survey 2023 · 130',
    href:'https://www.e-stat.go.jp/en/stat-search/files?stat_infid=000040210078',
    method:t(
      'Enquête par sondage sur les loyers payés par logement, tous types de bâtiment confondus. Dépôt, frais de gestion et charges communes exclus. Les offres actuelles peuvent différer.',
      'Sample survey of rent paid per dwelling, all building types combined. Excludes deposits, management and common fees. Current asking rents may differ.',
      'Encuesta por muestreo sobre alquileres pagados por vivienda en todo tipo de edificios. Excluye fianza, gastos de gestión y gastos comunes. Las ofertas actuales pueden diferir.')
  }
}

export const receipts={
  housing:housingFor('higashiyama'),
  matcha:tea('Matcha',972,t(
    'Cette poudre très fine vient de feuilles broyées à la meule de pierre.',
    'Tea leaves ground on a stone mill give this powder its fine texture.',
    'Las hojas se muelen a la piedra hasta obtener este polvo tan fino.')),
  sencha:tea('Sencha',864,t(
    'Cherche la légère astringence derrière la douceur. Ippodo propose aussi une infusion à froid.',
    'Look for a little astringency behind the sweetness. Ippodo also suggests brewing it cold.',
    'Busca la ligera astringencia detrás del dulzor. Ippodo también sugiere prepararlo en frío.')),
  hojicha:tea('Hōjicha',756,t(
    'Approche la tasse avant de boire. L’eau chaude libère une odeur de torréfaction.',
    'Lift the cup before you sip. Hot water brings out the roasted aroma.',
    'Acerca la taza antes de beber. El agua caliente libera el aroma tostado.')),
  bus:{
    name:t('Bus municipal','City bus','Autobús municipal'),value:230,unit:'JPY',checked,
    scope:t('Un trajet adulte en zone à tarif fixe, hors express touristique.','One adult ride in the flat fare area, excluding sightseeing express buses.','Un viaje de adulto en la zona de tarifa fija, salvo el exprés turístico.'),
    source:'Kyoto City Official Guide',
    href:'https://kyoto.travel/en/getting-around/getting-around-kyoto-by-bus/',
    tip:t(
      'Pour rejoindre Kiyomizu-dera depuis Shijō Kawaramachi, le guide municipal propose la marche ou le bus 207 jusqu’à Kiyomizu-michi. De cet arrêt, compte encore environ dix minutes à pied.',
      'From Shijō Kawaramachi to Kiyomizu-dera, the city guide suggests walking or taking bus 207 to Kiyomizu-michi. From that stop, allow about ten more minutes on foot.',
      'Desde Shijō Kawaramachi a Kiyomizu-dera, la guía municipal propone ir a pie o tomar el autobús 207 hasta Kiyomizu-michi. Desde esa parada quedan unos diez minutos a pie.'),
    tipHref:'https://kyoto.travel/en/getting-around/comfortable-access-to-higashiyama-kiyomizu-dera-temple/'
  }
}
