import test from 'node:test'
import assert from 'node:assert/strict'
import { MeshBasicMaterial, PerspectiveCamera } from 'three'
import { cycleEquipment, activeEquipment, selectEquipment } from '../src/shaft/equipment.ts'
import { createDarkGear, flareBag, stepDarkGear } from '../src/shaft/darkGear.ts'
import { broomRacks, nearestBroom, stepBroom, useBroom } from '../src/shaft/yardSweeping.ts'
import { yardBroomRuntime } from '../src/shaft/layers/yardBroomRuntime.ts'
import { deckHeight, lift } from '../src/shaft/starter.ts'
import { devLocations, placeAtDevLocation } from '../src/shaft/devLocations.ts'
import { neutral, reset, spawn } from '../src/shaft/motion.ts'
import { finalLantern, returnToTower } from '../src/shaft/returnLantern.ts'

function loaded(){
  const p=spawn(),b=p.broom,g=createDarkGear()
  const [x,z]=broomRacks[1]
  assert.ok(useBroom(b,'takeBroom',29.65,5.1,0))
  assert.equal(activeEquipment(b,g),'broom')
  assert.ok(useBroom(b,'takeBroom',x+.6,z+.6,0))
  assert.equal(activeEquipment(b,g),'blower')
  return {p,b,g}
}

test('Wheel wraps both ways and skips missing or returned equipment',()=>{
  const {b,g}=loaded()
  b.blowing=true
  cycleEquipment(b,g,1)
  assert.equal(activeEquipment(b,g),null)
  assert.ok(!b.held && !b.blowing && !b.flight && !b.drop && !b.spareDrop)
  for(const [x,z] of broomRacks)assert.equal(nearestBroom(b,x,z,deckHeight),null)
  cycleEquipment(b,g,-1)
  assert.equal(activeEquipment(b,g),'blower')
  assert.ok(useBroom(b,'returnBroom',broomRacks[1][0]+.6,broomRacks[1][1]+.6,0))
  assert.equal(activeEquipment(b,g),null)
  cycleEquipment(b,g,-1)
  assert.equal(activeEquipment(b,g),'broom')
  assert.ok(!b.owned[1])
  b.windup=1
  cycleEquipment(b,g,1)
  assert.equal(b.windup,0)
  assert.equal(activeEquipment(b,g),null)
  assert.equal(cycleEquipment(spawn().broom,g,1),false)
})

test('Bag pickup, stowed fire, travel in both directions and a mine fall preserve the correct items',()=>{
  const {p,b,g}=loaded()
  reset(p,neutral(),1)
  assert.equal(p.broom,b)
  Object.assign(p,{z:-flareBag.s,x:0,y:lift.bottom})
  const frame=(action={},fell=false)=>{
    stepDarkGear(g,.1,p,action,fell)
  }
  frame({take:true})
  assert.equal(activeEquipment(b,g),'flare')
  assert.ok(!b.held)
  frame({ignite:true})
  for(let i=0;i<6;i++)frame()
  assert.ok(g.lit)
  cycleEquipment(b,g,-1)
  assert.ok(g.stowed && b.held && b.rack===1)
  for(const station of [457,505,555,715,827,872,931]){
    p.z=-station
    frame({holding:true,release:true})
    assert.ok(g.equipped && g.lit && !g.swing && !g.charge && !g.lights.length)
    assert.deepEqual(b.owned,[true,true])
  }
  cycleEquipment(b,g,1)
  assert.equal(activeEquipment(b,g),'flare')
  assert.ok(!g.stowed && g.lit)
  Object.assign(p,{x:finalLantern.x,y:finalLantern.y,z:finalLantern.z+1,grounded:true})
  assert.ok(returnToTower(p,neutral()))
  frame()
  assert.ok(g.lit && p.broom===b && !b.held)
  reset(p,neutral(),1);frame({},true)
  assert.equal(activeEquipment(b,g),null)
  assert.ok(!g.equipped && b.owned.every(Boolean))
})

test('Only one tool occupies both grips outside the yard',()=>{
  const {b,g}=loaded(),rig=yardBroomRuntime(new MeshBasicMaterial(),1)
  const camera=new PerspectiveCamera(65,1.5)
  const frame=()=>rig.frame(b,camera,1,false,true,undefined,undefined,b.held)
  for(const item of ['blower','broom',null]){
    frame()
    assert.equal(activeEquipment(b,g),item)
    assert.equal(rig.brush.visible,item==='broom')
    assert.equal(rig.spare.visible,item==='blower')
    assert.equal(rig.hand.visible,!!item)
    if(item)for(const side of ['Left','Right'])assert.ok(rig.hand.getObjectByName('BroomGrip'+side).visible)
    cycleEquipment(b,g,-1)
  }
})

test('Jumping between stations preserves stowed equipment and a lit right-hand flare',()=>{
  const {p,b,g}=loaded()
  Object.assign(g,{equipped:true,remaining:Infinity,hasFlare:true,lit:true})
  selectEquipment(b,g,'flare')
  for(const destination of [...devLocations,devLocations[0]]){
    placeAtDevLocation(p,neutral(),g,destination)
    assert.equal(activeEquipment(p.broom,g),'flare')
    assert.ok(g.equipped && g.lit && g.remaining===Infinity)
    assert.ok(p.broom.owned[0])
  }
})

test('Switching during a throw cancels release without consuming anything',()=>{
  const {p,b,g}=loaded()
  Object.assign(g,{equipped:true,remaining:Infinity,hasFlare:true,lit:true})
  selectEquipment(b,g,'flare')
  assert.ok(!b.held)
  g.charge=.8
  stepDarkGear(g,.01,p,{release:true})
  assert.ok(g.swing)
  cycleEquipment(b,g,-1)
  stepDarkGear(g,.4,p,{})
  assert.ok(g.stowed && g.lit && !g.charge && !g.swing && !g.lights.length)
  assert.equal(activeEquipment(b,g),'blower')
  assert.deepEqual(b.owned,[true,true])
})

test('Switching right after a throw keeps the projectile independent from the flare',()=>{
  const {b,g}=loaded()
  Object.assign(g,{equipped:true,stowed:true,hasFlare:true,remaining:Infinity})
  assert.ok(useBroom(b,'throw',29.65,5.1,0,0,-1,deckHeight,undefined,.3))
  const flight=b.flight
  assert.ok(flight?.blower)
  assert.ok(cycleEquipment(b,g,-1))
  assert.equal(activeEquipment(b,g),'flare')
  assert.equal(b.flight,flight)
  for(let i=0;i<600 && b.flight;i++)stepBroom(b,1/60)
  assert.ok(!b.flight && b.drop && !b.lost[1])
  const rest=b.drop
  cycleEquipment(b,g,-1)
  assert.equal(activeEquipment(b,g),'broom')
  assert.equal(b.spareDrop,rest)
  assert.ok(g.stowed && !b.owned[1])
})
