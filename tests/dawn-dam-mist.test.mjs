import test from 'node:test'
import assert from 'node:assert/strict'
import { MeshBasicMaterial } from 'three'
import { applyDawnDamMist } from '../src/shaft/layers/dawnDamMist.ts'

test('dam fog composites the same directional dawn sky after the standard stone shading', () => {
  const ordinaryStone = new MeshBasicMaterial()
  const dam = ordinaryStone.clone()
  dam.onBeforeCompile = shader => {
    shader.fragmentShader += '\ngl_FragColor.rgb = floor(gl_FragColor.rgb * uPsxLevels + .5) / uPsxLevels;'
  }
  applyDawnDamMist(dam)
  const shader = { fragmentShader: '#include <common>\n#include <colorspace_fragment>' }
  dam.onBeforeCompile(shader)
  assert.notEqual(dam.customProgramCacheKey(), ordinaryStone.customProgramCacheKey())
  assert.match(shader.fragmentShader, /dawnDamMist\(vShaft/)
  assert.match(shader.fragmentShader, /dawnStormSky\(/)
  assert.match(shader.fragmentShader, /smoothstep\(18\., 238\., elevation\)/)
  assert.match(shader.fragmentShader, /smoothstep\(128\., 342\., side\)/)
  assert.match(shader.fragmentShader, /smoothstep\(250\., 440\., distanceToWall\)/)
  assert.ok(shader.fragmentShader.indexOf('uPsxLevels;') < shader.fragmentShader.lastIndexOf('dawnDamMist(vShaft'))
  assert.equal(dam.transparent, false)
  assert.equal(dam.depthWrite, true)
})
