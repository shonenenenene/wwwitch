import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { repairShedSite as shed,shedFront,pivotPoint } from '../src/shaft/repairYard.ts'
import { yardToolAir, traceBlowerJet } from '../src/shaft/layers/yardToolAir.ts'

test('the outlet ray hits concrete in front of the tilted nozzle, not while aimed skyward',()=>{
  const origin=new Vector3(32,1.05,7.3),down=new Vector3(0,-.52,-.85).normalize()
  const hit=traceBlowerJet(origin,down)
  assert.ok(hit.floor)
  assert.ok(hit.length>=1.8 && hit.length<2.2)
  assert.ok(Math.abs(hit.floor.y)<.06)
  assert.ok(hit.floor.z<6)
  assert.equal(traceBlowerJet(origin,new Vector3(0,.52,-.85).normalize()).floor,null)
})

test('the real wall cuts off the jet before the floor on the other side',()=>{
  const outside=(side)=>{
    const [x,z]=pivotPoint(shed,shed.x+side,shedFront+.62)
    return new Vector3(x,.95,z)
  }
  const exit=new Vector3(-Math.sin(shed.yaw),-.43,-Math.cos(shed.yaw)).normalize()
  const blocked=traceBlowerJet(outside(-1.6),exit)
  const open=traceBlowerJet(outside(-.6),exit)
  assert.ok(blocked.length<.6)
  assert.equal(blocked.floor,null)
  assert.ok(open.floor && open.length>2)
})

test('jet follows a moving outlet; detached floor dust dissipates and budgets two draws',()=>{
  const parent=new Group(),air=yardToolAir(parent)
  const origin=new Vector3(32,1.05,7.3),direction=new Vector3(0,-.52,-.85).normalize()
  const inlet={origin,direction,length:2,power:1}
  air.update(0,inlet,null,direction,false)
  air.update(.1,inlet,new Vector3(32,.01,5.6),direction,false)
  assert.equal(parent.children.length,2)
  assert.ok(air.jet.visible && air.dust.visible)
  assert.equal(air.jet.material.uniforms.nozzle.value.x,32)
  origin.x=31
  air.update(.16,inlet,null,direction,false)
  assert.equal(air.jet.material.uniforms.nozzle.value.x,31)
  air.update(.22,null,null,direction,false)
  assert.equal(air.jet.visible,false)
  assert.equal(air.dust.visible,true)
  air.update(1.72,null,null,direction,false)
  assert.equal(air.dust.visible,false)
  assert.ok(air.dust.geometry.index.count<=20*6)
})

