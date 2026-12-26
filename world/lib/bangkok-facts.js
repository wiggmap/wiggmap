// Bangkok figures shared by the city page and the living Tuesday.
// Each one was read on the page it links to.
import {t} from './catalog.js'
const seen=t('Consulté le 26 déc. 2026','Accessed 26 Dec 2026','Consultado el 26 dic 2026')
export const src={
  rent:{name:'Baanlyy',href:'https://baanlyy.com/thailand/bangkok/rental-market',when:t('Annonces 2026, fourchette indicative. ','2026 listings, indicative range. ','Anuncios 2026, rango orientativo. ')+seen},
  meal:{name:'The Nation · AREA',href:'https://www.nationthailand.com/business/economy/40066993',when:t('Relevé de mai 2026 · Silom-Surawong','May 2026 survey · Silom-Surawong','Encuesta de mayo de 2026 · Silom-Surawong')},
  boat:{name:'Chao Phraya Express Boat',href:'https://www.chaophrayaexpressboat.com/chaophrayaexpressboat?lang=en',when:t('Grille du 23 nov. 2026','Fares from 23 Nov 2026','Tarifas del 23 nov 2026')},
  bts:{name:'BTS',href:'https://www.bts.co.th/eng/routemap.html',when:t('Billet à l’unité. ','Single ticket. ','Billete sencillo. ')+seen},
  wage:{name:'National Statistical Office',href:'https://www.nso.go.th/nsoweb/storage/survey_detail/2026/20260819112824_50103.xlsx',when:t('2ᵉ trimestre 2026 · brut, tous salariés','Q2 2026 · gross, all employees','2.º trimestre de 2026 · bruto, todos los asalariados')},
  visa:{name:'Royal Thai Consulate-General',href:'https://thaiconsulatela.thaiembassy.org/en/publicservice/dtv-visa',when:t('Page mise à jour le 1ᵉʳ oct. 2026','Page updated 1 Oct 2026','Página actualizada el 1 oct 2026')},
  climate:{name:'NOAA',href:'https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-monthly',when:'1991–2020'},
  food:{name:'Tourism Authority of Thailand',href:'https://tourismthailand.org/Articles/the-adventure-through-bangkok-s-chinatown',when:seen}
}
export const rate=36.267 // THB per EUR, ECB, 24 December 2026
export const wage=19932
export const essentials={
  rent:{big:'12 000 – 50 000 ฿',sub:t('Une chambre, par mois. Le bas de la fourchette est en périphérie. ≈ 330 à 1 380 €.','One bedroom, per month. The low end is in outer districts. ≈ €330 to €1,380.','Un dormitorio, al mes. Lo más barato está en la periferia. ≈ 330 a 1380 €.'),source:src.rent},
  wage:{big:'19 932 ฿',sub:t('Salaire moyen par mois, brut. ≈ 550 €.','Average gross monthly wage. ≈ €550.','Salario medio mensual bruto. ≈ 550 €.'),source:src.wage},
  hard:[{label:t('Rester et travailler','Staying and working','Quedarse y trabajar'),text:t('Le visa DTV des télétravailleurs demande 500 000 ฿ sur le compte. Un emploi thaïlandais suit d’autres règles.','The DTV remote-work visa requires ฿500,000 in the bank. A Thai job follows other rules.','El visado DTV de teletrabajo exige 500 000 ฿ en la cuenta. Un empleo tailandés sigue otras reglas.'),source:src.visa}]
}
