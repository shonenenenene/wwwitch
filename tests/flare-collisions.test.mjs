import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Group, MeshBasicMaterial } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { blackDeck, canyon } from '../src/shaft/layers/blackShaft.ts'
import { createDarkGear, flareBag, shade, stepDarkGear } from '../src/shaft/darkGear.ts'
import { lift, routeAt } from '../src/shaft/route.ts'

import { createFlareCollision as factory } from '../src/shaft/flareCollision.ts'
const kit={stone:new Batch(),metal:new Batch()}
blackDeck(kit)
canyon(kit)
const root=new Group(), mat=new MeshBasicMaterial()
kit.stone.attach(root,mat)
kit.metal.attach(root,mat)
const collision=factory(root.children.map(o=>o.geometry))
const player={ x:0, z:-58, y:lift.bottom, liftProgress:1 }

function drop(light, ticks, fps=30){
  const g=createDarkGear()
  const flare={ x:0,y:-30,z:-74,vx:0,vy:0,vz:0,age:0,rest:false,yaw:0,roll:0,spin:0,...light }
  g.lights.push(flare)
  for(let i=0;i<ticks;i++)stepDarkGear(g,1/fps,player,{},false,collision)
  return flare
}

test('Светоч за пределами главного настила остаётся на настоящей ступени',()=>{
  const top=lift.bottom-1.5+.19
  for(const fps of [10,30,120]){
    const f=drop({x:6.65,y:top+1,z:-63.9,vy:-8},fps,fps)
    assert.ok(f.rest && Math.abs(f.y-top)<.07,JSON.stringify(f))
  }
})

test('Удар о наружную стену меняет нормальную скорость, не протаскивает светоч сквозь стену',()=>{
  const f=drop({x:5.5,y:-21,z:-68,vx:19},2,10)
  assert.ok(f.x<7.7 && f.vx<-.5,JSON.stringify(f))
})

test('Перекладина отражает светоч, а над ней и между прутьями нет невидимой стены',()=>{
  const y=routeAt(74).y
  const f=drop({x:2.55,y:y+1.025,z:-74,vx:19},3)
  assert.ok(f.x<3.51 && f.vx<0,JSON.stringify(f))
  for(const h of [.73,1.58]){
    const through=drop({x:2.55,y:y+h,z:-74,vx:19},5)
    assert.ok(through.x>3.6 && through.vx>0,JSON.stringify(through))
  }
})

test('Шарообразный корпус задевает тонкое ребро даже когда центр проходит мимо',()=>{
  const thin=new BoxGeometry(.04,1,1)
  const before=thin.index.array.slice()
  const sweep=factory([thin])
  const hit=sweep({x:-2,y:.521,z:0},4,0,0)
  assert.ok(hit && hit.t<.51 && hit.nx<-.2)
  assert.equal(sweep({x:-2,y:.60,z:0},4,0,0),null)
  assert.deepEqual(thin.index.array,before)
  thin.dispose()
})

test('Бросок игровым управлением с моста перелетает перила и остаётся на лестнице',()=>{
  const g=createDarkGear()
  const atBag={x:.3,z:-flareBag.s,y:lift.bottom,liftProgress:1}
  // Offset the stance by the mirrored wrist width to target the same stair.
  const current={x:1,z:-64.434,y:lift.bottom,liftProgress:1}
  const yaw=-Math.PI/2, pitch=-.23
  const run=(frames,p,input={})=>{
    for(let i=0;i<frames;i++)stepDarkGear(g,1/60,p,input,false,collision)
  }
  run(1,atBag,{take:true})
  run(1,atBag,{ignite:true})
  run(34,atBag)
  run(38,current,{holding:true,yaw,pitch})
  run(1,current,{release:true,yaw,pitch})
  run(95,current)
  const flare=g.lights[0]
  assert.equal(g.remaining,Infinity)
  assert.ok(flare.rest && flare.x>5.85 && flare.x<7.36)
  assert.ok(Math.abs(flare.y-(lift.bottom-1.5+2*.19))<.07)
})

test('Удар о настоящий настил под тенью всё ещё поджигает её снизу',()=>{
  const g=createDarkGear(), z=shade.z+.15
  const ground=routeAt(-z).y
  const flare={ x:shade.x+2.6,y:ground+.17,z,vx:0,vy:-2,vz:0,age:1,rest:false,yaw:0,roll:0,spin:0 }
  g.lights.push(flare)
  stepDarkGear(g,.1,player,{},false,collision)
  assert.ok(flare.rest && g.hit && g.burn?.y<-2)
})
test('У близкой стены светоч не возникает за ней при выпуске из руки',()=>{
  const geometry=new BoxGeometry(.06,4,3).translate(.4,-29.4,-74)
  const wall=factory([geometry]),g=createDarkGear()
  const atBag={x:.3,z:-flareBag.s,y:lift.bottom,liftProgress:1}
  const here={x:0,z:-74,y:lift.bottom,liftProgress:1}
  const yaw=-Math.PI/2
  stepDarkGear(g,.016,atBag,{take:true},false,wall)
  stepDarkGear(g,.016,atBag,{ignite:true},false,wall)
  for(let i=0;i<32;i++)stepDarkGear(g,.016,atBag,{},false,wall)
  for(let i=0;i<74;i++)stepDarkGear(g,.016,here,{holding:true,yaw},false,wall)
  stepDarkGear(g,.016,here,{release:true,yaw},false,wall)
  for(let i=0;i<12;i++)stepDarkGear(g,.016,here,{},false,wall)
  assert.ok(g.lights[0].x<.37 && g.lights[0].vx<0,JSON.stringify(g.lights[0]))
  geometry.dispose()
})