/* Lightweight regression of the navigation contract without a browser.
 * Only imported services are fixtures; the two modules under test are
 * copied verbatim. Full interaction/rendering coverage is test_flyin.py.
 */
import assert from 'node:assert/strict'
import {mkdtemp, writeFile, copyFile, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const temporary=await mkdtemp(join(tmpdir(),'wiggmap-immersion-'))
try {
  for(const name of ['street-entry.js','first-step.js']){
    await copyFile(fileURLToPath(new URL('../lib/'+name,import.meta.url)),join(temporary,name))
  }
  const fixtures={
    'package.json':'{"type":"module"}',
    'catalog.js':`const buttonNode={}; export const $=()=>buttonNode, db={
      lisbon:{id:'lisbon',name:'Lisbonne',parent:'portugal',zone:'Europe/Lisbon'},
      kyoto:{id:'kyoto',name:'Kyoto',parent:'japan',zone:'Asia/Tokyo'},
      'rio-de-janeiro':{id:'rio-de-janeiro',name:'Rio',parent:'brazil',zone:'America/Sao_Paulo'},
      bangkok:{id:'bangkok',name:'Bangkok',parent:'thailand',zone:'Asia/Bangkok'},
      portugal:{id:'portugal',name:'Portugal'},japan:{id:'japan',name:'Japon'},
      brazil:{id:'brazil',name:'Brésil'},thailand:{id:'thailand',name:'Thaïlande'}
    };
    export const t=(fr,en,es)=>fr, esc=s=>s, icon=s=>s, lang='fr',
      parent=p=>db[p.parent]||p, kind=p=>p.parent?'city':'country', photo=p=>'<img data-test="'+p.id+'">',
      saved=new Set(), cities=[],places=[], normalize=s=>s, names={search:'search'};`,
    'reality-cities.js':"export const realCities={},tracks={},realityFlight=()=>'',realityURL=()=>'';",
    'street-places.js':"export const sets={kyoto:{},'rio-de-janeiro':{}},walkable=Object.keys(sets),hasStreet=id=>Object.hasOwn(sets,id);",
    'living-cities.js':"export const covers={bangkok:'bangkok-night',kyoto:'kyoto-night','rio-de-janeiro':'rio-night'}",
    'reperage.js':"export const visits=()=>[],readVisit=()=>null;"
  }
  for(const [name,source] of Object.entries(fixtures))await writeFile(join(temporary,name),source)
  const load=name=>import(pathToFileURL(join(temporary,name)))
  const {canFly,streetEntry,supported,skipLabel}=await load('street-entry.js')
  const {discover}=await load('first-step.js')
  const {db,$}=await load('catalog.js')
  globalThis.document={createElement:()=>({setAttribute:()=>{},innerHTML:''})}
  const events=[], container={append(node){this.node=node}}
  const go=(...args)=>events.push(args)
  assert(canFly(db.lisbon))
  assert(!canFly(db.portugal))
  assert(!supported(db.lisbon))
  assert(supported(db.kyoto))
  streetEntry(container,db.lisbon,()=>{throw Error('Selected city should bypass modal')},go)
  container.node.onclick()
  assert.deepEqual(events.pop(),['globe','lisbon',false,{pose:'flyin'},true])
  db.portugal.children=[db.lisbon,{...db.kyoto,parent:'portugal'}]
  let modal
  streetEntry(container,db.portugal,(title,html)=>{modal=html},go)
  container.node.onclick()
  assert(modal.includes('data-flyin="lisbon"'))
  $().onclick({target:{closest:()=>({dataset:{flyin:'lisbon'}})}})
  assert.deepEqual(events.pop(),['globe','lisbon',false,{pose:'flyin'},true])
  assert(skipLabel.includes('fiche'))
  const home=discover()
  assert(home.indexOf('class="door-row"')<home.indexOf('class="home-simulations"'))
  assert(home.includes('data-open="lisbon"'))
  assert(home.includes('Simulation interactive'))
  console.log('PASS home ordering/option scope, flyin direct and multi-city routing, legacy illustrated route distinction')
}finally{
  await rm(temporary,{recursive:true,force:true})
}
