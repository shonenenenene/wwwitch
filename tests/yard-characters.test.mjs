import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, DoubleSide, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { seatedEngineer } from '../src/shaft/layers/engineer.ts'
import { playerRobot } from '../src/shaft/playerRobot.ts'
import { spawn, neutral, step } from '../src/shaft/motion.ts'
import { seatPivot } from '../src/shaft/repairYard.ts'
import { deckHeight } from '../src/shaft/starter.ts'

test('Engineer fits the bench, has a replaceable face and keeps both shoes planted',()=>{
  const face=new MeshBasicMaterial()
  const {root,update}=seatedEngineer(new MeshBasicMaterial(),face)
  const bounds=new Box3().setFromObject(root,true)
  assert.ok(bounds.min.y>=0 && bounds.min.y<.006 && bounds.max.y>1.24 && bounds.max.y<1.42)
  assert.ok(bounds.min.x>-.47 && bounds.max.x<.47 && bounds.min.z>-.2 && bounds.max.z<.75)
  const hood=root.getObjectByName('Engineer • hood')
  assert.ok(hood.rotation.x>.15 && hood.children.some(m=>m.material===face))
  const cloth=root.getObjectByName('Engineer • wind strips')
  assert.ok(cloth.geometry.attributes.position.count/32>250)
  const hand=root.getObjectByName('Engineer • right hand')
  const origin=new Vector3(),p=new Vector3()
  cloth.getVertexPosition(0,origin)
  const hoodAtRest=hood.getWorldPosition(new Vector3())
  update(2,false)
  assert.ok(hood.getWorldPosition(p).distanceTo(hoodAtRest)>.0001)
  assert.ok(Math.abs(hand.rotation.x)>.04)
  assert.ok(cloth.morphTargetInfluences[0]>.2)
  assert.ok(cloth.getVertexPosition(0,p).distanceTo(origin)<1e-6,'sewn edge')
  const end=cloth.getVertexPosition(31,p).clone()
  assert.ok(new Box3().setFromObject(cloth,true).min.x<-.75)
  update(3.2,true)
  assert.ok(cloth.getVertexPosition(31,p).distanceTo(end)>.01,'free end')
  assert.ok(cloth.morphTargetInfluences.every(n=>n===0))
  assert.ok(hood.getWorldPosition(p).distanceTo(hoodAtRest)<1e-6 && hand.rotation.x===0)
  assert.ok(Math.abs(bounds.min.y-new Box3().setFromObject(root,true).min.y)<.001)
})

test('Both shoes have five separate toe pockets with the largest toe on the inside',()=>{
  const sole=new MeshBasicMaterial({side:DoubleSide})
  const {root}=seatedEngineer(new MeshBasicMaterial(),new MeshBasicMaterial(),sole)
  const pair=root.getObjectByName('Spidrwalk • Total Black')
  assert.equal(pair.material,sole)
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  // Sample a transverse section in front of the webs, across all five toes.
  for(const s of [-1,1]){
    const widths=[]
    let active=false
    for(let i=-65;i<=65;i++){
      const x=i*.00109,z=.188,c=Math.cos(.24),a=Math.sin(.24)
      ray.ray.origin.set(s*(.197+c*x+a*z),.2,.466+s*.028+c*z-a*x)
      const hit=ray.intersectObject(pair).length>0
      if(hit && !active)widths.push(0)
      if(hit)widths[widths.length-1]++
      active=hit
    }
    assert.equal(widths.length,5)
    assert.ok(widths.every((w,i)=>w>=10 && (!i||w<widths[i-1])))
  }
})

test('There is room to approach the seated engineer but not walk through his knees',()=>{
  const p=spawn(),input={...neutral(),forward:1,yaw:Math.PI}
  Object.assign(p,{x:seatPivot.x,y:deckHeight,z:seatPivot.z-2.5})
  for(let i=0;i<140;i++)step(p,input,1/120)
  const gap=seatPivot.z-p.z
  assert.ok(gap>.84 && gap<1.15)
})

test('Robot follows the player, steps with alternating feet and hides duplicate arms during tool use',()=>{
  const p=spawn(),robot=playerRobot(new MeshBasicMaterial())
  const {root,update}=robot
  const head=root.getObjectByName('Head')
  const left=root.getObjectByName('LeftFoot'),right=root.getObjectByName('RightFoot')
  update(p,.35,true,false,false,false)
  assert.equal(root.rotation.y,.35)
  assert.ok(head.visible && root.position.distanceTo(p)<1e-6)
  const box=new Box3().setFromObject(root,true)
  assert.ok(Math.abs(box.min.y-p.y)<.001 && box.max.y-p.y>1.78 && box.max.y-p.y<1.9)
  p.vz=-4
  update(p,0,true,false,true)
  assert.ok(!head.visible && !root.getObjectByName('LeftArm').visible)
  assert.ok(right.position.y>left.position.y)
  p.travel=1.95
  update(p,0,true,false,false)
  assert.ok(root.getObjectByName('LeftArm').visible && right.position.y<left.position.y)
  update(p,0,true,true,false)
  assert.equal(left.position.y,right.position.y)
  update(p,0,false,false,false)
  assert.equal(root.visible,false)
})
