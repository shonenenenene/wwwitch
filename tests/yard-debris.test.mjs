import test from 'node:test'
import assert from 'node:assert/strict'
import { broomRacks,createBroom,useBroom } from '../src/shaft/yardSweeping.ts'
import { sweptLitter } from '../src/shaft/layers/sweptLitter.ts'
import { deckHeight } from '../src/shaft/starter.ts'

test('taking each broom leaves the other at its own drop',()=>{
 const b=createBroom()
 const take=([x,z])=>assert.ok(useBroom(b,'takeBroom',x,z,0,0))
 take(broomRacks[0])
 assert.ok(useBroom(b,'dropBroom',32,5.5,0,0))
 const first=b.drop
 take([broomRacks[1][0]+.68,broomRacks[1][1]+.6])
 assert.equal(b.spareDrop,first)
 assert.ok(useBroom(b,'dropBroom',22,6,0,0))
 const second=b.drop
 take([first.x,first.z])
 assert.equal(b.rack,0);assert.equal(b.spareDrop,second)
})

test('paper and metal converge, settle and can be pushed again',()=>{
 const pool=sweptLitter(2),b={...createBroom(),x:32,z:5.5,sweepAt:1,strokes:1,direction:1}
 const sample=i=>pool.sample(i,0,31.7+i*.6,4.5,true,i===1,b,-.432,.432)
 pool.strike(b)
 sample(0);sample(1)
 assert.equal(pool.takeSound(),7);assert.equal(pool.takeSound(),0)
 pool.advance(1.6)
 const a=sample(0),c=sample(1)
 assert.ok(Math.abs(a.x-c.x-.6)<.25)
 assert.equal(b.collected,2)
 pool.advance(3)
 assert.deepEqual(sample(0),a)
 b.strokes++;b.x=31.7+a.x;b.z=5.5+a.z
 sample(0);pool.advance(4.5)
 assert.ok(sample(0).x>a.x+.55)
 assert.equal(b.collected,3)
})

test('a sheet flutters below an open edge before removal',()=>{
 const pool=sweptLitter(1)
 const b={...createBroom(),held:true}
 assert.ok(useBroom(b,'sweep',24,10.28,Math.PI,0,1,deckHeight,undefined,0,-1.04))
 assert.ok(b.sweepAt)
 const sample=()=>pool.sample(0,0,24,11.28,true,false,b,-.432,.432)
 sample();pool.advance(.8)
 const air=sample()
 assert.ok(air.falling && air.lift<-.2 && air.amount===1)
 pool.advance(3);pool.advance(6)
 assert.equal(sample().amount,0)
})
