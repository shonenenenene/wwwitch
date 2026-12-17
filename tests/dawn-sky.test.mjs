import assert from 'node:assert/strict'
import test from 'node:test'
import { lightingUniforms } from '../src/components/Scene/ps1.ts'
import { makeSky } from '../src/shaft/air.ts'
import { dawnSkyGLSL } from '../src/shaft/layers/dawnSky.ts'

test('After the Storm keeps the original daylight colors and cloud field shared with the dam', () => {
  const lighting = lightingUniforms()
  const sky = makeSky(lighting)
  try {
    assert.ok(sky.material.fragmentShader.includes(dawnSkyGLSL))
    assert.match(sky.material.fragmentShader,/climate\.z \* daylight/)
    assert.equal(sky.material.uniforms.seconds,lighting.seconds)
    assert.match(dawnSkyGLSL,/noise\(p\*1\.6\)\*\.52 \+ noise\(p\*4\.4\)\*\.26 \+ noise\(p\*11\.\)\*\.14 \+ noise\(p\*27\.\)\*\.08/)
    assert.match(dawnSkyGLSL,/vec3\(\.85,\.89,\.87\), vec3\(\.24,\.34,\.44\)/)
    assert.match(dawnSkyGLSL,/\.58\*exp\(-d\*d\*36\.\)/)
  } finally {
    sky.geometry.dispose()
    sky.material.dispose()
  }
})
