import test from 'node:test'
import assert from 'node:assert/strict'
import { cabin, desk, nearby, furniture, diningChairs } from '../src/shaft/home.ts'
import { neutral, spawn, step, reset } from '../src/shaft/motion.ts'
import { stepInWater } from '../src/shaft/journey.ts'
import { homeX, homeZ, deckHeight } from '../src/shaft/starter.ts'

function move(p, direction, frames = 120) {
  const keys = { ...neutral(), ...direction }
  for (let i = 0; i < frames; i++) step(p, keys, 1 / 120)
}

test('От двери можно осмотреть кухню и пройти по центральному проходу в оба конца', () => {
  const p = { ...spawn(), z: homeZ-4.5 }
  move(p, { forward: -1 }, 156)
  assert.ok(p.z > homeZ && p.z < homeZ+.65)
  for (const sign of [-1, 1]) {
    const visitor = spawn()
    move(visitor, { side: sign })
    assert.ok(sign * (visitor.x - homeX) > 3 && sign * (visitor.x - homeX) < cabin.half)
    move(visitor, { forward: -1 })
    assert.ok(visitor.z > homeZ && visitor.z < homeZ+.65)
  }
})

test('Прыжок из вагончика не поднимает камеру в потолок и крышу крыльца', () => {
  for (const z of [0, cabin.front, cabin.front - .92]) {
    const p = { ...spawn(), z: z+homeZ }
    move(p, { jump: true }, 16)
    assert.ok(p.y > deckHeight)
    assert.ok(p.y - deckHeight + 1.7 < (z === 0 ? 2.45 : 2.18))
  }
})

test('Игрок может осмотреть стол со старта, прижаться к окну и вернуться', () => {
  const p = spawn()
  assert.equal(nearby(p.x,p.z), 'desk')
  move(p, { side: 1 }, 60)
  move(p, { forward: 1 })
  assert.equal(nearby(p.x,p.z), null)
  assert.ok(p.z > homeZ+cabin.front && p.z < homeZ+cabin.front + .45)
  assert.equal(stepInWater(p.x,p.y,p.z), false)
  reset(p,neutral())
  assert.deepEqual(p, spawn())
})

test('У стола и снаружи стены блокируют ход и взаимодействие сквозь стену', () => {
  const p = { ...spawn(), x: homeX + desk.x }
  move(p, { forward: 1, run: true })
  assert.ok(p.z >= homeZ + desk.z + desk.depth/2 && p.z < homeZ)
  assert.equal(nearby(p.x,p.z), 'desk')
  const outside = { ...spawn(), x: homeX + desk.x, z: homeZ-4 }
  move(outside, { forward: -1 })
  assert.ok(outside.z < homeZ+cabin.front)
  assert.equal(nearby(outside.x,outside.z), null)
})

test('Прямой выход из вагончика к мосту свободен, у лифта нет подсказок', () => {
  const p = spawn()
  move(p, { forward: 1 }, 78)
  assert.ok(p.z < homeZ+cabin.front)
  assert.equal(nearby(p.x,p.z), null)
  move(p, { forward: 1 }, 400)
  assert.ok(p.z < -11)
  assert.equal(nearby(p.x,p.z), null)
})

test('Спинки стульев обращены от стола, стороны свободны у входа и шкафа',()=>{
  const [tx,tz]=furniture.dining
  for(const [x,z,w,d,yaw] of diningChairs) {
    const dir=(x-tx)*Math.sin(yaw)+(z-tz)*Math.cos(yaw)
    assert.ok(dir>.4 && dir<.66)
    const extent=.5*(Math.abs(w*Math.cos(yaw))+Math.abs(d*Math.sin(yaw)))
    assert.ok(x-extent>cabin.door+.07 && x+extent<2.28)
  }
})
