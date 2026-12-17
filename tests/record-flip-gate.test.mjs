import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const moduleURL=new URL('../src/shaft/recordFlipGate.ts',import.meta.url)

test('spam cannot enqueue another flip; unlock requires scene completion and the minimum debounce', async()=>{
  const {createRecordFlipGate}=await import(moduleURL).catch(()=>({}))
  assert.equal(typeof createRecordFlipGate,'function')
  let now=0,unlocked=0,scheduleCount=0,pending
  const gate=createRecordFlipGate(()=>unlocked++,()=>now,(callback,delay)=>{
    scheduleCount++
    pending={callback,at:now+delay}
    return ()=>{pending=undefined}
  })
  assert.equal(gate.start(),1)
  for(const time of [0,20,180,420]){
    now=time
    assert.equal(gate.start(),null)
  }
  gate.settled(0)
  assert.equal(pending,undefined)
  gate.settled(1);gate.settled(1)
  assert.equal(scheduleCount,1)
  assert.equal(pending.at,560)
  now=559;assert.equal(gate.start(),null)
  now=560;pending.callback();assert.equal(unlocked,1)
  assert.equal(gate.start(),2)
  now=1300
  assert.equal(gate.start(),null,'a slow scene still owns the gate after the nominal duration')
  gate.settled(2)
  assert.equal(unlocked,2)
  assert.equal(gate.start(),3,'only a new deliberate tap makes the next turn')
})

test('reset cancels the cooldown when the picker closes',async()=>{
  const {createRecordFlipGate}=await import(moduleURL).catch(()=>({}))
  assert.equal(typeof createRecordFlipGate,'function')
  let unlocked=0,queued
  const gate=createRecordFlipGate(()=>unlocked++,()=>0,(callback)=>{queued=callback;return()=>{queued=undefined}})
  assert.equal(gate.start(),1)
  gate.settled(1)
  const stale=queued
  gate.reset()
  assert.equal(queued,undefined)
  assert.equal(gate.start(),1,'new opening starts a fresh sequence')
  stale()
  assert.equal(unlocked,0,'stale completion cannot unlock the reopened picker')
  assert.equal(gate.start(),null)
})

test('the arrow spins only when the app accepts a turn',()=>{
  const picker=readFileSync(new URL('../src/RecordPicker.tsx',import.meta.url),'utf8')
  assert.match(picker,/aria-disabled=\{flipLocked\}/)
  assert.match(picker,/if\s*\(!onFlip\(\)\)\s*return[\s\S]{1,250}setFlipTurns/)
})
