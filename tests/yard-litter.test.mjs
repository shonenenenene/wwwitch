import { garageScrapSurface,garageScraps } from '../src/shaft/layers/garageLitter.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { MeshBasicMaterial } from 'three'
import { deckHeight, starterFloor, starterHeight } from '../src/shaft/starter.ts'

const layer=()=>import('../src/shaft/layers/yardLitter.ts')

test('a repeating fall/ground cycle staggers ten wrappers across the island',async()=>{
  const {falloutAt,fallout,falloutPeriod}=await layer()
  const snapshots=[]
  for(let i=0;i<fallout.length;i++){
    const cfg=fallout[i], a=[0,0,0], b=[0,0,0]
    assert.equal(falloutAt(i,cfg.delay-.2,a),false)
    assert.equal(falloutAt(i,cfg.delay+.75,a),true)
    assert.ok(a[1]>2)
    assert.equal(falloutAt(i,cfg.delay+cfg.fall+.5,b),true)
    assert.ok(b[1]>=.035 && b[1]<.3)
    assert.ok(starterFloor(b[0],b[2]))
    const x=b[0], z=b[2]
    assert.equal(falloutAt(i,cfg.delay+cfg.fall+2,b),true)
    assert.ok(Math.hypot(b[0]-x,b[2]-z)>.15)
    assert.equal(falloutAt(i,cfg.delay+cfg.fall+cfg.coast+1.6,b),false)
    assert.equal(falloutAt(i,cfg.delay+.75+falloutPeriod,b),true)
    for(let n=0;n<3;n++) assert.ok(Math.abs(a[n]-b[n])<1e-8)
    snapshots.push(cfg.delay)
  }
  assert.equal(new Set(snapshots).size,fallout.length)
  assert.ok(falloutPeriod>=28 && fallout.length===10)
})

test('wind tugs only the free end of tied cloth and leaves the reduced-motion mesh steady',async()=>{
  const {yardLitter,ribbonAt,ribbons}=await layer()
  const a=[0,0,0], b=[0,0,0]
  for(let i=0;i<ribbons.length;i++){
    ribbonAt(i,0,0,a); ribbonAt(i,0,4,b)
    assert.deepEqual(a,b)
    assert.deepEqual(a,ribbons[i].anchor)
    ribbonAt(i,1,0,a); ribbonAt(i,1,4,b)
    assert.ok(Math.hypot(...a.map((p,n)=>p-b[n]))>.015)
  }
  const m=new MeshBasicMaterial({vertexColors:true})
  const {mesh,update}=yardLitter(m), p=mesh.geometry.attributes.position
  update(1.7,false)
  const moving=Array.from(p.array)
  update(1.7,true)
  const still=Array.from(p.array)
  assert.notDeepEqual(moving,still)
  update(7.7,true)
  assert.deepEqual(Array.from(p.array),still)
  assert.ok(p.count<=720+garageScraps.length*36 && mesh.geometry.index.count<=5760+garageScraps.length*288)
  mesh.geometry.dispose(); m.dispose()
})

test('loose folds stay above the steps and rest on the slab in reduced motion',async()=>{
  const {yardLitter,fallout,ribbons,garageLitterStart}=await layer()
  const m=new MeshBasicMaterial()
  const {mesh,update}=yardLitter(m), p=mesh.geometry.attributes.position
  const stride=36, fixedStart=fallout.length*stride, fixedEnd=p.count-ribbons.length*stride
  const clearance=i=>p.getY(i)+deckHeight-starterHeight(p.getX(i),p.getZ(i))-(i>=garageLitterStart*stride?garageScrapSurface(p.getX(i),p.getZ(i)):0)
  update(15,true)
  for(let i=fixedStart;i<fixedEnd;i+=stride){
    const fixed=Array.from({length:stride},(_,n)=>clearance(i+n))
    assert.ok(Math.abs(Math.min(...fixed)-.004)<.001)
  }
  for(const t of [4.23,4.35,5.13,8.75,9.3,11.98,12,12.72,16.01]){
    update(t,false)
    for(let i=0;i<fixedEnd;i++){
      if(p.getY(i)>-2.9) assert.ok(clearance(i)>.0038, 'a visible fold clips into the deck')
    }
  }
  mesh.geometry.dispose(); m.dispose()
})
