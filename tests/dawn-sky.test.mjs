import assert from 'node:assert/strict'
import test from 'node:test'
import { lightingUniforms } from '../src/components/Scene/ps1.ts'
import { makeSky } from '../src/shaft/air.ts'
import { dawnSkyGLSL } from '../src/shaft/layers/dawnSky.ts'

test('After the Storm shares a moving cloud bank and sun break with the dam', () => {
  const lighting = lightingUniforms()
  const sky = makeSky(lighting)
  try {
    assert.ok(sky.material.fragmentShader.includes(dawnSkyGLSL))
    assert.match(sky.material.fragmentShader,/climate\.z \* daylight/)
    assert.equal(sky.material.uniforms.seconds,lighting.seconds)
    assert.match(dawnSkyGLSL,/noise\(p\*1\.6\)\*\.52 \+ noise\(p\*4\.4\)\*\.26 \+ noise\(p\*11\.\)\*\.14 \+ noise\(p\*27\.\)\*\.08/)
    assert.match(dawnSkyGLSL,/drift=seconds[\s\S]+bank=smoothstep/)
    assert.match(dawnSkyGLSL,/p=dir\.xz\/\(up/)
    assert.match(dawnSkyGLSL,/silver=exp[\s\S]*silver[\s\S]*veil/)
  } finally {
    sky.geometry.dispose()
    sky.material.dispose()
  }
})
