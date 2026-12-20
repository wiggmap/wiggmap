// Public adult single fares, before concessions. Scope applies to the product,
// not the administrative unit. Dates and rates are snapshots, never live quotes.
import {t} from './catalog.js'

export const checked='2026-12-20'
export const ecb={
 day:'2026-12-18',
 href:'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist.xml',
 // Units per EUR. Retain the published precision until after aggregation.
 units:{EUR:1,JPY:172.87,BRL:6.0752,USD:1.0704,GBP:0.83648,CAD:1.5453,CHF:0.9293}
}

export const fares={
 kyoto:{
  value:230,unit:'JPY',source:'Kyoto City Official Guide',
  href:'https://kyoto.travel/en/getting-around/getting-around-kyoto-by-bus/',
  name:t('Bus municipal','City bus','Autobús municipal'),
  scope:t('Zone à tarif fixe, hors express touristique.','Flat fare area excluding sightseeing express buses.','Zona de tarifa fija, sin exprés turístico.')
 },
 'rio-de-janeiro':{
  value:7.90,unit:'BRL',source:'MetrôRio',
  href:'https://www.metrorio.com.br/como-pagar/meios-e-tarifas',
  name:'MetrôRio',
  scope:t('Lignes 1, 2 et 4. Tarif public du 12 avril 2026, hors tarif social.','Lines 1, 2 and 4. Public fare from 12 April 2026, excluding social discounts.','Líneas 1, 2 y 4. Tarifa pública del 12 de abril de 2026, sin descuento social.')
 },
 lisbon:{
  value:1.90,unit:'EUR',source:'Metropolitano de Lisboa',
  href:'https://www.metrolisboa.pt/en/buy/',
  name:'Carris / Metro',
  scope:t('60 min sans trajets consécutifs en métro. À partir de 16 tickets, vérifier le forfait municipal à 30 € si tout le parcours est couvert.','60 min without consecutive metro journeys. From 16 tickets, check the €30 municipal pass if your route is covered.','60 min sin viajes consecutivos en metro. Desde 16 billetes, comprueba el abono municipal de 30 € si cubre todo el trayecto.')
 },
 paris:{
  value:2.55,unit:'EUR',source:'Île-de-France Mobilités',
  href:'https://www.iledefrance-mobilites.fr/titres-et-tarifs/detail/ticket-metro-train-rer',
  name:'Métro · Train · RER',
  scope:t('Île-de-France, hors aéroports.','Île-de-France, excluding airports.','Île-de-France, excepto aeropuertos.')
 }
}

export function tickets(id,count,currency){
 const fare=fares[id],rates=ecb.units
 if(!fare||!(rates[currency]>0)||!Number.isInteger(count)||count<1||count>80)return null
 const total=fare.value*count*rates[currency]/rates[fare.unit]
 return Math.round(total*100)/100
}
