import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn, neutral, step } from '../src/shaft/motion.ts'
import { routeAt, lift, drain, waterLevel, exit, end } from '../src/shaft/route.ts'
import { starterPath } from '../src/shaft/starter.ts'

function walk(run, dt = 1 / 120) {
  const p = spawn()
  const keys = { ...neutral(), forward: 1, run }
  const crossings = new Map()
  let land = false, submerged = false, time = 0, turn = 1
  const frame=()=>{
    const s=-p.z
    assert.equal(step(p, keys, dt), false, 'Unexpected reset at ' + s)
    if (p.grounded && p.y < -8 && s < 80) land = true
    if (!p.grounded && s > 550 && p.y < waterLevel - 8) submerged = true
    time += dt
    for (const mark of [lift.center, drain, exit, end]) {
      if (s < mark && -p.z >= mark) {
        assert.ok(!crossings.has(mark))
        crossings.set(mark, time)
      }
    }
  }
  while (-p.z < end && time < 450) {
    const s = -p.z
    const mark = starterPath[turn]
    if (turn < 3 && Math.hypot(p.x-mark[0],p.z-mark[1]) < .24) turn++
    const next = starterPath[turn]
    keys.forward=1
    keys.yaw = turn < 3 ? Math.atan2(p.x-next[0],p.z-next[1]) : Math.atan2(p.x - routeAt(s + 2).x, 2)
    keys.vertical=s>574 && s<812 ? Math.max(-1,Math.min(1,(routeAt(s+2).y-p.y)*.45)) : 0
    frame()
  }
  assert.ok(land && submerged)
  assert.ok(p.y > waterLevel && p.grounded)
  assert.equal(crossings.size, 4)
  return [...crossings.values()]
}

test('Walking and running reach the terrace via the lift and drain without a jump', () => {
  const run = walk(true), walkTimes = walk(false)
  const slowFrames = walk(true, 1 / 60)
  assert.ok(walkTimes[3] > run[3])
  assert.ok(walkTimes[2]-walkTimes[1]>21 && walkTimes[2]-walkTimes[1]<29)
  assert.ok(walkTimes[3]-walkTimes[2]>15 && walkTimes[3]-walkTimes[2]<25)
  assert.ok(Math.abs(run[3] - slowFrames[3]) < .5)
  console.log('Sprint / walk, cumulative seconds', run.map(Math.round), walkTimes.map(Math.round))
})

test('The slope carries the player into a tightening spiral while the view remains free', () => {
  const p = spawnAt(456), other = spawnAt(456)
  const keys = { ...neutral(), pitch: -.36, yaw: .44, forward:-1, side:1, jump:true }
  let right=0,left=0
  for(let i=0;i<1200;i++){
    step(p,keys,1/120)
    step(other,neutral(),1/120)
    right=Math.max(right,p.x)
    left=Math.min(left,p.x)
    assert.deepEqual([p.x,p.y,p.z],[other.x,other.y,other.z])
  }
  assert.ok(right>3 && left<-.2)
  assert.ok(-p.z>535 && !p.grounded && p.y<waterLevel-10)
  assert.deepEqual([keys.yaw,keys.pitch],[.44,-.36])
})

export function spawnAt(s) {
  const { x, y } = routeAt(s)
  return { ...spawn(s < lift.center ? 0 : 1), x, y, z: -s }
}

function advance(p, keys, seconds) {
  for (let i = 0; i < 120 * seconds; i++) step(p, keys, 1 / 120)
}
