import test from 'node:test'
import assert from 'node:assert/strict'
import { neutral, spawn, step } from '../src/shaft/motion.ts'
import { end, routeAt } from '../src/shaft/route.ts'
import { dollSite, lanternSite, nearServicePanel, serviceFloorHeight } from '../src/shaft/serviceWalk.ts'
import { createLanternTravel, finalLantern, returnToTower } from '../src/shaft/returnLantern.ts'
import { yardAction } from '../src/shaft/yardActions.ts'

function atLamp() {
  const p=spawn(15)
  return Object.assign(p,{x:finalLantern.x,y:finalLantern.y,z:finalLantern.z+1})
}

test('the lantern stands on the centreline with space to walk around it to the railing',()=>{
  const s=-finalLantern.z, lane=routeAt(s)
  assert.equal(finalLantern.x,lane.x)
  assert.ok(Math.abs(Math.cos(finalLantern.yaw))<1e-8,'the offset post and shade lie along the axis')
  assert.ok(end+7-s>4 && end+7-s<7)
  const p=spawn(15), input=neutral()
  input.forward=1
  for(let i=0;i<6*120;i++)step(p,input,1/120)
  assert.ok(-p.z<s-.43 && -p.z>s-.8,'the model has a small solid base')
  assert.equal(yardAction(p),'returnLantern')
  input.side=1
  for(let i=0;i<3*120;i++)step(p,input,1/120)
  assert.ok(-p.z>end+6.9 && p.grounded,'the terrace remains walkable past the lantern')
  assert.equal(yardAction(p),null)
  assert.equal(p.liftProgress,1,'walking in range does not teleport')
})
test('fade eases to black before travel, then reveals the destination only once',()=>{
  const travel=createLanternTravel()
  assert.equal(travel.frame(0),null)
  assert.equal(travel.start(),true)
  assert.equal(travel.start(),false)
  const frames=[]
  for(let i=0;i<120 && travel.active;i++)frames.push(travel.frame(1/120))
  const changes=frames.map((f,i)=>f.relocate?i:-1).filter(i=>i>=0)
  assert.equal(changes.length,1)
  const [cut]=changes
  assert.ok(cut>2)
  assert.ok(frames[0].opacity>0 && frames[0].opacity<.1)
  assert.equal(frames[cut-1].opacity,1,'even the previous frame is fully dark')
  assert.equal(frames[cut].opacity,1)
  assert.equal(frames[cut+1].opacity,1)
  assert.ok(frames.slice(1,cut).every((f,i)=>f.opacity>=frames[i].opacity))
  assert.ok(frames.slice(cut+1).every((f,i)=>f.opacity<=frames[cut+i].opacity))
  assert.deepEqual(frames.at(-1),{opacity:0,relocate:false,finished:true})
  assert.equal(travel.frame(1),null)
})
test('cancelled travel never moves the player or carries its black phase into a restart',()=>{
  const travel=createLanternTravel()
  travel.start()
  assert.equal(travel.frame(.16).relocate,false)
  travel.cancel()
  assert.equal(travel.active,false)
  assert.equal(travel.frame(1),null)
  assert.equal(travel.start(),true)
  assert.ok(travel.frame(.03).opacity<.04)
})
test('the last terrace lantern cannot be used from another floor or beyond its reach',()=>{
  const p=atLamp(), input=neutral()
  assert.equal(finalLantern.y,routeAt(-finalLantern.z).y)
  assert.equal(yardAction(p),'returnLantern')
  for(let i=0;i<60;i++)step(p,input,1/60)
  assert.equal(yardAction(p),'returnLantern')
  for(const off of [{z:finalLantern.z+6},{x:finalLantern.x+4},{y:p.y+3},{grounded:false}]){
    const far=Object.assign(atLamp(),off), before={...far}
    assert.notEqual(yardAction(far),'returnLantern')
    assert.equal(returnToTower(far,input),false)
    assert.deepEqual(far,before)
  }
})
test('using the lantern once lands safely beside its twin without changing the existing yard',()=>{
  for(const on of [false,true]){
    const p=atLamp(), input=Object.assign(neutral(),{run:true,jump:true,forward:1,side:1,waterBoost:true,liftPanel:true})
    p.cart.x+=.6; p.broom.collected=4; p.serviceLamp=on; p.vx=2; p.vy=-3
    const {cart,broom}=p
    assert.equal(returnToTower(p,input),true)
    assert.equal(p.cart,cart); assert.equal(p.broom,broom); assert.equal(p.serviceLamp,on)
    const dist=Math.hypot(p.x-lanternSite.x,p.z-lanternSite.z)
    assert.ok(dist>1.3 && dist<2.8)
    assert.equal(serviceFloorHeight(p.x,p.z),p.y); assert.equal(nearServicePanel(p),false)
    assert.ok((-Math.sin(input.yaw)*(dollSite.x-p.x)-Math.cos(input.yaw)*(dollSite.z-p.z))>0)
    assert.equal(p.checkpoint,0); assert.equal(p.liftProgress,0)
    assert.ok(p.grounded && !p.falling && !p.vx && !p.vy && !p.vz)
    assert.ok(!input.forward && !input.side && !input.run && !input.jump && !input.waterBoost && input.liftPanel)
    assert.equal(returnToTower(p,input),false)
    for(let i=0;i<120;i++)assert.equal(step(p,input,1/120),false)
    assert.equal(p.y,serviceFloorHeight(p.x,p.z)); assert.ok(p.grounded)
  }
})
