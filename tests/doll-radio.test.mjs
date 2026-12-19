import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { buildDollRadio } from '../src/shaft/layers/dollRadio.ts'
import { dollMouthSeams, dollMouthShader } from '../src/shaft/layers/dollPorcelain.ts'
import { dollRadioSite, dollSite, serviceFloorHeight } from '../src/shaft/serviceWalk.ts'
import { readFileSync } from 'node:fs'

test('two narrow downward seams run from the painted lip corners to the chin',()=>{
  assert.equal(dollMouthSeams.length,2)
  for(const [a,b,c] of dollMouthSeams){
    assert.ok(a[1]>191 && a[1]<200 && Math.abs(a[0]-129)>25 && Math.abs(a[0]-129)<33)
    assert.ok(a[1]<b[1] && b[1]<c[1] && c[1]>=246 && c[1]<=253)
    assert.ok(Math.max(Math.abs(a[0]-b[0]),Math.abs(a[0]-c[0]))<=5)
    assert.ok(dollMouthShader.includes(`vec2(${a[0]}.,${a[1]}.)`))
  }
  assert.match(readFileSync(new URL('../src/shaft/materials.ts',import.meta.url),'utf8'),/texel\s*\*=\s*dollMouthShade\(vMapUv\)/)
})

test('the compact radio stands by the doll with one static batch and a source in its speaker',()=>{
  const radio=buildDollRadio()
  const b=new Box3().setFromObject(radio)
  const part=radio.children[0]
  assert.equal(radio.name,'Doll’s portable radio')
  assert.equal(radio.children.length,1)
  assert.ok(part.geometry.index.count<6000)
  assert.ok(Math.abs(b.min.y-dollSite.y)<.015)
  assert.ok(b.max.y<dollSite.y+1.15 && b.max.y>dollSite.y+.88)
  assert.ok(b.distanceToPoint(new Vector3(dollRadioSite.x,dollRadioSite.y,dollRadioSite.z))<.035)
  assert.ok(Math.hypot(dollRadioSite.x-dollSite.x,dollRadioSite.z-dollSite.z)<.75)
  const a=dollRadioSite.yaw
  assert.ok(serviceFloorHeight(dollRadioSite.x+.65*Math.sin(a),dollRadioSite.z+.65*Math.cos(a))!==null)
  assert.equal(serviceFloorHeight(dollRadioSite.x,dollRadioSite.z),null)
  part.geometry.dispose();part.material.dispose()
})
