import test from 'node:test'
import assert from 'node:assert/strict'
import { islandBackdrop } from '../src/shaft/layers/islandBackdrop.ts'
import { approach, homeX, islandRadius, spineZ } from '../src/shaft/starter.ts'

const boxes = []
const batch = {
  box(x, y, z, w, h, d) { boxes.push({x, z, w, d, top:y+h/2, bottom:y-h/2}) },
  quad() {}, beam() {},
}
islandBackdrop({stone:batch, metal:batch})

test('У каждого пролёта над двором и канаткой оба конца стыкуются с галереями без перепада', () => {
  const decks = boxes.filter(b => b.w >= 2 && b.d >= 2 && b.top-b.bottom < 1.5)
  for (const [x,z,axis,size] of [[homeX,-35,'x','w'], [30,23,'x','w'], [-32,spineZ,'z','d']]) {
    const spans = decks.filter(b => Math.abs(b.x-x) < b.w/2 && Math.abs(b.z-z) < b.d/2)
    assert.ok(spans.length > 0, 'Нет пролёта у ' + [x,z])
    for (const bridge of spans) {
      for (const sign of [-1,1]) {
        const joint = bridge[axis] + sign*bridge[size]/2
        const adjacent = decks.some(b => Math.abs(b.top-bridge.top) < .001 &&
          Math.abs(b[axis]-sign*b[size]/2-joint) < .001 &&
          (axis==='x' ? Math.abs(z-b.z)<b.d/2 : Math.abs(x-b.x)<b.w/2))
        assert.ok(adjacent, 'Обрыв моста на отметке ' + [axis,joint,bridge.top])
      }
    }
  }
})

test('Застройка не занимает островок, переходы и просвет канатной дороги', () => {
  const routes = [...approach, { x0:-100, x1:-21, z0:spineZ-2, z1:spineZ+2 }]
  for (const b of boxes) {
    if (b.top < 0 || b.bottom > 5) continue
    const dx = Math.max(0, Math.abs(b.x-homeX)-b.w/2)
    const dz = Math.max(0, Math.abs(b.z)-b.d/2)
    assert.ok(Math.hypot(dx,dz) > islandRadius)
    assert.ok(routes.every(r => b.x+b.w/2 < r.x0 || b.x-b.w/2 > r.x1 ||
      b.z+b.d/2 < r.z0 || b.z-b.d/2 > r.z1))
  }
})
