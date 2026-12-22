import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { createDarkGear, stepDarkGear, flareBag, bagHintEnd, shade } from '../src/shaft/darkGear.ts'
import { createDarkGearVisual } from '../src/shaft/darkGearVisual.ts'
import { lift, routeAt, drain } from '../src/shaft/route.ts'
import { spawn, neutral, reset, step } from '../src/shaft/motion.ts'
import { lightingUniforms } from '../src/components/Scene/ps1.ts'

function at(s,x=routeAt(s).x){return {x,y:routeAt(s).y,z:-s,liftProgress:1}}
function equip(){
  const g=createDarkGear()
  stepDarkGear(g,.01,at(flareBag.s),{take:true})
  light(g,at(flareBag.s))
  return g
}
function tick(g,seconds,p,input={},fps=60){
  for(let i=0;i<Math.round(seconds*fps);i++)stepDarkGear(g,1/fps,p,input)
}
function light(g,p,fps=60){
  stepDarkGear(g,1/fps,p,{ignite:true})
  tick(g,.9,p,{},fps)
}
function launch(g,p,time=0,yaw=0,fps=60){
  if(g.hasFlare&&!g.lit)light(g,p,fps)
  tick(g,time,p,{holding:true,yaw},fps)
  stepDarkGear(g,1/fps,p,{release:true,yaw})
  tick(g,.2,p,{},fps)
  return g.lights.at(-1)
}

test('Внизу лифта берём светочи без лимита, первый в руке',()=>{
  const g=createDarkGear(),p=at(flareBag.s)
  assert.ok(flareBag.s>lift.exit && bagHintEnd>flareBag.s)
  stepDarkGear(g,.01,{...p,liftProgress:.6},{take:true})
  assert.ok(!g.equipped)
  stepDarkGear(g,.01,at(bagHintEnd-.5),{take:true})
  assert.ok(g.showBagHint && !g.equipped)
  stepDarkGear(g,.01,p,{})
  assert.equal(g.prompt,'E · Взять светочи')
  tick(g,.5,p,{take:true})
  const lighting=lightingUniforms(),view=createDarkGearVisual(lighting),camera=new PerspectiveCamera()
  camera.position.set(p.x,p.y+1.7,p.z)
  view.update(camera,.01,g,false)
  assert.equal(view.root.getObjectByName('ShaftBag').visible,true)
  view.dispose();lighting.overcast.value.dispose()
  assert.equal(g.remaining,Infinity)
  assert.ok(g.hasFlare && !g.lit)
  launch(g,p)
  tick(g,1,p,{})
  assert.equal(g.remaining,Infinity)
  assert.ok(g.hasFlare)
})


test('looking away hides the flare pickup and rejects E, then facing the bag permits it',()=>{
  const g=createDarkGear()
  const p=at(flareBag.s-1.6,flareBag.x)
  assert.equal(p.x,flareBag.x)
  stepDarkGear(g,.016,p,{yaw:Math.PI,pitch:0,take:true})
  assert.equal(g.equipped,false)
  assert.doesNotMatch(g.prompt,/^E ·/)
  stepDarkGear(g,.016,p,{yaw:0,pitch:-.42,take:true})
  assert.equal(g.equipped,true)
})
test('a grounded flare can only be picked up while it is visible in front of the player',()=>{
  const g=equip(),p=at(102)
  g.hasFlare=g.lit=false
  g.lights=[{
    x:p.x,y:p.y+.035,z:p.z-1.18,vx:0,vy:0,vz:0,age:1,rest:true,roll:0,yaw:0,spin:0,
  }]
  stepDarkGear(g,.016,p,{yaw:Math.PI,pitch:-.6,take:true})
  assert.equal(g.lights.length,1)
  assert.doesNotMatch(g.prompt,/^E ·/)
  stepDarkGear(g,.016,p,{yaw:0,pitch:-.88,take:true},false,()=>({t:.51,nx:1,ny:0,nz:0,push:0}))
  assert.equal(g.lights.length,1,'a solid wall blocks the light pickup')
  stepDarkGear(g,.016,p,{yaw:0,pitch:-.88,take:true})
  assert.equal(g.lights.length,0)
  assert.equal(g.remaining,Infinity)
})

test('Тихий бросок остаётся у ног, сила непрерывна, дальность не зависит от кадров',()=>{
  const distances=[]
  for(const time of [0,.5,1.2]){
    for(const fps of [10,60,120]){
      const g=equip(),p=at(181)
      const light=launch(g,p,time,0,fps)
      tick(g,4,p,{},fps)
      assert.ok(light.rest && Math.abs(light.y-p.y-.035)<.01)
      const d=p.z-light.z
      if(fps===10)distances.push(d)
      else assert.ok(Math.abs(d-distances.at(-1))<.4)
    }
  }
  assert.ok(distances[0]<1 && distances[1]>3 && distances[1]<14 && distances[2]>17)
})

test('Пауза отменяет замах. Подбор убирает один из десяти огней с настила',()=>{
  const g=equip(),p=at(74)
  tick(g,1,p,{holding:true})
  stepDarkGear(g,.01,p,{cancel:true,release:true})
  assert.ok(!g.charge && !g.lights.length)
  for(let i=0;i<10;i++){launch(g,p);tick(g,.75,p)}
  tick(g,90,p)
  assert.equal(g.remaining,Infinity)
  assert.ok(g.hasFlare && !g.lit && g.lights.length===10 && g.lights.every(l=>l.rest))
  for(const s of [82,-shade.z-13]){
    stepDarkGear(g,.01,at(s),{})
    assert.equal(g.prompt,'','нет подсказки вдали от светочей')
  }
  stepDarkGear(g,.01,p,{})
  assert.match(g.prompt,/Подобрать светоч/)
  stepDarkGear(g,.01,p,{take:true})
  assert.ok(g.hasFlare && g.remaining===Infinity && g.lights.length===9)
  stepDarkGear(g,.01,at(drain),{})
  assert.equal(g.active,false)
})

test('Прямое попадание сжигает облако, бросок в бездну не срабатывает',()=>{
  const g=equip(),p=at(-shade.z-13)
  tick(g,27,p)
  const miss=launch(g,p,1.2,Math.PI/2)
  tick(g,3,p)
  assert.equal(g.burn,null)
  assert.ok(miss.y<p.y-3)
  const hit=launch(g,p,1.2,0,10)
  tick(g,.9,p,{},10)
  assert.ok(g.burn && hit.z<shade.z && !hit.rest)
  tick(g,3,p)
  assert.ok(hit.rest && g.burn.age>1.5)
  tick(g,3,at(-shade.z))
  assert.equal(g.engulf,0)
  assert.ok(g.equipped && g.burn)
})

test('Светоч, пересёкший тень в кадре захвата, успевает спасти игрока',()=>{
  const g=equip(),p=at(-shade.z-13)
  launch(g,p,1.2,0,10)
  tick(g,.5,p,{},10)
  assert.ok(!g.burn && !g.engulf)
  stepDarkGear(g,.1,at(-shade.z-2.65),{})
  assert.ok(g.hit && g.burn && !g.engulf)
})

test('Живая тень поглощает на контакте, не задевая обход; одна попытка возвращает вниз к сумке',()=>{
  for(const fps of [10,60,120]){
    const g=equip(),p=spawn(2),keys={...neutral(),forward:1,run:true}
    const dt=1/fps
    launch(g,p)
    tick(g,1,p)
    tick(g,.15,at(-shade.z,shade.x+shade.radius+1))
    assert.equal(g.engulf,0)
    let resets=0,elapsed=0
    for(let i=0;i<fps*3;i++){
      if(!g.engulf && !resets)step(p,keys,dt)
      if(stepDarkGear(g,dt,p,{holding:true,release:!!g.engulf,take:true})){
        assert.ok(elapsed>.5 && elapsed<1.4)
        assert.ok(g.engulf && g.active)
        reset(p,keys,1)
        resets++
      }
      if(g.engulf){
        elapsed+=dt
        assert.equal(g.prompt,'')
        assert.ok(!g.charge && !g.swing)
      }
    }
    assert.equal(resets,1)
    assert.equal(p.liftProgress,1)
    assert.equal(p.z,-lift.center)
    assert.equal(g.engulf,0)
    assert.ok(!g.equipped && !g.lights.length && !g.burn)
    stepDarkGear(g,dt,at(flareBag.s,.2),{take:true})
    assert.equal(g.remaining,Infinity)
  }
})

test('Оставленные огни делят геометрию, свет в руке следует за выбором предмета',()=>{
  const lighting=lightingUniforms(), v=createDarkGearVisual(lighting)
  const camera=new PerspectiveCamera(74,16/9,.045,550)
  const g=equip(),p=at(74)
  camera.position.set(p.x,p.y+1.7,p.z)
  tick(g,1,p)
  v.update(camera,.016,g,false)
  assert.ok(lighting.flare.value.w>0 && lighting.flare.value.x>p.x && lighting.flare.value.y>camera.position.y)
  g.stowed=true
  v.update(camera,.016,g,false)
  assert.equal(lighting.flare.value.w,0)
  g.stowed=false
  v.update(camera,.016,g,false)
  assert.ok(lighting.flare.value.x>p.x && lighting.flare.value.w>0)
  assert.ok(v.root.getObjectByName('HandLight').matrixWorld.determinant()>0)
  for(let i=0;i<9;i++){launch(g,p);tick(g,.8,p)}
  v.update(camera,.016,g,false)
  assert.equal(lighting.lampCount.value,9)
  assert.equal(v.root.getObjectByName('GroundFlares').count,9)
  let calls=0
  v.root.traverseVisible(o=>{if(o.geometry)calls++})
  assert.ok(calls<=7)
  v.update(camera,0,null,false)
  assert.equal(lighting.flare.value.w,0)
  assert.equal(lighting.lampCount.value,0)
  v.dispose()
  lighting.overcast.value.dispose()
})

test('Двадцать светочей на настиле, старейший исчезает первым, каждый гаснет через 600 секунд',()=>{
  const g=equip(),p=at(78)
  const first=launch(g,p)
  tick(g,.9,p)
  for(let i=0;i<19;i++){launch(g,p);tick(g,.9,p)}
  assert.equal(g.lights[0],first)
  const second=g.lights[1]
  launch(g,p)
  tick(g,.9,p)
  assert.equal(g.lights.length,20)
  assert.equal(g.lights[0],second)
  assert.ok(g.hasFlare && g.remaining===Infinity)
  const v=createDarkGearVisual(lightingUniforms())
  const camera=new PerspectiveCamera()
  camera.position.set(p.x,p.y+1.7,p.z)
  v.update(camera,.016,g,false)
  assert.equal(v.root.getObjectByName('GroundFlares').count,20)
  v.dispose()
  second.age=599.9
  stepDarkGear(g,.05,p,{})
  assert.equal(g.lights.length,20)
  stepDarkGear(g,.06,p,{})
  assert.equal(g.lights.length,19)
  assert.ok(!g.lights.includes(second))
  stepDarkGear(g,.01,at(lift.center),{},true)
  assert.ok(!g.equipped && !g.lights.length && g.shades.every(s=>!s.dispersed&&!s.burn))
})

test('Огонь появляется на чирканье, перед броском есть замах без подсказки',()=>{
  const g=createDarkGear(),p=at(flareBag.s)
  stepDarkGear(g,.01,p,{take:true})
  assert.ok(!g.ignited && !g.lit)
  stepDarkGear(g,.016,p,{ignite:true})
  let strike=0,light=0
  for(let i=0;i<60;i++){
    stepDarkGear(g,1/60,p,{})
    if(g.struck)strike=i
    if(g.ignited)light=i
  }
  assert.ok(strike>0 && light>strike && g.lit)
  tick(g,1.22,p,{holding:true})
  assert.equal(g.charge,1)
  assert.equal(g.prompt,'')
  stepDarkGear(g,.016,p,{release:true})
  assert.ok(g.hasFlare && !g.lights.length)
  tick(g,.2,p)
  assert.equal(g.lights.length,1)
  assert.ok(!g.lit)
})

test('Светоч на настиле под краем тени сжигает её, не пролетая сквозь объём',()=>{
  const g=equip(), p=at(123)
  const z=shade.z+.15, floor=routeAt(-z).y
  const light={x:shade.x+2.6,y:floor+.17,z,vx:0,vy:-2,vz:0,age:1,rest:false,yaw:0,roll:0,spin:0}
  assert.ok(Math.hypot(light.x-shade.x,light.y-shade.y,light.z-shade.z)>shade.radius)
  g.lights.push(light)
  stepDarkGear(g,.1,p,{})
  assert.ok(light.rest && g.hit && g.burn)
  assert.ok(g.burn.y<-2)
  stepDarkGear(g,.1,p,{})
  assert.ok(!g.hit && g.burn.age>=.1)
})

test('Огонь ниже пола или сбоку не сжигает тень; приземление успевает сорвать захват',()=>{
  const z=shade.z, floor=routeAt(-z).y
  const light={x:shade.x+2.6,y:floor+.035,z,vx:0,vy:0,vz:0,age:1,rest:true,yaw:0,roll:0,spin:0}
  for(const off of [{y:floor-1},{x:shade.x+shade.radius+.5}]){
    const g=equip()
    g.lights.push({...light,...off})
    stepDarkGear(g,.1,at(123),{})
    assert.equal(g.burn,null)
  }
  const g=equip()
  g.engulf=.4
  g.lights.push({...light,y:floor+.18,vy:-2,rest:false})
  assert.equal(stepDarkGear(g,.1,at(-z),{}),false)
  assert.ok(g.burn && g.engulf===0)
})