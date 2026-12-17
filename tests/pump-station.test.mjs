import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { createPumpStation } from '../src/shaft/layers/pumpStation.ts'

const ray=(root,x,y,s,dir,max)=>{
  root.updateMatrixWorld(true)
  return new Raycaster(new Vector3(x,y,-s),new Vector3(...dir),0,max)
    .intersectObjects(root.children,true)
    .filter(hit=>{for(let node=hit.object;node;node=node.parent) if(!node.visible)return false; return true})
}

test('Pump station: both real pressure doors line up with the corridor; draining reveals a walkable dry cabin',()=>{
  const rig=createPumpStation(), chamber=rig.root.getObjectByName('Lock waterline')
  assert.ok(chamber)
  rig.update(0,{outer:1,inner:0,flood:1},761,false)
  assert.equal(ray(rig.root,28,-71.5,761,[1,0,0],4).length,0,'outer door has made room for the swimmer')
  assert.ok(ray(rig.root,32,-71.5,761,[1,0,0],5).some(h=>h.object.name.includes('Inner leaf')))
  rig.update(1,{outer:0,inner:0,flood:.5},761,false)
  assert.ok(ray(rig.root,28,-71.5,761,[1,0,0],2).some(h=>h.object.name.includes('Outer leaf')))
  rig.root.updateMatrixWorld(true)
  const half=chamber.getWorldPosition(new Vector3()).y
  assert.ok(half> -71 && half< -69,'the descending water surface is in the chamber')
  rig.update(2,{outer:0,inner:1,flood:0},761,false)
  assert.equal(chamber.visible,false)
  assert.equal(ray(rig.root,33,-71.5,761,[1,0,0],6).length,0,'dry cabin is actually accessible')
  const floor=ray(rig.root,38,-70,761,[0,-1,0],5)[0]
  assert.ok(Math.abs(floor.point.y+73.3)<.03)
  const chairs=rig.root.getObjectByName('Open drive train')
  assert.ok(chairs,'exposed mechanism belongs to the interior')
  rig.dispose()
})

test('Pump bypass gauge, actuator and status lamp follow the real outlet pose, including preview/reset',()=>{
  const rig=createPumpStation()
  const panel=rig.root.getObjectByName('Outlet bypass control')
  const actuator=rig.root.getObjectByName('Bypass manual actuator')
  const needle=rig.root.getObjectByName('Floodgate position needle')
  const lamp=rig.root.getObjectByName('Outlet open lamp')
  assert.ok(panel && actuator && needle && lamp)
  rig.root.updateMatrixWorld(true)
  const p=panel.getWorldPosition(new Vector3())
  assert.ok(Math.abs(p.x-38)<.1 && Math.abs(p.z+753.4)<.15)
  rig.update(0,{outer:0,inner:1,flood:0},761,false)
  const a=actuator.rotation.z, n=needle.rotation.z
  assert.equal(lamp.visible,false)
  rig.update(1,{outer:0,inner:1,flood:0,outlet:.36},761,true)
  const b=actuator.rotation.z, m=needle.rotation.z
  assert.notEqual(a,b); assert.notEqual(n,m)
  assert.equal(lamp.visible,false)
  rig.update(2,{outer:0,inner:1,flood:0,outlet:1},761,false)
  assert.notEqual(actuator.rotation.z,b); assert.notEqual(needle.rotation.z,m)
  assert.equal(lamp.visible,true)
  rig.update(3,{outer:1,inner:0,flood:1,outlet:0},761,true)
  assert.equal(actuator.rotation.z,a); assert.equal(needle.rotation.z,n)
  assert.equal(lamp.visible,false)
  rig.dispose()
})

test('Station has real wall anchors, return pipes and a low trunk meeting the hall at the correct section',()=>{
  const rig=createPumpStation(), station=rig.root
  const support=station.getObjectByName('Concrete service bay')
  const pipes=station.getObjectByName('Supply and outlet returns')
  const returnPipe=station.getObjectByName('Pressure trunk – east')
  assert.ok(support && pipes && returnPipe)
  const hits=ray(station,0.65,-94.04,701,[0,-1,0],4)
  assert.ok(hits.some(h=>h.object===returnPipe))
  support.geometry.computeBoundingBox()
  station.updateMatrixWorld(true)
  const footing=support.geometry.boundingBox.min.clone().applyMatrix4(support.matrixWorld)
  assert.ok(footing.y<=-104.0 && footing.y>=-104.4,'Foundations meet the new deeper pool floor without a visible gap')
  assert.equal(ray(station,28,-71.5,761,[1,0,0],4).length,0,'new fittings do not project into the pressure-lock opening')
  rig.dispose()
})
