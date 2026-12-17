import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { createDarkGear, shade, engulfAt, recoverAt } from '../src/shaft/darkGear.ts'
import { createShadowVisual } from '../src/shaft/shadowFx.ts'
import { lightingUniforms } from '../src/components/Scene/ps1.ts'

test('Одна неподвижная объёмная тень, ближний свет и фронт горения из точки контакта',()=>{
  const camera=new PerspectiveCamera(),g=createDarkGear(),lighting=lightingUniforms()
  const shadow=createShadowVisual(),root=shadow.root,u=root.material.uniforms
  assert.ok(u.soot.value.isData3DTexture && u.soot.value.image.data.byteLength<=131072)
  shadow.update(camera,.1,g,false,lighting)
  assert.ok(!root.visible)
  camera.position.copy(root.position)
  camera.position.z+=14
  lighting.lamps.value[0].set(shade.x+2,shade.y,shade.z,1.5)
  lighting.lampCount.value=1
  shadow.update(camera,.1,g,false,lighting)
  assert.ok(root.visible && u.lamp.value.x===2 && u.power.value===1.5)
  // Вблизи оболочка не должна пропадать раньше, чем игрок коснётся тени.
  for(const d of [5,4.35,3.8,shade.radius]){
    camera.position.copy(root.position)
    camera.position.z+=d
    shadow.update(camera,.016,g,false,lighting)
    assert.ok(root.visible && u.visibility.value>.95)
  }
  const pos=root.position.clone()
  const time=u.time.value
  camera.position.x+=2
  g.burn={x:1,y:0,z:2,age:.31}
  shadow.update(camera,.1,g,true,lighting,1)
  assert.deepEqual(u.ignition.value.toArray(),[1,0,2])
  assert.ok(u.time.value===time && u.storm.value===0 && u.radius.value>0)
  assert.ok(root.position.equals(pos))
  g.burn.age=1.7
  shadow.update(camera,.1,g,false,lighting)
  assert.ok(!root.visible)
  const {veil}=shadow
  const uniforms=veil.material.uniforms
  assert.ok(!veil.visible && !veil.material.depthTest && !veil.frustumCulled)
  assert.equal(uniforms.soot.value,u.soot.value)
  g.burn=null
  g.engulf=.43
  shadow.update(camera,.016,g,false,lighting)
  assert.ok(veil.visible && uniforms.curl.value && uniforms.amount.value>0 && uniforms.amount.value<1)
  shadow.update(camera,.016,g,true,lighting)
  assert.equal(uniforms.curl.value,0)
  g.engulf=engulfAt
  camera.position.set(0,0,0)
  shadow.update(camera,.016,g,false,lighting)
  assert.equal(uniforms.amount.value,1)
  assert.ok(veil.visible && !root.visible)
  g.engulf=recoverAt-.15
  shadow.update(camera,.016,g,false,lighting)
  assert.ok(!uniforms.curl.value && uniforms.amount.value>0 && uniforms.amount.value<1)
  g.engulf=0
  shadow.update(camera,.016,g,false,lighting)
  assert.ok(!veil.visible)
  const freed=[]
  for(const item of [root.geometry,root.material,veil.geometry,veil.material,u.soot.value])item.addEventListener('dispose',()=>freed.push(item))
  shadow.dispose()
  assert.equal(freed.length,5)
  lighting.overcast.value.dispose()
})
