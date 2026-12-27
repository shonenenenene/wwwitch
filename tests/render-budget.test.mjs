import test from 'node:test'
import assert from 'node:assert/strict'
import { createRenderBudget, watchContext } from '../src/components/Scene/renderBudget.ts'

test('A single stutter or returning from a background tab never lowers rendering quality',()=>{
  const budget=createRenderBudget()
  const full=budget.resize(390,844)
  assert.ok(full>=.85)
  for(const ms of [...Array(36).fill(16),210,45000,...Array(160).fill(16)])
    assert.equal(budget.step(ms/1000),undefined)
  assert.equal(budget.resize(844,390),full)
})

test('Sustained slow rendering lowers the drawing buffer only, with bounded steps and slower recovery',()=>{
  const budget=createRenderBudget()
  const full=budget.resize(412,900)
  const changes=[]
  function run(frames,fps){
    for(let i=0;i<frames;i++){
      const dpr=budget.step(1/fps)
      if(dpr!==undefined)changes.push(dpr)
    }
  }
  run(300,19)
  assert.equal(changes.length,2)
  assert.ok(changes[1]<changes[0] && changes[0]<full)
  assert.ok(changes[1]>=.68)
  run(500,30)
  run(110,60)
  assert.equal(changes.length,2)
  run(800,60)
  assert.equal(changes.length,4)
  assert.equal(changes.at(-1),full)
  const large=budget.resize(3840,2160)
  assert.ok(large*3840<=1536 && large*2160<=800)
})

test('Losing a GPU context temporarily pauses once, allows restoration and detaches cleanly',()=>{
  const target=new EventTarget(),events=[]
  const detach=watchContext(target,value=>events.push(value))
  const lost=()=>target.dispatchEvent(new Event('webglcontextlost',{cancelable:true}))
  const restore=()=>target.dispatchEvent(new Event('webglcontextrestored'))
  assert.equal(lost(),false)
  lost()
  restore()
  restore()
  detach()
  assert.equal(lost(),true)
  restore()
  assert.deepEqual(events,[true,false])
})
