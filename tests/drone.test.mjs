import test from 'node:test'
import assert from 'node:assert/strict'
import { droneView, flightDuration, landingDuration } from '../src/intro/flight.ts'
import { cabin, porch } from '../src/shaft/home.ts'
import { homeX, homeZ, starterFloor, deckHeight } from '../src/shaft/starter.ts'
import { spawn } from '../src/shaft/motion.ts'

test('the opening observes the real courtyard and settles without a camera cut', () => {
  for (const portrait of [false, true]) {
    const start = droneView(0, portrait)
    const hold = droneView(flightDuration, portrait)
    assert.ok(start.y > hold.y + 7 && !start.found)
    assert.ok(hold.found && starterFloor(hold.x, hold.z))
    assert.ok(Math.abs(hold.x - homeX) < .001)
    assert.ok(hold.z < homeZ+porch.end && hold.pitch > -.8 && hold.pitch < 0)
    assert.deepEqual(droneView(60, portrait), hold)
    assert.deepEqual(droneView(0, portrait, true), hold)
    const eps = .00001
    const a=droneView(flightDuration-eps,portrait), b=droneView(flightDuration,portrait,false,eps)
    for (const key of ['x','y','z','yaw','pitch','fov']) assert.ok(Math.abs(a[key]-b[key])<.001)
  }
})

test('the landing stays in the door opening and hands the exact frame to the player', () => {
  const avatar = spawn()
  for (const portrait of [false, true]) {
    for(let i=0;i<240;i++){
      const frame=droneView(flightDuration,portrait,false,landingDuration*i/240)
      if (frame.z > homeZ+porch.end -.12) {
        assert.ok(Math.abs(frame.x-homeX)<cabin.door-.1)
        assert.ok(frame.y-deckHeight<2.1)
      }
    }
    const landed = droneView(flightDuration,portrait,false,landingDuration)
    assert.deepEqual([landed.x,landed.y,landed.z,landed.fov],[avatar.x,avatar.y+1.7,avatar.z+0,74])
    assert.ok(Math.abs(Math.sin(landed.yaw))<1e-10 && Math.cos(landed.yaw)>.99)
    assert.equal(landed.pitch,0)
    assert.deepEqual(droneView(flightDuration,portrait,false,landingDuration+1),landed)
  }
})
