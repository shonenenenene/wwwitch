import test from 'node:test'
import assert from 'node:assert/strict'
import { upperTransfer } from "../src/shaft/layers/upperTransfer.ts"
import { DoubleSide, Group, Raycaster, MeshBasicMaterial, PerspectiveCamera, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { deckHeight } from '../src/shaft/starter.ts'
import { towerFeeds } from '../src/shaft/layers/transmissionTower.ts'
import { gridRestoreView } from '../src/shaft/gridRestoreView.ts'
import { turnToGridTrip } from '../src/shaft/introCameraCue.ts'

test('the blackout turns in place by the short arc and leaves the new heading under player control',()=>{
  for(const reduced of [false,true])for(const dt of [1/120,.1]){
    for(const [x,z,yaw,pitch,tx,tz] of [
      [30.32,-5.17,-2.56,-.19,25,.15],
      [23.14,2.38,.46,-.25,22.55,1.12],
    ]){
      const feet=Object.freeze({x,y:deckHeight,z}), look={yaw,pitch}
      const target=Math.atan2(x-tx,z-tz)
      const delta=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw))
      turnToGridTrip(look,feet,0,0,reduced)
      assert.deepEqual(look,{yaw,pitch})
      for(let t=0;t<2.35;t+=dt){
        const prev=look.yaw
        turnToGridTrip(look,feet,t,t+dt,reduced)
        assert.ok(Math.abs(look.yaw-prev)<.34)
        assert.ok((look.yaw-prev)*delta>=-1e-10)
      }
      assert.ok(Math.abs(look.yaw-yaw-delta)<1e-6)
      assert.ok(look.pitch>0 && look.pitch<.3)
      look.yaw+=.15
      const manual={...look}
      turnToGridTrip(look,feet,2,2.1,reduced)
      assert.deepEqual(look,manual)
    }
  }
})

const screens=[.38,320/780,390/844,.56,.78,1,1.22,16/9,2.2]
const carts=[{x:31,z:-4.14},{x:22,z:-7}]
function frame(aspect,age,cart){
  const view=gridRestoreView(true,false,aspect,age,cart)
  const camera=new PerspectiveCamera(view.fov,aspect,.045,550)
  camera.position.set(...view.eye)
  camera.lookAt(...view.target)
  camera.updateMatrixWorld(true)
  return camera
}

test('the pylon, door and a window stay in the low restoration shot as power comes on',()=>{
  const tower=new Vector3().fromArray(towerFeeds[0]).lerp(new Vector3(...towerFeeds[1]),.5)
  tower.y=14
  for(const [side,cart] of carts.entries())for(const aspect of screens){
    for(const age of [.6,1.6,2.8,3.35,3.65,4.2,5.2]){
      const cam=frame(aspect,age,cart)
      const door=new Vector3(25,1.67,.15).project(cam)
      const window=new Vector3(side?27:23,1.95,.15).project(cam)
      const mast=tower.clone().project(cam)
      for(const pt of [door,window,mast]){
        assert.ok(Math.abs(pt.x)<.98 && Math.abs(pt.y)<.8 && pt.z<1,[side,aspect,age,...pt.toArray()].join(','))
      }
      assert.ok(Math.abs(door.x)<.43 && mast.y>door.y+.2)
      assert.ok(cam.position.y>deckHeight+.8 && cam.position.y<deckHeight+1.25)
    }
  }
})

test('the scene leaves the first-person view alone unless restoring with motion allowed', () => {
  assert.equal(gridRestoreView(false, false, 16/9), null)
  assert.equal(gridRestoreView(true, true, 16/9), null)
})


test('the camera approaches the open door throughout the power surge, then holds',()=>{
  for(const cart of carts)for(const aspect of screens){
    const sample=age=>gridRestoreView(true,false,aspect,age,cart)
    const door=new Vector3(25,1.67,.15)
    const distance=age=>new Vector3(...sample(age).eye).distanceTo(door)
    assert.ok(distance(0)<11 && distance(5)<7)
    assert.ok(distance(2.8)<distance(0)-.7)
    assert.ok(distance(3.6)<distance(2.8) && distance(5)<distance(3.6))
    assert.deepEqual(sample(5.2),sample(6.6))
    assert.deepEqual(sample(3.35).eye,gridRestoreView(true,false,16/9,3.35,cart).eye)
  }
})

test('feeding shot returns to the player under a brief black cover, reduced motion remains direct',async()=>{
  const {gridReturn}=await import('../src/shaft/introCameraCue.ts')
  const duration=5.5
  assert.deepEqual(gridReturn(2.8,duration,false),{picture:'trailer',shade:0})
  assert.deepEqual(gridReturn(duration-.44,duration,false),{picture:'trailer',shade:1})
  assert.deepEqual(gridReturn(duration-.365,duration,false),{picture:'player',shade:1})
  assert.deepEqual(gridReturn(duration,duration,false),{picture:'player',shade:0})
  assert.deepEqual(gridReturn(3,duration,true),{picture:'player',shade:0})
})

test('upper panel cue eases aim and zoom to the real sparking right feed, without changing feet',async()=>{
  const {createFeederLook,feederTarget,cabinetTarget,feederWeight}=await import('../src/shaft/introCameraCue.ts')
  const camera=new PerspectiveCamera(74,.55,.045,550)
  camera.position.set(31.3,2.24,1.1);camera.rotation.y=-1.52
  const orient=camera.quaternion.clone(), eye=camera.position.clone()
  const cue=createFeederLook(),total=6.8
  assert.equal(cue(camera,0,total,74),74)
  assert.ok(feederWeight(.6,total)>0 && feederWeight(.6,total)<1)
  cue(camera,.85,total,74)
  assert.ok(cabinetTarget.clone().sub(eye).normalize().dot(camera.getWorldDirection(new Vector3()))>.999)
  camera.quaternion.copy(orient)
  assert.equal(cue(camera,2.60,total,74),45)
  assert.deepEqual(camera.position.toArray(),eye.toArray())
  assert.ok(feederTarget.clone().sub(eye).normalize().dot(camera.getWorldDirection(new Vector3()))>.999)
  camera.quaternion.copy(orient)
  assert.equal(cue(camera,total,total,74),74)
  assert.ok(camera.quaternion.angleTo(orient)<1e-6)
})


test('the service lantern frames its actual glass and hands the unchanged body camera back',async()=>{
  const {createServiceLanternLook}=await import('../src/shaft/introCameraCue.ts')
  const {lanternSite}=await import('../src/shaft/serviceWalk.ts')
  const camera=new PerspectiveCamera(74,.55)
  camera.position.set(lanternSite.x+1.5,lanternSite.y+1.7,lanternSite.z)
  const eye=camera.position.clone(), base=camera.quaternion.clone()
  const look=createServiceLanternLook(), input={yaw:0,pitch:0}
  assert.equal(look.frame(camera,.45,true,false,74,input),62)
  assert.deepEqual(camera.position.toArray(),eye.toArray())
  const target=new Vector3(lanternSite.x,lanternSite.y+1.10,lanternSite.z)
  assert.ok(camera.getWorldDirection(new Vector3()).dot(target.sub(eye).normalize())>.999)
  camera.quaternion.copy(base)
  assert.equal(look.frame(camera,.50,false,false,74,input),74)
  assert.ok(camera.quaternion.angleTo(base)<1e-6)
})

test('restoration camera is still easing in while the lights rise and stops before blackout',()=>{
  const aspect=16/9
  const sceneAt=age=>gridRestoreView(true,false,aspect,age)
  const point=age=>new Vector3(...sceneAt(age).eye)
  const total=point(0).distanceTo(point(5.3))
  assert.ok(point(2.8).distanceTo(point(0))<total*.68,'no snap to the close-up')
  assert.ok(point(3.55).distanceTo(point(5.3))>total*.08,'camera still easing towards the trailer')
  assert.ok(point(5.06).distanceTo(point(5.3))<total*.01,'settle on the facade before the cut')
})

test('restoration eases into the wide shot before the arc reaches the gantry',async()=>{
  const {gridReturn}=await import('../src/shaft/introCameraCue.ts')
  const duration=6.7
  assert.deepEqual(gridReturn(0,duration,false),{picture:'player',shade:0})
  assert.deepEqual(gridReturn(.265,duration,false),{picture:'trailer',shade:1})
  assert.ok(gridReturn(.42,duration,false).shade>0 && gridReturn(.42,duration,false).shade<1)
  assert.deepEqual(gridReturn(.60,duration,false),{picture:'trailer',shade:0})
})

test('The restoration camera and near plane clear the arch in landscape and portrait',()=>{
  const geometry=new Batch(),group=new Group()
  upperTransfer({stone:geometry,metal:geometry})
  geometry.attach(group,new MeshBasicMaterial({side:DoubleSide}))
  group.updateMatrixWorld(true)
  const ray=new Raycaster()
  // A sphere enclosing all four near-plane corners also covers changes of
  // orientation between samples. Test both sides of the actual gantry.
  for(const cart of carts){
    let previous=new Vector3(...gridRestoreView(true,false,1,0,cart).eye)
    for(let i=1;i<=180;i++){
      const age=i/30
      const eye=new Vector3(...gridRestoreView(true,false,1,age,cart).eye)
      for(const aspect of screens){
        const {fov}=gridRestoreView(true,false,aspect,age,cart)
        const h=.045*Math.tan(fov*Math.PI/360)
        assert.ok(Math.hypot(.045,h,h*aspect)<.14)
      }
      assert.ok(eye.y>deckHeight+.14 && eye.z> -10.6 && eye.z< -4)
      assert.ok(Math.hypot(eye.x-cart.x,eye.z-cart.z)>2.25)
      if(eye.equals(previous))continue
      ray.ray.direction.subVectors(eye,previous).normalize()
      ray.far=eye.distanceTo(previous)+.16
      for(const x of [-.14,0,.14])for(const y of [-.14,0,.14]){
        ray.ray.origin.set(previous.x+x,previous.y+y,previous.z)
        assert.equal(ray.intersectObject(group).length,0,eye.toArray().join(','))
      }
      previous=eye
    }
  }
})
