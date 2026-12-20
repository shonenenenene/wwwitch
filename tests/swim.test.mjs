import test from 'node:test'
import assert from 'node:assert/strict'
import { neutral, spawn, step, reset } from '../src/shaft/motion.ts'
import { routeAt, exit, layerAt, waterfall, waterLevel } from '../src/shaft/route.ts'

function go(p,input,t,dt=1/120){
  for(let i=0;i<Math.round(t/dt);i++) assert.equal(step(p,input,dt),false)
}

test('Поток управляет движением в трубе, оставляя обзор свободным',()=>{
  const p=spawn(9),other=spawn(9)
  const keys={...neutral(),yaw:2.5,pitch:-.55,vertical:-1,forward:-1,side:1,waterBoost:true}
  go(p,keys,5)
  go(other,neutral(),5)
  assert.deepEqual(p,other)
  assert.ok(-p.z>670 && !p.grounded && !p.falling)
  assert.deepEqual([keys.pitch,keys.yaw],[-.55,2.5])
  reset(p,keys,9)
  assert.deepEqual(p,spawn(9))
  assert.equal(keys.vertical,0)
})
test('Пролёт из бетона в стекло и обратно занимает меньше двадцати секунд',()=>{
  for(const dt of [1/30,1/120]){
    const p=spawn(8)
    go(p,neutral(),9,dt)
    assert.ok(-p.z>674 && -p.z<712)
    go(p,neutral(),10,dt)
    assert.ok(-p.z>=waterfall.lip && !p.grounded)
  }
})

test('Водопад подхватывает без управления, после всплытия нельзя вернуться вверх по струе',()=>{
  const p=spawn(11)
  const keys={...neutral(),forward:1}
  while(-p.z<waterfall.lip)step(p,keys,1/60)
  const top=p.y
  go(p,neutral(),3.9)
  assert.ok(-p.z>=waterfall.pool && p.y<waterLevel-3)
  assert.ok(top-p.y>48 && !p.falling && !p.grounded)
  go(p,{...neutral(),forward:-1},1)
  assert.equal(-p.z,waterfall.pool)
  go(p,keys,3)
  assert.ok(-p.z>=exit && p.grounded)
  assert.equal(layerAt(-p.z,p.y+1.7,p.x),3)
  go(p,{...neutral(),forward:-1},4)
  assert.ok(!p.grounded && -p.z<exit && -p.z>=waterfall.pool)
})

test('Ускоритель даёт полную тягу без диагонального разгона и не влияет на движение по суше',()=>{
  for(const vector of [{forward:1},{side:-1},{vertical:1},{forward:1,side:1,vertical:-1}]){
    const pool=()=>({...spawn(11),...routeAt(waterfall.pool+4),z:-waterfall.pool-4})
    const cruise=pool(), boost=pool(), touch=pool()
    const speed=p=>Math.hypot(p.vx,p.vy,p.vz)
    go(cruise,{...neutral(),...vector},.14)
    go(boost,{...neutral(),...vector,run:true},.14)
    go(touch,{...neutral(),...vector,waterBoost:true},.14)
    assert.equal(speed(touch),speed(boost))
    const response=1-Math.exp(-5.4*17/120)
    assert.ok(Math.abs(speed(cruise)-8.6*response)<1e-5)
    assert.ok(Math.abs(speed(boost)-14.5*response)<1e-5)
    go(boost,neutral(),1)
    assert.ok(speed(boost)<.08)
  }
  const onLand=spawn(13)
  go(onLand,{...neutral(),forward:1,run:true},1)
  assert.ok(Math.abs(onLand.vz)<8.61)
  const afterSwim=spawn(13)
  go(afterSwim,{...neutral(),forward:1,waterBoost:true},1)
  assert.ok(Math.abs(afterSwim.vz)<4.81)
})

test('Границы стеклянной трубы действуют по кругу на каждом изгибе',()=>{
  const p=spawn(8)
  const k={...neutral(),run:true,forward:1,side:1,vertical:-1}
  for(let i=0;i<5800 && -p.z<exit;i++){
    step(p,k,1/120)
    const axis=routeAt(-p.z)
    assert.ok(Math.hypot(p.x-axis.x,p.y-axis.y)<=axis.width*.5-.549)
  }
  assert.ok(p.grounded && -p.z>=exit)
})
