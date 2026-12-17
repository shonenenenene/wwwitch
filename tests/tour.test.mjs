import { homeZ } from '../src/shaft/starter.ts'
import assert from 'node:assert/strict'
import { starterFloor } from '../src/shaft/starter.ts'
import test from 'node:test'
import { advanceTour, tourPressTime, tourView, duration, usesTourCamera } from '../src/shaft/tour.ts'
import { presses, pressMotion } from '../src/shaft/presses.ts'
import { end, lift, depthAt, routeAt } from '../src/shaft/route.ts'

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

test('The camera crosses the intake, outlet, plunge and stair pool and stays inside the walkable corridor', () => {
  let prev = tourView(0), passes = 0
  for (let i = 1; i <= duration * 60; ++i) {
    const view = tourView(i / 60)
    if ((depthAt(view.s,view.y,view.x)>0) !== (depthAt(prev.s,prev.y,prev.x)>0)) passes++
    assert.ok(view.s >= prev.s && view.s - prev.s < 1)
    assert.ok(Math.abs(view.y - prev.y) < .9)
    const floor = routeAt(view.s)
    assert.ok(view.s < lift.entry ? starterFloor(view.x,-view.s) : Math.abs(view.x - floor.x) < floor.width / 2)
    prev = view
  }
  assert.equal(passes, 4)
})

test('Автотур без остановок следует через трубу и поворачивается к прессам',()=>{
  const offset=duration-60
  for(let t=27;t<48;t+=.1)assert.ok(tourView(offset+t+.1).s>tourView(offset+t).s)
  const left=tourView(offset+36.35)
  assert.ok(left.yaw>1 && left.pitch<-.4)
  for(const [i,t] of [33,39.8].entries()){
    const {s,x}=presses[i],side=-Math.sign(x)
    const view=tourView(offset+t)
    assert.ok(Math.abs(view.s-s)<6 && view.yaw*side>.75)
    const impact=tourPressTime(offset+t)
    assert.ok(pressMotion(impact-1.99,presses[i]).lift>.94)
    assert.ok(pressMotion(impact+.04,presses[i]).lift<.001)
  }
})
