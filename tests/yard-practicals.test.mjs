import test from 'node:test'
import assert from 'node:assert/strict'
import { archLamps, facadeLamps, practicalLens, archFinish, archVoltage } from '../src/shaft/layers/yardPracticals.ts'
import { MeshBasicMaterial } from 'three'
import { starterHeight, starterFloor } from '../src/shaft/starter.ts'
import { repairShedSite } from '../src/shaft/repairYard.ts'

test('two actual arch lenses cast below themselves on the starter stairs, with the same power bus',()=>{
  assert.equal(archLamps.length,2)
  const power={value:0}, original=new MeshBasicMaterial()
  for (const [x,y,z] of archLamps) assert.ok(starterFloor(x,z) && starterHeight(x,z)<y-3)
  const mat=archFinish(original,power)
  const shader={uniforms:{},fragmentShader:'#include <colorspace_fragment>'}
  mat.onBeforeCompile(shader,{})
  assert.equal(shader.uniforms.apronLight,power)
  assert.ok(shader.fragmentShader.includes('gantryPool'))
  assert.ok(practicalLens(0)<.1 && practicalLens(1)>.96)
  assert.equal(archVoltage(-1,0),0)
  assert.equal(archVoltage(-1,1),1)
  assert.equal(archVoltage(1.7,0),0)
  assert.ok(archVoltage(2.4,0)>.95)
  mat.dispose();original.dispose()
})

test('garage practicals match both existing GLB lenses rather than an invented doorway glow',()=>{
  const half=repairShedSite.opening/2, z=-repairShedSite.depth/2
  assert.deepEqual(facadeLamps.map(v=>v.map(n=>Number(n.toFixed(3)))),[
    [-half-.505,2.18,z-.256],[half+.24,2.135,z-.26]
  ].map(v=>v.map(n=>Number(n.toFixed(3)))))
})
