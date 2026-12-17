import { homeZ } from '../src/shaft/starter.ts'
import assert from 'node:assert/strict'
import { starterFloor } from '../src/shaft/starter.ts'
import test from 'node:test'
import { advanceTour, tourView, duration, usesTourCamera } from '../src/shaft/tour.ts'
import { end, lift, waterLevel, routeAt } from '../src/shaft/route.ts'

test('Pause, sheet, hidden tab, end and restart', () => {
  for (const mode of ['title','pause','play','finish']) assert.equal(advanceTour(21, .5, mode, false), 21)
  assert.equal(advanceTour(21, .5, 'tour', true), 21)
  assert.equal(advanceTour(21, .5, 'tour', false), 21.5)
  assert.equal(advanceTour(duration, .5, 'tour', false), duration)
  assert.equal(tourView(0).s, -homeZ)
  assert.equal(tourView(duration).s, end)
})

test('Финал сохраняет источник камеры', () => {
  assert.equal(usesTourCamera('finish', 'play'), false)
  assert.equal(usesTourCamera('finish', 'tour'), true)
  assert.equal(usesTourCamera('title', 'tour'), false)
})

test('The camera crosses the water twice and stays inside the walkable corridor', () => {
  let prev = tourView(0), passes = 0
  for (let i = 1; i <= duration * 60; ++i) {
    const view = tourView(i / 60)
    if ((view.y < waterLevel) !== (prev.y < waterLevel)) passes++
    assert.ok(view.s >= prev.s && view.s - prev.s < 1)
    assert.ok(Math.abs(view.y - prev.y) < .9)
    const floor = routeAt(view.s)
    assert.ok(view.s < lift.entry ? starterFloor(view.x,-view.s) : Math.abs(view.x - floor.x) < floor.width / 2)
    prev = view
  }
  assert.equal(passes, 2)
})
