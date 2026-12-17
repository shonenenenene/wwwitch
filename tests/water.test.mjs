import assert from 'node:assert/strict'
import test from 'node:test'
import { basinHeight, drain, drainCenter, end, layerAt, routeAt, waterLevel, waterfall, exit } from '../src/shaft/route.ts'
import { waterTransition, stepInWater, weather } from '../src/shaft/journey.ts'
import { neutral, spawn, step } from '../src/shaft/motion.ts'
import { duration, tourView } from '../src/shaft/tour.ts'
import { homeX } from '../src/shaft/starter.ts'

test('Поверхность углубляется к центру слива и совпадает с уровнем бассейна по краям', () => {
  assert.ok(basinHeight(0) < waterLevel - 7)
  assert.equal(basinHeight(25), waterLevel)
  for (let r = .1; r <= 25; r += .1) {
    const rise = basinHeight(r) - basinHeight(r - .1)
    assert.ok(rise >= 0 && rise < .25)
  }
  for (const x of [0, 3, 10, 25]) {
    const w = weather(drainCenter, basinHeight(x), 2, false, x)
    assert.ok(Math.abs(w.water - .5) < .001)
    assert.equal(w.depth, 0)
  }
})

test('Оба режима проходят слив, срез трубы и водопад и переключают главу у лестницы', () => {
  const follow = (s) => {
    const p = routeAt(s)
    return { s, x: p.x, y: p.y + 1.7 }
  }
  for (const [view, limit, increment] of [[follow, end, .3], [tourView, duration, 1/30]]) {
    let last
    const hits = []
    for (let n = 0; n < limit; n += increment) {
      const {x, y, s} = view(n)
      const now = weather(s, y, n, false, x)
      const event = waterTransition(last, now)
      if (event && event !== 'cut') hits.push(event)
      assert.equal(layerAt(s,y,x) === 2, s>=waterfall.lip ? s<exit : now.depth>0)
      last = now
    }
    assert.deepEqual(hits, ['enter', 'leave', 'enter', 'leave'])
  }
})

test('Перемотка, старт и выход в меню не вызывают всплеск', () => {
  const air = weather(0, 1.7, 0, false)
  const bottom = weather(600, -68, 0, false)
  assert.equal(waterTransition(undefined, bottom), 'cut')
  assert.equal(waterTransition(air, bottom), 'cut')
  assert.equal(waterTransition(bottom, air), 'cut')
  const below = weather(883, waterLevel - .3, 0, false)
  const above = weather(885, waterLevel + .3, 0, false)
  assert.equal(waterTransition(below, above), 'leave')
  assert.equal(waterTransition(below, above, true), 'cut')
  assert.equal(waterTransition(above, below, true), 'cut')
})

test('Плеск от шагов слышен в воде и на залитом настиле, сухая дорожка и дно исключены', () => {
  assert.ok(!stepInWater(homeX, 0, -3))
  assert.ok(!stepInWater(homeX+3.2, 0, -5.8))
  assert.ok(!stepInWater(3.2, 0, 4))
  assert.ok(stepInWater(0, -17, -drain + 3))
  assert.ok(!stepInWater(6.32, -17, -460))
  assert.ok(!stepInWater(0, -70, -550))
  assert.ok(stepInWater(0, -39.1, -886))
  assert.ok(!stepInWater(0, -35, -912))
})

test('Бывший фонтан не перекрывает настил и не вызывает плеск', () => {
  const p = { ...spawn(), x: homeX+3.94, z: -6.45 }
  const keys = { ...neutral(), forward: 1 }
  for (let i=0; i<100; i++) {
    step(p,keys,1/120)
    assert.equal(stepInWater(p.x,p.y,p.z),false)
  }
  assert.ok(p.z < -10)
})
