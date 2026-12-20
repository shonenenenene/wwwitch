import test from 'node:test'
import assert from 'node:assert/strict'
import { upperTransfer } from "../src/shaft/layers/upperTransfer.ts"
import { DoubleSide, Group, Raycaster, MeshBasicMaterial, PerspectiveCamera, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { deckHeight } from '../src/shaft/starter.ts'
import { yardWind } from '../src/shaft/layers/yardWind.ts'
import { gridRestoreView } from '../src/shaft/gridRestoreView.ts'

test('one continuous feeder and its cabin termination fit the fixed restoration shot', () => {
  const finish = new MeshBasicMaterial()
  const { gridSpans } = yardWind(new Batch(), finish, finish.clone(), finish.clone())
  const cable = [gridSpans[3][0], gridSpans[3][1], gridSpans[0][1], gridSpans[2][1]]
  for (const aspect of [16/9, 390/844, 320/780]) {
    const view = gridRestoreView(true, false, aspect)
    assert.ok(view)
    const camera = new PerspectiveCamera(view.fov, aspect, .045, 550)
    camera.position.set(...view.eye)
    camera.lookAt(...view.target)
    camera.updateMatrixWorld(true)
    for (const [x, y, z] of cable) {
      const p = new Vector3(x, y+deckHeight, z).project(camera)
      assert.ok(Math.abs(p.x)<.98 && Math.abs(p.y)<.8 && p.z<1, `${aspect}: ${p.toArray()}`)
    }
  }
})

test('the scene leaves the first-person view alone unless restoring with motion allowed', () => {
  assert.equal(gridRestoreView(false, false, 16/9), null)
  assert.equal(gridRestoreView(true, true, 16/9), null)
})


test('after arc arrival the camera settles closer on the actual trailer and holds through the cut',()=>{
  for(const aspect of [16/9,390/844]){
    const wide=gridRestoreView(true,false,aspect,0)
    const begin=gridRestoreView(true,false,aspect,2.8)
    const move=gridRestoreView(true,false,aspect,3.06)
    const end=gridRestoreView(true,false,aspect,4.65)
    const later=gridRestoreView(true,false,aspect,5.25)
    assert.deepEqual(begin,wide)
    assert.notDeepEqual(move,end)
    assert.deepEqual(end,later)
    const door=new Vector3(25,1.67,.15)
    assert.ok(new Vector3(...end.eye).distanceTo(door)<new Vector3(...wide.eye).distanceTo(door)*.64)
    const camera=new PerspectiveCamera(end.fov,aspect,.045,550)
    camera.position.set(...end.eye);camera.lookAt(...end.target);camera.updateMatrixWorld(true)
    const p=door.project(camera)
    assert.ok(Math.abs(p.x)<.42 && Math.abs(p.y)<.48 && p.z<1)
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
  assert.ok(point(3.35).distanceTo(point(0))<total*.68,'no snap to the close-up')
  assert.ok(point(3.55).distanceTo(point(5.3))>total*.08,'camera still easing towards the trailer')
  assert.ok(point(4.59).distanceTo(point(5.3))<total*.01,'settle on the facade before the cut')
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
  for(const aspect of [.41,390/844,.56,1,1.22,16/9,2.2]){
    let previous=new Vector3(...gridRestoreView(true,false,aspect,0).eye)
    for(let i=1;i<=180;i++){
      const eye=new Vector3(...gridRestoreView(true,false,aspect,2.8+i/90).eye)
      if(eye.equals(previous))continue
      ray.ray.direction.subVectors(eye,previous).normalize()
      ray.far=eye.distanceTo(previous)+.16
      for(const x of [-.14,0,.14])for(const y of [-.14,0,.14]){
        ray.ray.origin.set(previous.x+x,previous.y+y,previous.z)
        assert.equal(ray.intersectObject(group).length,0,[aspect,...eye.toArray()].join(','))
      }
      previous=eye
    }
  }
})
