import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { createDarkGear, stepDarkGear, flareBag, swingTime } from '../src/shaft/darkGear.ts'
import { throwSway } from '../src/shaft/svetochMotion.ts'
import { wrist as wristSocket } from '../src/shaft/robotManipulator.ts'
import { createDarkGearVisual } from '../src/shaft/darkGearVisual.ts'
import { lift, routeAt } from '../src/shaft/route.ts'
import { lightingUniforms } from '../src/components/Scene/ps1.ts'

function setup(t,aspect=16/9){
  const lights=lightingUniforms()
  const v=createDarkGearVisual(lights)
  t.after(()=>{v.dispose();lights.overcast.value.dispose()})
  const camera=new PerspectiveCamera(74,aspect,.045,550)
  const g=createDarkGear()
  const p={x:0,y:lift.bottom,z:-flareBag.s,liftProgress:1}
  const hand=v.root.getObjectByName('LeftManipulator')
  const ground=v.root.getObjectByName('GroundFlares')
  const tip=()=>hand.localToWorld(new Vector3(0,.17,0)).project(camera)
  function frame(dt=1/60,input={},reduced=false){
    camera.position.set(p.x,p.y+1.7,p.z)
    camera.updateMatrixWorld()
    stepDarkGear(g,dt,p,input,false,undefined,0,null,g.hasBlower)
    v.update(camera,dt,g,reduced)
  }
  return {v,p,g,hand,ground,tip,camera,frame,lights}
}

test('В раскрывающихся дверях видны только сумка на столе и закрытый шлагбаум',t=>{
  const {v,camera,frame,lights}=setup(t)
  const bag=v.root.getObjectByName('ShaftBag')
  assert.ok(Math.abs(bag.position.y-lift.bottom-.84)<.001)
  assert.ok(Math.abs(bag.rotation.y+Math.PI/2)<.18)
  frame(.01,{take:true})
  for(let i=0;i<42;i++)frame()
  assert.equal(lights.flare.value.w,0)
  assert.ok(v.root.getObjectByName('HandLight').visible)
  assert.ok(!v.root.getObjectByName('IgnitionCap').visible)
  frame(.01,{ignite:true})
  for(let i=0;i<42;i++)frame()
  assert.ok(lights.flare.value.w>0)
  v.update(camera,.02,null,false,0,true)
  const names=[]
  v.root.traverseVisible(o=>{if(o.geometry)names.push(o.parent.name)})
  assert.deepEqual(names.sort(),['ShaftBag'])
  assert.equal(v.root.getObjectByName('ShaftBarrier'),undefined)
  assert.equal(lights.flare.value.w,0)
  v.update(camera,.02,null,false)
  assert.ok(!v.root.visible)
})

test('Чирканье остаётся внизу сбоку, после него кисть выходит на более высокую диагональ',t=>{
  for(const a of [16/9,390/710]){
    const {g,hand,frame,tip}=setup(t,a)
    frame(.01,{take:true})
    frame(.01,{ignite:true})
    const cap=hand.parent.getObjectByName('IgnitionCap')
    let strike,ignition
    for(let i=0;i<60;i++){
      frame()
      if(g.struck){
        strike=tip()
        assert.ok(cap?.visible)
        const contact=cap.localToWorld(new Vector3())
        assert.ok(contact.distanceTo(hand.localToWorld(new Vector3(0,.17,0)))<.03)
      }
      if(g.ignited)ignition=tip()
    }
    for(const p of [strike,ignition]){
      assert.ok(p.x<-.14 && p.x>-.98 && p.y<-.59 && p.y>-.99,JSON.stringify(p))
    }
    assert.ok(ignition.x<strike.x-.09)
    assert.ok(!cap.visible)
    assert.ok(hand.position.y>.055 && hand.rotation.z<-.68)
    assert.ok(tip().x<-.2 && tip().y<.8)
  }
})

test('Взмах отпускает светоч без скачка; кувырок через глубину есть только у сильного броска',t=>{
  for(const charge of [0,.5,1.2]){
    const {p,g,hand,frame,ground,camera}=setup(t)
    frame(.01,{take:true})
    frame(.01,{ignite:true})
    for(let i=0;i<60;i++)frame()
    p.z=-74;p.y=routeAt(74).y
    for(let i=0;i<charge*60;i++)frame(1/60,{holding:true})
    if(charge>1)assert.ok(hand.position.z>.06,'кисть за левым плечом')
    else assert.ok(hand.position.z<-.2)
    const before=hand.position.y
    frame(.01,{release:true})
    frame(swingTime*.38)
    assert.ok(hand.position.y>before+.029)
    frame(swingTime*.61)
    const release=hand.getWorldPosition(new Vector3())
    frame(swingTime*.011)
    assert.equal(ground.count,1)
    const m=new Matrix4()
    ground.getMatrixAt(0,m)
    assert.ok(new Vector3().setFromMatrixPosition(m).distanceTo(release)<.025)
    const releaseRoll=g.lights[0].roll
    let front=0,back=0
    for(let i=0;i<33;i++){
      frame(1/60)
      ground.getMatrixAt(0,m)
      const dir=new Vector3(0,1,0).transformDirection(m)
      if(dir.z>.55)front++
      if(dir.z<-.55)back++
    }
    if(charge>1)assert.ok(front>=2 && back>=2,'концы светоча должны меняться местами в глубине')
    else{
      assert.equal(front,0)
      assert.equal(g.lights[0].roll,releaseRoll)
    }
    assert.ok(g.lights[0].y<camera.position.y || charge>0)
  }
})

test('Уже горящий светоч поднимается из-за края кадра без повторного чирканья',t=>{
  const {g,frame,tip}=setup(t)
  frame(.01,{take:true})
  frame(.01,{ignite:true})
  for(let i=0;i<60;i++)frame()
  frame(.01,{release:true})
  for(let i=0;i<90;i++)frame()
  assert.ok(g.hasFlare && !g.lit && g.lights[0].rest)
  frame(.01,{take:true})
  assert.ok(g.lit && !g.ignited && tip().y<-1)
  frame(.1)
  const mid=tip().y
  assert.ok(mid<-.12)
  for(let i=0;i<30;i++){
    frame()
    assert.ok(g.lit && !g.struck && !g.ignited)
  }
  assert.ok(tip().y>.12)
})

test('При замахе фитиль уходит за плечо и возвращается до выпуска, а основание предплечья уходит за край',t=>{
  for(const a of [16/9,390/710]){
    const {v,hand,frame,camera,tip}=setup(t,a)
    frame(.01,{take:true})
    frame(.01,{ignite:true})
    for(let i=0;i<60;i++)frame()
    for(let i=0;i<80;i++)frame(1/60,{holding:true})
    frame(.01,{release:true})
    assert.ok(tip().z>1)
    for(let i=0;i<10;i++)frame(1/60)
    const end=tip()
    assert.ok(Math.abs(end.y)<.94 && Math.abs(end.x)<.95,JSON.stringify(end))
    frame(1/60)
    const arm=v.root.getObjectByName('LeftForearm')
    const wrist=hand.localToWorld(new Vector3(...wristSocket))
    assert.ok(arm.getWorldPosition(new Vector3()).distanceTo(wrist)<.001)
    for(let i=0;i<14;i++){
      frame()
      const base=arm.localToWorld(new Vector3(0,-.4,0)).project(camera)
      assert.ok(base.x<-1.1 || base.y<-1.1)
    }
  }
})

test('Упавший на край столешницы огонь не проваливается на настил',t=>{
  const {p,frame,g}=setup(t)
  frame(.01,{take:true})
  frame(.01,{ignite:true})
  for(let i=0;i<60;i++)frame()
  p.z=-flareBag.s
  p.x=flareBag.left-.31
  frame(.01,{release:true,yaw:-Math.PI/2})
  for(let i=0;i<90;i++)frame()
  assert.ok(g.lights[0].rest)
  assert.ok(Math.abs(g.lights[0].y-lift.bottom-.84-.035)<.001)
})

test('В автотуре видна сумка без появления манипулятора',t=>{
  const {v,camera,lights}=setup(t)
  const gate=v.root.getObjectByName('ShaftBarrier')
  const bag=v.root.getObjectByName('ShaftBag')
  for(const s of [41,44.5,47,63,80,40]){
    camera.position.z=-s
    v.update(camera,.016,null,false,0,true,true)
    assert.equal(bag.visible,s<63)
    assert.equal(gate,undefined)
    assert.equal(lights.flare.value.w,0)
  }
})

test('Стены, потолок и задняя створка удерживают светоч только в закрытой части',t=>{
  for(const [x,s,yaw,pitch] of [[0,41.5,Math.PI/2,0],[2,38,-Math.PI/2,0],[0,lift.entry+.6,Math.PI,0],[0,36,0,1.3],[0,74,Math.PI/2,0]]){
    const {p,frame,g}=setup(t)
    frame(.01,{take:true})
    frame(.01,{ignite:true})
    p.x=x;p.z=-s;p.y=routeAt(s,1).y
    for(let i=0;i<30;i++)frame(.1,{holding:true,yaw,pitch})
    frame(.01,{release:true,yaw,pitch})
    frame(.1)
    frame(.1)
    const light=g.lights[0]
    for(let i=0;i<20;i++){
      if(s<43){
        assert.ok(Math.abs(light.x)<=2.2 && -light.z>=lift.entry+.3)
        if(-light.z<43)assert.ok(light.y<=lift.bottom+3.4)
      }else if(i>9)assert.ok(light.x<-6)
      frame(.1)
    }
  }
})

test('Камера мягко кивает, совпадает с прицелом в момент выпуска и успокаивается',t=>{
  const {g,frame}=setup(t)
  frame(.01,{take:true})
  frame(.01,{ignite:true})
  for(let i=0;i<48;i++)frame()
  for(let i=0;i<144;i++)frame(1/60,{holding:true})
  frame(.01,{release:true})
  frame(swingTime/2)
  assert.ok(throwSway(g).pitch>0)
  frame(swingTime/2)
  assert.deepEqual(throwSway(g),{pitch:0,roll:0})
  frame(.1)
  assert.ok(throwSway(g).pitch<0)
  frame(.25)
  assert.deepEqual(throwSway(g),{pitch:0,roll:0})
})

test('The one-handed strike passes fully outside the frame and smoothly returns',t=>{
  for(const aspect of [16/9,390/844]){
    const {g,frame,tip}=setup(t,aspect)
    g.hasBlower=true
    frame(.01,{take:true})
    for(let i=0;i<36;i++)frame()
    frame(.01,{ignite:true})
    let outside=false,returning=false
    for(let i=0;i<65;i++){
      frame()
      const v=tip()
      if(g.struck)outside=Math.abs(v.x)>1 || v.y< -1
      if(g.lit && v.x> -1 && v.y> -1)returning=true
    }
    assert.ok(outside && returning && Math.abs(tip().x)<1)
  }
})
