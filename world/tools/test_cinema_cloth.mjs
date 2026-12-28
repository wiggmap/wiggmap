import {test} from 'node:test'
import assert from 'node:assert/strict'
import {drawCloth} from '../lib/cinema-cloth.js'

// Inspect the exact CPU raster before the browser samples it a second time.
// The integration and changing angles are covered by test_cinema_friends.py.
function raster(){
  const width=34,height=34
  const image={data:new Uint8ClampedArray(width*height*4)}
  const buffer={canvas:{width,height},image,depth:new Float32Array(width*height),
    painter:{putImageData(){}}}
  return {
    paint(...parts){drawCloth({drawImage(){}},buffer,parts,16)},
    sample(x,y){
      const i=4*(y*width+x)
      return [...image.data.slice(i,i+4)]
    }
  }
}
const red=[180,30,10,255],blue=[10,20,180,255]
function panel(toward,colour,size=1,u=0){
  const rgba=Uint8Array.from([...colour,...colour,...colour,...colour])
  const vertices=[[size,0],[0,0],[size,size],[0,size]].map(([x,y])=>
    Object.freeze({x,y,u,v:.5,toward}))
  return {vertices,sides:1,texture:{rgba,w:2,h:2}}
}

test('A swinging sleeve and a satchel occlude one another by depth, independent of order',()=>{
  const r=raster(),bag=panel(.117,red),sleeve=panel(.13,blue,.5)
  for(const order of [[bag,sleeve],[sleeve,bag]]){
    r.paint(...order)
    assert.deepEqual(r.sample(4,4),blue)
    assert.deepEqual(r.sample(11,11),red)
    assert.equal(r.sample(8,4)[3],255)
    assert.equal(r.sample(9,4)[3],255)
    assert.ok(r.sample(1,1)[3]<r.sample(1,4)[3])
  }
})

test('The cylindrical seam interpolates the last and first texels in either turn',()=>{
  const r=raster()
  for(const u of [-.25,.75,1.75]){
    const p=panel(.1,red,1,u)
    p.texture={w:2,h:2,wrap:true,rgba:[...red,...blue,...red,...blue]}
    r.paint(p)
    assert.deepEqual(r.sample(8,8),[95,25,95,255])
  }
})

test('A small distant silhouette inherits no colour or depth from the previous closeup',()=>{
  const r=raster()
  r.paint(panel(.25,blue))
  r.paint(panel(-.25,red,.5))
  assert.deepEqual(r.sample(5,5),red)
  assert.deepEqual(r.sample(10,6),[0,0,0,0])
  assert.deepEqual(r.sample(6,10),[0,0,0,0])
})
