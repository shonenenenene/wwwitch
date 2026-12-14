import assert from 'node:assert/strict'
import test from 'node:test'
import { MeshBasicMaterial, RepeatWrapping, ShaderLib } from 'three'
import { applyPS1Material, lightingUniforms } from '../src/components/Scene/ps1.ts'
import { dust, makeSky } from '../src/shaft/air.ts'

test('Два слоя облаков бесшовны, различны и воспроизводимы', () => {
  const a = lightingUniforms().overcast.value
  const b = lightingUniforms().overcast.value
  assert.deepEqual(a.image.data, b.image.data)
  assert.equal(a.wrapS, RepeatWrapping)
  assert.equal(a.wrapT, RepeatWrapping)
  const {width, height, data} = a.image
  assert.ok(width * height * 2 === data.length && data.length <= 131072)
  let delta = 0, seam = 0
  for (let y=0;y<height;y++) {
    for (let x=0;x<width;x++) {
      const i = 2*(y*width+x)
      delta += Math.abs(data[i]-data[i+1])
      if (x === 0) seam += Math.abs(data[i]-data[i+2*(width-1)])
    }
  }
  assert.ok(delta/(width*height) > 20)
  assert.ok(seam/height < 12)
  a.dispose()
  b.dispose()
})

test('У неба и фасадов общие часы и облака, пепел связан со спуском', () => {
  const lighting = lightingUniforms()
  const sky = makeSky(lighting)
  const motes = dust(lighting)
  const wall = new MeshBasicMaterial()
  applyPS1Material(wall,{shaft:true,lighting})
  const shader = {...ShaderLib.basic,uniforms:{}}
  wall.onBeforeCompile(shader)
  for (const stage of [shader,sky.material]) {
    assert.equal(stage.uniforms.overcast,lighting.overcast)
    assert.equal(stage.uniforms.seconds,lighting.seconds)
    assert.match(stage.fragmentShader,/texture2D\(overcast,/)
    assert.match(stage.fragmentShader,/gardenHorizon\(dir,/)
  }
  assert.equal(motes.material.uniforms.climate,lighting.climate)
  assert.ok(motes.geometry.attributes.position.count > 420)
  const seeds = motes.geometry.attributes.flutter
  assert.equal(seeds.count,motes.geometry.attributes.position.count)
  assert.equal(seeds.getX(0),0)
  assert.ok(seeds.getX(420)>0)
  let freed = false
  lighting.overcast.value.addEventListener('dispose',()=>{freed=true})
  sky.material.dispose()
  assert.ok(freed)
  wall.dispose()
  sky.geometry.dispose()
  motes.material.dispose()
  motes.geometry.dispose()
})
