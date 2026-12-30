import test from 'node:test'
import assert from 'node:assert/strict'
import { createRunSave, runKey } from '../src/shaft/runSave.ts'
import { spawn, neutral, step } from '../src/shaft/motion.ts'
import { createDarkGear } from '../src/shaft/darkGear.ts'
import { createIntroQuest, restoreSeconds } from '../src/shaft/introQuest.ts'
import { takeTool, activeEquipment, selectEquipment } from '../src/shaft/equipment.ts'
import { dollSite } from '../src/shaft/serviceWalk.ts'
import { placeAtTower } from '../src/shaft/returnLantern.ts'
import { checkpoints } from '../src/shaft/route.ts'

function session(index=0){
  const player=spawn(index),quest=createIntroQuest(),gear=createDarkGear(),input=neutral()
  if(index)quest.reset('read')
  return {player,quest,gear,input}
}
function memory(){
  const data=new Map()
  return {data,count:0,getItem:k=>data.get(k)??null,setItem(k,v){data.set(k,v);this.count++},removeItem:k=>data.delete(k)}
}

test('A reload keeps either first inspection, the outage and the completed repair without replaying effects',()=>{
  const storage=memory(),save=createRunSave(storage),s=session()
  save.enable()
  const restored=session()
  s.quest.inspectTree()
  save.capture(s)
  assert.ok(createRunSave(storage).restore(restored))
  assert.equal(restored.quest.phase,'search')
  s.quest.reset()
  s.quest.readComputer()
  save.capture(s)
  assert.ok(createRunSave(storage).restore(restored))
  assert.equal(restored.quest.phase,'computer')
  restored.quest.inspectTree()
  restored.quest.frame(restored.player,5)
  assert.equal(restored.quest.phase,'tripping')
  save.capture(restored)
  assert.ok(createRunSave(storage).restore(s))
  assert.equal(s.quest.phase,'fault')
  assert.equal(s.player.serviceLamp,false)
  assert.equal(s.quest.liftUnlocked,false)
  assert.ok(s.quest.usePanel())
  save.capture(s)
  assert.ok(createRunSave(storage).restore(restored))
  assert.equal(save.persistent,true)
  assert.equal(restored.quest.powered,true)
  assert.equal(restored.quest.liftUnlocked,true)
  assert.equal(restored.quest.treeSeen,true)
  assert.equal(restored.quest.speech,null)
  assert.equal(restored.player.serviceLamp,true)
  s.quest.frame(s.player,restoreSeconds+1)
  s.quest.readComputer()
  save.capture(s)
  createRunSave(storage).restore(restored)
  assert.equal(restored.quest.liftUnlocked,true)
})

test('removed litter survives a reload and a fall, while new games and legacy saves start empty',()=>{
  const storage=memory(),save=createRunSave(storage),s=session(),r=session()
  save.enable()
  s.player.broom.cleanup.removed.add(162).add(242)
  save.capture(s)
  assert.ok(createRunSave(storage).restore(r))
  assert.deepEqual([...r.player.broom.cleanup.removed],[162,242])
  Object.assign(r.player,{y:-12,falling:true,grounded:false})
  assert.ok(step(r.player,r.input,1/60))
  assert.deepEqual([...r.player.broom.cleanup.removed],[162,242])
  const legacy=JSON.parse(storage.getItem(runKey))
  delete legacy.removedLitter
  storage.setItem(runKey,JSON.stringify(legacy))
  assert.ok(createRunSave(storage).restore(r))
  assert.equal(r.player.broom.cleanup.removed.size,0)
  assert.equal(session().player.broom.cleanup.removed.size,0)
})

test('Keeps equipped and stowed tools, unlimited flares and defeated shades without replaying a swing',()=>{
  const storage=memory(),save=createRunSave(storage),s=session(5)
  save.enable()
  takeTool(s.player.broom,0);takeTool(s.player.broom,1)
  Object.assign(s.gear,{equipped:true,hasFlare:true,remaining:Infinity,lit:true})
  selectEquipment(s.player.broom,s.gear,'broom')
  s.player.broom.windup=.9
  s.gear.shades[0].dispersed=true
  s.gear.shades[1].burn={x:1,y:2,z:3,age:4}
  for(let i=0;i<30;i++)save.capture(s)
  assert.equal(storage.count,1)
  const r=session()
  createRunSave(storage).restore(r)
  assert.equal(r.player.z,-checkpoints[5])
  assert.equal(r.player.broom.windup,0)
  assert.deepEqual(r.player.broom.owned,[true,true])
  assert.equal(activeEquipment(r.player.broom,r.gear),'broom')
  assert.ok(r.gear.stowed && r.gear.lit && r.gear.remaining===Infinity)
  assert.deepEqual(r.gear.shades.map(a=>a.dispersed),[true,true,false])
  selectEquipment(s.player.broom,s.gear,'flare')
  save.capture(s)
  createRunSave(storage).restore(r)
  assert.equal(activeEquipment(r.player.broom,r.gear),'flare')
  assert.ok(r.gear.hasFlare)
})

test('The scripted return replaces the final checkpoint and preserves the radio greeting',()=>{
  const storage=memory(),save=createRunSave(storage),s=session(15)
  save.enable();save.capture(s)
  Object.assign(s.player,spawn())
  placeAtTower(s.player,s.input)
  s.quest.frame(dollSite,.01)
  assert.ok(s.quest.radioCaption)
  save.capture(s)
  const r=session()
  createRunSave(storage).restore(r)
  assert.equal(r.player.liftProgress,0)
  assert.equal(r.player.z,s.player.z)
  r.quest.frame(dollSite,.01)
  assert.equal(r.quest.speech,null)
})

test('Falling, dev sessions and a partial lift ride never overwrite a safe save',()=>{
  const storage=memory(),save=createRunSave(storage)
  save.capture(session(10))
  assert.equal(storage.count,0)
  save.enable();save.capture(session(4))
  const s=session(5)
  s.player.falling=true;save.capture(s)
  s.player.falling=false;s.player.liftProgress=.46;save.capture(s)
  save.disable();save.capture(session(10))
  assert.equal(storage.count,1)
  for(const cp of [1,2,6,8,9,10,11,12,13,14,15]){
    save.enable();save.capture(session(cp))
    const r=session()
    createRunSave(storage).restore(r)
    assert.equal(r.player.checkpoint,cp)
    step(r.player,r.input,1/60)
    assert.ok(!r.player.falling && Number.isFinite(r.player.y))
  }
  save.clear()
  save.capture(session(3))
  assert.equal(createRunSave(storage).current,null)
})

test('Save follows the actual lower service platform, not the height of the courtyard or an interrupted descent',()=>{
  const storage=memory(),save=createRunSave(storage),s=session()
  save.enable()
  Object.assign(s.player,{x:5,z:21})
  save.capture(s)
  assert.equal(save.current.tower,false)
  placeAtTower(s.player,s.input)
  save.capture(s)
  assert.equal(save.current.tower,true)
  const next=session(7)
  save.capture(next)
  assert.equal(save.current.checkpoint,6)
})

test('Corrupt or blocked storage cannot start an invalid session',()=>{
  const storage=memory()
  for(const value of ['?','null','{}','{"checkpoint":200,"phase":"read"}']){
    storage.setItem(runKey,value)
    assert.equal(createRunSave(storage).restore(session()),false)
  }
  const slot=createRunSave({getItem(){throw Error()},setItem(){throw Error()},removeItem(){throw Error()}})
  slot.enable();slot.capture(session(3))
  assert.equal(slot.persistent,false)
  assert.ok(slot.restore(session()))
  slot.clear()
})
