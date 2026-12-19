import test from 'node:test'
import assert from 'node:assert/strict'
import { MeshBasicMaterial } from 'three'
import { yardLitter } from '../src/shaft/layers/yardLitter.ts'
test('garage throws inherit the existing lamp field and have no independent power source',()=>{
 const base=new MeshBasicMaterial(),homeLight={value:0}
 base.onBeforeCompile=(shader)=>{shader.fragmentShader='varying vec3 vShaft;\n'+shader.fragmentShader}
 const litter=yardLitter(base,homeLight)
 const mats=[litter.mesh.material,litter.mesh.getObjectByName('Wrappers').material,litter.mesh.getObjectByName('SweepableSalvage0').children[0].material]
 assert.ok(mats.every(m=>m!==base&&m===mats[0]))
 for(const m of mats){
  const shader={uniforms:{},vertexShader:'',fragmentShader:'void main(){\n#include <colorspace_fragment>\n/* base atmosphere */\n}'}
  m.onBeforeCompile(shader,null)
  assert.equal(shader.uniforms.litterBayVoltage,homeLight)
  assert.match(shader.fragmentShader,/yardGarageLocal\(vShaft\)/)
  assert.match(shader.fragmentShader,/garageField\(q,gl_FragColor.rgb,litterBayVoltage\)/)
  assert.ok(shader.fragmentShader.indexOf('garageField(q,gl_FragColor.rgb')<shader.fragmentShader.indexOf('base atmosphere'))
 }
 homeLight.value=.61
 assert.equal(litter.mesh.material, mats[0],'same batch stays attached during voltage changes')
})