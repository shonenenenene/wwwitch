import test from 'node:test'
import assert from 'node:assert/strict'
import { createShaftBolt } from '../src/shaft/stormBolt.ts'
import { weather } from '../src/shaft/journey.ts'
import { routeAt } from '../src/shaft/route.ts'

test('Отдельный разряд коротко виден высоко в небе, глубина учитывает стены',()=>{
  const arc=createShaftBolt()
  const at=(s,t,reduced=false)=>arc.update(weather(s,routeAt(s).y+1.7,t,reduced))
  at(98,13.32)
  assert.ok(arc.mesh.visible && arc.mesh.material.depthTest)
  assert.ok(-arc.mesh.position.z>158 && arc.mesh.position.y>routeAt(98).y+25)
  const where=arc.mesh.position.clone()
  at(115,13.35)
  assert.ok(arc.mesh.position.equals(where),'разряд не следует за камерой')
  at(115,13.45,true)
  assert.equal(arc.mesh.visible,false)
  at(500,13.32)
  assert.equal(arc.mesh.visible,false)
  at(98,13.72)
  assert.equal(arc.mesh.visible,false)
  arc.mesh.geometry.dispose()
  arc.mesh.material.dispose()
})
