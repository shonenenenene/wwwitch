import test from 'node:test'
import assert from 'node:assert/strict'
import {broomRacks, broomBalance,broomHalfWidth,broomLength,broomRadius,broomTarget,createBroom,createBroomHold,insideSweep,stepBroom,useBroom } from '../src/shaft/yardSweeping.ts'
import { collideBroom } from '../src/shaft/broomCollision.ts'
import { deckHeight as y,homeX,starterFloor } from '../src/shaft/starter.ts'

function loaded(){const b=createBroom();b.held=true;return b}
function sample(b){
  let count=0,minX=Infinity,maxX=-Infinity,minY=Infinity,top=-Infinity
  while(b.flight&&count++<360){
    minX=Math.min(minX,b.flight.x);maxX=Math.max(maxX,b.flight.x)
    minY=Math.min(minY,b.flight.y);top=Math.max(top,b.flight.y);stepBroom(b,1/120)
  }
  assert.ok(b.drop);assert.equal(b.flight,null);assert.equal(b.held,false)
  return {rest:b.drop,minX,maxX,minY,top}
}
test('tap returns by its old rack; holding makes a throw on release rather than returning',()=>{
 const b=loaded(),hold=createBroomHold(),x=29.65,z=5.1
 assert.equal(broomTarget(b,x,z,true),'returnBroom')
 assert.ok(hold.begin('key',b,100))
 assert.equal(hold.finish('key',b,220),0)
 assert.ok(useBroom(b,'returnBroom',x,z,0,220,-1,y))
 assert.equal(b.drop,null);assert.equal(b.held,false)
 assert.ok(useBroom(b,'takeBroom',x,z,0,500,-1,y))
 assert.ok(hold.begin('key',b,600))
 hold.update(b,1020)
 assert.ok(b.charge>0);assert.equal(b.flight,null)
 const strength=hold.finish('key',b,1460);assert.equal(strength,1)
 assert.equal(b.charge,0)
 assert.ok(useBroom(b,'throw',x,z,Math.PI,1460,-1,y,undefined,strength))
 assert.equal(b.drop,null);assert.ok(b.flight)
 assert.equal(broomTarget(b,x,z,true),null,'nothing to collect while it is still in the air')
 const {rest}=sample(b);assert.ok(rest.z>z+2)
})
test('keyboard repeat, foreign pointer and cancellation do not throw or modify replacement state',()=>{
 const a=loaded(),b=loaded(),hold=createBroomHold()
 assert.ok(hold.begin(4,a,0));assert.equal(hold.begin(4,a,60),false)
 assert.equal(hold.finish(5,a,700),null)
 hold.update(a,400);assert.ok(a.charge>0)
 hold.cancel()
 assert.equal(hold.finish(4,a,700),null);assert.equal(a.charge,0)
 hold.begin('key',a,1000);assert.equal(hold.finish('key',b,1750),null)
 assert.equal(a.charge,0);assert.equal(b.charge,0);assert.equal(b.flight,null)
})
test('charge changes range; an actual cabin wall deflects the broom',()=>{
 const weak=loaded(),strong=loaded(),x=24,z=-16
 useBroom(weak,'throw',x,z,Math.PI/2,0,-1,0,undefined,.1)
 useBroom(strong,'throw',x,z,Math.PI/2,0,-1,0,undefined,1)
 const a=sample(weak),b=sample(strong)
 assert.ok(a.rest.x-b.rest.x>2)
 // Push against the rear wall, not into the trailer.
 const intoWall=loaded()
 assert.ok(useBroom(intoWall,'throw',26,5,0,0,-1,y,undefined,1))
 assert.ok(sample(intoWall).rest.z>3.9)
})

test('After a rebound the handle and both edges of the fan clear the cabin and its equipment',()=>{
  for(const x of [23,26,29.8])for(const z of [5,7,8])for(const pitch of [-.7,-.3,0]){
    const b=loaded()
    assert.ok(useBroom(b,'throw',x,z,0,0,-1,y,undefined,1,pitch))
    const {rest}=sample(b)
    const center={...rest,y:rest.y+broomRadius},s=Math.sin(rest.yaw),c=Math.cos(rest.yaw)
    const handle=broomLength-broomBalance
    assert.equal(collideBroom(center,handle*s,0,handle*c,.03),null)
    for(const edge of [0,-broomHalfWidth,broomHalfWidth])
      assert.equal(collideBroom(center,c*edge-s*broomBalance,0,-s*edge-c*broomBalance,.021),null)
  }
})

test('velocity follows all three look axes, including near-vertical sky and ground',()=>{
 for(const yaw of [0,.83,Math.PI,-2])for(const pitch of [-1.47,-.61,0,.58,1.47]){
  const b=loaded()
  assert.ok(useBroom(b,'throw',homeX,-5,yaw,0,-1,y,undefined,1,pitch))
  const {vx,vy,vz}=b.flight,v=Math.hypot(vx,vy,vz)
  assert.ok(Math.abs(vx/v+Math.sin(yaw)*Math.cos(pitch))<1e-10)
  assert.ok(Math.abs(vy/v-Math.sin(pitch))<1e-10)
  assert.ok(Math.abs(vz/v+Math.cos(yaw)*Math.cos(pitch))<1e-10)
 }
 const sky=loaded()
 useBroom(sky,'throw',homeX,-5,0,0,-1,y,undefined,1,1.47)
 assert.ok(sample(sky).top>y+3.3)
})
test('real rail height deflects a low throw; high toss leaves the deck rather than hitting a hidden wall',()=>{
 const low=loaded(),high=loaded(),x=34.55,z=5.1
 useBroom(low,'throw',x,z,-Math.PI/2,0,-1,y,undefined,1,-.70)
 const a=sample(low)
 assert.ok(a.rest.x<35.5)
 useBroom(high,'throw',x,z,-Math.PI/2,0,-1,y,undefined,1,.60)
 let crossed=false,bottom=Infinity
 for(let i=0;i<650 && high.flight;i++){
  crossed ||= !starterFloor(high.flight.x,high.flight.z)
  bottom=Math.min(bottom,high.flight.y);stepBroom(high,1/120)
 }
 assert.ok(crossed);assert.ok(bottom<-12);assert.equal(high.flight,null);assert.equal(high.drop,null)
 assert.deepEqual(high.lost,[true,false])
 assert.equal(broomTarget(high,29.65,5.1,true),null)
 const [gx,gz]=broomRacks[1]
 assert.ok(useBroom(high,'takeBroom',gx+.6,gz+.6,0))
 assert.equal(high.rack,1)
 assert.deepEqual(createBroom().lost,[false,false])
})
test('sweep animates on both buttons but only moves nearby trash when the look ray hits the floor',()=>{
 for(const pitch of [.7,0,-.18,-.9]){
  const b=loaded()
  assert.ok(useBroom(b,'sweep',32,5.5,0,2000,1,y,undefined,0,pitch))
  assert.equal(b.strokes,1)
  assert.equal(insideSweep(b,32,4.27),pitch===-.9)
 }
})

test('ground contact settles without a position jump at 120/144/240 Hz and irregular frame timing',()=>{
 const sinks=[]
 for(const steps of [[1/120],[1/144],[1/240],[1/720],[1/155,1/57,.023,1/370]]){
   const b=loaded();useBroom(b,'throw',24,-16,Math.PI/2,0,-1,0,undefined,.62,.18)
   let last=null,i=0
   while(b.flight&&i<steps.length*2400){last={...b.flight};stepBroom(b,steps[i++%steps.length])}
   assert.ok(b.drop,'unsettled at '+steps)
   assert.ok(Math.hypot(last.x-b.drop.x,last.z-b.drop.z)<.024)
   assert.ok(last.y-b.drop.y<.075)
   sinks.push(b.drop.x)
 }
 assert.ok(Math.max(...sinks)-Math.min(...sinks)<.24,String(sinks))
})
