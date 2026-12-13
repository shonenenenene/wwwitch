import assert from 'node:assert/strict'
import test from 'node:test'
import { nearby, neutral, spawn, step } from '../src/shaft/motion.ts'
import { fences, stations, supports } from '../src/shaft/route.ts'

const dt = 1 / 120

test('Идя или бегая прямо, можно прочитать все записи без прыжков', () => {
  for (const run of [false, true]) {
    const player = spawn()
    const keys = { ...neutral(), forward: 1, run }
    const seen = new Set()
    for (let frame = 0; frame < 120 * 20 && player.z > stations.at(-1).z; frame++) {
      step(player, keys, dt)
      assert.ok(player.grounded)
      if (nearby(player) >= 0) seen.add(nearby(player))
    }
    assert.deepEqual([...seen], [0, 1, 2])
    assert.equal(player.checkpoint, 3)
  }
})

test('Ограждение останавливает шаг в сторону, через него можно перепрыгнуть', () => {
  const player = { ...spawn(), z: fences[0].z }
  const keys = { ...neutral(), side: 1 }
  for (let i = 0; i < 120; i++) step(player, keys, dt)
  assert.ok(player.x > 1.7 && player.x < 2)
  keys.jump = true
  for (let i = 0; i < 90; i++) step(player, keys, dt)
  assert.ok(player.x > 3 && !player.grounded)
})

test('Прыжки по боковым опорам приводят на вторую площадку', () => {
  const player = { ...spawn(1), x: supports[0].x, z: -26 }
  const keys = { ...neutral(), forward: 1 }
  let landings = 0
  for (const edge of [-28, ...supports.map(s => s.z - s.d / 2)]) {
    for (let i = 0; i < 200 && player.z > edge + .35; i++) step(player, keys, dt)
    assert.ok(player.grounded)
    keys.jump = true
    step(player, keys, dt)
    assert.ok(player.y > 0)
    for (let i = 0; i < 100 && !player.grounded; i++) step(player, keys, dt)
    assert.ok(player.grounded && player.z < edge - 1.5)
    landings++
  }
  assert.equal(landings, 4)
  assert.ok(player.z <= -46 && player.z >= -54)
})

test('После падения игрок возвращается к последнему терминалу без инерции', () => {
  const player = spawn(2)
  const keys = { ...neutral(), side: 1, pitch: -.3 }
  let fell = false
  for (let i = 0; i < 360 && !fell; i++) fell = step(player, keys, dt)
  assert.ok(fell)
  assert.deepEqual(player, spawn(2))
  assert.equal(nearby(player), 1)
  assert.equal(keys.pitch, 0)
})

test('Повторное нажатие в воздухе не даёт двойного прыжка', () => {
  const player = spawn()
  const keys = { ...neutral(), jump: true }
  for (let i = 0; i < 36; i++) step(player, keys, dt)
  const before = player.vy
  keys.jump = true
  step(player, keys, dt)
  assert.ok(player.vy < before)
})
