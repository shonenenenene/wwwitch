import test from 'node:test'
import assert from 'node:assert/strict'
import { createBroom,broomRacks,useBroom,heldToolRelease } from '../src/shaft/yardSweeping.ts'
import { blowerStrength } from '../src/shaft/blowerAir.ts'
import { sweptLitter } from '../src/shaft/layers/sweptLitter.ts'
import { deckHeight as y } from '../src/shaft/starter.ts'
test('a short press does not put down the blower mid-yard; the broom still has its original action',()=>{
  const b=Object.assign(createBroom(),{held:true,rack:1})
  assert.equal(heldToolRelease(b,32,7,y,0),null)
  assert.equal(heldToolRelease(b,32,7,y,.4),'throw')
  b.rack=0
  assert.equal(heldToolRelease(b,32,7,y,0),'dropBroom')
})
test('garage tool can direct air in front, not behind or while pointing skyward',()=>{
 const b=createBroom(),[x,z]=broomRacks[1]
 assert.ok(useBroom(b,'takeBroom',x+.6,z+.6,0))
 Object.assign(b,{x:32,y,z:7,yaw:0,airPitch:-.36,blowing:true})
 assert.ok(blowerStrength(b,32,4)>0)
 assert.equal(blowerStrength(b,32,8),0)
 assert.equal(blowerStrength(b,34.5,4),0)
 b.x=26;assert.equal(blowerStrength(b,26,4),0,'behind a yard machine');b.x=32;
 b.airPitch=.7;assert.equal(blowerStrength(b,32,4),0)
 b.rack=0;b.airPitch=-.36;assert.equal(blowerStrength(b,32,4),0)
})
test('continuous airflow pushes light wrappers farther than tins; releasing stops applying force',()=>{
 const b=Object.assign(createBroom(),{rack:1,held:true,blowing:true,x:32,y,z:7,yaw:0,airPitch:-.36})
 const litter=sweptLitter(2);litter.reset(0)
 let light,tin
 for(let i=1;i<=30;i++){litter.advance(i/60);light=litter.sample(0,0,32,4,true,false,b,0,0);tin=litter.sample(1,0,32,4,true,true,b,0,0)}
 assert.ok(light.z<-.4);assert.ok(light.z<tin.z)
 b.blowing=false;assert.equal(blowerStrength(b,32,4),0)
 const z0=light.z
 for(let i=31;i<=60;i++){litter.advance(i/60);light=litter.sample(0,0,32,4,true,false,b,0,0)}
 const drift=Math.abs(light.z-z0)
 assert.ok(drift>0 && drift<.65,'paper coasts a short distance when released')
 const z1=light.z
 for(let i=61;i<=90;i++){litter.advance(i/60);light=litter.sample(0,0,32,4,true,false,b,0,0)}
 assert.ok(Math.abs(light.z-z1)<drift*.12,'slows rather than continually accelerating')
})