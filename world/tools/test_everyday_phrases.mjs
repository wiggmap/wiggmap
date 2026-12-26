// Sentences written the way people talk. Several were typed during reviews of
// 22 and 26 December 2026 and returned nothing, or the wrong thing.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readLife,queryIssue} from '../lib/life-query.js'
const rows=JSON.parse(readFileSync(new URL('./everyday-phrases.json',import.meta.url)))
const places=[['bangkok','Bangkok'],['nice','Nice'],['paris','Paris'],['lisbon','Lisbonne']].map(([id,name])=>({id,name}))
for(const [phrase,{_issue=null,...checks}] of rows){
  const r=readLife(phrase,'EUR',places)
  assert.equal(queryIssue(r),_issue,phrase)
  for(const [key,value] of Object.entries(checks))assert.deepEqual((r[key]??r.edits[key])??null,value,phrase+' / '+key)
}
console.log(rows.length,'everyday phrases OK')
