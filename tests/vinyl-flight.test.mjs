import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { recordSize, recordSlot } from '../src/shaft/vinylPickerLayout.ts'
import { createRecordFlight } from '../src/components/Scene/recordFlight.ts'
import { receiver, repairShedSite, pivotPoint } from '../src/shaft/repairYard.ts'
import { deckHeight } from '../src/shaft/starter.ts'
import { vinyl, vinylSide } from '../src/shaft/vinyl.ts'

const expected=['06','01','02','03','05','07','04','08','09']
const display=expected.map(id=>vinyl.find(item=>item.id===id))
const aspects=[390/844, 1, 4/3, 16/9, 21/9]

test('В девяти ячейках остаётся место для подписей, кнопок и выдвинутого диска',()=>{
  for(const a of aspects){
    const size=recordSize(a), width=size/a
    const slots=display.map((_,i)=>recordSlot(i,a))
    for(const [i,[x,y]] of slots.entries()){
      assert.ok(x-width*.56>0 && x+width*.8<1)
      assert.ok(y-size*.53>.07 && y+size*.54<.8)
      if(i%3) assert.ok(x-slots[i-1][0]>width*1.35)
      if(i>=3) assert.ok(y-slots[i-3][1]>size+.07)
    }
  }
})

// Используем настоящую геометрию, камеру и матрицы Three без браузера и GPU.
function studio(t,aspect=16/9){
  const images=[]
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})}, {get:(target,key)=>target[key]??(()=>{})})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  globalThis.Image=class {constructor(){images.push(this)}}
  const camera=new PerspectiveCamera(74,aspect,.045,550)
  const [x,z]=pivotPoint(repairShedSite,receiver.x-.8,receiver.z)
  camera.position.set(x,deckHeight+1.7,z)
  const flight=createRecordFlight()
  t.after(()=>{
    flight.dispose()
    delete globalThis.document
    delete globalThis.Image
  })
  const advance=(dt,picker,reduced=false,playing=null)=>{
    camera.rotation.set(-.1,-.5,0,'YXZ')
    flight.update(camera,dt,picker,reduced,playing)
    camera.updateMatrixWorld()
    flight.root.updateMatrixWorld(true)
  }
  return {advance,images,camera,root:flight.root,flight}
}

const opened={hovered:null}

test('Одни и те же девять непрозрачных конвертов стоят на полке, взлетают и физически возвращаются',t=>{
  const {root,images,advance,camera}=studio(t)
  const near=camera.position.clone()
  camera.position.set(1,99,1)
  advance(.1,undefined)
  const initial=camera.quaternion.clone()
  assert.equal(images.length,0,'Заставка не ждёт загрузки обложек')
  const sleeves=display.map(r=>root.getObjectByName('record-'+r.id))
  assert.ok(sleeves.every(g=>g && g.visible),'Конверты стоят на полке ещё до первого запуска')
  const poses=sleeves.map(g=>g.matrixWorld.clone())
  for(const [i,sleeve] of sleeves.entries()){
    const [x,z]=pivotPoint(repairShedSite,receiver.x+.13+i*.0105,receiver.z+i*.024)
    assert.ok(sleeve.position.distanceTo(new Vector3(x,deckHeight+1.344,z))<.001)
    sleeve.traverse(mesh=>{if(mesh.isMesh)for(const material of [mesh.material].flat()){
      assert.ok(material.depthTest && material.depthWrite && material.fog)
      assert.equal(material.transparent,false)
    }})
  }

  camera.position.copy(near)
  advance(.1,undefined)
  assert.ok(images.length>=9,'Осмотр полки загружает обложки')
  const [first]=sleeves, last=sleeves.at(-1), origin=first.position.clone()
  advance(.24,opened)
  assert.ok(first.position.y>origin.y)
  assert.ok(Math.abs(first.position.z-origin.z)<.001,'В начале подъём прямой, над кромкой полки')
  assert.ok(last.matrixWorld.equals(poses.at(-1)),'Дальние конверты остаются на полке до своей очереди')
  assert.ok(initial.angleTo(camera.quaternion)>.2)

  advance(.7,opened)
  const pose=first.position.clone()
  advance(.22,opened)
  assert.ok(first.position.distanceTo(pose)>0)
  assert.notDeepEqual(first.position.toArray(),origin.toArray())
  const size=first.scale.x, disc=first.getObjectByName('vinyl')
  const idle=disc.position.x
  advance(.1,{hovered:'06'})
  assert.equal(first.scale.x,size,'При наведении двигается пластинка, конверт не увеличивается')
  assert.ok(disc.position.x>idle)
  advance(.1,opened,false,display[0])
  assert.equal(disc.visible,false,'Диск на проигрывателе, его конверт пуст')
  advance(.1,undefined,false,display[0])
  assert.ok(!first.matrixWorld.equals(poses[0]))
  advance(.65,undefined,false,display[0])
  assert.ok(camera.quaternion.angleTo(initial)<1e-6)
  for(const [i,record] of display.entries()){
    assert.equal(root.getObjectByName('record-'+record.id),sleeves[i])
    assert.ok(sleeves[i].matrixWorld.equals(poses[i]))
  }
  const assets=images.length
  advance(1,opened)
  assert.equal(images.length,assets,'Повторный выбор не загружает те же обложки')
})

test('Перед камерой все девять моделей совпадают с центрами кнопок, включая портретный экран',t=>{
  const {root,camera,advance}=studio(t)
  for(const aspect of aspects){
    camera.aspect=aspect
    camera.updateProjectionMatrix()
    advance(1,opened)
    for(const [i,record] of display.entries()){
      const mesh=root.getObjectByName('record-'+record.id)
      const projected=mesh.getWorldPosition(new Vector3()).project(camera)
      const [x,y]=recordSlot(i,aspect)
      assert.ok(Math.abs(.5+projected.x/2-x)<.005)
      assert.ok(Math.abs(.5-projected.y/2-y)<.005)
      assert.ok(projected.z<1 && projected.z>-1)
    }
  }
})

test('Сокращённое движение: сразу перед камерой, без дрейфа, мгновенное закрытие',t=>{
  const {root,advance}=studio(t)
  advance(0,opened,true)
  assert.equal(root.visible,true)
  const item=root.getObjectByName('record-04')
  const matrix=item.matrixWorld.clone()
  advance(2,opened,true)
  assert.ok(item.matrixWorld.equals(matrix))
  advance(0,undefined,true)
  assert.ok(Math.abs(item.position.y-deckHeight-1.344)<.001)
})
function shelfPositions(root){
  return display.map(record=>root.getObjectByName('record-'+record.id).position.clone())
}

function stack(root,slots) {
  return slots.map(position => {
    const matches=root.children.filter(group=>group.position.distanceTo(position)<.001)
    assert.equal(matches.length,1,'В каждой позиции только один настоящий конверт')
    return matches[0].name.slice(-2)
  })
}

test('Выбранный конверт возвращается на первое место, остальные сохраняют порядок; повторный выбор и смена записи',t=>{
  const {root,advance,camera}=studio(t)
  const slots=shelfPositions(root)
  const active=vinyl[3], second=vinyl[7]
  const before=Object.fromEntries(root.children.map(group=>[group.name,group]))
  advance(1,opened)
  advance(.75,undefined,false,active)
  assert.deepEqual(stack(root,slots),['04',...expected.filter(id=>id!=='04')])

  advance(1,opened,false,active)
  for(const [i,record] of display.entries()){
    const item=root.getObjectByName('record-'+record.id)
    assert.equal(item,before[item.name])
    assert.equal(item.getObjectByName('vinyl').visible,record!==active)
    const projected=item.position.clone().project(camera)
    const [x,y]=recordSlot(i,camera.aspect)
    assert.ok(Math.abs(.5+projected.x/2-x)<.005)
    assert.ok(Math.abs(.5-projected.y/2-y)<.005)
  }
  advance(.75,undefined,false,second)
  assert.deepEqual(stack(root,slots),['08',...expected.filter(id=>id!=='08')])
  advance(.1,undefined,false,null) // окончание трека при закрытой полке
  assert.ok(root.getObjectByName('record-08').position.y>slots[0].y)
  advance(.5,undefined)
  assert.deepEqual(stack(root,slots),expected)

  advance(1,opened,false,second)
  advance(.1,opened,false,null) // «Снять» не закрывает выбор, картинка в сетке не меняет место
  advance(.75,undefined)
  assert.deepEqual(stack(root,slots),expected)
})

test('При раннем выборе не переставляем ещё не поднявшиеся конверты скачком; Reduced Motion меняет порядок сразу',t=>{
  const {root,advance}=studio(t)
  const slots=shelfPositions(root)
  const chosen=vinyl[7]
  advance(.22,opened)
  advance(0,undefined,false,chosen)
  const item=root.getObjectByName('record-08')
  assert.ok(item.position.equals(slots[7]))
  advance(.35,undefined,false,chosen)
  advance(.5,undefined,false,chosen)
  assert.deepEqual(stack(root,slots),['08',...expected.filter(id=>id!=='08')])

  advance(0,opened,true,chosen)
  advance(0,undefined,true,vinyl[2])
  assert.deepEqual(stack(root,slots),['03',...expected.filter(id=>id!=='03')])
  advance(0,undefined,true)
  assert.deepEqual(stack(root,slots),expected)
})

test('Возврат идёт примерно две трети секунды, диск задвигается раньше, Esc и повторное открытие не скачут',t=>{
  const {root,advance,camera}=studio(t)
  advance(0,undefined)
  const normal=camera.quaternion.clone()
  const sleeve=root.getObjectByName('record-09')
  const vinylMesh=sleeve.getObjectByName('vinyl')
  const stored=sleeve.position.clone()
  advance(1,{hovered:'09'})
  const start=sleeve.matrixWorld.clone(), focused=vinylMesh.position.x
  advance(0,undefined)
  assert.ok(sleeve.matrixWorld.equals(start))
  assert.equal(vinylMesh.position.x,focused)

  for(let i=0;i<6;i++)advance(.04,undefined)
  assert.ok(vinylMesh.position.x<focused*.18,'Диск уже убран в конверт')
  assert.ok(sleeve.position.distanceTo(stored)>.04,'Сам конверт ещё ползёт к полке')
  const mid=sleeve.matrixWorld.clone(), view=camera.quaternion.clone()
  advance(0,opened)
  assert.ok(sleeve.matrixWorld.equals(mid))
  assert.ok(camera.quaternion.angleTo(view)<1e-6,'Смена направления не перескакивает на другой ракурс')
  advance(.04,opened)
  advance(1,opened)
  assert.ok(sleeve.position.distanceTo(stored)>.1,'Повторное открытие доходит до той же сетки')

  advance(.5,undefined)
  assert.ok(camera.quaternion.angleTo(normal)>.05,'Камера ещё плавно возвращается из гаражного ракурса')
  advance(.25,undefined)
  assert.ok(sleeve.position.equals(stored))
  assert.ok(camera.quaternion.angleTo(normal)<1e-6)
})

test('Порядок прилёта считается по 3D-конвертам и сбрасывается при закрытии; Reduced Motion без ожидания',t=>{
  const {root,advance,flight}=studio(t)
  const slotPoses=shelfPositions(root)
  const active=vinyl[3]
  // Сначала игравший Garden Gates возвращается первым на физическую полку.
  advance(1,opened)
  advance(.75,undefined,false,active)
  assert.equal(stack(root,slotPoses)[0],'04')
  assert.equal(flight.arrived,0)
  advance(.24,opened,false,active)
  assert.equal(flight.arrived,0)
  advance(.46,opened,false,active)
  assert.equal(flight.arrived,1<<6,'Сначала прилетает Garden Gates в нижнюю левую ячейку, не первая пластинка сетки')
  advance(.25,opened,false,active)
  assert.equal(flight.arrived,0b111111111)
  advance(0,undefined,false,active)
  assert.equal(flight.arrived,0)
  advance(0,opened,false,active)
  assert.equal(flight.arrived,0b111111111,'При быстром повторном открытии конверты уже на месте')
  advance(0,undefined,true,active)
  advance(0,opened,true,active)
  assert.equal(flight.arrived,0b111111111)
})

test('Garden Gates — один конверт и один диск; физический оборот показывает другую печать без дубля',t=>{
  const {root,images,advance}=studio(t)
  const [frontSlot]=shelfPositions(root)
  const album=root.getObjectByName('record-04')
  const cover=album.getObjectByName('sleeve')
  const disc=album.getObjectByName('vinyl')
  const faceA={hovered:'04',side04:'A'}, faceB={hovered:'04',side04:'B'}
  advance(1,faceA)
  assert.equal(root.children.length,9)
  assert.deepEqual(album.children.filter(child=>child.name!=='reverse-edge').map(child=>child.name),['vinyl','sleeve'])
  assert.ok(Array.isArray(cover.material))
  assert.ok(Array.isArray(disc.material))
  assert.notEqual(cover.material[4].map,cover.material[5].map)
  assert.notEqual(disc.material[0].map,disc.material[1].map)
  assert.ok(images.some(image=>image.src==='/records/04-b-sleeve.jpg'))
  const normal=()=>new Vector3(0,0,1).applyQuaternion(album.quaternion)
  const a=normal()
  advance(0,faceB)
  assert.ok(a.distanceTo(normal())<.001,'Нажатие не меняет сторону за один кадр')
  advance(.23,faceB)
  assert.ok(Math.abs(a.dot(normal()))<.94,'Промежуточный физический поворот')
  advance(.43,faceB)
  assert.ok(a.dot(normal())<-.98,'В кадре оборотная сторона')
  assert.equal(root.getObjectByName('record-04'),album)

  const playing=vinylSide(vinyl[3],'B')
  advance(.75,undefined,false,playing)
  assert.ok(album.position.distanceTo(frontSlot)<.001)
  assert.equal(disc.visible,false,'Если играет B, в конверте нет ни одной стороны диска')
  advance(0,faceA,true,playing)
  const settled=normal()
  advance(0,faceB,true,playing)
  assert.ok(settled.dot(normal())<-.999,'Reduced Motion показывает другую сторону без перехода')
  assert.equal(disc.visible,false,'Осмотр стороны A не снимает B с проигрывателя')
})

test('На полке Garden Gates показывает сторону, которая играет, даже после осмотра другой; без записи снова A',t=>{
  const {root,advance}=studio(t)
  const [frontSlot]=shelfPositions(root)
  const sleeve=root.getObjectByName('record-04')
  const usualSlot=sleeve.position.clone()
  const normal=()=>new Vector3(0,0,1).applyQuaternion(sleeve.quaternion)
  const a=normal(), A=vinylSide(vinyl[3],'A'), B=vinylSide(vinyl[3],'B')
  const previewA={hovered:null,side04:'A'}, previewB={hovered:null,side04:'B'}
  advance(1,previewB)
  advance(.75,undefined,false,B)
  assert.ok(sleeve.position.equals(frontSlot))
  assert.ok(a.dot(normal())<-.999,'На переднем месте видна B, не A')
  assert.equal(sleeve.getObjectByName('vinyl').visible,false)
  advance(1,previewA,false,B)
  const look=sleeve.quaternion.clone()
  advance(0,undefined,false,B)
  assert.ok(look.angleTo(sleeve.quaternion)<1e-6,'Начало возврата не перескакивает на другой поворот')
  for(let i=0;i<36;i++)advance(1/60,undefined,false,B)
  assert.ok(a.dot(normal())<-.999,'B уже видна у полки до конца возврата')
  advance(.2,undefined,false,B)
  assert.ok(sleeve.position.equals(frontSlot))
  assert.ok(a.dot(normal())<-.999,'Осмотр A не поворачивает играющую B на полке')

  advance(.12,undefined,false,null)
  assert.ok(sleeve.position.y>frontSlot.y+.28,'Чтобы вернуть A, конверт поднимается над стопкой')
  advance(.3,undefined,false,null)
  assert.ok(sleeve.position.equals(usualSlot))
  assert.ok(a.dot(normal())>.999)

  advance(0,previewB,true,A)
  advance(0,undefined,true,A)
  assert.ok(sleeve.position.equals(frontSlot))
  assert.ok(a.dot(normal())>.999)
  advance(0,undefined,true,B)
  assert.ok(a.dot(normal())<-.999,'Reduced Motion показывает фактически играющую сторону сразу')
})

test('Garden Gates: наведение выдвигает диск без оборота, из-за A выдвигается полноразмерная обложка B',t=>{
  const {root,advance,camera,flight}=studio(t)
  const album=root.getObjectByName('record-04')
  const cover=album.getObjectByName('sleeve')
  const disc=album.getObjectByName('vinyl')
  const edge=album.getObjectByName('reverse-edge')
  const other=root.getObjectByName('record-06')
  const normal=()=>new Vector3(0,0,1).applyQuaternion(album.quaternion).applyQuaternion(camera.quaternion.clone().invert())
  advance(1,opened)
  assert.equal(disc.position.x,0)
  assert.equal(edge?.visible,false)
  assert.equal(other.getObjectByName('reverse-edge'),undefined)
  assert.ok(other.getObjectByName('vinyl').position.x>.15,'Обычные конверты не меняются')
  const a=normal()
  advance(.07,{hovered:'04',side04:'A'})
  assert.ok(disc.position.x>.10,'Диск уже выезжает, без задержки на оборот')
  assert.equal(edge.visible,true)
  assert.equal(edge.material,cover.material[5],'Видна печать другой стороны')
  assert.equal(edge.children.length,0,'Нет дополнительной буквы поверх обложки')
  assert.equal(edge.geometry.parameters.width,cover.geometry.parameters.width)
  assert.equal(edge.geometry.parameters.height,cover.geometry.parameters.height)
  assert.deepEqual([...edge.geometry.getAttribute('uv').array],[0,1,1,1,0,0,1,0],'Изображение покрывает всю обложку в исходных пропорциях')
  assert.equal(flight.settledFlip,0)
  for(let i=0;i<18;i++){
    advance(.07,{hovered:'04',side04:'A'})
    assert.ok(a.dot(normal())>.98,'Наведение не переворачивает конверт')
    assert.ok(disc.position.x>.18)
  }
  assert.ok(edge.position.z<-cover.geometry.parameters.depth/2,'Обложка позади A')
  assert.equal(edge.position.y,0,'Верх и низ совпадают')
  assert.ok(edge.position.x<-.15 && edge.position.x>-.22,'Из-за A выходит только узкий край')
  advance(.35,{hovered:'02',side04:'A'})
  assert.equal(edge.visible,false,'При уходе на соседнюю пластинку полоска прячется')
  assert.ok(disc.position.x<.01)
})

test('У клавиатуры нет оборота при осмотре B, ручной переворот по-прежнему ждёт завершения',t=>{
  const {root,advance,camera,flight}=studio(t)
  const album=root.getObjectByName('record-04')
  const cover=album.getObjectByName('sleeve')
  const disc=album.getObjectByName('vinyl')
  const edge=album.getObjectByName('reverse-edge')
  const normal=()=>new Vector3(0,0,1).applyQuaternion(album.quaternion).applyQuaternion(camera.quaternion.clone().invert())
  advance(1,opened)
  const a=normal()
  advance(.14,{hovered:'04',side04:'B',turn04:1})
  assert.equal(flight.settledFlip,0)
  assert.equal(edge.visible,false,'Полоска не дублирует вращающийся конверт')
  advance(.43,{hovered:'04',side04:'B',turn04:1})
  assert.equal(flight.settledFlip,1)
  assert.ok(a.dot(normal())<-.98,'В кадре ручной переворот на B')
  assert.ok(disc.position.x>.18)
  assert.equal(edge.material,cover.material[4])
  assert.ok(edge.position.z>cover.geometry.parameters.depth/2,'Обложка находится за B и теперь видна справа')
  advance(.8,undefined)
  assert.equal(flight.inFlight,false)
  assert.equal(edge.visible,false)
})

test('На сенсорном экране кромка видна без наведения; Reduced Motion без ожидания, запись не переключается',t=>{
  const {root,advance,camera}=studio(t,320/740)
  const album=root.getObjectByName('record-04')
  const edge=album.getObjectByName('reverse-edge')
  const disc=album.getObjectByName('vinyl')
  const normal=()=>new Vector3(0,0,1).applyQuaternion(album.quaternion).applyQuaternion(camera.quaternion.clone().invert())
  advance(0,{...opened,touch:true},true,vinyl[3])
  const a=normal()
  assert.equal(edge?.visible,true)
  assert.equal(disc.visible,false,'Играющая сторона остаётся в проигрывателе')
  advance(0,{hovered:'04',side04:'A'},true)
  assert.ok(disc.position.x>.18)
  assert.ok(a.dot(normal())>.999)
  assert.equal(edge.visible,true)
  advance(0,undefined,true)
  assert.equal(edge.visible,false)
})
test('Оба полуоборота Garden Gates идут в одну сторону; быстрые нажатия не теряются',t=>{
  const {root,advance,camera}=studio(t)
  const album=root.getObjectByName('record-04')
  const normal=()=>new Vector3(0,0,1).applyQuaternion(album.quaternion).applyQuaternion(camera.quaternion.clone().invert())
  const direction=(from,to)=>Math.atan2(from.clone().cross(to).y,from.dot(to))
  const frame=(dt,side,turn)=>advance(dt,{hovered:null,side04:side,turn04:turn})
  frame(1,'A',0)
  const a=normal()
  frame(.22,'B',1)
  assert.ok(direction(a,normal())>.3,'A → B по положительному направлению')
  frame(.34,'B',1)
  const b=normal()
  assert.ok(a.dot(b)<-.98)
  frame(.22,'A',2)
  assert.ok(direction(b,normal())>.3,'B → A продолжает поворот, а не отматывает его назад')
  frame(.34,'A',2)
  assert.ok(a.dot(normal())>.98)

  const before=normal()
  frame(.22,'A',4)
  assert.ok(direction(before,normal())>.3,'Два быстрых нажатия учитываются, хотя конечная сторона та же')
  frame(.90,'A',4)
  assert.ok(a.dot(normal())>.98)
})

test('Закрытие во время накопленного переворота не перескакивает и сохраняет сторону на полке',t=>{
  const {root,advance}=studio(t)
  const [frontSlot]=shelfPositions(root)
  const sleeve=root.getObjectByName('record-04')
  const stackA=new Vector3(0,0,1).applyQuaternion(sleeve.quaternion)
  const playing=vinylSide(vinyl[3],'B')
  advance(1,{hovered:null,side04:'B',turn04:0},false,playing)
  advance(.12,{hovered:null,side04:'B',turn04:2},false,playing)
  const q=sleeve.quaternion.clone()
  advance(0,undefined,false,playing)
  assert.ok(q.angleTo(sleeve.quaternion)<1e-6,'Esc не сбрасывает промежуточный угол')
  for(let i=0;i<45;i++)advance(1/60,undefined,false,playing)
  assert.ok(sleeve.position.equals(frontSlot))
  assert.ok(stackA.dot(new Vector3(0,0,1).applyQuaternion(sleeve.quaternion))<-.999)
})
