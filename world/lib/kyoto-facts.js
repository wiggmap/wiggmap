// Kyoto figures shared by the city page and the living Tuesday.
// Each one was read on the page it links to, on 26 December 2026.
import {t} from './catalog.js'
const seen=t('Consulté le 26 déc. 2026','Accessed 26 Dec 2026','Consultado el 26 dic 2026')
export const rate=173.21 // JPY per EUR, ECB, 24 December 2026
export const wage=366800 // contractual monthly cash pay, overtime included, bonus excluded
export const src={
  rent:{name:'At Home · Nakagyō',href:'https://www.athome.co.jp/chintai/souba/kyoto/kyoto_nakagyo-city/',when:t('Moyenne des annonces 1K des trois derniers mois. ','Average of 1K listings over the past three months. ','Media de anuncios 1K de los últimos tres meses. ')+seen},
  outer:{name:'At Home · Fushimi',href:'https://www.athome.co.jp/chintai/souba/kyoto/kyoto_fushimi-city/',when:t('Moyenne des annonces 1K des trois derniers mois. ','Average of 1K listings over the past three months. ','Media de anuncios 1K de los últimos tres meses. ')+seen},
  bus:{name:'Kyoto City Transportation Bureau',href:'https://www.city.kyoto.lg.jp/kotsu/page/0000240682.html',when:t('Page du 10 nov. 2026','Page dated 10 Nov 2026','Página del 10 nov 2026')},
  wage:{name:'MHLW · Basic Survey on Wage Structure',href:'https://jsite.mhlw.go.jp/niigata-roudoukyoku/content/contents/3-1_H2_R080820_3.pdf',when:t('Préfecture de Kyoto, juin 2025 · brut, heures sup comprises, hors primes','Kyoto Prefecture, June 2025 · gross, overtime included, bonuses excluded','Prefectura de Kioto, junio de 2025 · bruto, con horas extra, sin primas')},
  lunch:{name:'Hot Pepper Gourmet · Recruit',href:'https://webtan.impress.co.jp/n/2024/04/23/46896',when:t('Enquête de mars 2024 · Tokyo, Kansai et Tōkai','March 2024 survey · Tokyo, Kansai and Tōkai','Encuesta de marzo de 2024 · Tokio, Kansai y Tōkai')},
  tea:{name:'Ippodo · Kyoto',href:'https://www.ippodo-tea.co.jp/pages/store-kyoto',when:t('Une tasse à emporter','One cup to go','Una taza para llevar')},
  prices:{name:t('Préfecture de Kyoto','Kyoto Prefecture','Prefectura de Kioto'),href:'https://www.pref.kyoto.jp/tokei/monthly/tokeikyoto/documents/tktokushu202602.pdf',when:t('Indice des prix de la ville, moyenne 2025','City price index, 2025 average','Índice de precios de la ciudad, media de 2025')},
  visa:{name:'Immigration Services Agency of Japan',href:'https://www.moj.go.jp/isa/applications/status/designatedactivities53_00001.html',when:seen},
  climate:{name:'NOAA',href:'https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-monthly',when:'1991–2020'},
  language:{name:'Unicode CLDR',href:'https://github.com/unicode-org/cldr-json/blob/main/cldr-json/cldr-core/supplemental/territoryInfo.json',when:t('Langue officielle','Official language','Idioma oficial')}
}
export const essentials={
  rent:{big:'290 – 340 €',euros:[290,340],sub:t('Un studio avec cuisine (1K), par mois : 49 600 ¥ à Fushimi, 59 400 ¥ à Nakagyō, au centre.','A studio with a kitchen (1K), per month: ¥49,600 in Fushimi, ¥59,400 in central Nakagyō.','Un estudio con cocina (1K), al mes: 49 600 ¥ en Fushimi, 59 400 ¥ en Nakagyō, en el centro.'),source:src.rent},
  wage:{big:'≈ 2 120 €',sub:t('366 800 ¥ par mois en moyenne dans la préfecture, brut, avant primes.','¥366,800 a month on average in the prefecture, gross, before bonuses.','366 800 ¥ al mes de media en la prefectura, bruto, sin primas.'),source:src.wage},
  hard:[{label:t('Rester et travailler','Staying and working','Quedarse y trabajar'),text:t('Le statut des nomades numériques demande 10 millions de yens de revenus par an et s’arrête à six mois, sans prolongation. Un emploi japonais suit d’autres règles.','Digital nomad status requires ¥10 million a year in income and ends after six months, with no extension. A Japanese job follows other rules.','El estatus de nómada digital exige 10 millones de yenes de ingresos al año y termina a los seis meses, sin prórroga. Un empleo japonés sigue otras reglas.'),source:src.visa}]
}
