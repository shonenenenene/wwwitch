import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { aimedYardAction,pickScanTarget,scannerIds } from '../src/shaft/robotScanner.ts'
import { deckHeight as floor, homeX, homeZ } from '../src/shaft/starter.ts'
import { cabin, desk } from '../src/shaft/home.ts'
import { dollSite,lanternSite,panelSite,servicePanelPoint } from '../src/shaft/serviceWalk.ts'
import { kitTable } from '../src/shaft/liftLanding.ts'
import { lift } from '../src/shaft/route.ts'
import { receiver, yardTree, yardProps } from '../src/shaft/repairYard.ts'
import { spawn } from '../src/shaft/motion.ts'
import { yardAction } from '../src/shaft/yardActions.ts'

function scan(from,to,props={}) {
  const width=props.width??1200,height=props.height??750
  const camera=new PerspectiveCamera(65,width/height,.045,550)
  camera.position.set(...from);camera.lookAt(new Vector3(...to));camera.updateMatrixWorld()
  return pickScanTarget(camera,width,height,props.player??spawn(),props.layer??0,props.phase??'powered',props.near??null,props.treeSeen??false)
}
const eye=floor+1.7, terminal=[homeX+desk.x,floor+1.21,homeZ+desk.z]
const records=[receiver.world[0],floor+1.23,receiver.world[1]]
test('monitor can be scanned inside after repair, not through the cabin wall or while unpowered',()=>{
  const inside=[homeX+desk.x,eye,homeZ+.69], outside=[homeX+desk.x,eye,homeZ+3]
  assert.equal(scan(inside,terminal)?.id,'desk')
  assert.equal(scan(inside,terminal,{phase:'life'})?.id,'desk')
  assert.notEqual(scan(outside,terminal)?.id,'desk')
  assert.notEqual(scan(inside,terminal,{phase:'fault'})?.id,'desk')
})
test('real shelf draws a bounded, on-screen frame on desktop and phone; garage side wall blocks it',()=>{
  for(const [width,height] of [[1440,900],[390,844]]){
    const box=scan([17.55,eye,.167],records,{width,height})
    assert.equal(box?.id,'radio')
    assert.ok(box.w>=16 && box.h>=16 && box.x>=0 && box.y>=0)
    assert.ok(box.x+box.w<=width && box.y+box.h<=height)
  }
  assert.notEqual(scan([20.9,eye,1.9],records)?.id,'radio')
})
test('the lower cabinet is visible before diagnosis and disabled after restoration',()=>{
  const target=servicePanelPoint(0,1.1,.19),from=servicePanelPoint(0,1.7,8)
  assert.equal(scan(from,target,{phase:'relay'})?.id,'pylonPanel')
  assert.equal(scan(from,target,{phase:'fault'})?.id,'pylonPanel')
  for(const phase of ['life','search','computer'])assert.notEqual(scan(from,target,{phase})?.id,'pylonPanel')
  assert.notEqual(scan(from,target,{phase:'powered'})?.id,'pylonPanel')
  assert.notEqual(scan([panelSite.x,eye,panelSite.z+5],target,{phase:'relay'})?.id,'pylonPanel')
  assert.notEqual(scan([yardProps.cabinet[0]+2,eye,yardProps.cabinet[1]],[yardProps.cabinet[0],floor+1,yardProps.cabinet[1]],{phase:'fault'})?.id,'pylonPanel')
})
test('proximity actions replace the distant scanner bracket on desktop and phone',()=>{
  const goal=servicePanelPoint(0,1.12,.19),front=servicePanelPoint(0,1.7,4.7)
  for(const [width,height] of [[1440,900],[390,844]]){
    const view={width,height,phase:'relay'}
    assert.equal(scan(front,goal,view)?.id,'pylonPanel')
    assert.equal(scan(front,goal,{...view,near:'pylonPanel'}),null)
  }
  const tree=[yardTree.x,floor+1.5,yardTree.z], from=[yardTree.x,eye,yardTree.z-5]
  assert.equal(scan(from,tree,{phase:'life',near:'tree'}),null)
})
test('recognised bonsai does not scan again after the player backs out of reach',()=>{
  const tree=[yardTree.x,floor+1.5,yardTree.z], from=[yardTree.x,eye,yardTree.z-5]
  assert.equal(scan(from,tree,{phase:'life'})?.id,'tree')
  assert.equal(scan(from,tree,{phase:'computer'})?.id,'tree')
  assert.notEqual(scan(from,tree,{phase:'search'})?.id,'tree')
  assert.notEqual(scan(from,tree,{phase:'life',treeSeen:true})?.id,'tree')
})
test('camera cannot acquire a target behind it and held cart is not a scanner target',()=>{
  const tree=[yardTree.x,floor+1.5,yardTree.z], from=[yardTree.x,eye,yardTree.z-5]
  assert.equal(scan(from,tree,{phase:'life'})?.id,'tree')
  assert.notEqual(scan(from,tree,{phase:'search'})?.id,'tree')
  assert.notEqual(scan(from,[from[0],eye,from[2]-10],{phase:'life'})?.id,'tree')
  const player=spawn();player.cart.held=true
  assert.notEqual(scan(from,tree,{player,phase:'life'})?.id,'tree')
})


test('portrait scanner remains visible at medium range without framing the whole phone screen',()=>{
  const width=390,height=844,p=spawn()
  const tree=[yardTree.x,floor+1.46,yardTree.z]
  for(const distance of [2.4,4.8]){
    const from=[yardTree.x+Math.sin(yardTree.yaw)*distance,eye,yardTree.z+Math.cos(yardTree.yaw)*distance]
    const frame=scan(from,tree,{width,height,player:p,phase:'life'})
    assert.equal(frame?.id,'tree')
    assert.ok(frame.w<width*.78 && frame.h<height*.8)
    assert.ok(Math.abs(frame.x+frame.w/2-width/2)<20)
  }
})


test('search points toward the actual door from its exterior only',()=>{
  const door=[homeX,floor+1.13,homeZ+cabin.front],walk=[homeX,eye,-8]
  const mark=scan(walk,door,{phase:'search'})
  assert.equal(mark?.id,'entrance')
  assert.ok(mark.strength<.62 && mark.strength>.25)
  assert.notEqual(scan(walk,door,{phase:'life'})?.id,'entrance')
  assert.notEqual(scan([homeX,eye,homeZ+1.1],door,{phase:'search'})?.id,'entrance')
  assert.notEqual(scan([homeX+cabin.half+2,eye,2.4],door,{phase:'search'})?.id,'entrance')
})
test('surface cabinet is the only repair objective before diagnosis, with the trailer wall opaque',()=>{
  const [x,z]=yardProps.cabinet, box=[x,floor+1.27,z], east=[x+5,eye,z]
  assert.equal(scan(east,box,{phase:'fault'})?.id,'upperPanel')
  assert.notEqual(scan(east,box,{phase:'diagnosing'})?.id,'upperPanel')
  assert.notEqual(scan(east,box,{phase:'relay'})?.id,'upperPanel')
  assert.equal(scan(east,box,{phase:'fault',near:'upperPanel'}),null)
  assert.notEqual(scan([x-7,eye,z+1],box,{phase:'fault'})?.id,'upperPanel')
})

test('stable two-digit IDs are unique across world markers and stay attached to their physical object',()=>{
  const keys=Object.keys(scannerIds)
  const codes=keys.map(id=>scannerIds[id])
  assert.equal(new Set(codes).size,keys.length)
  for(const id of codes)assert.match(id,/^\d{2}$/)
  const target=[yardTree.x,floor+1.5,yardTree.z],from=[yardTree.x,eye,yardTree.z-5]
  for(const width of [390,1280])assert.equal(scan(from,target,{width,phase:'life'})?.code,scannerIds.tree)
})

test('only active objectives get an orange frame, including the first look at the computer',()=>{
  const inside=[homeX+desk.x,eye,homeZ+.69], tree=[yardTree.x,floor+1.5,yardTree.z]
  for(const phase of ['life','search','powered'])assert.equal(scan(inside,terminal,{phase})?.objective,true)
  for(const phase of ['computer','read'])assert.equal(scan(inside,terminal,{phase})?.objective,false)
  assert.equal(scan([yardTree.x,eye,yardTree.z-5],tree,{phase:'life'})?.objective,true)
  assert.equal(scan([homeX,eye,-8],[homeX,eye,homeZ+cabin.front],{phase:'search'})?.objective,true)
  const [x,z]=yardProps.cabinet
  assert.equal(scan([x+5,eye,z],[x,floor+1,z],{phase:'fault'})?.objective,true)
  assert.equal(scan(servicePanelPoint(0,1.7,8),servicePanelPoint(0,1.1,.19),{phase:'relay'})?.objective,true)
  assert.equal(scan([17.55,eye,.167],records)?.objective,false)
  for(const [from,to] of [
    [[17.83,eye,1.35],[16.18,floor+.47,-.58]],
    [[29.38,eye,7.44],[29.36,floor+.72,4.01]],
  ]){
    const tool=scan(from,to)
    assert.equal(tool?.id,'takeBroom')
    assert.equal(tool.objective,false)
  }
  const player=Object.assign(spawn(),{liftProgress:1})
  const bag=scan([0,lift.bottom+1.7,-kitTable.s+4],[kitTable.x,lift.bottom+1,-kitTable.s],{layer:1,player})
  assert.equal(bag?.id,'flareBag')
  assert.equal(bag.objective,false)
})

test('the seated doll has a white bracket at range, with power and on the lower deck only',()=>{
  const {x,y,z,yaw}=dollSite
  const from=[x+4*Math.sin(yaw),y+1.7,z+4*Math.cos(yaw)], target=[x,y+.61,z]
  const doll=scan(from,target)
  assert.equal(doll?.id,'doll')
  assert.equal(doll.objective,false)
  assert.ok(doll.strength>.6)
  assert.equal(scan(from,target,{near:'doll'}),null)
  assert.notEqual(scan(from,target,{phase:'fault'})?.id,'doll')
  assert.notEqual(scan([from[0],eye,from[2]],target)?.id,'doll')
})

function face(p,x,y,z){
  return {yaw:Math.atan2(p.x-x,p.z-z),pitch:Math.atan2(y-(p.y+1.7),Math.hypot(p.x-x,p.z-z))}
}
test('computer requires a forgiving visible forward aim, not a held or side/rear impulse',()=>{
  const p=Object.assign(spawn(),{x:homeX-1.6,y:floor,z:homeZ+.7})
  const [x,y,z]=[homeX-2.688,floor+1.28,homeZ-1.79]
  const front=face(p,x,y,z)
  assert.equal(aimedYardAction('desk',p,front),'desk')
  assert.equal(aimedYardAction('desk',p,{...front,yaw:front.yaw+.53}),'desk')
  assert.equal(aimedYardAction('desk',p,{...front,yaw:front.yaw+Math.PI*.50}),null)
  assert.equal(aimedYardAction('desk',p,{...front,yaw:front.yaw+Math.PI}),null)
  const outside={...p,x:homeX-2,z:homeZ+2.5}
  assert.equal(aimedYardAction('desk',outside,face(outside,x,y,z)),null)
  assert.equal(aimedYardAction('rolling',p,{yaw:Math.PI,pitch:1.45}),'rolling')
  assert.equal(aimedYardAction('dropBroom',p,{yaw:Math.PI,pitch:1.45}),'dropBroom')
})
test('the lit lower lantern has its own anchor, number and availability',()=>{
  const from=[lanternSite.x+4,lanternSite.y+1.7,lanternSite.z]
  const target=[lanternSite.x,lanternSite.y+1.12,lanternSite.z]
  const mark=scan(from,target,{phase:'powered'})
  assert.equal(mark?.id,'serviceLantern')
  assert.equal(mark.objective,false)
  assert.equal(mark.code,scannerIds.serviceLantern)
  assert.notEqual(mark.code,scannerIds.returnLantern)
  assert.notEqual(scan(from,target,{phase:'relay'})?.id,'serviceLantern')
  assert.notEqual(scan([from[0],eye,from[2]],target,{phase:'powered'})?.id,'serviceLantern')
  assert.equal(scan(from,target,{phase:'powered',near:'serviceLantern'}),null)
  const p=Object.assign(spawn(),{x:lanternSite.x+1.5,y:lanternSite.y,z:lanternSite.z})
  const front=face(p,...target)
  assert.equal(yardAction(p),'serviceLantern')
  assert.equal(aimedYardAction('serviceLantern',p,front),'serviceLantern')
  assert.equal(aimedYardAction('serviceLantern',p,{...front,yaw:front.yaw+Math.PI}),null)
  assert.notEqual(yardAction({...p,y:floor}),'serviceLantern')
  assert.notEqual(yardAction({...p,grounded:false}),'serviceLantern')
})

