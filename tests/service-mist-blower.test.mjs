import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createServiceMist } from '../src/shaft/layers/serviceMist.ts'
import { servicePoint,lanternSite } from '../src/shaft/serviceWalk.ts'
import { deckHeight } from '../src/shaft/starter.ts'

const near=new Vector3(...servicePoint(6.1,1.25,3.8))
const toward=new Vector3(lanternSite.x,lanternSite.y+.4,lanternSite.z).sub(near).normalize()

test('a measured blower jet near the lantern temporarily clears the same single mist batch',()=>{
  const mist=createServiceMist()
  const u=mist.mesh.material.uniforms
  assert.equal(u.fogAirAxis.value.w,0)
  for(let f=0;f<=24;f++)mist.update(f/60,false,{origin:near,direction:toward})
  assert.ok(u.fogAirAxis.value.w>.6)
  assert.ok(u.fogAirOrigin.value.w>2)
  assert.deepEqual(u.fogAirAxis.value.toArray().slice(0,3),toward.toArray())
  assert.deepEqual(u.fogAirOrigin.value.toArray().slice(0,3),near.toArray())
  assert.equal(mist.mesh.children.length,0)
  mist.update(.5,false)
  assert.ok(u.fogAirAxis.value.w>.2,'the pocket persists after releasing the trigger')
  for(let f=31;f<=150;f++)mist.update(f/60,false)
  assert.ok(u.fogAirAxis.value.w>.20,"the opening is still refilling two seconds later")
  for(let f=151;f<=550;f++)mist.update(f/60,false)
  assert.equal(u.fogAirAxis.value.w,0)
})

test('upper island, distant shaft and reduced-motion mode cannot thin the lower mist',()=>{
  const mist=createServiceMist(),u=mist.mesh.material.uniforms
  let frame=0
  for(const origin of [new Vector3(near.x,deckHeight+1.4,near.z),new Vector3(near.x,near.y,near.z-65)]){
    for(let i=0;i<20;i++)mist.update(frame++/60,false,{origin,direction:toward})
    assert.equal(u.fogAirAxis.value.w,0)
  }
  for(let i=0;i<20;i++)mist.update(frame++/60,false,{origin:near,direction:toward})
  assert.ok(u.fogAirAxis.value.w>0)
  mist.update(frame/60,true,{origin:near,direction:toward})
  assert.equal(u.fogAirAxis.value.w,0)
})


test('the blower physically banks several wisps downwind and lets the displaced volume roll back slowly',()=>{
  const mist=createServiceMist(),a=mist.mesh.geometry.getAttribute('position'),base=a.array.slice()
  const t=(frame,jet)=>mist.update(frame/60,false,jet)
  const jet={origin:near,direction:toward}
  for(let i=0;i<90;i++) t(i,jet)
  const magnitudes=()=>Array.from({length:a.count/4},(_,i)=>Math.hypot(a.array[12*i]-base[12*i],a.array[12*i+2]-base[12*i+2]))
  const peaks=magnitudes(),peak=Math.max(...peaks)
  assert.ok(peaks.filter(d=>d>.48).length>=4,'several banks must be visibly advected')
  assert.ok(peak>1.3,'at least one whole bank is displaced by more than a metre')
  assert.ok(peaks.filter(d=>d<.01).length>20,'the far side and staircase retain their low mist')
  for(let i=90;i<180;i++)t(i,null)
  const mid=Math.max(...magnitudes())
  assert.ok(mid>peak*.35 && mid<peak,'the clearing remains visible and is returning')
  for(let i=180;i<1020;i++)t(i,null)
  assert.ok(Math.max(...magnitudes())<.02,'the real banks return to their resting position')
})

test('banks keep rolling gently while the nozzle stays still; reduced motion restores them immediately',()=>{
  const mist=createServiceMist(),a=mist.mesh.geometry.getAttribute('position'),base=a.array.slice()
  const jet={origin:near,direction:toward}
  for(let i=0;i<240;i++)mist.update(i/60,false,jet)
  const steady=a.array.slice()
  for(let i=240;i<295;i++)mist.update(i/60,false,jet)
  const shifts=Array.from({length:a.count/4},(_,i)=>Math.hypot(a.array[12*i]-steady[12*i],a.array[12*i+1]-steady[12*i+1],a.array[12*i+2]-steady[12*i+2]))
  assert.ok(Math.max(...shifts)>.075,'continued airflow must move the mist after the initial shove')
  mist.update(295/60,true,jet)
  assert.deepEqual(a.array,base)
})

test('A sustained local jet clears the landing and the banks refill within 5–10 seconds',()=>{
  const mist=createServiceMist()
  for(let i=0;i<=240;i++)mist.update(i/60,false,{origin:near,direction:toward})
  assert.ok(mist.density<.10)
  mist.update(8,false)
  assert.ok(mist.density>.4 && mist.density<.8)
  mist.update(12,false)
  assert.equal(mist.density,1)
  mist.update(13,true,{origin:new Vector3(0,20,0),direction:toward})
  assert.equal(mist.density,1)
})
