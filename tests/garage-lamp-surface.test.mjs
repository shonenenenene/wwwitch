import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { addRecordDeskLamp, recordDeskSource, recordDeskAim } from '../src/shaft/layers/recordDeskLamp.ts'
import { addRecordFloorLamp, recordCorner as lamp } from '../src/shaft/layers/recordFloorLamp.ts'

test('the floor shade has solid front-facing exterior and lining around its full circumference', t => {
  const hardware = new Batch(), diffuser = new Batch(), group = new Group()
  const material = new MeshBasicMaterial() // default FrontSide: do not mask missing rear faces.
  addRecordFloorLamp(hardware, diffuser)
  hardware.attach(group, material)
  diffuser.attach(group, material)
  group.updateMatrixWorld(true)
  t.after(() => {
    group.traverse(object => object.geometry?.dispose())
    material.dispose()
  })

  for (const y of [1.071, 1.15, 1.225]) for (let i=0; i<12; ++i) {
    const angle = Math.PI*2*i/12
    const direction = new Vector3(Math.cos(angle), 0, Math.sin(angle))
    const center = new Vector3(lamp.x, y, lamp.z)
    const liningRay = new Raycaster(center.clone().addScaledVector(direction, .092), direction, 0, .135)
    const outerRay = new Raycaster(center.clone().addScaledVector(direction, .225), direction.clone().negate(), 0, .13)
    const outer = outerRay.intersectObject(group, true)[0]
    const lining = liningRay.intersectObject(group, true)[0]
    assert.ok(outer, 'missing exterior at height '+y+', direction '+i)
    assert.ok(lining, 'missing lining at height '+y+', direction '+i)
    const wall = outer.point.distanceTo(lining.point)
    assert.ok(wall > .001 && wall < .02, 'shade needs a thin real rim and liner, got '+wall)
  }
})

test('the clamp lamp housing closes around the back of the socket instead of exposing the reflector', t => {
  const hardware = new Batch(), diffuser = new Batch(), group = new Group()
  const material = new MeshBasicMaterial()
  addRecordDeskLamp(hardware, diffuser)
  hardware.attach(group, material)
  diffuser.attach(group, material)
  group.updateMatrixWorld(true)
  t.after(() => {
    group.traverse(object => object.geometry?.dispose())
    material.dispose()
  })

  const mouth = new Vector3(...recordDeskSource)
  const axis = new Vector3(...recordDeskAim).sub(mouth).normalize()
  const right = new Vector3(0,1,0).cross(axis).normalize()
  const up = axis.clone().cross(right)
  for (const [u,v] of [[-.024,0],[.024,0],[0,-.024],[0,.024]]) {
    const rear = mouth.clone().addScaledVector(axis,-.35).addScaledVector(right,u).addScaledVector(up,v)
    const cap = new Raycaster(rear,axis,0,.255).intersectObject(group,true)[0]
    assert.ok(cap, 'open socket shell from the rear at offset '+u+','+v)
    assert.ok(cap.point.clone().sub(mouth).dot(axis)<-.09, 'the rear view should hit the housing, not the reflector')
  }
})
