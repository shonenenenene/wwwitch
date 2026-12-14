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
test('Из дома к верстаку можно пройти через развёрнутую дверь, через стену он недоступен',()=>{
  const p=spawn()
  const at=z=>pivotPoint(shed,shed.x,z)
  for(const [x,z] of [[homeX,-3.15],at(shedFront-2),at(shed.z+.55)]) walk(p,x,z)
  assert.equal(nearby(p.x,p.z),'shed')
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
  for(const [x,z] of [[homeX,-2.8],[yardTree.x-1.95,yardTree.z]]) walk(p,x,z)
  assert.equal(nearby(p.x,p.z),'tree')
  assert.ok((yardTree.x-seatPivot.x)*Math.sin(seatPivot.yaw)+(yardTree.z-seatPivot.z)*Math.cos(seatPivot.yaw)>2)
  const left=spawn()
  for(const [x,z] of [[homeX,-4],[homeX,-10]]) walk(left,x,z)
  assert.equal(nearby(left.x,left.z),null)
  assert.equal(nearby(homeX,homeZ),'desk')
  const [x,z]=yardProps.refuse
  assert.equal(nearby(x,z),null)
})

test('Оборудование не перекрывает обход с обеих сторон гаража и дома',()=>{
  const p=spawn()
  for (const [x,z] of [[25,-3.3],[16.6,-3.3],[15,-1.7],[14.5,1.3],[15.1,3.8],
    [15.32,5.75],[16.4,6.6],[21,6.6],[28,6.6],[32.6,4],[33,0],[32.8,-5],[25,-5]]) walk(p,x,z)
  assert.ok(yardProps.board[2]<.5)
})
