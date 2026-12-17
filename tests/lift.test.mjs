import assert from 'node:assert/strict'
import test from 'node:test'
import { neutral, reset, spawn, step } from '../src/shaft/motion.ts'
import { layerAt, lift, liftPose, routeAt } from '../src/shaft/route.ts'
import { liftStart, tourView } from '../src/shaft/tour.ts'
import { weather } from '../src/shaft/journey.ts'

function move(p, input, seconds) {
  for (let i = 0; i < Math.round(120 * seconds); i++) {
    assert.equal(step(p, input, 1 / 120), false)
  }
}

test('Можно отступить с порога, а стоя в центре — доехать без ввода', () => {
  const p = { ...spawn(), x: 0, z: -lift.entry - .4 }
  const input = { ...neutral(), forward: -1 }
  move(p, input, .4)
  assert.ok(-p.z < lift.entry && p.liftProgress === 0)
  input.forward = 1
  move(p, input, 1.2)
  assert.ok(p.liftProgress > 0 && p.liftProgress < 1)
  const z = p.z
  input.forward = 0
  input.pitch = -.4
  input.yaw = .7
  input.jump = true
  move(p, input, lift.seconds)
  assert.equal(p.z, z)
  assert.equal(p.x, 0)
  assert.equal(p.y, lift.bottom)
  assert.equal(input.pitch, -.4)
  assert.equal(input.yaw, .7)
  assert.ok(p.grounded && p.checkpoint === 1 && !input.jump)
  input.yaw = 0
  input.forward = -1
  move(p, input, 2)
  assert.ok(-p.z > lift.entry && p.y === lift.bottom)
  reset(p, input)
  assert.deepEqual(p, spawn(1))
  input.forward = 1
  move(p, input, 2)
  assert.ok(-p.z > lift.exit && p.y === lift.bottom)
})

test('Прыжок с разбега не проскакивает лифт. Возврат во время спуска начинает путь в саду', () => {
  const p = { ...spawn(), x: 0, z: -lift.entry }
  const input = { ...neutral(), jump: true, run: true, forward: 1 }
  move(p, input, .55)
  assert.ok(-p.z >= lift.center && -p.z < lift.exit && !p.grounded && p.liftProgress === 0)
  move(p, input, 1.5)
  assert.ok(p.grounded && p.y < 0 && p.y > lift.bottom && -p.z < lift.exit)
  reset(p, input)
  assert.deepEqual(p, spawn())
})

test('Платформа, камера, освещение и ограждение синхронны при проходе и перемотке', () => {
  const p = { ...spawn(), x: 0, y: liftPose(0).y, z: -lift.center }
  const input = { ...neutral(), forward: 1, run: true }
  const frames = Math.round(lift.seconds * 120)
  let garden = 1
  for (let i = 0; i <= frames; i++) {
    const view = tourView(liftStart + i / 120)
    const car = liftPose(view.liftProgress)
    const w = weather(view.s, view.y, 0, false, 0, view.liftProgress)
    assert.ok(Math.abs(view.s - lift.center) < 1e-8 && -p.z === lift.center)
    assert.ok(Math.abs(view.y - p.y - 1.7) < 1e-8)
    assert.equal(car.y, routeAt(view.s, view.liftProgress).y)
    assert.ok(w.garden <= garden && (w.gate === 0 || car.y === lift.bottom))
    garden = w.garden
    if (i < frames) step(p, input, 1 / 120)
  }
  assert.equal(garden, 0)
  assert.equal(p.liftProgress, 1)
  assert.equal(p.checkpoint, 1)
  assert.equal(tourView(liftStart + lift.seconds + .1).liftProgress, 1)
  assert.equal(tourView(4).liftProgress, 0)
  assert.deepEqual(tourView(7, true), tourView(6))
})

test('Обе открытые площадки можно пересечь поперёк за пределами прежнего настила', () => {
  for (const [s, distance] of [[132, 14], [302, 18]]) {
    const { x, y } = routeAt(s)
    const p = { ...spawn(1), x, y, z: -s }
    const input = { ...neutral(), side: 1 }
    move(p, input, distance / 4.8)
    assert.ok(p.x - x > distance - .5 && p.grounded)
    input.side = -1
    move(p, input, 2 * distance / 4.8)
    assert.ok(x - p.x > distance - .5 && p.grounded)
  }
})


test('Deep ride lasts long enough to show the passing structural levels', () => {
  assert.ok(lift.seconds >= 8)
  assert.ok(lift.bottom <= -30)
  assert.ok(Math.abs(liftPose(0).y) < .001)
  assert.ok(liftPose(.5).y < -13 && liftPose(.5).gate === 0)
  assert.equal(liftPose(1).gate, 1)
})
test('Backing up across the lower lift keeps the shaft layer',()=>{
  const s=lift.entry+1.4
  assert.equal(layerAt(s,1.7),0)
  assert.equal(layerAt(s,lift.bottom+1.7),1)
})