import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial } from 'three'
import { Batch } from '../src/shaft/batch.ts'

test('adjacent deck triangles use one continuous scale for concrete grain and joints', () => {
  const mesh = new Batch()
  mesh.planarTriangle([25,0,0],[36,0,2],[36,0,0],0x949e95,4)
  mesh.planarTriangle([25,0,0],[35,0,4],[36,0,2],0x949e95,4)
  const group = new Group()
  const material = new MeshBasicMaterial()
  mesh.attach(group,material)
  const {geometry} = group.children[0]
  assert.deepEqual(Array.from(geometry.index.array),[0,1,2,3,4,5])
  const xy = geometry.getAttribute('uv')
  assert.equal(xy.getX(1),xy.getX(5))
  assert.equal(xy.getY(1),xy.getY(5))
  assert.equal(xy.getY(1)-xy.getY(2),.5)
  geometry.dispose()
  material.dispose()
})
