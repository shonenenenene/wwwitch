import test from 'node:test'
import assert from 'node:assert/strict'
import { createDisposal } from '../src/shaft/layers/disposal.ts'
import { period, presses, pressMotion, loadPose, pressure, propagationSpeed, tremor } from '../src/shaft/presses.ts'
import { neutral, spawn, step } from '../src/shaft/motion.ts'
import { depthAt, exit, routeAt, waterfall } from '../src/shaft/route.ts'

test('Удар проходит по стеклу, ослабевает с расстоянием и затихает до следующего хода',()=>{
  const press=presses[0]
  assert.equal(pressure(period,press.s,press).force,1)
  const s=press.s+propagationSpeed
  assert.ok(pressure(period+.9,s,press).force<.001)
  const impact=pressure(period+1.01,s,press)
  assert.ok(impact.force>.28 && impact.force<.7)
  assert.ok(pressure(period+2.55,s,press).force<.001)
  assert.deepEqual(tremor(period+.1,exit),{y:0,roll:0})
  assert.ok(Math.abs(tremor(.02,press.s).y)>.02)
})

test('Утилизация фиксирует плиты, стекло и пузыри при уменьшенном движении',()=>{
  const scene=createDisposal(), s=presses[0].s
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

test('Оба пресса справа, удары чередуются, спрессованный лом уходит вниз без распрямления',()=>{
  assert.equal(presses.length,2)
  for(const press of presses){
    assert.ok(press.x-routeAt(press.s).x>80)
    const at=t=>pressMotion(t+press.offset,press)
    assert.equal(at(0).lift,0)
    assert.equal(at(period/2).lift,1)
    assert.ok(Math.abs(loadPose(at(-.01),0).height-loadPose(at(.01),0).height)<.01)
    for(const t of [0,2,4,7,9,10])assert.equal(loadPose(at(t),0).height,2.8)
    const falling=loadPose(at(10),0)
    assert.ok(falling.y<-30 && falling.x<-83 && falling.roll>1)
    assert.equal(loadPose(at(10),1).x,0)
    assert.equal(loadPose(at(10),1).height,20)
  }
  assert.equal(pressMotion(0,presses[1]).lift,1)
  assert.equal(pressMotion(period/2,presses[1]).lift,0)
})
