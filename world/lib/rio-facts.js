// Rio figures shared by the city page and the living Tuesday.
// Each one was read on the page it links to, on 26 December 2026.
import {t} from './catalog.js'
export const rate=6.0418 // BRL per EUR, ECB, 24 December 2026
export const wage=4086 // state of Rio de Janeiro; the city itself is higher
export const NEAR=3480,FAR=1750 // 45 m² at R$ 77.3 (Copacabana) and R$ 38.8 (Tijuca)
export const src={
  rent:{name:'The Rio Times · FipeZAP',href:'https://www.riotimesonline.com/rio-de-janeiro-rents-by-neighborhood/',when:t('Annonces de septembre 2026, prix au m²','September 2026 listings, price per m²','Anuncios de septiembre de 2026, precio por m²')},
  bus:{name:'Diário do Transporte',href:'https://diariodotransporte.com.br/2025/12/30/aumento-de-tarifas-de-onibus-e-vlt-no-rio-de-janeiro-paes-define-valor-em-r-5/',when:t('Tarif depuis le 4 janv. 2026','Fare since 4 Jan 2026','Tarifa desde el 4 ene 2026')},
  metro:{name:'Diário do Rio',href:'https://diariodorio.com/rio-de-janeiro/mobilidade/2026/11/28/superlotado-e-com-problemas-de-manutencao-metro-do-rio-tem-a-passagem-mais-cara-do-brasil.html',when:t('28 nov. 2026','28 Nov 2026','28 nov 2026')},
  lunch:{name:'Alelo · Diário do Rio',href:'https://diariodorio.com/pesquisa-revela-preco-medio-do-almoco-no-rio-e-mostra-os-bairros-mais-caros-e-mais-baratos/index.html',when:t('Dépense moyenne au déjeuner, 1ᵉʳ trimestre 2026','Average lunch spend, Q1 2026','Gasto medio en el almuerzo, 1.er trimestre de 2026')},
  wage:{name:'IBGE · O Povo',href:'https://mais.opovo.com.br/jornal/economia/2026/11/19/com-alta-de-1478-rendimento-medio-no-ceara-foi-o-que-mais-cresceu-no-pais-no-3-tri.html',when:t('État de Rio, 3ᵉ trimestre 2026 · tous les travailleurs','State of Rio, Q3 2026 · all workers','Estado de Río, 3.er trimestre de 2026 · todos los trabajadores')},
  visa:{name:'The Rio Times',href:'https://www.riotimesonline.com/brazil-digital-nomad-visa-vitem-xiv-2026/',when:t('10 août 2026 · à confirmer au consulat','10 Aug 2026 · confirm with the consulate','10 ago 2026 · confírmalo en el consulado')},
  climate:{name:'NOAA',href:'https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-monthly',when:'1991–2020'},
  homicide:{name:'World Bank · WDI',href:'https://data.worldbank.org/indicator/VC.IHR.PSRC.P5',when:t('Brésil entier, 2022','All of Brazil, 2022','Todo Brasil, 2022')}
}
export const essentials={
  rent:{big:'290 – 580 €',euros:[290,580],sub:t('Pour 45 m², par mois : environ 1 750 R$ à Tijuca, 3 480 R$ à Copacabana. Charges d’immeuble en plus.','For 45 m², per month: about R$1,750 in Tijuca, R$3,480 in Copacabana. Building fees on top.','Por 45 m², al mes: unos 1750 R$ en Tijuca, 3480 R$ en Copacabana. Gastos de comunidad aparte.'),source:src.rent},
  wage:{big:'≈ 680 €',sub:t('4 086 R$ par mois en moyenne dans l’État de Rio.','R$4,086 a month on average in the state of Rio.','4086 R$ al mes de media en el estado de Río.'),source:src.wage},
  hard:[{label:t('Rester et travailler','Staying and working','Quedarse y trabajar'),text:t('Le visa des nomades numériques demande 1 500 $ de revenus étrangers par mois, ou 18 000 $ d’épargne. Un emploi brésilien suit d’autres règles.','The digital nomad visa requires US$1,500 a month in foreign income, or US$18,000 in savings. A Brazilian job follows other rules.','El visado de nómada digital exige 1500 $ al mes de ingresos extranjeros, o 18 000 $ de ahorros. Un empleo brasileño sigue otras reglas.'),source:src.visa}]
}
