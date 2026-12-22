import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, MeshBasicMaterial, Vector3 } from 'three'
import { mountTowerLantern } from '../src/shaft/layers/serviceLantern.ts'

test('the hooked lantern has a detailed compact metal assembly on its exact floor anchor', () => {
  const parent=new Group(), steel=new MeshBasicMaterial({vertexColors:true})
  const lamp=mountTowerLantern(parent,{x:24,y:-9.41,z:32,yaw:.5},steel)
  assert.deepEqual(lamp.root.position.toArray(),[24,-9.41,32])
  assert.equal(lamp.root.rotation.y,.5)
  parent.updateMatrixWorld(true)
  const iron=lamp.root.getObjectByName('Forged frame')
  const box=new Box3().setFromObject(iron), size=box.getSize(new Vector3())
  assert.ok(size.y>1.8 && size.y<2.35)
  assert.ok(size.x<.9 && size.z<.9)
  assert.ok(iron.geometry.index.count/3>=500)
  assert.ok(iron.geometry.index.count/3<=2200)
  assert.equal(iron.material,steel)
})

test('centre lamp and spill track a shared circuit and support reduced motion', () => {
  const {root,update}=mountTowerLantern(new Group(),{x:0,y:0,z:0,yaw:0})
  const globe=root.getObjectByName('Lamp filament')
  const spill=root.getObjectByName('Central lantern light on floor')
  const halo=root.getObjectByName('Lamp haze bloom')
  assert.equal(globe.visible,false)
  assert.equal(spill.visible,false)
  assert.equal(halo.visible,false)
  update(1,false,true)
  assert.equal(globe.visible,true)
  assert.equal(spill.visible,true)
  assert.equal(halo.visible,true)
  update(1,true,true)
  const power=halo.material.uniforms.power.value
  update(50,true,true)
  assert.equal(halo.material.uniforms.power.value,power)
  update(51,false,false)
  assert.equal(globe.visible,false)
  assert.equal(spill.visible,false)
  assert.equal(halo.visible,false)
})


test('the actual service deck wires the panel and centre lantern to one switch',async()=>{
  const {mountServiceLanding}=await import('../src/shaft/layers/serviceLanding.ts')
  const {towerYaw}=await import('../src/shaft/layers/transmissionTower.ts')
  const {lanternSite,panelSite,servicePanelPoint}=await import('../src/shaft/serviceWalk.ts')
  const group=new Group()
  const landing=mountServiceLanding(group)
  const lantern=group.getObjectByName('Central hunter-style lantern')
  const panel=group.getObjectByName('Panel pilot lamp')
  assert.deepEqual(lantern.position.toArray(),[lanternSite.x,lanternSite.y,lanternSite.z])
  assert.deepEqual(panel.position.toArray(),servicePanelPoint(.12,1.24,.226))
  assert.equal(panel.rotation.y,panelSite.yaw)
  assert.equal(panelSite.yaw,towerYaw+Math.PI,'switch faces squarely into the deck')
  const spill=group.getObjectByName('Central lantern light on floor')
  const inspectionSpill=group.getObjectByName('Inspection lamp floor spill')
  landing.update(0,false,false)
  assert.ok(!spill.visible && !inspectionSpill.visible)
  landing.update(2,false,true)
  assert.ok(spill.visible && inspectionSpill.visible)
  assert.equal(panel.material.color.getHex(),0xb7d79d)
  landing.update(3,false,false)
  assert.ok(!spill.visible && !inspectionSpill.visible)
})

test('low banks and raised wisps share one mesh and freeze in reduced motion',async()=>{
  const {mountServiceLanding}=await import('../src/shaft/layers/serviceLanding.ts')
  const {descent}=await import('../src/shaft/serviceWalk.ts')
  const group=new Group()
  const landing=mountServiceLanding(group)
  const mist=group.getObjectByName('Under-pylon ground mist')
  const {position,shape}=mist.geometry.attributes
  const heights=Array.from({length:position.count/4},(_,i)=>position.getY(i*4)-descent.bottom)
  assert.ok(heights.some(y=>y<.4) && heights.some(y=>y>.7))
  assert.equal(shape.count,position.count)
  assert.equal(shape.itemSize,4)
  landing.update(3,false,false)
  assert.equal(mist.material.uniforms.clock.value,3)
  landing.update(4,true,true)
  assert.equal(mist.material.uniforms.clock.value,0)
})


test('the starter courtyard remains loaded from the far corner inside the pylon',async()=>{
  const {readFileSync}=await import('node:fs')
  const {dollSite,serviceMaxZ}=await import('../src/shaft/serviceWalk.ts')
  assert.ok(dollSite.z>30 && serviceMaxZ>=dollSite.z)
  const source=readFileSync(new URL('../src/shaft/architecture.ts',import.meta.url),'utf8')
  assert.match(source,/const starterNear\s*=\s*Math.min\(-30,\s*-serviceMaxZ\s*-\s*3\)/)
  assert.match(source,/courtyardZone\s*=\s*zone\(starterNear,/)
})

test('apron chimneys and inspection diffuser follow the same voltage, including flicker and zero',async()=>{
  const {mountServiceLanding}=await import('../src/shaft/layers/serviceLanding.ts')
  const {dollLampSite}=await import('../src/shaft/serviceWalk.ts')
  const group=new Group(),metal=new MeshBasicMaterial()
  const landing=mountServiceLanding(group,undefined,undefined,metal)
  const floor=group.getObjectByName('Doll floor lamp')
  assert.deepEqual(floor.position.toArray(),[dollLampSite.x,dollLampSite.y,dollLampSite.z])
  const centre=group.getObjectByName('Central hunter-style lantern')
  const lens=group.getObjectByName('Inspection lamp lens')
  assert.ok(lens.geometry.attributes.color.count>100)
  for(const power of [0,.83,.44,1,0]){
    landing.update(2,true,true,null,power)
    for(const lamp of [floor,centre]){
      const glass=lamp.getObjectByName('Smoked glass')
      assert.equal(glass.geometry.type,'LatheGeometry')
      assert.equal(lamp.getObjectByName('Forged frame').material,metal)
      assert.equal(lamp.getObjectByName('Lamp filament').visible,power>0)
      assert.equal(glass.material.uniforms.power.value,power)
    }
    assert.equal(group.getObjectByName('Doll lamp light on floor').visible,power>0)
    assert.equal(group.getObjectByName('Inspection lamp floor spill').material.uniforms.power.value,power)
    assert.equal(lens.material.color.r,.026+power)
  }
})
