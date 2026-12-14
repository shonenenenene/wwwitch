import test from 'node:test'
import assert from 'node:assert/strict'
import { cabin, desk, tree, nearby } from '../src/shaft/home.ts'
import { neutral, spawn, step, reset } from '../src/shaft/motion.ts'
import { stepInWater } from '../src/shaft/journey.ts'

function move(p, direction, frames = 120) {
  const keys = { ...neutral(), ...direction }
  for (let i = 0; i < frames; i++) step(p, keys, 1 / 120)
}

test('От двери можно осмотреть кухню и пройти по центральному проходу в оба конца', () => {
  const p = { ...spawn(), z: -4.5 }
  move(p, { forward: -1 }, 156)
  assert.ok(p.z > 0 && p.z < .65)
  for (const sign of [-1, 1]) {
    const visitor = spawn()
    move(visitor, { side: sign })
    assert.ok(sign * visitor.x > 3 && sign * visitor.x < cabin.half)
    move(visitor, { forward: -1 })
    assert.ok(visitor.z > 0 && visitor.z < .65)
  }
})

test('Прыжок из вагончика не поднимает камеру в потолок и крышу крыльца', () => {
  for (const z of [0, cabin.front, cabin.front - .92]) {
    const p = { ...spawn(), z }
    move(p, { jump: true }, 16)
    assert.ok(p.y > 0)
    assert.ok(p.y + 1.7 < (z === 0 ? 2.45 : 2.18))
  }
})

test('Игрок может осмотреть стол со старта, прижаться к окну и вернуться', () => {
  const p = spawn()
  assert.equal(nearby(p.x,p.z), 'desk')
  move(p, { side: 1 }, 60)
  move(p, { forward: 1 })
  assert.equal(nearby(p.x,p.z), 'tree')
  assert.ok(p.z > cabin.front && p.z < cabin.front + .45)
  assert.equal(stepInWater(p.x,p.y,p.z), false)
  reset(p,neutral())
  assert.deepEqual(p, spawn())
})

test('У стола и снаружи стены блокируют ход и взаимодействие сквозь стену', () => {
  const p = { ...spawn(), x: desk.x }
  move(p, { forward: 1, run: true })
  assert.ok(p.z >= desk.z + desk.depth/2 && p.z < 0)
  assert.equal(nearby(p.x,p.z), 'desk')
  const outside = { ...spawn(), x: desk.x, z: -4 }
  move(outside, { forward: -1 })
  assert.ok(outside.z < cabin.front)
  assert.equal(nearby(outside.x,outside.z), null)
})

test('Прямой выход свободен, теплица доступна со двора, у лифта нет подсказок', () => {
  const p = spawn()
  move(p, { forward: 1 }, 78)
  assert.ok(p.z < cabin.front && Math.abs(p.z - tree.z) < .24)
  move(p, { side: 1 })
  assert.ok(p.x < tree.x - tree.width/2 && p.x > 1)
  assert.equal(nearby(p.x,p.z), 'tree')
  move(p, { forward: 1 }, 400)
  assert.ok(p.z < -16)
  assert.equal(nearby(p.x,p.z), null)
})
