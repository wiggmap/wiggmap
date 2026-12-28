import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const root=resolve(process.argv[2]||'public','world')
const lang=process.argv[3]||'fr'
globalThis.location={pathname:'/'+lang+'/',search:'?lang='+lang,href:'https://wiggmap.com/'+lang+'/'}
globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(await readFile(resolve(root,url),'utf8'))})
const load=m=>import(pathToFileURL(resolve(root,'lib',m+'.js')))
const catalog=await load('catalog')
await catalog.load()
await (await load('facts')).prepare()
const {subtotal}=await load('move-in')
const {simulate}=await load('arrival')
const {localStops}=await load('guide-city')
const {filmButton}=await load('short-film')
let anecdotes=0,count=0
for(const p of catalog.cities){
 const notes=await localStops(p.id)
 if(notes.length)count++
 for(const n of notes){
  assert(n.title&&n.text.length>50&&n.source.url.startsWith('https://')&&n.source.consulted)
  anecdotes++
 }
 assert.equal(filmButton(p.id),'')
}
assert.equal(count,14)
assert.equal(anecdotes,31)
for(let first=1;first<=60;first++){
 const params={first,rent:76000,living:52127,cash:450000,income:170000,move:2500,deposit:85000}
 const day=simulate(params).days[first-1]
 assert.equal(subtotal(params),params.cash-day.beforePay)
}
assert.equal(subtotal({rent:76000,living:30000,first:31}),183000)
assert.equal(subtotal({rent:null,living:30000,first:30}),null)
assert.equal(subtotal({rent:0,living:0,first:1}),0)
console.log('PASS',catalog.lang,catalog.cities.length,'cities',count,'with',anecdotes,'sourced notes, 60 paydays, missing data and explicit zero')
