import test from 'node:test'
import assert from 'node:assert/strict'
import {createBroom,stepBroom,useBroom} from '../src/shaft/yardSweeping.ts'
import {deckHeight} from '../src/shaft/starter.ts'
function launch(x=32,z=5.5,yaw=0,pitch=.2,boost=.78){
 const tool=Object.assign(createBroom(),{rack:1,held:true})
 assert.ok(useBroom(tool,'throw',x,z,yaw,0,-1,deckHeight,undefined,boost,pitch))
 return tool
}
test('heavy tool starts alongside the right hand and follows the exact aiming direction',()=>{
 const yaw=.37,pitch=.55,x=32,z=5.5,tool=launch(x,z,yaw,pitch)
 const f=tool.flight
 assert.ok((f.x-x)*Math.cos(yaw)-(f.z-z)*Math.sin(yaw)>.08)
 const before={...f}
 stepBroom(tool,.08)
 assert.equal(tool.flight,f)
 const dx=f.x-before.x,dz=f.z-before.z
 assert.ok(Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))<.001)
 assert.ok(f.y>before.y)
})
test('overhand throw settles on an open deck and remains retrievable without teleporting',()=>{
 const b=launch(32,5.5,0,.30,.34)
 let last
 for(let i=0;i<600&&b.flight;i++){last={...b.flight};stepBroom(b,1/120)}
 assert.ok(b.drop)
 assert.ok(Math.abs(b.drop.x-last.x)<.22 && Math.abs(b.drop.z-last.z)<.22)
 assert.ok(!b.lost[1])
 assert.ok(useBroom(b,'takeBroom',b.drop.x,b.drop.z,0,0,-1,b.drop.y))
})
test('descending release meets the slab; velocity and tumble slow until stable',()=>{
 const b=launch(32,5.5,0,-.5,.20)
 for(let i=0;i<1000&&b.flight;i++){
  const f=b.flight;assert.ok(f.y>=deckHeight+.03)
  stepBroom(b,1/120)
 }
 assert.ok(b.drop)
 assert.equal(b.drop.y,deckHeight)
})
test('a hit on yard furniture slows the tool and finishes rather than locking up',()=>{
 const b=launch(25,7,0,0,1)
 for(let i=0;i<600&&b.flight;i++)stepBroom(b,1/120)
 assert.ok(b.drop)
 assert.ok(b.drop.z>=5.2,'does not pass through the yard machine')
})
test('over the edge the blower is lost; the separate yard broom remains',()=>{
 const b=launch(35,5,-Math.PI/2,.67,1)
 for(let i=0;i<650&&b.flight;i++)stepBroom(b,1/120)
 assert.equal(b.drop,null)
 assert.deepEqual(b.lost,[false,true])
})