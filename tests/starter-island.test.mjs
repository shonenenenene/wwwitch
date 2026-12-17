import test from 'node:test'
import assert from 'node:assert/strict'
import { neutral, spawn, step } from '../src/shaft/motion.ts'
import { lift } from '../src/shaft/route.ts'
import { homeX, islandRadius, spineZ } from '../src/shaft/starter.ts'

const walk = (p, targetX, targetZ) => {
  for (let i=0;i<1800;i++) {
    const dx=targetX-p.x, dz=targetZ-p.z
    if (Math.hypot(dx,dz)<.14) return
    step(p,{...neutral(),forward:1,yaw:Math.atan2(-dx,-dz)},1/120)
  }
  assert.fail('Could not reach '+[targetX,targetZ]+' from '+[p.x,p.z])
}

test('Дом находится на правом островке; нижняя дорога ведёт к существующему лифту',()=>{
  const p=spawn()
  assert.equal(p.x,homeX)
  assert.ok(islandRadius >= 11 && homeX >= 24)
  walk(p,homeX,spineZ)
  walk(p,0,spineZ)
  walk(p,0,-lift.center+.15)
  for(let i=0;i<Math.ceil((lift.seconds + .5)*120);i++) step(p,{...neutral(),forward:1},1/120)
  assert.equal(p.liftProgress,1)
  assert.ok(p.y<0)
})

test('У канатки и гермодвери нельзя выйти за настил или запустить лифт',()=>{
  const left=spawn()
  walk(left,homeX,spineZ)
  walk(left,-20.3,spineZ)
  const right=spawn()
  // От крыльца идём прямо к воротам между бонсаем и щитком.
  walk(right,homeX,-2.14)
  walk(right,36,-1)
  walk(right,47.0,-1)
  for(const [p,yaw,bound,side] of [[left,Math.PI/2,-21.01,-1],[right,-Math.PI/2,48.01,1]]) {
    for(let i=0;i<300;i++) step(p,{...neutral(),forward:1,run:true,yaw},1/120)
    assert.ok(side*p.x<side*bound && p.grounded)
    assert.equal(p.liftProgress,0)
  }
})
