import test from 'node:test'
import assert from 'node:assert/strict'
import { starterFloor, spineZ } from '../src/shaft/starter.ts'
import { islandServiceyard, serviceBays } from '../src/shaft/layers/islandServiceyard.ts'

test('the service spine repeats a drain-and-conduit bay outside the walking centerline', () => {
  assert.deepEqual(serviceBays.map(b => b.x), [-12, -6, 6, 12, 18])
  for (const {x,z} of serviceBays) {
    assert.ok(starterFloor(x,z))
    assert.ok(z > spineZ + 2 && z < spineZ + 3)
  }
  const boxes = [], beams = []
  const metal = { box: (...p) => boxes.push(p), beam: (...p) => beams.push(p) }
  islandServiceyard({ metal })
  for (const {x,z} of serviceBays) {
    assert.equal(boxes.filter(p => p[0] === x && p[2] === z && p[1] > 0 && p[3] > .7).length, 2)
  }
  assert.ok(beams.some(([a,b]) => a[1] < 0 && b[1] < 0))
  assert.ok(boxes.every(([x,y,z]) => y <= .05 || z > spineZ + 2 || x > 40), 'nothing tall in the lift route')
})
