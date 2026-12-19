import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3 } from 'three'
import { garage } from './garage-fixture.mjs'
import { repairShedSite as shed, pivotPoint, shedFront } from '../src/shaft/repairYard.ts'
import { broomRacks, createBroom, useBroom } from '../src/shaft/yardSweeping.ts'
import { yardBroomRuntime } from '../src/shaft/layers/yardBroomRuntime.ts'

test('garage blower leans nozzle up on the actual jamb, initially and after return', () => {
  const rig=yardBroomRuntime(new MeshBasicMaterial(),1), camera=new PerspectiveCamera()
  const b=createBroom(), [x,z]=broomRacks[1]
  function check(model) {
    model.updateMatrixWorld(true)
    assert.equal(model.name,'GarageElectricBlower')
    const bounds=new Box3().setFromObject(model,true)
    assert.ok(bounds.min.y>=0&&bounds.min.y<.006,'rear battery must rest on deck')
    const p=model.children[0].geometry.attributes.position
    assert.ok(bounds.max.y>.80,'nozzle must be vertical rather than lying on the floor')
    let jambSamples=0,upperGap=Infinity;const closest=new Map()
    for(let i=0;i<p.count;i+=3){
      const v=model.localToWorld(new Vector3().fromBufferAttribute(p,i))
      const [px,pz]=pivotPoint(shed,v.x,v.z,true)
      const region=Math.floor(px/.07)+','+Math.floor(v.y/.045)
      const prev=closest.get(region);if(!prev||pz<prev[2])closest.set(region,[px,v.y,pz])
    }
    for(const [px,height,pz] of closest.values()){
      const wall=new Raycaster(new Vector3(px,height,shedFront+.51),new Vector3(0,0,-1),0,.8).intersectObject(garage)[0]
      if(wall){const gap=pz-wall.point.z;assert.ok(gap>=.006,'housing must not pierce jamb');jambSamples++;if(height>.72)upperGap=Math.min(upperGap,gap)}
    }
    assert.ok(upperGap<.022,'tube tip is supported by the real jamb')
    {
    }
    assert.ok(jambSamples>20)
  }
  check(rig.spare)
  assert.ok(useBroom(b,'takeBroom',x+.6,z+.6,0))
  assert.equal(b.rack,1)
  rig.frame(b,camera,0,true,false)
  assert.ok(useBroom(b,'returnBroom',x+.6,z+.6,0))
  rig.frame(b,camera,.1,true,false)
  rig.frame(b,camera,.5,true,false)
  check(rig.spare)
})
