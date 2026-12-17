import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn, reset, step, weather } from './pool-simulation.mjs'
import { neutral } from '../src/shaft/motion.ts'
import { routeAt } from '../src/shaft/poolRoute.ts'
import { tourWaterAccess, walksInPump, waterActionLabel } from '../src/shaft/waterAccess.ts'

const controls=(values={})=>({...neutral(),...values})
function advance(p, input, seconds) {
  for (let i=0;i<Math.round(seconds*120);i++) step(p,input,1/120)
}
const at=(s,x,y)=>({...spawn(s<569?8:9),z:-s,x,y})
test('Гермолюк держит робота; E открывает только с поста и без телепорта',()=>{
  const p=at(560,routeAt(560).x,routeAt(560).y), k=controls({forward:1,run:true,waterAction:true})
  advance(p,k,1.8)
  assert.ok(-p.z<569 && -p.z>568,'не проходит сквозь закрытую створку')
  assert.equal(p.access.hatch,0)
  k.waterAction=true
  advance(p,k,.25)
  assert.ok(p.access.hatch>0 && p.access.hatch<.7 && -p.z<569)
  advance(p,k,1.7)
  assert.ok(-p.z>575 && p.access.hatch===1)
  reset(p,k,9); assert.equal(p.access.hatch,1)
  reset(p,k,8); assert.equal(p.access.hatch,0)
})

test('Бассейн глубже и шире на запад; прежних невидимых колонн и восточных решёток нет',()=>{
  const p=at(640,0,-66)
  advance(p,controls({vertical:1,side:1,run:true}),8)
  assert.ok(p.x>40 && p.x<42 && p.y+1.7<-42 && p.y+1.7>-44)
  const west=at(620,12,-65)
  advance(west,controls({side:-1,run:true}),8)
  assert.ok(west.x<-63.55 && west.x>-64)
  advance(west,controls({vertical:-1,run:true}),5)
  assert.ok(west.y+1.7<-103 && west.y+1.7>-104)
  const columns=at(620,12,-65)
  advance(columns,controls({side:1,run:true}),1.6); assert.ok(columns.x>31)
  const oldFan=at(634,36,-69.7)
  advance(oldFan,controls({side:1,run:true}),2); assert.ok(oldFan.x>41.5 && oldFan.x<42)
})
test('Единственная большая решётка физически выступает перед западной стеной',()=>{
  const grille=at(701,-53,-74.7)
  advance(grille,controls({side:-1,run:true}),2)
  assert.ok(grille.x>-62.36 && grille.x<-61.7)
})
test('Магистраль на дне имеет круглую коллизию до скруглённого отвода к насосной',()=>{
  const front=at(697,-18,-98.2)
  advance(front,controls({forward:1}),.8)
  assert.ok(-front.z>698 && -front.z<698.32,'из воды нельзя проплыть через видимую трубу')
  const over=at(697,-18,-95.42)
  advance(over,controls({forward:1}),1.1)
  assert.ok(-over.z>702,'вода над трубой свободна')
  const bend=at(708,35,-98.2)
  advance(bend,controls({side:1}),.8)
  assert.ok(bend.x>36.2 && bend.x<36.55,'восточный отвод продолжает ту же магистраль')
})
test('Затвор блокирует сам проём до окончания подъёма; в стену рядом не пропускает даже после открытия',()=>{
  const portal=at(808,routeAt(812).x,routeAt(812).y)
  advance(portal,controls({forward:1,run:true,waterAction:true}),1)
  assert.ok(-portal.z<812 && -portal.z>811 && !portal.access.outletRequested)
  portal.access.outletRequested=true
  advance(portal,controls({forward:1,run:true}),.45)
  assert.ok(-portal.z<812 && portal.access.outlet>0 && portal.access.outlet<1)
  advance(portal,controls({forward:1}),3)
  assert.ok(-portal.z>812 && portal.access.outlet===1)
  const wall=at(807,-10,-78)
  wall.access.outlet=1
  advance(wall,controls({forward:1,run:true}),1)
  assert.ok(-wall.z<812 && -wall.z>811 && Math.abs(wall.x+10)<.01)
})
test('Затвор можно открыть только на сухом посту; возврат на контрольную точку сохраняет переключатель',()=>{
  const submerged=at(755,38,-64)
  advance(submerged,controls({waterAction:true}),3)
  assert.equal(submerged.access.outlet,0)
  assert.equal(waterActionLabel(submerged),null)
  const dry=at(755,38,-73.3)
  assert.match(waterActionLabel(dry),/затвор/i)
  advance(dry,controls({waterAction:true}),.1)
  assert.equal(dry.access.outletRequested,true)
  assert.equal(waterActionLabel(dry),null)
  reset(dry,neutral(),10)
  assert.equal(dry.access.outlet,1)
  reset(dry,neutral(),0,true)
  assert.equal(dry.access.outlet,0)
  assert.equal(spawn(11).access.outlet,1)
  assert.equal(tourWaterAccess(1,812).outlet,1)
  assert.equal(tourWaterAccess(1,740).outlet,0)
})

test('При осушении из-под потолка управление сменяется с плавания на ходьбу только один раз',()=>{
  const p=at(761,31.75,-69.4), k=controls({waterAction:true})
  let last=false, changes=0, biggestStep=0
  for(let n=0;n<720;n++){
    const y=p.y
    step(p,k,1/120)
    const walk=walksInPump(p)
    if(walk!==last)changes++
    biggestStep=Math.max(biggestStep,Math.abs(y-p.y))
    last=walk
  }
  assert.ok(last && p.grounded)
  assert.equal(changes,1,'сенсорные кнопки не должны мигать на проходящей по лицу воде')
  assert.ok(biggestStep<.08,'вода отпускает робота на пол без скачка камеры')
})

test('Шлюз осушается только изнутри; ходьба, потолок, возврат к плаванию',()=>{
  const p=at(761,27.5,-73.25)
  advance(p,controls({side:1}),.75)
  assert.ok(p.x>30 && p.x<34.5)
  advance(p,controls({waterAction:true}),.35)
  assert.ok(p.access.outer<1 && p.access.flood===1 && p.access.inner===0)
  advance(p,neutral(),6)
  assert.equal(p.access.flood,0); assert.equal(p.access.inner,1)
  assert.equal(p.access.outer,0); assert.ok(p.grounded)
  const w=weather(761,p.y+1.7,0,false,p.x,1,p.access)
  assert.equal(w.water,0)
  advance(p,controls({side:1,vertical:1,waterBoost:true}),1.6)
  assert.ok(p.x>36 && p.grounded && Math.abs(p.y+73.3)<.03)
  const x=p.x
  advance(p,controls({side:-1}), (x-31.75)/4.8+.15)
  assert.ok(p.x>29.7 && p.x<33.8)
  advance(p,controls({waterAction:true}),.35)
  assert.ok(p.access.inner<1 && p.access.flood===0 && p.access.outer===0)
  advance(p,neutral(),6); assert.equal(p.access.flood,1); assert.equal(p.access.outer,1)
  const wet=weather(761,p.y+1.7,0,false,p.x,1,p.access)
  assert.equal(wet.water,1)
  advance(p,controls({side:-1,waterBoost:true}),.9)
  assert.ok(p.x<29 && !p.grounded)
})
