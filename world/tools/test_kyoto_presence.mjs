import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'
import {angles,lane,places,thresholds} from '../lib/kyoto-set.js'
import {screenMatrix,aperture} from '../lib/kyoto-cast.js'
import {pedestrians,relative,startOfWalk,tangentMatrix} from '../lib/kyoto-procession.js'
import {unproject} from '../lib/kyoto-project.js'
import {step} from '../lib/kyoto-stride.js'
import {plates} from '../lib/kyoto-light.js'
import {projection} from '../lib/kyoto-air.js'
import {byId} from '../lib/kyoto-plan.js'

test('Prepared views, moving cast and their original centres are in register',()=>{
  const base=new URL('../media/kyoto/crossing/',import.meta.url)
  const shots=places.flatMap(id=>plates[id].map(p=>p.key))
  assert.equal(places.length,11)
  assert.equal(new Set(shots).size,44)
  shots.push(...Object.values(thresholds).flat())
  for(const [folder,keys,w,h] of [['views',shots,1586,992],['sphere',[...places,...Object.keys(thresholds)],2048,1024]]){
    assert.deepEqual(readdirSync(new URL(folder,base)).sort(),keys.map(k=>k+'.webp').sort())
    for(const key of keys){
      const file=readFileSync(new URL(folder+'/'+key+'.webp',base))
      assert.ok(file.byteLength<1000000)
      assert.equal(file.readUInt16LE(26),w)
      assert.equal(file.readUInt16LE(28),h)
    }
  }
  for(const [i,key] of [...lane,"tower"].entries()){
    const id=places[i]
    assert.equal(byId[id].x,0)
    assert.equal(byId[id].z,20-4*i)
    assert.ok(plates[id].some(p=>p.key===key&&p.h===0))
  }
  for(const key of ['../presence/figures','friends','rider'])
    assert.ok(readFileSync(new URL(key+'.webp',base)).byteLength<512000)
  for(const key of angles)assert.ok(readFileSync(new URL('../presence/views/'+key+'.webp',base)))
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

test('Passing someone changes the bearing without pushing them or skipping a stride',()=>{
  const origin=startOfWalk(0,0)
  assert.equal(origin,0)
  for(const person of pedestrians(origin,1)){
    const behind=relative(person,0),ahead=relative(person,16)
    assert.ok(Math.abs(behind.angle)>2.24)
    assert.ok(Math.abs(ahead.angle)<.87)
    assert.equal(behind.x,ahead.x)
    assert.equal(ahead.ds,behind.ds-16)
    for(const direction of [0,Math.PI]){
      const sign=Math.cos(direction)
      for(let i=0;i<10;i++){
        const s=i*4
        const enter=relative(person,s,{h:direction,d:2})
        const exit=relative(person,s+4*sign,{h:direction,d:-2})
        for(const key of ['x','ds','angle','depth','yaw'])assert.ok(Math.abs(enter[key]-exit[key])<1e-10)
      }
    }
  }
  for(const p of pedestrians(origin,48))assert.ok(p.s>45)
  for(const p of pedestrians(startOfWalk(16,Math.PI),0))assert.ok(p.s<16)
})

test('All three ground anchors stay on the projected street through a half-turn',()=>{
  const figure={scale:304,box:[0,0,924,1021],ground:590}
  for(const p of pedestrians(0,1.3)){
    for(let i=0;i<=200;i++){
      const v=relative(p,i*.08)
      for(const [w,h,fov] of [[1440,900,54],[390,844,79]]){
        const pose={fov,heading:v.yaw+.12,pitch:-Math.atan2(1.56,v.depth)+.117}
        const m=tangentMatrix(w,h,pose,v,figure)
        const f=k=>m[k]*462+m[k+4]*590+m[k+12]
        const anchor=projection(pose,w,h)(v.yaw,-Math.atan2(1.56,v.depth))
        assert.ok(Math.abs(f(0)/f(3)-anchor.x)<1e-7)
        assert.ok(Math.abs(f(1)/f(3)-anchor.y)<1e-7)
      }
    }
  }
})

test('Both outgoing views see the same people through the aperture, never inside',()=>{
  for(const id of Object.keys(thresholds)){
    const {x,z}=byId[id],s=20-z
    for(let i=-180;i<=180;i++){
      const clip=aperture(390,844,{heading:i*Math.PI/180,pitch:.1,fov:78},x)
      assert.doesNotMatch(clip,/NaN|Infinity/)
      if(Math.abs(i)===90)assert.equal(clip==='inset(100%)',x*i>0)
    }
    for(const p of pedestrians(s-8,.4)){
      const v=relative(p,s,null,x)
      assert.ok(Math.abs(v.x+x-p.x)<1e-8)
      assert.equal(v.ds,relative(p,s).ds)
    }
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
