import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn, step, neutral } from '../src/shaft/motion.ts'
import { createIntroQuest } from '../src/shaft/introQuest.ts'
import { aimedQuestYardAction } from '../src/shaft/robotScanner.ts'
import { finalLantern, returnToTower } from '../src/shaft/returnLantern.ts'
import { takeTool } from '../src/shaft/equipment.ts'
import { Soundscape } from '../src/shaft/audio.ts'

test('A thumbstick approach to the post keeps the return action while looking up, turning or carrying a tool',()=>{
  const p=spawn(15),q=createIntroQuest(),input=neutral()
  q.reset('read')
  input.forward=1
  input.pitch=.49
  for(let i=0;i<600;i++)step(p,input,1/120)
  assert.ok(Math.abs(p.z-finalLantern.z-.57)<.001)
  for(const rack of [null,0,1]){
    if(rack!==null)takeTool(p.broom,rack)
    for(const yaw of [0,.5,1.67,Math.PI]){
      input.yaw=yaw
      assert.equal(aimedQuestYardAction(q,p,input,'touch'),'returnLantern')
    }
  }
  assert.notEqual(aimedQuestYardAction(q,p,input,'keys'),'returnLantern')
  assert.equal(p.liftProgress,1)
  assert.equal(returnToTower(p,input),true)
  assert.equal(p.liftProgress,0)
  assert.equal(input.forward,0)
  assert.equal(p.broom.held,true)
  assert.equal(p.broom.rack,1)
})

test('Touch return requires grounded feet on the lookout and stays inside the same reach as relocation',()=>{
  const q=createIntroQuest(),p=spawn(15)
  q.reset('read')
  Object.assign(p,{z:finalLantern.z+3.24})
  const aim={yaw:0,pitch:1.39}
  assert.equal(aimedQuestYardAction(q,p,aim,'touch'),'returnLantern')
  for(const change of [{z:finalLantern.z+3.4},{grounded:false},{liftProgress:0},{y:p.y+2}]){
    assert.notEqual(aimedQuestYardAction(q,{...p,...change},aim,'touch'),'returnLantern')
  }
})

test('A missing audio API cannot abort deployment, pause or shutdown',()=>{
  const audio=new Soundscape()
  assert.equal(audio.toggle(true,null),false)
  audio.step()
  audio.toggle(false)
  audio.close()
})

test('Refusing to create an audio context leaves the game playable and permits another attempt',t=>{
  let blocked=0
  globalThis.AudioContext=class{ constructor(){blocked++;throw new Error('device unavailable')} }
  t.after(()=>delete globalThis.AudioContext)
  const audio=new Soundscape()
  assert.equal(audio.toggle(true,null),false)
  audio.toggle(false)
  assert.equal(audio.toggle(true,null),false)
  assert.equal(blocked,2)
  audio.close()
})

test('The mine, pipeline and lookout advance without Array.findLastIndex',t=>{
  const original=Array.prototype.findLastIndex
  t.after(()=>{Array.prototype.findLastIndex=original})
  Array.prototype.findLastIndex=undefined
  for(const index of [1,3,7,9,10,12,15]){
    const p=spawn(index)
    step(p,neutral(),1/60)
    assert.equal(p.checkpoint,index)
    assert.ok(Number.isFinite(p.y))
  }
})
