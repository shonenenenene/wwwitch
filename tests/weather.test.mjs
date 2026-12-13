import assert from 'node:assert/strict'
import test from 'node:test'
import { weather, shadowPosition } from '../src/shaft/journey.ts'
import { end, routeAt } from '../src/shaft/route.ts'

test('Дождь гаснет при погружении, после всплытия день, на суше туман не скачет', () => {
  const view = s => weather(s, routeAt(s).y + 1.7, 9.2, false)
  assert.equal(view(0).garden, 1)
  assert.equal(view(100).rain, 0)
  assert.equal(view(440).rain, 1)
  assert.ok(view(514).spray > .7)
  assert.equal(view(590).water, 1)
  assert.equal(view(590).rain, 0)
  assert.equal(view(940).dawn, 1)
  assert.equal(weather(440, -15, 9.2, true).flash, 0)
  for (let s = 0; s <= end; s++) {
    const { garden, night, dawn, water } = view(s)
    assert.ok(Math.abs(garden + night + dawn + water - 1) < .001)
  }
})

test('Огромная тень пересекает путь у просвета и видна при разных скоростях', () => {
  for (const t of [0, 3.2, 87]) {
    assert.ok(shadowPosition(600, t) < -44)
    assert.ok(Math.abs(shadowPosition(647, t) - routeAt(647).x) < 7)
    assert.ok(shadowPosition(690, t) > 85)
  }
})
