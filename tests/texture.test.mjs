import test from 'node:test'
import assert from 'node:assert/strict'
import { MeshBasicMaterial, ShaderLib } from 'three'
import { applyPS1Material, lightingUniforms } from '../src/components/Scene/ps1.ts'

test('Стилизация бетона сохраняет штатную перспективную проекцию и UV Three.js', () => {
  const material = new MeshBasicMaterial()
  applyPS1Material(material, {shaft: true, lighting: lightingUniforms()})
  const shader = {...ShaderLib.basic, uniforms: {}}
  material.onBeforeCompile(shader)
  assert.match(shader.fragmentShader, /#include <map_fragment>/)
  assert.doesNotMatch(shader.vertexShader, /vMapUv|gl_Position\./)
  assert.doesNotMatch(shader.fragmentShader, /gl_FragCoord/)
})
