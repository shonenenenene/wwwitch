import test from 'node:test'
import assert from 'node:assert/strict'
import { nearby } from '../src/shaft/home.ts'
import { neutral, spawn, step } from '../src/shaft/motion.ts'
import { homeX, homeZ, starterFloor } from '../src/shaft/starter.ts'
import { repairShedSite as shed, yardProps, yardTree, yardWalls, pivotPoint, shedFront, seatPivot } from '../src/shaft/repairYard.ts'

const walk=(p,x,z)=>{
  for(let i=0;i<1200;i++){
    const dx=x-p.x,dz=z-p.z
    if(Math.hypot(dx,dz)<.12){
      for(let j=0;j<20;j++) step(p,neutral(),1/120)
      return
    }
    step(p,{...neutral(),forward:1,yaw:Math.atan2(-dx,-dz)},1/120)
  }
  assert.fail('Unable to walk to '+[x,z]+' from '+[p.x,p.z])
}
test('К верстаку можно пройти через дверь, но отдельного действия нет',()=>{
  const p=spawn()
  const at=z=>pivotPoint(shed,shed.x,z)
  for(const [x,z] of [[homeX,-3.15],at(shedFront-2),at(shed.z+.55)]) walk(p,x,z)
  assert.equal(nearby(p.x,p.z),null)
  for(let i=0;i<240;i++) step(p,{...neutral(),forward:1,yaw:Math.PI+shed.yaw},1/120)
  const [u,v]=pivotPoint(shed,p.x,p.z,true)
  assert.ok(Math.abs(u-shed.x)<.18)
  assert.ok(v<shed.bench[1]-shed.bench[3]/2 && v>shed.z+.86)
  assert.equal(nearby(...at(shedFront-.21)),null)
  assert.equal(nearby(...at(shed.z+shed.depth/2+.25)),null)
})

test('Уголок бонсая доступен с крыльца, путь на мост свободен',()=>{
  for(const [x,z,w,d,yaw=0] of yardWalls){
    for(const sx of [-1,1]) for(const sz of [-1,1]){
      const corner=pivotPoint({x,z,yaw},x+sx*w/2,z+sz*d/2)
      assert.ok(starterFloor(...corner),'prop corners fit '+[x,z])
    }
  }
  const p=spawn()
  for(const [x,z] of [[homeX,-2.8],pivotPoint(yardTree,yardTree.x,yardTree.z+1.16)]) walk(p,x,z)
  assert.equal(nearby(p.x,p.z),'tree')
  assert.ok((yardTree.x-seatPivot.x)*Math.sin(seatPivot.yaw)+(yardTree.z-seatPivot.z)*Math.cos(seatPivot.yaw)>2)
  const left=spawn()
  for(const [x,z] of [[homeX,-4],[homeX,-10]]) walk(left,x,z)
  assert.equal(nearby(left.x,left.z),null)
  assert.equal(nearby(homeX,homeZ),'desk')
  assert.equal(nearby(17.925,4.987),null)
})

test('Оборудование не перекрывает обход с обеих сторон гаража и дома',()=>{
  const p=spawn()
  for (const [x,z] of [[25,-3.3],[16.6,-3.3],[15,-1.7],[14.5,1.3],[15.1,3.8],
    [15.32,5.75],[16.4,6.6],[21,6.6],[28,6.6],[32.6,4],[33,0],
    [32.8,-5],[32.8,-6.5],[25,-6.5],[25,-5]]) walk(p,x,z)
  assert.ok(yardProps.board[2]<.5)
})

test('От прежнего контейнера до места бура за гаражом можно пройти напрямую',()=>{
  const p=spawn()
  for(const [x,z] of [[25,-3.3],[16.6,-3.3],[15,-1.7],[14.5,1.3],[15.1,3.8],
    [16.51,5.08],[17.925,4.987],[20.16,5.4]]) walk(p,x,z)
})

test('Свободны обход новой стоянки компрессора и бура и подход к бакам за шинами',()=>{
  const p=spawn()
  for (const [x,z] of [[25,-3.3],[16.6,-3.3],[15,-1.7],[14.5,1.3],[15.1,3.8],
    [16.51,5.08],[17.925,4.987],[20.16,5.4],[22.03,5.12],[23.39,5.34],
    [23.38,6.21],[26.98,6.21],[27.92,5.22],[28.89,5.22],[29.98,4.39]]) walk(p,x,z)
})

test('К лотку можно подойти, пройти вдоль ограждения и выйти к лавке',()=>{
  const {x,z,width,depth}=yardTree
  const at=(u,v)=>pivotPoint(yardTree,x+u,z+v)
  assert.ok(x>homeX+5.5 && z< -4 && Math.hypot(x-homeX,z)<7.8,
    'Бонсай у выхода к Востоку-3, сбоку от дорожки к гермоблоку')
  for(const u of [-width/2,width/2]) for(const v of [-depth/2,depth/2]){
    const [px,pz]=at(u,v)
    assert.ok(starterFloor(px,pz) && pz< -2.44 && px<32.5,'У лотка остаётся проход с двух сторон')
  }
  const p=spawn()
  for(let i=0;i<=7;i++) assert.equal(nearby(homeX,-i),null)
  walk(p,homeX,z)
  walk(p,...at(0,depth/2+.59))
  for(let i=0;i<60;i++)step(p,{...neutral(),forward:1,yaw:yardTree.yaw},1/120)
  const [,front]=pivotPoint(yardTree,p.x,p.z,true)
  assert.ok(Math.abs(front-z-depth/2-.22)<.055)
  assert.equal(nearby(p.x,p.z),'tree')
  for(const [u,v] of [[-.67,1.3],[-width/2-.46,1.33],[-width/2-.46,-1.23],[0,-1.23]]){
    walk(p,...at(u,v))
  }
  walk(p,...pivotPoint(seatPivot,seatPivot.x,seatPivot.z+.87))
})
