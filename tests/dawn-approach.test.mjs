import assert from 'node:assert/strict'
import test from 'node:test'
import { DoubleSide, Group, Raycaster, MeshBasicMaterial, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { disposalWater } from '../src/shaft/layers/disposalWater.ts'
import { skyline } from '../src/shaft/layers/structures.ts'
import { exit, stairTop, routeAt } from '../src/shaft/route.ts'

test('the open start of the final stair has no concrete towers blocking the side views', () => {
  const stone = new Batch(), group = new Group()
  const kit = {stone,metal:new Batch(),white:[]}
  skyline(kit,new Batch())
  stone.attach(group,new MeshBasicMaterial({side:DoubleSide}))
  group.updateMatrixWorld(true)
  for(const side of [-1,1]){
    for(const s of [exit-4, exit, exit+4]){
      const ray = new Raycaster(new Vector3(side*4.8,routeAt(s).y+1.6,-s),new Vector3(side,0,0),0,13.2)
      assert.equal(ray.intersectObject(group).length,0,'side sightline at '+s)
    }
  }
  const floor = new Raycaster(new Vector3(0,routeAt(exit+7).y+2,-exit-7),new Vector3(0,-1,0),0,3)
  assert.ok(floor.intersectObject(group).length,'keep the stairs under the player')
  assert.ok(routeAt(stairTop).y>routeAt(exit).y)
})

test('the final pipe stays neutral with no cyan markers when seen from outside', () => {
  const {tube,pane} = disposalWater()
  for (const material of [tube,pane]) {
    const source=material.fragmentShader
    assert.match(source,/terminalDaylight\(float station\)/)
    assert.match(source,/smoothstep\(795\.,814\.,station\)/)
    assert.match(source,/-cameraPosition\.z/)
    material.dispose()
  }
  assert.match(tube.fragmentShader,/float submergedTint\s*=\s*1\.-terminalDaylight/)
  assert.match(tube.fragmentShader,/marker\*submergedTint/)
  assert.match(pane.fragmentShader,/alpha\*\(1\.-terminalDaylight/)
})
