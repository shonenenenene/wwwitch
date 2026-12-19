import test from 'node:test'
import assert from 'node:assert/strict'
import { MeshBasicMaterial, PerspectiveCamera } from 'three'
import { broomTarget, createBroom, insideSweep, useBroom } from '../src/shaft/yardSweeping.ts'
import { fallout, falloutAt, falloutPeriod, yardLitter } from '../src/shaft/layers/yardLitter.ts'
import { deckHeight, lift } from '../src/shaft/starter.ts'
import { servicePoint } from '../src/shaft/serviceWalk.ts'
import { liftPanel, neutral, reset, spawn, step } from '../src/shaft/motion.ts'
import { aimedYardAction } from '../src/shaft/robotScanner.ts'
import { yardAction } from '../src/shaft/yardActions.ts'

test('take once, sweep opposite ways, drop at your feet away from rack and take the same broom again',()=>{
 const b=createBroom(),x=29.65,z=5.1
 assert.equal(broomTarget(b,x,z,false),null)
 assert.equal(broomTarget(b,29.24,3.54,true),null,'through back wall')
 assert.equal(useBroom(b,'takeBroom',x,z,0,0),true)
 assert.equal(broomTarget(b,x,z,true),'returnBroom')
 assert.equal(useBroom(b,'sweep',32,5.5,0,10,-1,deckHeight,undefined,0,-.96),true)
 assert.equal(b.direction,-1)
 assert.equal(useBroom(b,'sweep',32,5.5,0,200,1,deckHeight,undefined,0,-.96),false)
 assert.ok(insideSweep(b,32,4.27));assert.equal(insideSweep(b,32,6.1),false)
 assert.equal(useBroom(b,'sweep',32,5.5,0,650,1,deckHeight,undefined,0,-.96),true)
 assert.equal(b.direction,1)
 // The broom is not tethered to the island; the access road is a valid resting place.
 assert.equal(broomTarget(b,24,-15,true,0),'dropBroom')
 assert.equal(broomTarget(b,24,-15,false,0),null)
 assert.ok(useBroom(b,'dropBroom',24,-15,.4,900,1,0))
 assert.equal(b.held,false);assert.ok(b.drop)
 assert.ok(Math.hypot(b.drop.x-24,b.drop.z+15)<1.5)
 assert.equal(b.drop.y,0)
 assert.equal(broomTarget(b,x,z,true),null,'no ghost at old rack')
 assert.equal(broomTarget(b,b.drop.x,b.drop.z,true,-3),null,'not through floors')
 assert.equal(broomTarget(b,b.drop.x,b.drop.z,true,0),'takeBroom')
 assert.equal(useBroom(b,'sweep',24,-15,0,1800),false)
 assert.ok(useBroom(b,'takeBroom',b.drop.x,b.drop.z,0,2000,1,0))
 assert.equal(b.drop,null);assert.equal(b.held,true)
 assert.equal(createBroom().drop,null)
})

test('drops stay on this floor, before walls and ledges; a checkpoint resets the one physical broom',()=>{
 const p=spawn(),b=p.broom
 b.held=true;Object.assign(p,{x:26,y:deckHeight,z:4.48,grounded:true})
 assert.ok(useBroom(b,'dropBroom',p.x,p.z,0,0,-1,p.y))
 assert.ok(b.drop.z>=3.9,'the parked broom does not pass through the cabin back wall')
 assert.equal(aimedYardAction(yardAction(p),p,{yaw:Math.PI,pitch:0}),null,'even a dropped broom must be in view')
 const [x,y,z]=servicePoint(4,0,6)
 b.held=true;Object.assign(p,{x,y,z})
 assert.equal(yardAction(p),'dropBroom')
 assert.ok(useBroom(b,'dropBroom',x,z,.4,100,-1,y))
 assert.equal(b.drop.y,y)
 assert.equal(broomTarget(b,b.drop.x,b.drop.z,true,y),'takeBroom')
 assert.equal(broomTarget(b,b.drop.x,b.drop.z,true,deckHeight),null)
 const n=neutral();Object.assign(p,{x:0,z:-lift.center,y:0,grounded:true})
 b.held=true
 for(let i=0;i<600;i++)step(p,n,1/120)
 assert.equal(p.liftProgress,0,'riding never silently steals a carried broom')
 assert.ok(useBroom(b,'dropBroom',p.x,p.z,0,200,-1,p.y))
 assert.notEqual(liftPanel(p),null)
 reset(p,n,0)
 assert.equal(p.broom.held,false);assert.equal(p.broom.drop,null)
})

test('a spent switch cannot swallow a dropped broom; a broom does not steal focus from an upright display',()=>{
 const p=spawn(),[x,y,z]=servicePoint(4,0,6)
 Object.assign(p,{x,y,z});p.broom.drop={x,y,z:z-.9,yaw:0}
 assert.equal(aimedYardAction(null,p,{yaw:0,pitch:-1.1}),'takeBroom')
 Object.assign(p,{x:23.4,y:deckHeight,z:2.4})
 p.broom.drop={x:p.x,y:p.y,z:p.z-.9,yaw:0}
 const dx=22.312-p.x,dz=.56-p.z
 const deskAim={yaw:Math.atan2(-dx,-dz),pitch:Math.atan2(1.82-p.y-1.7,Math.hypot(dx,dz))}
 assert.equal(yardAction(p),'desk')
 assert.equal(aimedYardAction(yardAction(p),p,deskAim),'desk')
 assert.equal(aimedYardAction(yardAction(p),p,{yaw:0,pitch:-1.15}),'takeBroom')
})
test('airborne sheets are ignored and a swept pile survives the next shower',()=>{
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
 c.updateMatrixWorld();useBroom(b,'sweep',c.position.x,c.position.z,0,10,-1,deckHeight,undefined,0,-.96);update(t);update(t+.12)
 assert.ok(point(0).y>2);assert.equal(b.collected,0)
 // Even after the coasting animation has finished the same wrapper stays on the deck.
 const late=d.delay+d.fall+d.coast+1.5
 c.position.set(endX,1.7+floor,endZ+1.05);c.updateMatrixWorld();update(late)
 assert.ok(point(0).y>-.01 && point(0).y<.25)
 useBroom(b,'sweep',c.position.x,c.position.z,0,1000,-1,deckHeight,undefined,0,-.96);update(late+.01);update(late+.15);update(late+.52)
 assert.ok(b.collected>=1)
 update(late+1.6)
 const pile=point(0)
 assert.ok(pile.y>0 && pile.y<.14 && pile.x<endX-.4)
 update(falloutPeriod+d.delay+.7);assert.deepEqual(point(0),pile)
 const fresh=createBroom();l.broomFrame(fresh,c,0,true,false);l.update(0,false)
 assert.ok(brush.position.equals(start));assert.equal(fresh.collected,0)
 l.mesh.traverse(o=>o.geometry?.dispose());m.dispose()
})
