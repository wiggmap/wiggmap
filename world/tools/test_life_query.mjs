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

for(const phrase of [
  "Je suis français, j'ai 35 ans, je souhaite vivre dans une ville proche de la mer, avec un climat agréable, un coût de la vie raisonnable, de bonnes opportunités professionnelles et une vraie qualité de vie.",
  "I'm French, I'm 35, I would like to live in a city near the sea, with a pleasant climate, a reasonable cost of living, good job opportunities and a good quality of life.",
  "Soy francés, tengo 35 años, quiero vivir en una ciudad cerca del mar, con un clima agradable, un coste de vida razonable, buenas oportunidades laborales y una buena calidad de vida."
]){
  const r=readLife(phrase)
  assert.deepEqual(r.edits,{goal:'work',relative:'same',comfort:true})
  assert.deepEqual(r.clarify,['nationality','age','quality'])
  assert.deepEqual(r.languages,[])
  assert.deepEqual(r.weights,['sea'])
  assert.deepEqual(r.leftovers,[])
}
for(const text of ['Je veux une ville moins chère','A cheaper city','Una ciudad más barata'])assert.equal(readLife(text).edits.relative,'less')
for(const text of ['Pas de climat agréable','No quiero una ciudad más barata','Without job opportunities'])assert.deepEqual(readLife(text).edits,{})
assert.deepEqual(readLife('Je suis français, je parle japonais').languages,['ja'])
const {discoveryPaths}=await import('../lib/decision.js')
const rows=[{km:5,ratio:1},{km:9,ratio:0.6},{km:7,ratio:0.6},{km:12,ratio:null}].map(r=>({...r,lines:[{ok:true}]}))
const incomplete=[{km:1,ratio:0.1,lines:[]},{km:3,ratio:0.4,lines:[{ok:null}]},{km:20,ratio:0.3,lines:[{ok:false}]}]
assert.deepEqual(discoveryPaths([...rows,...incomplete]).map(x=>[x.key,x.row.km]),[['near',5],['lower',7],['far',12]])
assert.deepEqual(discoveryPaths(incomplete),[])
assert.deepEqual(discoveryPaths(rows.slice(1)).map(x=>x.key),['near','far'])
assert.deepEqual(rows.map(r=>r.km),[5,9,7,12])
console.log('Full requests in FR, EN, ES and alternative selection across confirmed results verified')
