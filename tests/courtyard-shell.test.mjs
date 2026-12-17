import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { serviceGateEnds } from '../src/shaft/layers/serviceDescent.ts'
import { islandDeck } from '../src/shaft/layers/islandDeck.ts'
import { liftDrum } from '../src/shaft/layers/liftDrum.ts'
import { liftCar, liftShaft } from '../src/shaft/layers/lift.ts'
import { lift } from '../src/shaft/route.ts'
import { starterFloor, deckHeight, starterHeight, homeX, islandRadius, tread, risers } from '../src/shaft/starter.ts'

const rails = [], metal = new Batch(), stone = new Batch()
const beam = metal.beam.bind(metal)
metal.beam = (a,b,r,c) => {
  if (r===.048) rails.push([a,b])
  beam(a,b,r,c)
}
const kit = {stone,metal,stencil:new Batch(),red:[],white:[]}
islandDeck(kit)
liftDrum(kit)
liftShaft(kit)
const group = new Group()
stone.attach(group,new MeshBasicMaterial())
metal.attach(group,new MeshBasicMaterial())
const hit = (x,y,z,dx,dy,dz,d) =>
  new Raycaster(new Vector3(x,y,z),new Vector3(dx,dy,dz),.001,d).intersectObjects(group.children)[0]

test('Одно ограждение без наложений и перекладин в проходе; углы не висят в воздухе', () => {
  const links = new Map()
  assert.ok(rails.length > 60)
  for (const [a,b] of rails) {
    for (const p of [a,b]) {
      const key = p.map(n=>n.toFixed(5)).join('/')
      links.set(key, (links.get(key) ?? 0) + 1)
    }
    for (const t of [.1,.5,.9]) {
      const x = a[0]+t*(b[0]-a[0]), z = a[2]+t*(b[2]-a[2])
      assert.ok(!starterFloor(x,z), 'Перекладина на дорожке: '+[x,z])
    }
  }
  assert.ok([...links.values()].every(n=>n<=2))
  // Обычное ограждение заканчивается у трёх прежних выходов и запертой калитки.
  assert.equal([...links.values()].filter(n=>n===1).length,8)
  for(const [x,z] of serviceGateEnds)assert.equal(links.get([x,deckHeight+.98,z].map(n=>n.toFixed(5)).join('/')),1)
})

test('У колонны есть наружная и внутренняя стенки; насквозь видны только порталы', () => {
  for (const x of [-1.9,0,1.9]) {
    assert.ok(!hit(x,1.7,-17,0,0,-1,8), 'Проход в лифт перекрыт')
    assert.ok(!hit(x,lift.bottom+1.7,-lift.exit,0,0,-1,21), 'Выход из лифта перекрыт')
  }
  for (const y of [-8,1.7,6,14]) {
    assert.ok(hit(-24,y,-33,1,0,0,16), 'Нет внешней стенки')
    assert.ok(hit(-6,y,-33,-1,0,0,14), 'Нет внутренней стенки')
  }
  for (const x of [-10,-6,-2,2,6]) {
    assert.ok(!hit(x,1.6,-16,0,0,-1,3), 'Колонна выходит на настил')
  }
})

test('Оба выхода с острова спускаются на дорогу по ступеням без щелей',()=>{
  for(const east of [false,true]){
    const heights=[]
    for(let i=0;i<=risers;i++){
      const d=islandRadius+(i-.5)*tread
      const x=east ? homeX+d : homeX,z=east ? -1 : -d
      // Высоту задаёт бетон. Сверху выступают противоскользящие полосы.
      const ground=new Raycaster(new Vector3(x,1,z),new Vector3(0,-1,0)).intersectObject(group.children[0])[0]
      const y=deckHeight*(1-i/risers)
      assert.ok(ground && Math.abs(ground.point.y-y)<.005)
      assert.ok(Math.abs(starterHeight(x,z)-y)<.005)
      heights.push(y)
    }
    assert.ok(new Set(heights).size>=4)
  }
  for(const [x,z] of [[25,-16],[6,-16],[0,-21],[38,-1]]){
    const ground=hit(x,.25,z,0,-1,0,1)
    assert.ok(ground && Math.abs(ground.point.y)<.001)
  }
})

test('Кабина по обеим осям в центре бетонного ствола',()=>{
  const deck=new Batch(),car=new Group(),shell=new Group()
  liftCar(deck,new Batch())
  deck.attach(car,new MeshBasicMaterial())
  const center=new Box3().setFromObject(car).getCenter(new Vector3())
  const wall=new Batch()
  liftDrum({stone:wall,metal:new Batch(),stencil:new Batch(),red:[]})
  wall.attach(shell,new MeshBasicMaterial())
  const distance=(dx,dz)=>{
    const start=new Vector3(center.x,16,center.z)
    const [rim]=new Raycaster(start,new Vector3(dx,0,dz)).intersectObject(shell)
    assert.ok(rim,'Нет внутренней стенки')
    return rim.distance
  }
  // Небольшой допуск на хорды многогранного цилиндра.
  for(const [x,z] of [[1,0],[0,1]]){
    assert.ok(Math.abs(distance(x,z)-distance(-x,-z))<.1,'Смещение оси '+[x,z])
  }
})

test('Есть непрерывный настил до кабины, проход при прыжке и свободный ход вниз',()=>{
  for (const x of [-2.2,0,2.2]) {
    for(let s=19.05;s<lift.entry;s+=.2){
      const floor=hit(x,.15,-s,0,-1,0,.2)
      assert.ok(floor && Math.abs(floor.point.y)<.04 && starterFloor(x,-s),'Нет пола: '+[x,s])
    }
    for (const y of [.22,1.7,3.15]) {
      assert.ok(!hit(x,y,-19,0,0,-1,lift.entry-19),'Загромождён проход к платформе')
      assert.ok(!hit(x,lift.bottom+y,-lift.exit,0,0,-1,18),'Загромождён выход')
    }
    for (const s of [lift.entry+.5,lift.center,lift.exit-.8]){
      assert.ok(!hit(x,lift.bottom+.1,-s,0,1,0,3.15-lift.bottom),'Препятствие в стволе')
    }
  }
})

test('Галерея закрыта по бокам и сверху; 04 только на наружном портале',()=>{
  for(let s=lift.portal+.1;s<lift.entry;s+=.35){
    for(const side of [-1,1]){
      const wall=hit(0,1.7,-s,side,0,0,2.7)
      assert.ok(wall && wall.distance>2.25,'Просвет или выступ в стене на '+s)
    }
    const ceiling=hit(0,0,-s,0,1,0,4.35)
    assert.ok(ceiling && ceiling.distance>3.15,'Разрыв свода на '+s)
  }
  const numbers=new Group()
  kit.stencil.attach(numbers,new MeshBasicMaterial())
  const [label]=new Raycaster(new Vector3(0,1.7,-17),new Vector3(0,0,-1)).intersectObject(numbers)
  assert.equal(label,undefined,'Прежний номер не должен торчать на оси кабины')
  const [outside]=new Raycaster(new Vector3(0,5.1,-17),new Vector3(0,0,-1)).intersectObject(numbers)
  assert.ok(outside && -outside.point.z<lift.portal,'Сохранить уличное обозначение участка')
})
