import test from 'node:test'
import assert from 'node:assert/strict'
import { neutral, spawn, step, reset } from '../src/shaft/motion.ts'
import { routeAt, exit, layerAt } from '../src/shaft/route.ts'

function go(p,input,t,dt=1/120){
  for(let i=0;i<Math.round(t/dt);i++) assert.equal(step(p,input,dt),false)
}

test('В Глубине робот держит набранную высоту без шага и может нырнуть ниже оси канала',()=>{
  const p=spawn(9)
  const start=p.y
  assert.equal(p.grounded,false)
  go(p,{...neutral(),vertical:1},2)
  assert.ok(p.y>start+8)
  go(p,neutral(),2)
  const stay=p.y
  go(p,neutral(),2)
  assert.ok(Math.abs(stay-p.y)<.01)
  go(p,{...neutral(),vertical:-1},4)
  assert.ok(p.y<start-7)
  assert.equal(p.travel,0)
  assert.equal(p.falling,false)
  const keys={...neutral(),vertical:1}
  reset(p,keys)
  assert.equal(p.y,start)
  assert.equal(keys.vertical,0)
})

test('Тяга направлена по взгляду, но из узкой трубы нельзя выйти сквозь стену или дно',()=>{
  const p=spawn(8)
  const start=p.y
  go(p,{...neutral(),forward:1,pitch:.6},.5)
  assert.ok(p.y>start+.6 && -p.z>549)
  go(p,{...neutral(),side:1,vertical:-1,run:true},3)
  assert.ok(Math.abs(p.x)<3 && p.y>start-3)
  go(p,{...neutral(),vertical:1,run:true},3)
  assert.ok(p.y<start+3)
  go(p,{...neutral(),forward:-1,run:true},5)
  assert.ok(-p.z>=535)
  assert.equal(p.grounded,false)
})

test('Затопленный объём расширяется после трубы, ведёт к выходу при любой глубине и доступен обратно',()=>{
  for(const sign of [-1,1]){
    const p=spawn(9)
    const keys={...neutral(),vertical:sign,side:sign,run:true}
    go(p,keys,6)
    assert.ok(Math.abs(p.x-routeAt(-p.z).x)>10)
    assert.ok(Math.abs(p.y-routeAt(-p.z).y)>8)
    keys.side=0
    keys.forward=1
    for(let i=0;i<2700 && -p.z<exit;i++){
      assert.equal(layerAt(-p.z,p.y+1.7,p.x),2)
      step(p,keys,1/60)
      assert.ok(Math.abs(p.x-routeAt(-p.z).x)<routeAt(-p.z).width/2)
    }
    assert.ok(-p.z>=exit && p.grounded)
    go(p,{...neutral(),forward:1},1)
    assert.equal(layerAt(-p.z,p.y+1.7,p.x),3)
    go(p,{...neutral(),forward:-1},2)
    assert.ok(!p.grounded && -p.z<exit && !p.falling)
    assert.ok(Math.abs(p.y-routeAt(-p.z).y)<4)
  }
})

test('Ускоритель даёт полную тягу без диагонального разгона и не влияет на движение по суше',()=>{
  for(const vector of [{forward:1},{side:-1},{vertical:1},{forward:1,side:1,vertical:-1}]){
    const cruise=spawn(9), boost=spawn(9), touch=spawn(9)
    const speed=p=>Math.hypot(p.vx,p.vy,p.vz)
    go(cruise,{...neutral(),...vector},1)
    go(boost,{...neutral(),...vector,run:true},1)
    go(touch,{...neutral(),...vector,waterBoost:true},1)
    assert.equal(speed(touch),speed(boost))
    assert.ok(speed(cruise)>7.4 && speed(cruise)<=7.5)
    assert.ok(speed(boost)>14.4 && speed(boost)<=14.5)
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

test('Оба машинных зала дают обзор на 52 и 56 м, при этом короткая труба остаётся узкой',()=>{
  assert.equal(routeAt(548).width,5.6)
  assert.equal(routeAt(650).width,52)
  assert.equal(routeAt(760).width,56)
})
