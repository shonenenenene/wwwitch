import test from 'node:test'
import assert from 'node:assert/strict'
import { createDisposal } from '../src/shaft/layers/disposal.ts'
import { period, rails, pulsePhase, pressure, propagationSpeed, tremor } from '../src/shaft/circuitPulses.ts'
import { neutral, spawn, step } from '../src/shaft/motion.ts'
import { depthAt, exit, routeAt, waterfall } from '../src/shaft/route.ts'

test('Удар проходит по стеклу, ослабевает с расстоянием и затихает до следующего хода',()=>{
  const rail=rails[0]
  assert.equal(pressure(period,rail.s,rail).force,1)
  const s=rail.s+propagationSpeed
  assert.ok(pressure(period+.9,s,rail).force<.001)
  const impact=pressure(period+1.01,s,rail)
  assert.ok(impact.force>.28 && impact.force<.7)
  assert.ok(pressure(period+2.55,s,rail).force<.001)
  assert.deepEqual(tremor(period+.1,exit),{y:0,roll:0})
  assert.ok(Math.abs(tremor(.02,rail.s).y)>.02)
})

test('Утилизация фиксирует плиты, стекло и пузыри при уменьшенном движении',()=>{
  const scene=createDisposal(), s=rails[0].s
  const pose=()=>{
    const result=[]
    scene.root.traverse(o=>{
      result.push(...o.position,...o.scale)
      const u=o.material?.uniforms
      if(u?.ages)result.push(u.clock.value,...u.ages.value)
      if(u?.time && o.visible)result.push(u.time.value)
    })
    return result
  }
  scene.update(0,s,360,true)
  const still=pose()
  scene.update(4,s,360,true)
  assert.deepEqual(pose(),still)
  scene.update(0,s,360,false)
  const before=pose()
  scene.update(4,s,360,false)
  assert.notDeepEqual(pose(),before)
  scene.update(7,100,360,false)
  assert.equal(scene.root.visible,false)
})

test('Всю трубу можно пройти одной кнопкой, без упора в стекло, поиска ключей и выхода из воды раньше времени',()=>{
  const p=spawn(8),input={...neutral(),forward:1}
  for(let i=0;i<60*45 && -p.z<exit;i++){
    step(p,input,1/60)
    const axis=routeAt(-p.z)
    assert.ok(Math.hypot(p.x-axis.x,p.y-axis.y)<=axis.width/2-.549)
    if(-p.z<waterfall.lip)assert.ok(depthAt(-p.z,p.y+1.7,p.x)>0)
  }
  assert.ok(p.grounded && -p.z>=exit)
})

test('Слева под трубой чередуются разряды двух силовых шин',()=>{
  assert.equal(rails.length,2)
  for(const rail of rails){
    assert.ok(rail.x<routeAt(rail.s).x-45 && rail.y<routeAt(rail.s).y-20)
    const at=t=>pulsePhase(t+rail.offset,rail)
    assert.equal(at(0).age,0)
    assert.equal(at(period/2).age,period/2)
    assert.equal(at(period+.1).cycle,1)
  }
  assert.equal(pulsePhase(0,rails[1]).age,period/2)
  assert.equal(pulsePhase(period/2,rails[1]).age,0)
})
