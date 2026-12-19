import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { wasteBins, cartPivot, pivotPoint, repairShedSite as shed, shedFront, underCover, yardProps, propWalls, workCover } from '../src/shaft/repairYard.ts'
import { garage } from './garage-fixture.mjs'
import { paper } from '../src/shaft/printAtlas.ts'
import { print } from '../src/shaft/layers/garagePrints.ts'
import { livedInYard } from '../src/shaft/layers/yardDetails.ts'
import { yardBroomRuntime } from '../src/shaft/layers/yardBroomRuntime.ts'
import { serviceCourt } from '../src/shaft/layers/serviceCourt.ts'

// The loaded model includes equipment and posters in front of the walls.
const shell=garage.getObjectByName('stone')
const cast = (from, dir, target=garage) => new Raycaster(new Vector3(...from), new Vector3(...dir))
  .intersectObject(target)[0]?.point

test('open bay is walkable all the way to the repair bench', () => {
  const [x,z,width,depth] = shed.bench
  for (const dx of [0, -.48*shed.opening, .48*shed.opening]) {
    for (const y of [.08, .9, 1.7, 2.25]) {
      const first = cast([shed.x+dx,y,shedFront-1], [0,0,1])
      assert.ok(first && first.z >= z-depth/2-.001)
    }
  }
  for (const dx of [0, -.48*width, .48*width]) {
    const top = cast([x+dx,.9,shed.z],[0,0,1],shell)
    assert.ok(top && Math.abs(top.z-(z-depth/2)) < .001)
  }
})

test('repair shed encloses the bench on three sides and under a pitched tin roof', () => {
  const { x,z,width,wall } = shed
  for (const sign of [-1,1]) {
    const side = cast([x,1.7,z],[sign,0,0],shell)
    assert.ok(side && Math.abs(Math.abs(side.x-x)-width/2) <= wall)
    const jamb = cast([x+sign*(shed.opening+.2)/2,1.7,z],[0,0,-1],shell)
    assert.ok(jamb && Math.abs(jamb.z-shedFront) <= wall)
  }
  const front = cast([x,4,shedFront],[0,-1,0])
  const rear = cast([x,4,shed.bench[1]],[0,-1,0])
  assert.ok(front && rear && front.y > rear.y && rear.y > 2.35)
  assert.ok(cast([x,1.7,z],[0,1,0]), 'ceiling must be visible from inside')
})

function details(draw) {
  const group=new Group()
  const kit={metal:new Batch(),photos:new Batch(),posters:new Batch(),paper:new Batch(),stone:new Batch()}
  draw(kit)
  for(const [name,batch] of Object.entries(kit)){
    const material=new MeshBasicMaterial()
    material.name=name
    batch.attach(group,material)
  }
  return group
}

test('Гирлянды выше камеры в прыжке, рабочие столы по сторонам от прохода',()=>{
  const {bulbs}=garage.userData
  assert.ok(bulbs.length>=20 && bulbs.every(([,y])=>y>2.25))
  for (const dx of [-.97,0,.97]) {
    for(const y of [.23,.89,1.66,2.2]){
      const ray=new Raycaster(new Vector3(shed.x+dx,y,shedFront-.24),new Vector3(0,0,1),0,3.54)
      assert.equal(ray.intersectObject(garage).length,0)
    }
  }
  for(const s of [-1,1]){
    const ray=new Raycaster(new Vector3(shed.x,1.5,shed.z-.63),new Vector3(s,0,0))
    const hit=ray.intersectObject(garage)[0]
    assert.ok(hit && hit.distance>1.2 && hit.distance<2)
  }
})

test('У доски объявлений читаемая сторона обращена во двор',()=>{
  const yard=details(serviceCourt)
  const [x,z]=yardProps.board
  const side=new Raycaster(new Vector3(x+1.6,2.15,z),new Vector3(-1,0,0),0,2)
  const hit=side.intersectObject(yard)[0]
  assert.ok(hit && hit.object===yard.children[2] && hit.point.x>x)
  const top=new Raycaster(new Vector3(x,10,z),new Vector3(0,-1,0))
  assert.ok(top.intersectObject(yard)[0].point.y<2.6)
})

test('На верстаке в гараже свисает ветошь',()=>{
  const [x,z,,depth]=shed.bench
  const edge=z-depth/2
  const front=new Raycaster(new Vector3(x-.88,.84,edge-.25),new Vector3(0,0,1),0,.25)
  const cloth=front.intersectObject(garage)[0]
  assert.ok(cloth && cloth.distance>.19,'Ветошь должна оставаться у кромки верстака')
})

test('У стены под крышей стоит компрессор, бур развёрнут к двору, рядом лежат шины',()=>{
  const yard=details(serviceCourt)
  const {compressor,auger,tyres}=yardProps
  assert.ok(auger[1]-compressor[1]>.32,'Стоянка всё ещё в одну линию')
  assert.ok(Math.hypot(auger[0]-tyres[0],auger[1]-tyres[1])<1.6,'Шины остались у угла дома')
  const [x,z]=tyres
  const rim=cast([x+.308,1.3,z],[0,-1,0],yard)
  assert.ok(rim && rim.y>.6 && rim.y<.8,'Не нашёл верхнюю покрышку')
  for(const item of [compressor,auger]){
    const [x,z,,,yaw]=propWalls.find(([u,v])=>u===item[0] && v===item[1])
    assert.ok(item===compressor ? yaw<-.1 : yaw>.15,'Нет отдельного поворота у коллизии')
    // Обод колеса и подошва стойки повернуты вместе с коллизией.
    const [dx,dz,top]=item===compressor ? [.491,.26,.282] : [.267,.188,.088]
    for(const sign of [-1,1]){
      const [u,v]=pivotPoint({x,z,yaw},x+sign*dx,z+dz)
      const ray=cast([u,top+.018,v],[0,-1,0],yard)
      assert.ok(ray && Math.abs(ray.y-top)<.002,'Неверный поворот детали: '+[u,v])
    }
  }
})

test('В фильтре пустое гнездо: снятая колба лежит на стопке полых покрышек',()=>{
  const yard=details(serviceCourt)
  const {x,z}=workCover
  const filterAt=dx=>new Raycaster(new Vector3(x+dx,1.58,z+.6),new Vector3(0,0,-1),0,.53)
    .intersectObject(yard).length>0
  assert.ok(filterAt(-.29) && filterAt(.29))
  assert.equal(filterAt(0),false)
  const [u,v]=yardProps.tyres
  const bore=new Raycaster(new Vector3(u,.65,v),new Vector3(0,-1,0),0,.59)
  assert.equal(bore.intersectObject(yard).length,0)
  const part=cast([u,1.25,v-.106],[0,-1,0],yard)
  assert.ok(part && part.y>.85 && part.y<.95)
})

test('Вместо столярки стоят компрессор и бур, старой крыши нет, проход перед баками свободен',()=>{
  const yard=details(kit=>{livedInYard(kit);serviceCourt(kit)})
  const {compressor,auger}=yardProps
  for(const [x,z] of [compressor,auger]){
    assert.ok(x>23.6 && x<26.9 && z>4.1 && z<5.9)
    const head=cast([x,2,z],[0,-1,0],yard)
    // Луч попадает в красный кожух компрессора либо в верхний бак бура.
    assert.ok(head && (x===compressor[0] ? head.y>1.2 && head.y<1.3 : head.y>1.6))
  }
  const gap=(compressor[0]+compressor[2]/2+auger[0]-auger[2]/2)/2
  assert.ok(gap>compressor[0]+compressor[2]/2)
  assert.equal(cast([gap,1.3,(compressor[1]+auger[1])/2],[0,-1,0],yard),undefined,'Осталась столешница')
  for(const [x,z] of [[22.03,5.12],[23.39,5.34],[27.92,5.22],[30.14,4.69],[28.8,5.22]]){
    assert.equal(underCover(x,z),false,'Остался невидимый потолок над '+[x,z])
    const ray=new Raycaster(new Vector3(x,4,z),new Vector3(0,-1,0),0,3.98)
    assert.equal(ray.intersectObject(yard).length,0,'Остались детали на '+[x,z])
  }
})

test('За вагончиком справа от шин стоят два синих бака с крышками, рядом только съёмный веник',()=>{
  const yard=details(serviceCourt)
  const [tx,,tw]=yardProps.tyres
  const bins=propWalls.filter(([x,z])=>x>tx+tw/2 && x<29 && z>4 && z<4.8)
  assert.equal(bins.length,2)
  let right=tx+tw/2
  for(const [x,z,w,d,yaw=0] of bins){
    const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw))
    assert.ok(x-(w*c+d*s)/2>right && z-(w*s+d*c)/2>3.85)
    right=x+(w*c+d*s)/2
    assert.equal(underCover(x,z),false)
    const lid=cast([x,4,z],[0,-1,0],yard)
    assert.ok(lid && lid.y>.9 && lid.y<1.15,'Бак с крышкой под открытым небом')
    const [hit]=new Raycaster(new Vector3(x,.46,z+1),new Vector3(0,0,-1)).intersectObject(yard)
    assert.ok(hit && Math.abs(hit.point.z-z-d/2)<.15)
    const color=hit.object.geometry.attributes.color
    assert.ok(color.getZ(hit.face.a)>color.getY(hit.face.a)*1.3,'Синий пластик')
  }
  const [x,z]=yardProps.sweeper
  const mounted=yardBroomRuntime(new MeshBasicMaterial(),0).brush
  yard.add(mounted); yard.updateMatrixWorld(true)
  const broom=cast([x-.04,.065,z+.6],[0,0,-1],yard)
  assert.ok(broom && Math.abs(broom.z-z)<.1,'Щетина метёлки')
  const pan=cast([x+.04,.3,z+.19],[0,-1,0],yard)
  assert.ok(!pan || pan.y<=0,'Лоток совка остался на земле')
})

test('Маркировка сортировки занимает один участок стенки без наложений',()=>{
  const yard=details(serviceCourt)
  for(const [i,[x,z,w,d,yaw]] of wasteBins.entries()){
    const s=Math.sin(yaw),c=Math.cos(yaw)
    for(const dx of [-.119,.013,.124])for(const y of [.708,.779]){
      const ray=new Raycaster(new Vector3(x+s+c*dx,y,z+c-s*dx),new Vector3(-s,0,-c),0,1)
      const hits=ray.intersectObject(yard)
      assert.equal(hits.length,1,'Вместо одной печатной поверхности есть наложения')
      assert.equal(hits[0].object.material.name,'posters')
      const [l,t,r,b]=i ? print.wasteBin : print.metalBin
      const {uv}=hits[0]
      assert.ok(uv.x*1024>l && uv.x*1024<r && (1-uv.y)*1024>t && (1-uv.y)*1024<b)
    }
    const lid=cast([x,2,z],[0,-1,0],yard)
    assert.ok(lid.y>=1.09 && w>=.66 && d>=.74,'Объём бака и его коллизия не выросли вместе')
  }
})

test('Сорговый веник с длинным черенком, широким веером и одной текстурированной моделью',()=>{
  const rig=yardBroomRuntime(new MeshBasicMaterial(),0)
  assert.equal(rig.brush.children.length,1)
  const {geometry,material}=rig.brush.children[0]
  const size=new Box3().setFromBufferAttribute(geometry.attributes.position).getSize(new Vector3())
  assert.ok(size.x>=.32 && size.x<=.39 && size.y>=1.32 && size.y<=1.4 && size.z<.1)
  assert.ok(material.map && material.map.image.width>=64 && material.map.image.width<=128)
  assert.ok(geometry.index.count/3<3500)
  const yard=details(serviceCourt), [x,z]=yardProps.sweeper
  for(const dx of [-.15,.15]){
    const tray=cast([x+.05+dx,.26,z+.18],[0,-1,0],yard)
    assert.ok(!tray || tray.y<=0)
  }
})

test('У торцевого окна отдельный щит, над объявлениями и рабочими местами крыши',()=>{
  const yard=details(serviceCourt)
  const {board,compressor,auger,cabinet}=yardProps
  assert.ok(cabinet && cabinet[0]>29.6 && cabinet[1]+cabinet[3]/2<1.32)
  const face=board[0]+board[2]/2
  const notices=[-1.42,0,1.42].map(dz=>[face+.6,board[1]+dz])
  for(const [x,z] of [...notices,compressor,auger,cabinet]){
    assert.ok(underCover(x,z),'Прыжок под навесом не ограничен: '+[x,z])
    const ray=new Raycaster(new Vector3(x,4,z),new Vector3(0,-1,0))
    const y=ray.intersectObject(yard)[0]?.point.y
    assert.ok(y>2.31 && y<2.96, 'Нет навеса над '+[x,z]+', y='+y)
  }
  // Перед стендом остаётся открытое место для чтения, без невидимого потолка.
  for(const dz of [-1.25,0,1.25]) {
    const x=face+1, z=board[1]+dz
    assert.equal(underCover(x,z),false)
    const open=new Raycaster(new Vector3(x,4,z),new Vector3(0,-1,0),0,1.8)
    assert.equal(open.intersectObject(yard).length,0)
  }
  const screen=new Raycaster(new Vector3(cabinet[0]+1.5,1.32,cabinet[1]),new Vector3(-1,0,0))
  assert.equal(screen.intersectObject(yard)[0]?.object.material.name,'paper')
})

test('Короткий навес за домом укрывает только перенесённую технику, тележка и ящик на открытом воздухе',()=>{
  const yard=details(serviceCourt)
  const {diagnostics,boxes,compressor,auger}=yardProps
  for(const item of [compressor,auger]){
    const [x,z,w,d,yaw]=propWalls.find(([u,v])=>u===item[0] && v===item[1])
    for(const s of [-1,1]) for(const t of [-1,1]){
      const [px,pz]=pivotPoint({x,z,yaw},x+s*w/2,z+t*d/2)
      assert.ok(px>20.48 && px<29.52)
      assert.ok(underCover(px,pz),'Открытый угол: '+[px,pz])
      const ray=new Raycaster(new Vector3(px,4,pz),new Vector3(0,-1,0),0,1.69)
      assert.ok(ray.intersectObject(yard).length,'Нет крыши над углом: '+[px,pz])
    }
  }
  for(const x of [23.8,25,26.2]) assert.equal(underCover(x,-1.62),false)
  for(const [x,z] of [diagnostics,boxes,[18.59,5.04],[20.16,5.4]]){
    assert.equal(underCover(x,z),false)
    assert.equal(new Raycaster(new Vector3(x,4,z),new Vector3(0,-1,0),0,1.85).intersectObject(yard).length,0)
  }
  const [faceX]=pivotPoint(cartPivot,cartPivot.x,cartPivot.z-.4)
  assert.ok(faceX<cartPivot.x)
})

test('За гаражом проход между стеной и краем настила свободен',()=>{
  const yard=details(serviceCourt)
  for(const x of [16.51,17.35,17.925,18.55]){
    assert.equal(cast([x,3,4.99],[0,-1,0],yard),undefined)
  }
})

test('Оба объявления и два постера видны на стенде, восьмиугольный знак закреплён на дверце',()=>{
  const yard=details(serviceCourt)
  const [x,z]=yardProps.board
  const [cx,cz]=yardProps.cabinet
  function check(u,y,v,rect){
    const ray=new Raycaster(new Vector3(u+1.6,y,v),new Vector3(-1,0,0))
    const [hit]=ray.intersectObject(yard)
    assert.ok(hit && hit.object.material.name==='paper')
    const [l,t,r,b]=rect
    const a=hit.uv.x*1024,h=(1-hit.uv.y)*1024
    assert.ok(a>l && a<r && h>t && h<b)
  }
  check(x,1.47,z,paper.skates)
  check(x,.847,z,paper.free)
  check(x,1.28,z+1.07,paper.portrait)
  check(x,1.36,z-1.08,paper.forgiveness)
  check(cx,1.345,cz,paper.stop)
  const corner=new Raycaster(new Vector3(cx+1.6,1.65,cz+.304),new Vector3(-1,0,0))
  assert.equal(corner.intersectObject(yard)[0]?.object.material.name,'photos')
})
