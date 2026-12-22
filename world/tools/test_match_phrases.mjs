// Natural-language acceptance examples, never production logs. Cases 1–5
// in each language reuse existing test_life_query / life-search copy (including
// the original FR request). Cases 6–30 are editorial test scenarios.
// Each record gives the phrase, expected clarification reason (null when a
// measurable preference exists), and fields to assert. Amounts are examples.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readLife,queryIssue} from '../lib/life-query.js'
const samples=JSON.parse(readFileSync(new URL('./match-phrases.json',import.meta.url)))
const places=['paris','kyoto','lyon','toronto','madrid'].map(id=>({id,name:id}))
for(const [lang,rows] of Object.entries(samples)){
  assert.equal(new Set(rows.map(r=>r[0])).size,30)
  let paused=0
  for(const [phrase,issue,checks] of rows){
    const r=readLife(phrase,'EUR',places)
    assert.equal(queryIssue(r),issue,phrase)
    if(issue)paused++
    for(const [key,value] of Object.entries(checks)){
      assert.deepEqual((r[key]??r.edits[key])??null,value,phrase+' / '+key)
    }
  }
  console.log(lang,rows.length,'phrases,',paused,'clarifications')
}
for(const text of ['Mon budget quotidien est de 2 000 yens.','Daily budget of ¥2,000','Presupuesto diario de 2000 yenes']){
  assert.equal(readLife(text).dayYen,2000,text)
}
for(const text of ['I earn 3000 yen per day','Je gagne 3 000 yens par jour','Gano 3000 yenes al día','Mon loyer est de 2000 yens par jour','Budget €25 for the day','1 200 ¥ par jour par personne']){
  const r=readLife(text)
  assert.equal(r.dayYen,null,text)
  assert.equal(r.edits.max,undefined,text)
}
