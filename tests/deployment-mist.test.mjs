import test from 'node:test'
import assert from 'node:assert/strict'
import { createDeploymentMist } from '../src/intro/deploymentMist.ts'

test('drop haze has one camera overlay and releases both of its GPU resources',()=>{
  const mist=createDeploymentMist(),o=mist.mesh
  assert.equal(o.visible,false)
  assert.equal(o.geometry.index.count,6)
  assert.equal(o.material.depthWrite,false)
  assert.equal(o.material.transparent,true)
  mist.frame(.96,.75)
  assert.equal(o.visible,true)
  assert.equal(o.material.uniforms.elapsed.value,.96)
  assert.equal(o.material.uniforms.strength.value,.75)
  mist.frame(1.7,0)
  assert.equal(o.visible,false)
  let disposed=0
  o.geometry.addEventListener('dispose',()=>disposed++)
  o.material.addEventListener('dispose',()=>disposed++)
  mist.dispose()
  assert.equal(disposed,2)
})
