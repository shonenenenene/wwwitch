import test from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { CabinMesh } from '../src/shaft/cabin/model.ts'
import { shell } from '../src/shaft/cabin/shell.ts'
import { kitchen } from '../src/shaft/cabin/kitchen.ts'
import { quarters } from '../src/shaft/cabin/quarters.ts'
import { cabin, furniture, porch } from '../src/shaft/home.ts'
import { Batch } from '../src/shaft/batch.ts'

test('Из двора через открытый проём видна кухня, а вдоль вагончика свободен проход', () => {
  const cabinMesh = new CabinMesh()
  shell(cabinMesh)
  quarters(cabinMesh,new Batch())
  kitchen(cabinMesh)
  const geometry = cabinMesh.geometry()
  const mesh = new Mesh(geometry,new MeshBasicMaterial({side:DoubleSide}))
  const cast = (origin, direction) => new Raycaster(new Vector3(...origin), new Vector3(...direction))
    .intersectObject(mesh)[0].point
  try {
    assert.ok(geometry.attributes.position.array.every(Number.isFinite))
    assert.ok(geometry.attributes.uv.array.every(v => v >= 0 && v <= 1))
    for (const x of [-cabin.door/2, 0, cabin.door/2]) {
      const first = cast([x,.72,porch.end-.5],[0,0,1])
      assert.ok(Math.abs(first.z - furniture.kitchen[1]) < .5)
      const exit = new Raycaster(new Vector3(x,1.7,0), new Vector3(0,0,-1),0,-porch.end-.1)
      assert.equal(exit.intersectObject(mesh).length,0)
    }
    for (const sign of [-1,1]) {
      const end = cast([0,1.65,0],[sign,0,0])
      assert.ok(Math.abs(end.x) > cabin.half-.25)
    }
  } finally {
    geometry.dispose()
    mesh.material.dispose()
  }
})
