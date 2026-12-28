import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {sample,scan,daylight,direction,coordinate} from '../lib/lookout.js'
import {serial} from '../lib/rhythm.js'
import {unpack} from '../lib/landform.js'

const fixture={lat:0,lon:0,km:80,n:257,metres:new Int16Array(257*257)}
const flat=scan(fixture,128,128,2,720)
assert.equal(flat.radius,40000)
assert.ok(flat.angles.every(d=>d<0))
assert.equal(flat.angles[0],flat.angles[270])
const date=serial('2028-03-20')
const plain=daylight(flat,'UTC',date)
assert.equal(plain.rise,plain.firstRay)
assert.equal(plain.set,plain.lastRay)
assert.ok(Math.abs(plain.times[plain.rise].az-90)<1)
for(let i=0;i<257;i++)fixture.metres[i*257+150]=1200
const ridge=scan(fixture,128,128,2,720)
assert.equal(sample(fixture,149.5,124),600)
assert.equal(ridge.heights[direction(90,720)],1200)
assert.equal(ridge.heights[direction(-90,720)],0)
const sunny=daylight(ridge,'UTC',date)
assert.ok(sunny.firstRay-sunny.rise>30)
assert.equal(sunny.lastRay,plain.lastRay)
assert.equal(daylight(flat,'America/New_York',serial('2028-03-12')).times.length,1380)
assert.equal(daylight(flat,'America/New_York',serial('2028-11-05')).times.length,1500)
const locations=JSON.parse(await readFile(new URL('../lib/locations.json',import.meta.url)))
for(const [id,p] of Object.entries(locations)){
  const mesh=await unpack(JSON.parse(await readFile(new URL('../mesh/'+id+'.json',import.meta.url))))
  const {lat,lon}=coordinate(mesh,128,128)
  assert.ok(Math.abs(lat-mesh.lat)<1e-5&&Math.abs(lon-mesh.lon)<1e-5)
  const profile=scan(mesh,128,128,120,360)
  assert.ok(profile.angles.every(a=>Number.isFinite(a)&&Math.abs(a)<90))
  const day=daylight(profile,p.zone||'UTC',serial('2028-06-21'))
  for(const entry of day.times)assert.ok(Number.isFinite(entry.az+entry.ridge+entry.angle))
  if(day.firstRay!=null)assert.ok(day.firstRay>=day.rise&&day.lastRay<=day.set)
}
console.log('Lookout OK ·',Object.keys(locations).length,'sites, flat and mountain profiles, DST civil days')
