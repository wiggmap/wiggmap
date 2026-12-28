// Existing editorial FAQ questions, never user logs. Keep the wording in the guides.
// A classification audit, independent from the hand-authored tests in test_match_phrases.mjs.
// node world/tools/test_kyoto_corpus.mjs [--details] [--strict]
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {readLife,queryIssue} from '../lib/life-query.js'

const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8')
const parenting={fr:'elever-enfants',en:'raise-children',es:'criar-hijos'}
const local=[
  ['kyoto-japan',[1,2,3,4]],['bangkok-thailand',[1,2,3,4,5]],
  ['lisbonne-portugal',[1,3,4]],['paris-france',[1,3]],['tokyo-japan',[2,4]],
  ['rio-bresil',[3]],['sydney-australia',[3]],['toronto-canada',[3]]
]
// SHA-256 of the 30 original questions per language, joined by LF, at main@1e5c693.
// If the guides change, review each changed input before accepting a new fingerprint.
const original={
  fr:'649e37be899f85a44fd9fe0532ace4898edadce8e4c10fafd65fe2af3749b29d',
  en:'fe4950cb0180a330901fca456e0efc72f3030e819279d33f35967a875e529c3c',
  es:'c4b4cdb4e4cd209db6cee1208a78920f4319fc698ed921ade5268e055a27fc71'
}
const findings=[]
for(const lang of ['fr','en','es']){
  const places=Object.entries(JSON.parse(read('world/lib/cities-'+lang+'.json'))).map(([id,p])=>({id,name:p.name}))
  const guides=[
    ...local.map(([city,index])=>['villes/chronicle-'+city,index]),
    ['chronicle-'+parenting[lang]+'-2026',[1,2,3,4,5,6]],
    ['digital-nomads-2026',[1,2,3,4,5]]
  ]
  const seen=new Set()
  let flagged=0
  for(const [name,indices] of guides){
    const path='chronicles/'+name+'-'+lang+'.html'
    const doc=read(path)
    const questions=[...doc.matchAll(/<summary\b[^>]*>(.*?)<\/summary>/gis)]
    for(const n of indices){
      const m=questions[n-1]
      assert.ok(m,path+' summary '+n)
      const sentence=m[1].replace(/<[^>]+>/g,'').trim()
      assert.match(sentence,/\?$/)
      assert.doesNotMatch(sentence,/&(?:#|\w+;)/)
      assert.ok(!seen.has(sentence),sentence)
      seen.add(sentence)
      const line=doc.slice(0,m.index).split('\n').length
      const result=readLife(sentence,'EUR',places)
      const issue=queryIssue(result)
      const observed=issue?'clarify':'rank'
      // The questions ask for facts about a place, a restricted set of options,
      // or specific outcomes (free schooling, prices) not verified by generic weights.
      if(!issue){flagged++;findings.push(lang+' '+name+'#'+n)}
      if(!issue||process.argv.includes('--details')){
        console.log(lang,seen.size,path+':'+line,'summary='+n,observed,
          issue||JSON.stringify([result.edits,result.weights,result.languages]),sentence)
      }
    }
  }
  assert.equal(seen.size,30)
  assert.equal(createHash('sha256').update([...seen].join('\n')).digest('hex'),original[lang],
    lang+' FAQ text changed. Review sources and labels before updating the checksum.')
  console.log(lang,'total',seen.size,'clarify',seen.size-flagged,'rank to review',flagged)
}
if(process.argv.includes('--strict'))assert.deepEqual(findings,[],'FAQ ranking candidates to review')
