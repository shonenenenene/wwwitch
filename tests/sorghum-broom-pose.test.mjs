import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, MeshBasicMaterial, PerspectiveCamera, Vector3 } from 'three'
import { createBroom, broomLength, broomStrokeSeconds, broomReach, useBroom, insideSweep, sweepProfile, sweepSide, sweepFront } from '../src/shaft/yardSweeping.ts'
import { yardBroomRuntime } from '../src/shaft/layers/yardBroomRuntime.ts'
import { broomGrips } from '../src/shaft/layers/yardBroomHand.ts'
import { deckHeight } from '../src/shaft/starter.ts'

function setup(aspect=1.6){
 const rig=yardBroomRuntime(new MeshBasicMaterial(),1),b=createBroom(),camera=new PerspectiveCamera(66,aspect)
 camera.position.set(32,deckHeight+1.7,5.5)
 const look=(yaw,pitch)=>{
  camera.lookAt(camera.position.clone().add(new Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))))
  camera.updateMatrixWorld(true)
 }
 const local=p=>camera.worldToLocal(p.clone().add(new Vector3(0,deckHeight,0)))
 const frame=(time,reduced=false)=>{
  rig.frame(b,camera,time,true,reduced);rig.brush.updateMatrixWorld(true);rig.hand.updateMatrixWorld(true)
 }
 const hands=Object.entries(broomGrips).map(([name,value])=>{
  const label=name[0].toUpperCase()+name.slice(1)
  return [rig.hand.getObjectByName('BroomGrip'+label), value]
 })
 const checkGrip=()=>{
   for(const [hand,target] of hands)
     assert.ok(hand.localToWorld(new Vector3(0,-.064,0)).distanceTo(rig.brush.localToWorld(target.clone()))<.001)
   assert.ok(hands[0][0].position.distanceTo(hands[1][0].position)>.27)
 }
 look(0,-Math.PI/4)
 return {rig,b,camera,look,local,frame,hands,checkGrip}
}

test('Two clamped grips keep identical screen poses even looking straight up, down or behind',()=>{
 for(const aspect of [1.6,.462])for(const charge of [0,.45,1]){
   const {rig,b,camera,look,local,frame,hands,checkGrip}=setup(aspect)
   frame(0);assert.equal(rig.hand.visible,false)
   b.held=true;b.charge=charge;frame(.01);frame(.22)
   const points=()=>[rig.brush.position,...hands.map(([h])=>h.position)].map(local)
   const before=points()
   for(const yaw of [-2.9,.55,2.1])for(const pitch of [-1.52,0,1.52]){
     look(yaw,pitch);frame(.22);checkGrip()
     assert.ok(points().every((p,i)=>p.distanceTo(before[i])<.001))
     for(const [hand] of hands){
       const screen=hand.position.clone().add(new Vector3(0,deckHeight,0)).project(camera)
       assert.ok(Math.abs(screen.x)<.92 && Math.abs(screen.y)<.91)
     }
   }
 }
})

test('Left/right sweep motions cross the centre in opposite directions and do not break either grip',()=>{
 for(const aspect of [1.6,.462])for(const direction of [-1,1]){
   const {rig,b,local,frame,checkGrip}=setup(aspect)
   b.held=true;frame(0);frame(.24)
   Object.assign(b,{direction,strokes:1,x:32,y:deckHeight,z:5.5,yaw:0,pitch:-.85})
   const sweepPoint=new Vector3(0,.48,0)
   frame(1)
   const sample=p=>{frame(1+p*broomStrokeSeconds);checkGrip();return local(rig.brush.localToWorld(sweepPoint.clone())).x}
   const a=sample(.21),mid=sample(.46),c=sample(.73)
   assert.ok((c-a)*direction>(aspect<.9?.25:.52))
   assert.ok(Math.abs(mid)<.075)
 }
})

function checkContact(rig,b,side){
  const box=new Box3().setFromObject(rig.brush,true)
  assert.ok(Math.abs(box.min.y)<.009,'tip on floor '+box.min.y)
  // The cut edge bends behind the rigid handle along the broom's local X.
  const [bend]=rig.brush.children[0].morphTargetInfluences
  const edge=rig.brush.localToWorld(new Vector3(.032*bend,0,0))
  assert.ok(Math.abs(edge.x-b.x-side)<.001)
  assert.ok(Math.abs(edge.z-b.z+sweepFront(b.sweepAt,side))<.001)
  assert.ok(rig.effectFloor().distanceTo(edge.setY(0))<.001)
}

test('Grounded strokes collect progressively under the moving bristles, in either direction',()=>{
 for(const direction of [-1,1])for(const aspect of [.462,1.6]){
   const {b,rig,look,frame,checkGrip}=setup(aspect)
   b.held=true;look(0,-.96);frame(0)
   useBroom(b,'sweep',32,5.5,0,350,direction,deckHeight,undefined,0,-.96)
   frame(1)
   const z=5.5-b.sweepAt
   assert.ok(broomReach<=1.3 && !insideSweep(b,32,5.5-1.42) && !insideSweep(b,32.8,z))
   const can=()=>rig.slot(0,1,32+direction*.38,z+.05,true,false)
   for(const p of [.21,.32,.46,.61,.72]){
     frame(1+p*broomStrokeSeconds);checkGrip()
     checkContact(rig,b,sweepSide(p,direction))
     can()
     assert.equal(b.collected,p<.6?0:1)
   }
 }
})

test('Full swings drive straight out of the draw, sweep a wider strip faster and follow through past it',()=>{
  const full=sweepProfile(1),tap=sweepProfile(0)
  assert.ok((full.end-full.start)*full.seconds<(tap.end-tap.start)*tap.seconds)
  for(const direction of [-1,1])for(const aspect of [1.65,.46]){
    const {rig,b,look,local,frame,checkGrip}=setup(aspect)
    look(0,-.96);b.held=true;frame(0);frame(.32)
    const idle=local(rig.brush.position)
    b.windup=direction;frame(.7)
    assert.ok(useBroom(b,'sweep',32,5.5,0,700,direction,deckHeight,undefined,1,-.96))
    const sample=p=>{frame(.71+full.seconds*p);checkGrip();return local(rig.brush.position)}
    sample(0)
    assert.ok(sample(full.start*.5).x*direction<-.85,'still coming around the hip')
    const x=32+direction*.70,z=5.5-sweepFront(b.sweepAt,.70)
    assert.equal(insideSweep(b,x,z,-tap.span,tap.span),false)
    assert.equal(insideSweep(b,x,z),true)
    for(const t of [.01,.25,.5,.75,.99]){
      const p=full.start+t*(full.end-full.start)
      const tip=sample(p)
      if(t===.01 || t===.99)assert.ok(Math.abs(tip.x)>.7)
      checkContact(rig,b,sweepSide(p,direction,full))
      rig.slot(0,1,x,z,true,false)
      assert.equal(b.collected,t<.99?0:1)
    }
    assert.ok(sample(full.end+.15).x*direction>1,'continues past lift-off')
    assert.equal(rig.effectFloor(),null)
    assert.ok(sample(1).distanceTo(idle)<.025)
    assert.equal(b.readyAt,700+1000*full.seconds)
  }
})

test('Partial and full swings stay continuous and keep the shaft away from the lens',()=>{
  for(const aspect of [1.65,.46]){
    const {rig,b,look,local,frame}=setup(aspect)
    b.held=true;frame(0)
    let time=1
    for(const pitch of [-.3,-.96,-1.34])for(const direction of [-1,1])for(const force of [.03,.4,.6,.8,1]){
      look(0,pitch)
      b.windup=direction*force;frame(time)
      const tip=local(rig.brush.position),rotation=rig.brush.quaternion.clone()
      assert.ok(useBroom(b,'sweep',32,5.5,0,time*1000,direction,deckHeight,undefined,force,pitch))
      for(let i=0;i<=96;i++){
        frame(time+i/120)
        const next=local(rig.brush.position)
        assert.ok(next.distanceTo(tip)<(i===0?.001:.23),'no skipped pose on release or return')
        assert.ok(rotation.angleTo(rig.brush.quaternion)<.35,'smooth rotation')
        tip.copy(next);rotation.copy(rig.brush.quaternion)
        const axis=local(rig.brush.localToWorld(new Vector3(0,1,0))).sub(tip)
        const nearest=tip.clone().addScaledVector(axis,Math.max(0,Math.min(broomLength,-tip.dot(axis))))
        assert.ok(nearest.length()>.24,'handle clears camera')
        if(b.sweepAt!==null)assert.ok(rig.brush.position.y>-.005,'brush above deck')
      }
      time+=1
    }
  }
})

test('At low frame rates an entire skipped pass counts once and ignores airborne litter',()=>{
 const {b,rig,frame}=setup()
 b.held=true;frame(0)
 useBroom(b,'sweep',32,5.5,0,400,-1,deckHeight,undefined,0,-1.15)
 frame(1);frame(1.55)
 assert.equal(rig.effectFloor(),null)
 const z=5.5-b.sweepAt
 rig.slot(0,1,32,z,false,false)
 assert.equal(b.collected,0)
 rig.slot(0,1,32,z,true,false)
 rig.slot(0,1,32,z,true,false)
 assert.equal(b.collected,1)
})

test('Short E leaves one upright or flat broom and retracts the open hands',()=>{
 for(const reduced of [false,true]){
   const {rig,b,frame}=setup()
   const rack=rig.brush.position.clone()
   b.held=true;frame(0,reduced);frame(.23,reduced)
   const held=rig.brush.position.clone()
   b.held=false;frame(.24,reduced)
   assert.equal(rig.brush.position.distanceTo(held)<.001,!reduced)
   frame(.55,reduced)
   assert.ok(rig.brush.position.distanceTo(rack)<.001 && !rig.hand.visible)
   b.held=true;frame(.58,reduced);frame(.8,reduced)
   b.held=false;b.drop={x:32,y:deckHeight,z:4.39,yaw:.13};frame(.81,reduced);frame(1.16,reduced)
   const box=new Box3().setFromObject(rig.brush,true)
   assert.ok(box.min.y>-.005 && box.min.y<.03 && box.max.y<.085)
   assert.ok(box.containsPoint(new Vector3(32,.033,4.39)))
 }
})

test('A charged throw smoothly leaves the camera hands, then follows physical coordinates only',()=>{
 const {rig,b,frame}=setup(.462)
 b.held=true;frame(0);frame(.25)
 const idle=rig.brush.position.clone()
 b.charge=1;frame(.5)
 const launch=rig.brush.position.clone()
 assert.ok(launch.distanceTo(idle)>.12)
 const fingers=rig.hand.getObjectByName('BroomFingersRight')
 const closed=fingers.rotation.y
 Object.assign(b,{held:false,charge:0,flight:{x:31.9,y:.92,z:4.83,age:0,yaw:.12,spin:0,vx:0,vy:1,vz:-4}})
 frame(.5)
 assert.ok(rig.brush.position.distanceTo(launch)<.001)
 assert.ok(rig.hand.visible && Math.abs(fingers.rotation.y-closed)>.19)
 b.flight.age=.27;b.flight.z=4.2;b.flight.y=1.13
 frame(.77)
 assert.ok(rig.brush.position.distanceTo(new Vector3(31.9,1.13-deckHeight,4.2))<.001)
 assert.equal(rig.hand.visible,false)
 b.flight=null;b.drop={x:31.9,y:deckHeight,z:3.74,yaw:.12}
 frame(.78);frame(1)
 assert.ok(rig.brush.position.distanceTo(new Vector3(31.9,.032,3.74))<.001)
})

test('a full windup pulls bristles behind either hip, with both hands attached on release',async()=>{
  const {sweepWindupMs}=await import('../src/shaft/yardSweeping.ts')
  assert.equal(sweepWindupMs,380)
  for(const aspect of [1.65,.46])for(const direction of [-1,1]){
    const {rig,b,frame,checkGrip,local}=setup(aspect)
    b.held=true;frame(0);frame(.32)
    b.windup=direction;frame(.7);checkGrip()
    const back=local(rig.brush.position)
    assert.ok(back.z>.2 && back.y<-.6 && back.x*direction<-.55)
    useBroom(b,'sweep',32,5.5,0,700,direction,deckHeight,undefined,1,-.97)
    frame(.71);checkGrip()
    assert.ok(local(rig.brush.position).distanceTo(back)<.02)
    frame(.71+broomStrokeSeconds*.46);checkGrip()
    assert.ok(Math.abs(rig.brush.position.y)<.06)
  }
})
