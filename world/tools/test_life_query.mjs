import assert from 'node:assert/strict'
import {readLife} from '../lib/life-query.js'
import {cityCode,decodeCities,both} from '../lib/shared-cities.js'

for(const sentence of [
 'Je veux télétravailler près de la mer, je parle espagnol. En famille, hiver doux, air pur.',
 'Remote work near the sea, I speak Spanish. With kids, mild winters and clean air.',
 'Teletrabajo cerca del mar, hablo español. En familia, inviernos suaves y aire limpio.'
]){
  const r=readLife(sentence)
  assert.deepEqual(r.edits,{style:'family',goal:'remote',cold:10})
  assert.deepEqual(r.weights,['sea','air'])
  assert.deepEqual(r.languages,['es'])
  assert.deepEqual(r.leftovers,[])
}
for(const sentence of [
  'Je dépense 2 000 € par mois, budget 1 800 €',
  'I spend €2000, my budget is €1800',
  'Gasto 2000 € al mes, presupuesto de 1800 €'
]){
  const r=readLife(sentence)
  assert.deepEqual(r.edits,{budget:2000,max:1800})
}
for(const sentence of ['Je ne veux pas la mer','Without mountains','No quiero playa','I am Japanese','Je gagne 3 000 €','Budget -2000 €','Budget 15 000 € par an','Budget €30000 per year','Budget €3,000','Avec 1500 € de loyer']){
  assert.equal(readLife(sentence).found.length,0,sentence)
}
assert.deepEqual(readLife('Budget 1600 USD').skipped,['currency'])
assert.deepEqual(readLife('Hiver -5 °C, été 26 °C').edits,{cold:-5,hot:26})
assert.match(readLife('Je parle anglais, un jardin fleuri').leftovers.join(' '),/jardin fleuri/)
const cities=['kyoto','paris','rio-de-janeiro','lisbon'].map(id=>({id}))
assert.equal(cityCode(['rio-de-janeiro','kyoto']),'WM1/kyoto,rio-de-janeiro')
assert.deepEqual(decodeCities(' WM1/kyoto,paris ',cities),['kyoto','paris'])
assert.deepEqual(both(['kyoto','lisbon'],['kyoto','paris']),['kyoto'])
for(const code of ['WM1/','WM1/kyoto,kyoto','WM1/paris,unknown','WM1/kyoto?budget=2000','WM1/__proto__','WM1/kyoto,','WM2/kyoto']){
  assert.equal(decodeCities(code,cities),null,code)
}
console.log('Three languages, spending, unsupported fragments, exclusions, city code and overlap verified')
