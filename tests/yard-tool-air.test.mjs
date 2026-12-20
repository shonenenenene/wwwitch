import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3, PerspectiveCamera, MeshBasicMaterial } from 'three'
import { yardBroomRuntime } from '../src/shaft/layers/yardBroomRuntime.ts'
import { createBroom } from '../src/shaft/yardSweeping.ts'
import { deckHeight } from '../src/shaft/starter.ts'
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
  assert.ok(air.dust.geometry.index.count<=36*6)
})

test('ground dust is finite, local and shared by the blower and broom until a yard reset',()=>{
  for(const fps of [15,60,120]){
    const air=yardToolAir(new Group()),point=new Vector3(32,0,4)
    const drift=new Vector3(0,0,-1),flow={origin:new Vector3(32,1,6),direction:drift,length:2,power:1}
    let tick=0
    const run=(seconds,jet)=>{for(let i=0;i<Math.round(fps*seconds);i++)air.update(++tick/fps,jet,point,drift,false)}
    run(.23,flow);assert.ok(air.dust.visible)
    run(2,flow);assert.ok(air.jet.visible && !air.dust.visible)
    run(.3,null);assert.ok(!air.dust.visible)
    point.x+=1;run(.2,null);assert.ok(air.dust.visible)
    run(2,null);assert.ok(!air.dust.visible)
    run(.25,flow);assert.ok(!air.dust.visible)
    air.reset();run(.2,flow);assert.ok(air.dust.visible)
  }
})

test('the real nozzle reaches the sight point in landscape and portrait',()=>{
  const rig=yardBroomRuntime(new MeshBasicMaterial(),1)
  const b={...createBroom(),held:true,rack:1,blowing:true}
  for(const aspect of [1100/650,390/844,740/360])for(const pitch of [-.47,-.77,-1.23]){
    const camera=new PerspectiveCamera(66,aspect,.045,820)
    camera.position.set(32,deckHeight+1.7,7.27)
    camera.rotation.set(pitch,.08,0,'YXZ')
    camera.updateMatrixWorld()
    rig.frame(b,camera,0,true,true)
    const jet=rig.effectJet(),floor=rig.effectFloor()
    assert.ok(jet && floor,pitch+' '+aspect)
    const hit=floor.clone().add(new Vector3(0,deckHeight,0)).project(camera)
    assert.ok(Math.hypot(hit.x,hit.y)<.035,JSON.stringify(hit))
    assert.ok(b.airJet && b.airJet.direction===jet.direction)
  }
})

test('alternating broom passes exhaust one strip without cleaning the adjacent floor',()=>{
  const air=yardToolAir(new Group()),drift=new Vector3(1,0,0),point=new Vector3(32,0,4)
  let time=0
  function sweep(side){
    drift.x=side
    let visible=false
    for(let i=0;i<20;i++){
      point.x=32+side*(i/19-.5)*.864
      air.update(time+=1/60,null,point,drift,false)
      visible ||= air.dust.visible
    }
    air.update(time+=1.3,null,null,drift,false)
    return visible
  }
  assert.ok(sweep(1))
  for(let i=0;i<4;i++)sweep(i%2?1:-1)
  assert.equal(sweep(-1),false)
  point.z+=.75
  assert.ok(sweep(1))
})
