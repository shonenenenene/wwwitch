import assert from 'node:assert/strict'
import test from 'node:test'
import { spawn, neutral, step, reset, liftPanel, requestDescent } from '../src/shaft/motion.ts'
import { lift, liftPose } from '../src/shaft/route.ts'
import { meterReading } from '../src/shaft/layers/liftConsole.ts'

function board() {
  const p={...spawn(),x:0,y:0,z:-lift.entry-.7}
  const keys={...neutral(),forward:1,run:true,liftPanel:true}
  const move=(seconds)=>{for(let i=0;i<Math.round(120*seconds);i++)step(p,keys,1/120)}
  assert.equal(liftPanel(p),null)
  move(.6)
  assert.equal(liftPanel(p),'ready')
  assert.equal(p.liftProgress,0)
  return {p,keys,move}
}

test('Кабина ждёт E и сразу едет вниз',()=>{
  const {p,keys,move}=board()
  move(9)
  assert.equal(liftPanel(p),'ready')
  assert.equal(p.liftProgress,0)
  requestDescent(p)
  keys.forward=0
  move(.5)
  assert.equal(liftPanel(p),null)
  assert.ok(p.liftProgress>0)
  move(lift.seconds)
  assert.equal(p.y,lift.bottom)
  assert.equal(p.checkpoint,1)
  assert.equal(liftPanel(p),null)
  reset(p,keys,0)
  assert.deepEqual(p,spawn())
})

test('Из остановленной кабины можно выйти и вернуться, до нажатия кабина ждёт',()=>{
  const {p,keys,move}=board()
  keys.forward=-1
  move(.6)
  assert.ok(-p.z<lift.entry)
  assert.equal(liftPanel(p),null)
  keys.forward=1
  move(1.7)
  assert.equal(liftPanel(p),'ready')
  keys.forward=0
  move(3.5+lift.seconds)
  assert.equal(p.liftProgress,0)
  requestDescent(p)
  move(lift.seconds)
  assert.equal(p.y,lift.bottom)
})

test('the blower rides the powered lift and follows a shaft checkpoint, without letting the broom through',()=>{
  const {p,keys,move}=board()
  p.broom.held=true
  assert.equal(liftPanel(p),null)
  move(lift.seconds+.5)
  assert.equal(p.liftProgress,0)
  p.broom.rack=1
  assert.equal(liftPanel(p,false),'offline')
  assert.notEqual(liftPanel(p,true),null)
  requestDescent(p)
  keys.forward=0
  move(lift.seconds+.2)
  assert.equal(p.liftProgress,1)
  assert.ok(p.broom.held)
  p.broom.blowing=true
  reset(p,keys,1)
  assert.ok(p.broom.held && !p.broom.blowing)
  reset(p,keys,0)
  assert.equal(p.broom.held,false)
})
test('Табло показывает текущую отметку кабины, не время и не высоту глаз',()=>{
  for (const progress of [0,.02,.45,.6,.81,1,.32,0]){
    const {y,descent}=liftPose(progress)
    const metres=meterReading(descent)
    assert.ok(Math.abs(metres-y*714/31)<=.5)
    assert.equal(Object.is(metres,-0),false)
  }
})
