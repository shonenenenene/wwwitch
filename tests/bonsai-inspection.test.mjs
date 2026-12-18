import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PerspectiveCamera, Vector3 } from 'three'
import { yardTree, pivotPoint } from '../src/shaft/repairYard.ts'
import { deckHeight } from '../src/shaft/starter.ts'

const moduleURL = new URL('../src/shaft/bonsaiInspection.ts',import.meta.url)

test('осмотр плавно кадрирует живое дерево и возвращает точный игровой ракурс', async()=>{
  const {createBonsaiInspection}=await import(moduleURL).catch(()=>({}))
  assert.equal(typeof createBonsaiInspection,'function')
  const inspection=createBonsaiInspection()
  const camera=new PerspectiveCamera(74,16/9)
  const [x,z]=pivotPoint(yardTree,yardTree.x+.14,yardTree.z+1.6)
  camera.position.set(x,deckHeight+1.7,z)
  camera.rotation.set(.16,-1.05,0,'YXZ')
  const from=camera.quaternion.clone(), eye=camera.position.clone()
  const tick=(dt,open,reduced=false,tree=yardTree)=>{
    camera.quaternion.copy(from)
    return inspection.frame(camera,dt,open,reduced,tree,74)
  }
  assert.equal(tick(0,true),74)
  assert.ok(camera.quaternion.angleTo(from)<1e-6)
  tick(.25,true)
  const first=camera.quaternion.angleTo(from)
  for(let i=0;i<8;i++)tick(.1,true)
  const last=camera.quaternion.angleTo(from)
  assert.ok(first>0&&first<last)
  const look = camera.getWorldDirection(new Vector3())
  const target=new Vector3(yardTree.x,deckHeight+1.72,yardTree.z).sub(eye).normalize()
  assert.ok(look.dot(target)>.95)
  assert.deepEqual(camera.position.toArray(),eye.toArray())
  tick(.1,false)
  assert.ok(inspection.amount>0 && camera.quaternion.angleTo(from)>0)
  for(let i=0;i<7;i++)tick(.1,false)
  assert.equal(inspection.amount,0)
  assert.equal(tick(0,false),74)
  assert.ok(camera.quaternion.angleTo(from)<1e-6)
})

test('сокращённое движение делает осмотр и возврат мгновенными',async()=>{
  const {createBonsaiInspection}=await import(moduleURL).catch(()=>({}))
  assert.equal(typeof createBonsaiInspection,'function')
  const inspection=createBonsaiInspection(), camera=new PerspectiveCamera(74,.55)
  camera.position.set(yardTree.x,deckHeight+1.7,yardTree.z+1)
  const before=camera.quaternion.clone()
  const frame=(open)=>{camera.quaternion.copy(before);return inspection.frame(camera,0,open,true,yardTree,74)}
  assert.ok(frame(true)>74)
  assert.equal(inspection.amount,1)
  assert.equal(frame(false),74)
  assert.equal(inspection.amount,0)
  assert.ok(camera.quaternion.angleTo(before)<1e-6)
})

test('осмотр дерева не открывает старую модалку',()=>{
  const read=(name)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8')
  assert.match(read('App.tsx'),/target === 'tree'[\s\S]{1,530}setTreeInspection\('looking'\)/)
  assert.doesNotMatch(read('Sheet.tsx'),/page === 'tree'|<Bonsai/)
  assert.match(read('App.tsx'),/if\(quest\.treeExitLocked\)return/)
  assert.match(read('App.tsx'),/<InspectionLook view=\{treeView\} onExit=\{returnFromTree\}/)
  assert.doesNotMatch(read('App.tsx'),/className=\{s\.treeBack\}/)
})


test('inspection view can look up and to the side without moving or disturbing the original heading', async()=>{
  const {createBonsaiInspection}=await import(moduleURL)
  const inspection=createBonsaiInspection(), camera=new PerspectiveCamera(74,.63)
  camera.position.set(yardTree.x,deckHeight+1.7,yardTree.z+1.7)
  camera.rotation.set(.16,-1.05,0,'YXZ')
  const before=camera.quaternion.clone(), eye=camera.position.clone()
  const frame=(open,angles)=>{
    camera.quaternion.copy(before)
    inspection.frame(camera,1,open,true,yardTree,74,angles)
    return camera.getWorldDirection(new Vector3())
  }
  const centred=frame(true,{yaw:0,pitch:0})
  const moved=frame(true,{yaw:.19,pitch:.16})
  assert.ok(moved.x<centred.x-.12 && moved.y>centred.y+.11)
  assert.deepEqual(camera.position.toArray(),eye.toArray())
  frame(false,{yaw:.19,pitch:.16})
  assert.ok(camera.quaternion.angleTo(before)<1e-6)
})


test('overshooting the inspection limit leaves no dead zone when dragging back',async()=>{
  const {turnInspection}=await import(moduleURL)
  assert.equal(typeof turnInspection,'function')
  const view={yaw:0,pitch:0}
  turnInspection(view,-1000,-1000,.005)
  assert.ok(view.yaw>.15 && view.yaw<.32 && view.pitch>.12 && view.pitch<.3)
  const {yaw,pitch}=view
  turnInspection(view,4,4,.005)
  assert.ok(view.yaw<yaw && view.pitch<pitch)
})


test('inspection ignores delayed unlocked events until the view has actually been locked',async()=>{
  const {createInspectionPointer}=await import(moduleURL)
  assert.equal(typeof createInspectionPointer,'function')
  const pointer=createInspectionPointer()
  pointer.start(false)
  assert.equal(pointer.lost(false),false)
  assert.equal(pointer.lost(true),false)
  assert.equal(pointer.lost(false),true)
  assert.equal(pointer.lost(false),false)
  pointer.start(true)
  assert.equal(pointer.lost(false),true)
  pointer.start(false)
  assert.equal(pointer.lost(false),false)
})
