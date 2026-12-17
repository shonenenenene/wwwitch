import test from 'node:test'
import assert from 'node:assert/strict'
import { neutral, spawn, step, reset } from '../src/shaft/motion.ts'
import { routeAt, exit, layerAt, waterfall, waterLevel } from '../src/shaft/route.ts'

function go(p,input,t,dt=1/120){
  for(let i=0;i<Math.round(t/dt);i++) assert.equal(step(p,input,dt),false)
}

test('В «Утилизации» робот держит набранную высоту без шага и может нырнуть ниже оси канала',()=>{
  const p=spawn(9)
  const start=p.y
  assert.equal(p.grounded,false)
  go(p,{...neutral(),vertical:1},2)
  assert.ok(p.y>start+6 && p.y<start+6.6)
  go(p,neutral(),2)
  const stay=p.y
  go(p,neutral(),2)
  assert.ok(Math.abs(stay-p.y)<.01)
  go(p,{...neutral(),vertical:-1},4)
  assert.ok(p.y<start-6 && p.y>start-6.6)
  assert.equal(p.travel,0)
  assert.equal(p.falling,false)
  const keys={...neutral(),vertical:1}
  reset(p,keys)
  assert.equal(p.y,start)
  assert.equal(keys.vertical,0)
})

test('Тяга направлена по взгляду, но из водовода нельзя выйти сквозь стену или дно',()=>{
  const p=spawn(8)
  const start=p.y
  go(p,{...neutral(),forward:1,pitch:.6},.5)
  assert.ok(p.y>start+.6 && -p.z>549)
  go(p,{...neutral(),side:1,vertical:-1,run:true},3)
  assert.ok(Math.hypot(p.x,p.y-start)<6.6)
  go(p,{...neutral(),vertical:1,run:true},3)
  assert.ok(p.y<start+6.6)
  go(p,{...neutral(),forward:-1,run:true},5)
  assert.ok(-p.z>=535)
  assert.equal(p.grounded,false)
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
    const cruise=spawn(9), boost=spawn(9), touch=spawn(9)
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
