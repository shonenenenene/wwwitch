import { PerspectiveCamera, Vector3 } from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { droneView, flightDuration, landingDuration, orbitPeriod, jacketTarget, lifeTarget, placeAtDeployment, deploymentCloud } from '../src/intro/flight.ts'
import { cabin, porch } from '../src/shaft/home.ts'
import { homeX, homeZ, deckHeight, starterFloor } from '../src/shaft/starter.ts'
import { neutral, spawn, step } from '../src/shaft/motion.ts'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} vs ${b}`)
const eyeKeys=['x','y','z','yaw','pitch','fov']
test('both scan targets remain in frame throughout the approach and idle loop',()=>{
  for(const aspect of [.45,.75,1,1.05,1.4,1.78,2.4]){
    const portrait=aspect<=1
    for(let i=0;i<=120;i++){
      const t=orbitPeriod*i/120,v=droneView(t,portrait,false,0,aspect)
      const camera=new PerspectiveCamera(v.fov,aspect)
      camera.position.set(v.x,v.y,v.z)
      camera.rotation.set(v.pitch,v.yaw,0,'YXZ')
      camera.updateMatrixWorld()
      for(const subject of [lifeTarget,jacketTarget]){
        const p=new Vector3().copy(subject).project(camera)
        assert.ok(Math.abs(p.x)<.8 && Math.abs(p.y)<.45 && Math.abs(p.z)<1)
      }
      assert.ok(v.y>deckHeight+5 && v.y<deckHeight+14)
      assert.equal(v.found,t>=flightDuration)
    }
    for(const k of eyeKeys)close(droneView(0,portrait)[k],droneView(orbitPeriod,portrait)[k])
    assert.deepEqual(droneView(0,portrait,true),droneView(20,portrait,true))
  }
})

test('deploy can be pressed at any orbital phase; the only camera cut is fully black',()=>{
  for(const t of [.2,flightDuration+5,orbitPeriod*.76])for(const portrait of [false,true]){
    const initial=droneView(t,portrait),sample=s=>droneView(t,portrait,false,s)
    for(const k of eyeKeys)close(initial[k],sample(.12)[k])
    let switched=false, covered=0, falling=0
    for(let i=1;i<=180;i++){
      const v=sample(landingDuration*i/180),p=sample(landingDuration*(i-1)/180)
      if(v.blackout===1)covered++
      if(Math.hypot(v.x-p.x,v.z-p.z)>1){switched=true;assert.equal(v.blackout,1);assert.equal(p.blackout,1)}
      if(switched && v.blackout===0 && v.y>deckHeight+2.7 && v.y<p.y)falling++
      assert.ok(v.y>deckHeight+1.48)
    }
    assert.ok(switched && covered>12 && falling>10)
    const p=spawn(),input=neutral();placeAtDeployment(p,input)
    const end=sample(landingDuration)
    for(const [a,b] of [[end.x,p.x],[end.y,p.y+1.7],[end.z,p.z],[end.yaw,input.yaw],[end.pitch,input.pitch],[end.fov,74],[end.blackout,0]])close(a,b)
    assert.deepEqual(sample(landingDuration+1),end)
  }
})

test('deployment starts at drone height and passes through light fog on a compact descent',()=>{
  const at=t=>droneView(4,false,false,t)
  const afterCut=at(.49), eyeAtLanding=at(landingDuration).y
  const top=deploymentCloud.y+deploymentCloud.radiusY,bottom=deploymentCloud.y-deploymentCloud.radiusY
  assert.ok(Math.abs(afterCut.y-at(0).y)<1.9)
  assert.ok(afterCut.y-eyeAtLanding>6 && afterCut.y-eyeAtLanding<9)
  assert.ok(landingDuration<2.5)
  assert.equal(at(.3).mist,0)
  const cloud=at(1.08)
  assert.ok(cloud.blackout===0 && cloud.mist>.25 && cloud.mist<.65 && cloud.y>bottom && cloud.y<top)
  assert.equal(at(1.62).mist,0)
  const speed=t=>(at(t-.05).y-at(t+.05).y)/.1
  assert.ok(speed(1.5)>speed(1.05)*1.6)
  assert.equal(at(landingDuration).mist,0)
  assert.equal(droneView(4,false,true,1.05).mist,0)
})

test('the falling robot looks steeply down early, then smoothly levels off before impact',()=>{
  for(const portrait of [false,true]){
    const at=t=>droneView(4,portrait,false,t)
    assert.ok(at(.96).pitch<-.86 && at(.96).pitch> -1.13 && at(.96).blackout===0)
    assert.ok(at(1.55).y>at(landingDuration).y+2 && Math.abs(at(1.55).pitch)<.10)
    close(at(1.68).pitch,0)
    for(let i=1;i<=120;i++){
      const prev=at(.96+(i-1)*.006),next=at(.96+i*.006)
      assert.ok(next.pitch>=prev.pitch && next.pitch-prev.pitch<.026)
    }
  }
})

test('boots land near the gate outside the cabin; walking forward takes the player through its door',()=>{
  const p=spawn(),input=neutral();placeAtDeployment(p,input)
  assert.ok(starterFloor(p.x,p.z) && p.z<homeZ+porch.end-4.5)
  assert.ok(p.x>homeX && p.x<homeX+3.5 && p.grounded)
  input.forward=1
  for(let i=0;i<320 && p.z<homeZ+cabin.front+.8;i++)assert.equal(step(p,input,1/120),false)
  assert.ok(Math.abs(p.x-homeX)<cabin.door && p.z>homeZ+cabin.front+.7)
})
