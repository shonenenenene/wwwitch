import test from 'node:test'
import assert from 'node:assert/strict'
import { broomRacks,createBroom,useBroom } from '../src/shaft/yardSweeping.ts'
import { sweptLitter } from '../src/shaft/layers/sweptLitter.ts'
import { deckHeight } from '../src/shaft/starter.ts'
import { cleanliness } from '../src/gameplayHud.ts'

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
 pool.reset(0,b.cleanup)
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
 assert.equal(b.cleanup.removed.size,0,'moving the same pile does not clean the platform')
})

test('a sheet flutters below an open edge before removal',()=>{
 const pool=sweptLitter(1)
 const b={...createBroom(),held:true}
 pool.reset(0,b.cleanup)
 assert.ok(useBroom(b,'sweep',24,10.28,Math.PI,0,1,deckHeight,undefined,0,-1.04))
 assert.ok(b.sweepAt)
 const sample=()=>pool.sample(0,0,24,11.28,true,false,b,-.432,.432)
 sample();pool.advance(.8)
 const air=sample()
 assert.ok(air.falling && air.lift<-.2 && air.amount===1)
 assert.equal(b.cleanup.removed.size,1,'award the drop without waiting for despawn')
 pool.advance(3);pool.advance(6)
 assert.equal(sample().amount,0)
 pool.sample(0,1,24,11.28,true,false,b,-.432,.432)
 pool.advance(7)
 assert.equal(b.cleanup.removed.size,1,'a repeated wind slot cannot farm progress')
})

test('Airborne wrappers clear the upper metre-high rail and drop outside the deck',()=>{
 const b={...createBroom(),rack:1,held:true,blowing:true,x:30,y:deckHeight,z:4,yaw:-Math.PI/2,airPitch:-.36}
 for(const fps of [30,60,120]){
   const pool=sweptLitter(1)
   pool.reset(0,b.cleanup)
   let r
   for(let i=1;i<=fps*3;i++){
     pool.advance(i/fps)
     r=pool.sample(0,0,33,4,true,false,b,0,0)
     if(r.x>=2.4 && r.x<=2.9)assert.ok(r.lift>1.05)
   }
   assert.ok(r.falling && r.x>6)
   assert.deepEqual([...b.cleanup.removed],[0])
 }
})

test('cleanliness reaches 100% at four fifths, stays full and resets on a new run',()=>{
 const pool=sweptLitter(348),b=createBroom()
 pool.reset(0,b.cleanup)
 assert.deepEqual(cleanliness(b.cleanup),{cleared:0,target:279,percent:0})
 for(let i=0;i<278;i++)b.cleanup.removed.add(i)
 assert.ok(cleanliness(b.cleanup).percent<100)
 b.cleanup.removed.add(278)
 assert.equal(cleanliness(b.cleanup).percent,100)
 b.cleanup.removed.add(279)
 assert.equal(cleanliness(b.cleanup).percent,100)
 const sample=id=>pool.sample(id,-1,24,9,true,false,undefined,0,0).amount
 pool.reset(1,b.cleanup)
 assert.equal(sample(279),0)
 assert.equal(sample(280),1)
 pool.reset(2,createBroom().cleanup)
 assert.equal(sample(279),1)
})

test('Charged sweeps lift and propel paper to the selected side',()=>{
 for(const direction of [-1,1]){
   const stroke=force=>{
     const pool=sweptLitter(1),b={...createBroom(),x:32,z:5.5,sweepAt:1,strokes:1,direction,force}
     const sample=()=>pool.sample(0,0,32,4.5,true,false,b,-.432,.432)
     sample();pool.advance(.34)
     return sample()
   }
   const tap=stroke(0),full=stroke(1)
   assert.ok(full.lift>tap.lift+.72 && direction*(full.x-tap.x)>1)
 }
})

test('overlapping sweep settles onto measured layers, then the pile can be swept again',()=>{
  const pool=sweptLitter(10),b={...createBroom(),x:32,z:5.5,sweepAt:1,strokes:1,direction:1}
  const batch=()=>Array.from({length:10},(_,i)=>pool.sample(i,0,31.58+i*.09,4.5,true,i%3===0,b,-.432,.432))
  batch()
  pool.advance(1.6)
  const heap=batch()
  assert.ok(Math.max(...heap.map(p=>p.lift))>.13)
  assert.ok(heap.some(p=>p.lift===0) && heap.some(p=>Math.abs(p.flip)>.06))
  pool.advance(3)
  assert.deepEqual(batch(),heap)
  Object.assign(b,{x:32.72,z:5.26,direction:-1,force:1,strokes:2})
  batch()
  pool.advance(3.21)
  assert.ok(batch().filter((p,i)=>p.x<heap[i].x-.4 && p.lift>.33).length>=6)
})
