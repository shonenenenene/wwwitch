import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { buildGarageBlower, LEFT_GRIP, BLOWER_TRIGGER_TRAVEL, setGarageBlowerTrigger } from '../src/shaft/layers/garageBlower.ts'
import { yardBroomHands } from '../src/shaft/layers/yardBroomHand.ts'

test('nozzle terminates in an open circle coaxial with the straight extension',()=>{
  const mesh=buildGarageBlower().children[0]
  const p=mesh.geometry.attributes.position
  const circles=new Map()
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i)
    for(const depth of [-.525,-.603,-.687])if(Math.abs(z-depth)<.00001){
      const xy=[p.getX(i),p.getY(i)+.087], radius=Math.round(Math.hypot(...xy)*10000)
      if(!circles.has(depth))circles.set(depth,new Set())
      circles.get(depth).add(radius)
    }
  }
  assert.deepEqual([...circles.get(-.525)],[330])
  assert.deepEqual([...circles.get(-.603)],[330])
  assert.deepEqual([...circles.get(-.687)].sort(),[278,330])
})

test('trigger compresses on the same batched mesh, leaving the body still',()=>{
  const model=buildGarageBlower(), mesh=model.children[0]
  assert.equal(model.children.length,1)
  const flex=mesh.geometry.morphAttributes.position[0]
  assert.ok(mesh.geometry.morphTargetsRelative)
  const moving=[]
  for(let i=0;i<flex.count;i++)if(flex.getZ(i))moving.push([mesh.geometry.attributes.position.getZ(i),flex.getZ(i)])
  assert.ok(moving.length>12 && moving.length<flex.count*.15)
  assert.ok(moving.every(([z,dz])=>z>-.075&&z<.025&&Math.abs(dz-BLOWER_TRIGGER_TRAVEL)<.00001))
  setGarageBlowerTrigger(model,1)
  assert.equal(mesh.morphTargetInfluences[0],1)
  setGarageBlowerTrigger(model,0)
  assert.equal(mesh.morphTargetInfluences[0],0)
})

test('garage pressure articulates only the right index, then resets for the broom',()=>{
  const hands=yardBroomHands(),camera=new PerspectiveCamera()
  const position=new Vector3(),q=new Quaternion()
  const right=hands.rig.getObjectByName('BroomFingersRight').children[0]
  const left=hands.rig.getObjectByName('BroomFingersLeft').children[0]
  hands.hold(camera,position,q,1.3,0,LEFT_GRIP,1)
  assert.deepEqual(right.morphTargetInfluences,[0,1,1])
  assert.deepEqual(left.morphTargetInfluences,[0])
  const p=right.geometry.attributes.position, move=right.geometry.morphAttributes.position[2]
  let moved=0
  for(let i=0;i<p.count;i++)if(Math.abs(move.getZ(i))>.00001){
    assert.ok(p.getY(i)>-.045,'neighboring fingers stay wrapped')
    moved++
  }
  assert.ok(moved>10)
  hands.hold(camera,position,q,1.3)
  assert.deepEqual(right.morphTargetInfluences,[0,0,0])
})

