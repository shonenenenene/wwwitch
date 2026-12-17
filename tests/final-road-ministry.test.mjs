import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, DoubleSide, Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { finalRoadMinistry } from '../src/shaft/layers/finalRoadMinistry.ts'

const scene = new Group()
const stone = new Batch(), metal = new Batch()
finalRoadMinistry({ stone, metal })
const material = new MeshBasicMaterial({ side: DoubleSide })
stone.attach(scene, material)
metal.attach(scene, material)
scene.updateMatrixWorld(true)
const hits = (origin, dir, far) => new Raycaster(new Vector3(...origin), new Vector3(...dir), 0, far)
  .intersectObjects(scene.children, false)

test('the ministry fits the far-left bank and uses only the existing concrete draw batch', () => {
  const box = new Box3().setFromObject(scene)
  assert.equal(scene.children.length, 1)
  assert.ok(box.min.x >= -116 && box.max.x <= -21 && box.max.x - box.min.x > 75)
  assert.ok(-box.max.z >= 990 && -box.min.z <= 1047.1 && box.max.y > 18)
  const tris = scene.children.reduce((n, mesh) => n + mesh.geometry.index.count / 3, 0)
  assert.ok(tris < 5200, String(tris))
})

test('space-city has three structural trunks, daylight underneath and through the storey gaps', () => {
  for (const [x,s] of [[-50,1006],[-86,1006],[-86,1033]]) {
    assert.ok(hits([x+8,-21,-s],[-1,0,0],16).length, 'solid core at '+[x,s])
  }
  assert.equal(hits([-33,-23,-995],[0,0,-1],40).length, 0, 'air under projecting east end')
  assert.equal(hits([-70,-6,-990],[0,0,-1],57).length, 0, 'sky between levels')
  assert.ok(hits([-70,-14,-990],[0,0,-1],27).length, 'long transverse lower office')
  assert.ok(hits([-70,17,-990],[0,0,-1],27).length, 'long transverse upper office')
  assert.ok(hits([-27,1,-1019],[-1,0,0],31).length, 'middle wing runs north-south across the others')
})

test('the towers and terraces do not expose overlapping faces', () => {
  // At the rim of each tower, the top surfaces of its footing and stem used
  // to share the same plane. Test outside the narrower vertical trunk.
  for (const [x,s] of [[-50,1006],[-86,1006],[-86,1033]]) {
    const surfaces = hits([x+5.68,-29,-s+.23],[0,-1,0],14)
    assert.ok(surfaces.length >= 1)
    assert.ok(surfaces[1] == null || surfaces[1].distance-surfaces[0].distance > .01, 'same-depth footing at '+[x,s])
  }
  // Approach-side faces of adjoining foundation terraces formerly both
  // ended at s=998 through the overlapping corner.
  const surfaces = hits([-73.3,-50,-988],[0,0,-1],16)
  assert.ok(surfaces.length >= 1)
  assert.ok(surfaces[1] == null || surfaces[1].distance-surfaces[0].distance > .01, 'same-depth terrace faces')
})
test('both storeys have true shallow pockets recessed behind the stone piers', () => {
  for (const y of [-14.9,-11.6]) {
    const [pier]=hits([-68.47,y,-994],[0,0,-1],16)
    const [pocket]=hits([-64.96,y,-994],[0,0,-1],16)
    assert.ok(pier && pocket)
    assert.ok(Math.abs((pocket.distance-pier.distance)-.83)<.001, 'pocket has actual depth')
  }
})
