import assert from 'node:assert/strict'
import test from 'node:test'
import { canyon, skyline } from '../src/shaft/layers/structures.ts'
import { end, routeAt } from '../src/shaft/route.ts'

test('На пути игрока и камеры нет сплошных стен, включая точки приземления и возврата', () => {
  const collisions = []
  const batch = {
    box(x, y, z, w, h, d) {
      for (let s = Math.max(0, -z - d / 2); s < Math.min(-z + d / 2, end); s += .25) {
        const floor = routeAt(s)
        if (Math.abs(floor.x - x) > w / 2 + floor.width / 2) continue
        if (floor.y + 1.8 < y - h / 2 || floor.y + .1 > y + h / 2) continue
        collisions.push({s, x, y, z, w, h, d})
        break
      }
    },
    quad() {}, beam() {}, planarTriangle() {}, patchPolygon() {},
  }
  for(const build of [canyon, skyline]) {
    build({ stone: batch, metal: batch, white: [], red: [], foliage: {quad(){},beam(){},box(){}} })
  }
  assert.deepEqual(collisions, [])
})
