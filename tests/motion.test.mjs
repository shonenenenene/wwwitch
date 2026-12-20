import assert from 'node:assert/strict'
import test from 'node:test'
import { neutral, spawn, step } from '../src/shaft/motion.ts'
import { yardProps } from '../src/shaft/repairYard.ts'

function move(p, keys, n) {
  for (let i = 0; i < n; i++) if (step(p, keys, 1 / 120)) return true
  return false
}

test('Перила останавливают шаг в сторону, через них можно перепрыгнуть', () => {
  const p = { ...spawn(1), z: -78 }
  const keys = { ...neutral(), side: 1 }
  move(p, keys, 120)
  assert.ok(p.x > 3 && p.x < 3.5)
  keys.jump = true
  move(p, keys, 90)
  assert.ok(p.x > 4 && !p.grounded)
})

test('Упав с площадки, игрок возвращается без инерции и смотрит вдоль маршрута', () => {
  const p = spawn(2)
  const keys = { ...neutral(), side: 1, pitch: -.3 }
  assert.ok(move(p, keys, 480))
  assert.deepEqual(p, spawn(1))
  assert.equal(keys.pitch, 0)
})

test('Повторное нажатие в воздухе не даёт двойного прыжка', () => {
  const p = spawn(), keys = { ...neutral(), jump: true }
  move(p, keys, 36)
  const before = p.vy
  keys.jump = true
  move(p, keys, 1)
  assert.ok(p.vy < before)
})

test('Идя назад после погружения, нельзя попасть в водосброс снизу', () => {
  const p = spawn(8)
  const keys = { ...neutral(), forward: -1 }
  assert.ok(!move(p, keys, 600))
  assert.ok(-p.z >= 535 && !p.grounded && !p.falling)
})

test('У стены объявлений можно подойти вплотную к стенду', () => {
  const p = { ...spawn(), z: -4 }
  move(p, { ...neutral(), side: -1 }, 320)
  const wallEdge = yardProps.board[0] + yardProps.board[2] / 2
  assert.ok(p.x > wallEdge + .21 && p.x < wallEdge + .35)
})

test('Упираясь в стену или перила, игрок перестаёт шагать', () => {
  for (const p of [{...spawn(), z: -4}, {...spawn(1), z: -78}]) {
    const keys = { ...neutral(), side: -1, run: true }
    move(p, keys, 150)
    const distance = p.travel
    move(p, keys, 120)
    assert.equal(p.travel, distance)
  }
})
