import test from 'node:test'
import assert from 'node:assert/strict'
import { createServiceMist } from '../src/shaft/layers/serviceMist.ts'
import { descent, descentPoint, serviceFloorHeight } from '../src/shaft/serviceWalk.ts'

test('pylon mist banks stay a single lightweight mesh over the deck and foot of the stairs', () => {
  const { mesh } = createServiceMist()
  const pos = mesh.geometry.getAttribute('position')
  const shape = mesh.geometry.getAttribute('shape')
  assert.ok(mesh.geometry.index.count<=288 && pos.count<=192)
  assert.ok(mesh.material.transparent && mesh.material.depthTest && !mesh.material.depthWrite)
  let approach=0, upper=0
  for(let i=0;i<pos.count;i+=4){
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i)
    assert.ok(y>descent.bottom && y<descent.bottom+2.8)
    if(shape.getW(i)>1.5){
      approach++
      assert.ok(Math.hypot(x-descentPoint(0,0,0)[0],z-descentPoint(0,0,0)[2])<4)
      assert.ok(y-serviceFloorHeight(x,z)<.85)
    }else {
      assert.ok(y<descent.bottom+1.25)
      if(y>descent.bottom+.85) upper++
    }
  }
  assert.ok(approach>=3 && upper>=8,'lower stairs and upper wisps are present')
  assert.ok(serviceFloorHeight(descent.x,descent.z)>descent.bottom+8,'upper yard stays well above the effect')
})

test('reduced motion keeps the mist in one static phase',()=>{
  const {mesh,update}=createServiceMist()
  update(15,true);assert.equal(mesh.material.uniforms.clock.value,0)
  update(28,true);assert.equal(mesh.material.uniforms.clock.value,0)
  update(12,false);assert.equal(mesh.material.uniforms.clock.value,12)
})
