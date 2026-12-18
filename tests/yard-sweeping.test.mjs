import test from 'node:test'
import assert from 'node:assert/strict'
import { MeshBasicMaterial, PerspectiveCamera } from 'three'
import { broomTarget, createBroom, insideSweep, returnBroomIfAway, useBroom } from '../src/shaft/yardSweeping.ts'
import { fallout, falloutAt, falloutPeriod, yardLitter } from '../src/shaft/layers/yardLitter.ts'
import { deckHeight } from '../src/shaft/starter.ts'

test('rack outside the house, drop/restart behaviour and bounded directional stroke',()=>{
 const b=createBroom(),x=29.65,z=5.1
 assert.equal(broomTarget(b,x,z,false),null)
 assert.equal(broomTarget(b,29.24,3.54,true),null,'through back wall')
 assert.equal(useBroom(b,'takeBroom',x,z,0,0),true)
 assert.equal(broomTarget(b,x,z,true),'returnBroom')
 assert.equal(useBroom(b,'sweep',32,5.5,0,10),true)
 assert.equal(useBroom(b,'sweep',32,5.5,0,200),false)
 assert.ok(insideSweep(b,32,4.27));assert.equal(insideSweep(b,32,6.1),false)
 assert.equal(insideSweep(b,34,4.27),false)
 assert.equal(useBroom(b,'returnBroom',x,z,0),true)
 useBroom(b,'takeBroom',x,z,0)
 returnBroomIfAway(b,24,-15);assert.equal(b.held,false)
 assert.equal(createBroom().collected,0)
})

test('the same broom moves, landed litter remains sweepable, airborne stays and the next wave returns',()=>{
 const m=new MeshBasicMaterial(),l=yardLitter(m),b=createBroom(),c=new PerspectiveCamera()
 const brush=l.mesh.getObjectByName('CourtBroom'),floor=deckHeight
 c.position.set(29.65,1.7+floor,5.1);c.updateMatrixWorld()
 const update=(t)=>{l.broomFrame(b,c,t,true,false);l.update(t,false)}
 const point=(i)=>{const a=l.mesh.geometry.attributes.position
  return {x:a.getX(i*36+16),y:a.getY(i*36+16),z:a.getZ(i*36+16)}}
 const start=brush.position.clone()
 update(0);assert.ok(brush.position.equals(start))
 assert.ok(useBroom(b,'takeBroom',29.65,5.1,0,0)); update(.01)
 assert.ok(brush.position.distanceTo(start)>.3)
 // Try sweeping wave 0 while it is still several metres overhead.
 const d=fallout[0],endX=d.x+d.dx,endZ=d.z+d.dz,t=d.delay+.55,air=[0,0,0]
 assert.ok(falloutAt(0,t,air));c.position.set(air[0],1.7+floor,air[2]+1.15)
 c.updateMatrixWorld();useBroom(b,'sweep',c.position.x,c.position.z,0,10);update(t);update(t+.12)
 assert.ok(point(0).y>2);assert.equal(b.collected,0)
 // Even after the coasting animation has finished the same wrapper stays on the deck.
 const late=d.delay+d.fall+d.coast+1.5
 c.position.set(endX,1.7+floor,endZ+1.05);c.updateMatrixWorld();update(late)
 assert.ok(point(0).y>-.01 && point(0).y<.25)
 useBroom(b,'sweep',c.position.x,c.position.z,0,1000);update(late+.01);update(late+.15);update(late+.52)
 assert.equal(point(0).y,-3);assert.ok(b.collected>=1)
 update(falloutPeriod+d.delay+.7);assert.ok(point(0).y>2)
 const fresh=createBroom();l.broomFrame(fresh,c,0,true,false);l.update(0,false)
 assert.ok(brush.position.equals(start));assert.equal(fresh.collected,0)
 l.mesh.traverse(o=>o.geometry?.dispose());m.dispose()
})
