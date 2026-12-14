import test from 'node:test'
import assert from 'node:assert/strict'
import { droneView, landingDuration } from '../src/intro/flight.ts'

test('Дрон три секунды летит строго вниз объективом на одной высоте и ждёт выбора', () => {
  for (const mobile of [false, true]) {
    const start = droneView(0, mobile)
    assert.ok(start.y > 60 && !start.found)
    let last = start
    for (let frame=1; frame<=180; frame++) {
      const current = droneView(frame/60, mobile)
      assert.equal(current.y, start.y)
      assert.equal(current.fov, start.fov)
      assert.equal(current.pitch, -Math.PI / 2)
      assert.ok(current.z < last.z)
      assert.equal(current.found, frame === 180)
      last = current
    }
    assert.equal(last.x, 0)
    assert.equal(last.z, 0)
    assert.deepEqual(droneView(45, mobile), last)
    assert.deepEqual(droneView(0, mobile, true), last)
  }
})

test('Высадка начинается с точки обнаружения и проходит над теплицей', () => {
  const hover = droneView(3, false)
  const descent = droneView(3, false, false, landingDuration/2)
  const landed = droneView(3, false, false, landingDuration)
  assert.ok(hover.y > descent.y && descent.y > landed.y && landed.y > 2.85 && landed.y < 6)
  assert.equal(landed.offsetX, 0)
  assert.equal(landed.offsetY, 0)
  assert.deepEqual(droneView(3, false, false, landingDuration + 1), landed)
})
