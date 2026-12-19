import test from 'node:test'
import assert from 'node:assert/strict'
import { MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3 } from 'three'
import { garage } from './garage-fixture.mjs'
import { repairShedSite as shed, pivotPoint, shedFront } from '../src/shaft/repairYard.ts'
import { broomRacks, createBroom, useBroom } from '../src/shaft/yardSweeping.ts'
import { yardBroomRuntime } from '../src/shaft/layers/yardBroomRuntime.ts'

test('garage broom leans against the inside of the actual jamb, initially and after return', () => {
  const rig=yardBroomRuntime(new MeshBasicMaterial(),1), camera=new PerspectiveCamera()
  const b=createBroom(), [x,z]=broomRacks[1]
  function check(model) {
    model.updateMatrixWorld(true)
    const p=model.children[0].geometry.attributes.position
    // Find the parts of the fan, handle and leather loop closest to the jamb at each height.
    const nearest=new Map()
    for(let i=0;i<p.count;i++){
      const v=model.localToWorld(new Vector3().fromBufferAttribute(p,i))
      const [px,pz]=pivotPoint(shed,v.x,v.z,true), band=Math.floor(v.y/.065)
      if(!nearest.has(band)||pz<nearest.get(band).z)nearest.set(band,new Vector3(px,v.y,pz))
    }
    let topClearance=Infinity
    for(const v of nearest.values()){
      const hit=new Raycaster(new Vector3(v.x,v.y,shedFront+.51),new Vector3(0,0,-1),0,.8).intersectObject(garage)[0]
      assert.ok(hit,'resting broom must remain in front of the jamb')
      const clearance=v.z-hit.point.z
      assert.ok(clearance>=.008,'broom penetrates jamb at y='+v.y+'; clearance='+clearance)
      if(v.y>1.2)topClearance=Math.min(topClearance,clearance)
    }
    assert.ok(topClearance<.015,'handle should look supported, not floating')
  }
  check(rig.spare)
  assert.ok(useBroom(b,'takeBroom',x+.6,z+.6,0))
  assert.equal(b.rack,1)
  rig.frame(b,camera,0,true,false)
  assert.ok(useBroom(b,'returnBroom',x+.6,z+.6,0))
  rig.frame(b,camera,.1,true,false)
  rig.frame(b,camera,.5,true,false)
  check(rig.brush)
})
