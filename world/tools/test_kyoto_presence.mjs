import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'
import {angles,lane,places} from '../lib/kyoto-set.js'
import {screenMatrix,progress,laneCentre,catchUp} from '../lib/kyoto-cast.js'
import {unproject} from '../lib/kyoto-project.js'
import {step} from '../lib/kyoto-stride.js'
import {plates} from '../lib/kyoto-light.js'
import {projection} from '../lib/kyoto-air.js'
import {byId} from '../lib/kyoto-plan.js'

test('Prepared views, moving cast and their original centres are in register',()=>{
  const base=new URL('../media/kyoto/presence/',import.meta.url)
  for(const [folder,keys,w,h] of [['views',angles,1586,992],['sphere',places,1774,887]]){
    assert.deepEqual(readdirSync(new URL(folder,base)).sort(),keys.map(k=>k+'.webp').sort())
    for(const key of keys){
      const file=readFileSync(new URL(folder+'/'+key+'.webp',base))
      assert.ok(file.byteLength<1000000)
      assert.equal(file.readUInt16LE(26),w)
      assert.equal(file.readUInt16LE(28),h)
    }
  }
  for(const [i,key] of lane.entries()){
    const id=places[i]
    assert.equal(byId[id].x,0)
    assert.equal(byId[id].z,20-4*i)
    assert.ok(plates[id].some(p=>p.key===key&&p.h===0))
  }
  assert.ok(readFileSync(new URL('figures.webp',base)).byteLength<512000)
})

test('All performer planes share the environment rays, including pitch and zoom',()=>{
  for(const p of Object.values(plates).flat()){
    for(const [w,h,fov] of [[1440,900,54],[320,640,86],[824,390,36]]){
      const pose={heading:p.h+.15,pitch:p.v-.13,fov}
      const matrix=screenMatrix(w,h,pose,p,[165,112,720,815])
      const [x,y]=[793-165,496-112]
      const position=n=>matrix[n]*x+matrix[n+4]*y+matrix[n+12]
      const point=projection(pose,w,h)(p.h,p.v)
      assert.ok(Math.abs(position(0)/position(3)-point.x)<1e-8)
      assert.ok(Math.abs(position(1)/position(3)-point.y)<1e-8)
    }
  }
})

test('The software path round-trips the merchant at grazing angles, with tilt and zoom',()=>{
  const plate=plates.start[0]
  for(const angle of [-65,-43,-33,-19,0,9]){
    const m=screenMatrix(980,700,{heading:angle*Math.PI/180,pitch:.19,fov:44},plate,[167,456,224,174])
    const inv=unproject(m)
    for(const [x,y] of [[1,1],[224,174],[174,52],[84,46]]){
      const axis=k=>m[k]*x+m[4+k]*y+m[12+k]
      const u=axis(0)/axis(3),v=axis(1)/axis(3)
      const back=k=>inv[k]*u+inv[k+1]*v+inv[k+2]
      assert.ok(Math.abs(back(0)/back(6)-x)<1e-8)
      assert.ok(Math.abs(back(3)/back(6)-y)<1e-8)
    }
  }
})

test('A detour does not restart the walk or double-count motion along the street',()=>{
  const original=progress(null,0,0)
  let visible=original
  for(let i=0;i<200;i++)visible=progress(visible,0,.05)
  const back=catchUp(original,2,10)
  assert.ok(Math.abs(back.distance-visible.distance)<1e-8)
  assert.ok(Math.abs(back.depth+8-visible.depth)<1e-8)
  assert.ok(Math.abs(back.companions-visible.companions)<1e-8)
  const gone=catchUp(original,0,86400)
  assert.ok(gone.distance>42&&gone.companions>39&&gone.seconds<46)
})

test('Moving back restores world distance. Advancing through a cut preserves the gait phase',()=>{
  let s=progress(null,0,0)
  for(let i=0;i<60;i++)s=progress(s,0,1/30)
  const moved=progress(s,1,0),back=progress(moved,0,0)
  assert.ok(Math.abs((moved.distance-s.distance)/1.12-Math.round((moved.distance-s.distance)/1.12))<1e-9)
  assert.equal(back.distance,moved.distance)
  assert.equal(back.companions,moved.companions)
  assert.ok(Math.abs(back.depth-moved.depth-4)<1e-9)
  assert.ok(laneCentre(0,20)<laneCentre(0,3))
  for(let i=0;i<10;i++){
    s=progress(s,i,.016)
    assert.ok(s.depth>2.89)
    assert.ok(s.origin+s.companions-4*i>=-3)
  }
})

test('The planted foot stays on a paving joint until heel lift',()=>{
  for(const side of [-1,1]){
    let fixed
    for(let i=0;i<=2000;i++){
      const d=i*.002,foot=step(d,side)
      assert.ok(foot.lift>=0&&foot.heel>=0)
      if(foot.u<.45){
        fixed??=d+foot.z
        assert.ok(Math.abs(fixed-d-foot.z)<1e-9)
        assert.equal(foot.lift,0)
      }else fixed=undefined
    }
  }
})
