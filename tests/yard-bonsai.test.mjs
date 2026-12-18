import { deckHeight, homeX } from '../src/shaft/starter.ts'
import { lift } from '../src/shaft/route.ts'
import { print } from '../src/shaft/layers/garagePrints.ts'
import { yardWind } from '../src/shaft/layers/yardWind.ts'
import { frameHeight } from '../src/shaft/layers/treeWheels.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, DoubleSide, Group, MeshBasicMaterial, Raycaster, Triangle, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { yardTree, seatPivot, yardProps, pivotPoint } from '../src/shaft/repairYard.ts'
import { yardBonsai } from '../src/shaft/layers/yardBonsai.ts'
import { mountCableReel } from '../src/shaft/layers/treeShelter.ts'
import { droneView, flightDuration, landingDuration } from '../src/intro/flight.ts'

const { x, z, width, depth } = yardTree
const kit = { photos:new Batch(),stone:new Batch(), metal:new Batch(), foliage:new Batch(), posters:new Batch(), red:[], white:[] }
const tarp=new Batch()
yardBonsai(kit,tarp)
const planter = new Group(), tree = new Group()
const mat = new MeshBasicMaterial({side:DoubleSide})
kit.stone.attach(planter,mat)
kit.metal.attach(planter,mat)
tarp.attach(planter,mat)
kit.foliage.attach(tree,mat)

kit.photos.attach(planter,mat)
kit.posters.attach(planter,mat)
mountCableReel(planter,mat)
planter.updateMatrixWorld(true)

test('Лоток и ограждение помещаются в габариты, брезент натянут до середины крыши',()=>{
  const {min,max}=new Box3().setFromObject(planter)
  assert.ok(min.y>=-.01 && max.y>3.7 && max.y<3.8)
  // Верхний барабан свешивается за угол, колея и нижняя рама остались прежними.
  assert.ok(min.x>=x-width/2-.01 && max.x<=x+width/2+.14)
  assert.ok(min.z>=z-depth/2-.17 && max.z<=z+depth/2+.01)
  const frame=planter.children[0].geometry.attributes.position
  for(let i=0;i<frame.count;i++)if(frame.getY(i)<3.14){
    assert.ok(Math.abs(frame.getX(i)-x)<=width/2+.01 && Math.abs(frame.getZ(i)-z)<=depth/2+.01)
  }
  const hit=(u,v,h,dx,dy,dz)=>new Raycaster(new Vector3(x+u,h,z+v), new Vector3(dx,dy,dz))
    .intersectObject(planter)[0]?.point
  let covered=0
  for(let i=0;i<20;i++){
    const p=hit((i-9.5)*.12,0,4,0,-1,0)
    if(p?.y>2.9)covered++
  }
  assert.ok(covered>=9 && covered<=11)
  assert.ok(hit(-2,-.33,2.52,1,0,0)?.x<x-1.18,'Свободный край свисает сбоку')
  assert.equal(hit(0,2,1.4,0,0,-1),undefined)
  assert.ok(hit(.54,0,2,0,-1,0).y>.55)
})

test('Светлая потёртость остаётся на коре, но плавно сходится со стволом',()=>{
  const {color,position:p}=tree.children[0].geometry.attributes
  const samples=new Map()
  // Первые 39 рядов по 24 четырёхугольника — непрерывная кора ствола.
  let darkest=1,lightest=0
  for(let i=0;i<39*24*4;i++){
    const vertex=[p.getX(i),p.getY(i),p.getZ(i)].map(n=>n.toFixed(5)).join(',')
    const rgb=[color.getX(i),color.getY(i),color.getZ(i)]
    if(samples.has(vertex)) assert.deepEqual(rgb,samples.get(vertex),'У соседней грани тот же цвет на стыке')
    else samples.set(vertex,rgb)
    darkest=Math.min(darkest,rgb[0]); lightest=Math.max(lightest,rgb[0])
  }
  assert.ok(lightest-darkest>.13 && lightest<.52,'Пятно читается, но не такое белое, как бумага')
})

test('У задней перекладины брезент заходит дальше, сторона с катушкой остаётся открытой',()=>{
  const rig=planter.children[0], cloth=planter.children[1]
  const probe=(target,u,y,v,dir,far)=>new Raycaster(new Vector3(x+u,y,z+v),new Vector3(...dir),0,far)
    .intersectObject(target)[0]?.point
  for(const s of [-1,1]){
    for(const u of [.35,.58,.78]){
      assert.equal(probe(planter,u,2.86,s*.653,[0,1,0],.25),undefined)
    }
    assert.equal(probe(rig,s*1.193,1.76,-1.2,[0,0,1],.52),undefined)
  }
  for(const v of [-.46,0,.46]){
    assert.equal(probe(planter,.35,3.57,v,[0,-1,0],.53),undefined)
    assert.ok(probe(cloth,-1.12,3.57,v,[0,-1,0],.53))
  }
  assert.ok(probe(cloth,.09,3.57,-.46,[0,-1,0],.53))
  assert.equal(probe(cloth,.09,3.57,.46,[0,-1,0],.53),undefined)
  assert.ok(probe(cloth,-.94,3.1,1.2,[0,0,-1],.54))
  assert.equal(probe(cloth,0,2.71,1.4,[0,0,-1],1.4),undefined,'Спереди над кроной открыто')
})

test('У заднего угла брезент прикрывает часть спинки и сужается книзу',()=>{
  const cloth=planter.children[1]
  const covered=(u,h)=>new Raycaster(new Vector3(x+u,h,z-1.2),new Vector3(0,0,1),0,.53)
    .intersectObject(cloth).length>0
  for(const u of [-1.25,-1.05,-.85])assert.ok(covered(u,2.4))
  assert.ok(covered(0,3.05))
  assert.ok(covered(-.58,2.4))
  assert.ok(covered(-.85,1.65))
  assert.equal(covered(0,2.4),false)
  assert.equal(covered(.35,3.05),false)
})

test('На вводе стоит катушка со щеками, от оси провод уходит по стойке в борт ванны',()=>{
  const ray=(u,y,v,dir,far)=>new Raycaster(new Vector3(x+u,y,z+v),new Vector3(...dir),0,far)
    .intersectObject(planter)[0]?.point
  const reel=planter.children.at(-1)
  assert.ok(Math.abs(reel.position.x-x-1.301)<1e-5 && Math.abs(reel.position.z-z+.669)<1e-5,
    'Ось барабана расположена прямо над правой задней стойкой')
  assert.ok(ray(1.163,3.9,-.499,[0,-1,0],.16))
  for(const s of [-1,1]){
    assert.ok(ray(1.528,3.476,-.669+.31*s,[0,0,-s],.16),'Обод катушки')
    assert.ok(ray(1.301,3.456,-.669+.31*s,[0,0,-s],.13),'Ось')
  }
  assert.ok(ray(1.541,3.456,-.669,[-1,0,0],.07),'Кабель между ободами')
  for(const h of [1.32,1.96,2.58]){
    assert.ok(ray(1.178,h,-1,[0,0,1],.49))
  }
  assert.ok(ray(1.34,.53,-.229,[-1,0,0],.19))
})

test('У хвои есть рельефные жилки с собственным UV без раздувания меша',()=>{
  const geo=tree.children[0].geometry, uv=geo.attributes.uv
  const ridgeY=1-(670+(.46*(1014-670)))/1024
  let ridges=0
  for(let i=0;i<uv.count;i++){
    if(Math.abs(uv.getY(i)-ridgeY)<1e-6 && uv.getX(i)>.15 && uv.getX(i)<.66)ridges++
  }
  assert.ok(ridges>1100,'Основные побеги не плоские: в каждом есть приподнятая жилка')
  assert.ok(uv.count<40600 && geo.index.count/3<17000,'Геометрия держится около исходного бюджета')
})

test('Дерево наклонено влево у основания, нижняя лапа растёт вправо, крона не касается крыши',()=>{
  const {min,max}=new Box3().setFromObject(tree)
  assert.ok(max.y>2.65 && max.y<2.97 && min.y>.5)
  assert.ok(max.x>x+1.12 && min.x<x-1.09)
  assert.ok(min.z>z-depth/2 && max.z<z+depth/2)
  const p=tree.children[0].geometry.attributes.position
  const elbow=[]
  for(let i=0;i<p.count;i++){
    // Сечение ствола ниже хвои свисающей правой ветки.
    if(Math.abs(p.getY(i)-1.2)<.04)elbow.push(p.getX(i)-x)
  }
  assert.ok(elbow.length>5 && Math.max(...elbow)<-.44)
})

test('Ограждение и крона не перекрывают камеру дрона и линию высадки', () => {
  const corner=pivotPoint(yardTree,0,0)
  const group=new Group()
  group.add(tree.clone(),planter.clone())
  group.position.set(corner[0],frameHeight+deckHeight,corner[1])
  group.rotation.y=yardTree.yaw
  const b = new Box3().setFromObject(group).expandByScalar(.24)
  for(const portrait of [false,true]) for(let i=0;i<=120;i++) {
    for(const frame of [
      droneView(flightDuration*i/120,portrait),
      droneView(flightDuration,portrait,false,landingDuration*i/120),
    ]) assert.ok(frame.x>b.max.x || frame.x<b.min.x || frame.y>b.max.y ||
      frame.y<b.min.y || frame.z>b.max.z || frame.z<b.min.z)
  }
})

test('Из центра дорожки видны вход и середина лавки, а табличка повёрнута к лифту',()=>{
  const rig=new Group()
  rig.add(tree.clone(),planter.clone())
  const [u,v]=pivotPoint(yardTree,0,0)
  rig.position.set(u,frameHeight,v)
  rig.rotation.y=yardTree.yaw
  rig.updateMatrixWorld(true)
  const eye=new Vector3(homeX,1.7,-10.55)
  for(const target of [new Vector3(homeX,1.2,0),new Vector3(seatPivot.x,.9,seatPivot.z)]){
    const ray=new Raycaster(eye,target.clone().sub(eye).normalize(),0,eye.distanceTo(target))
    assert.equal(ray.intersectObject(rig).length,0,'Ограждение закрывает обзор с дорожки')
  }
  const front=new Vector3(0,0,1).transformDirection(rig.matrixWorld)
  assert.ok(front.angleTo(new Vector3(-x,0,-lift.portal-z))<.03)
})

test('У ФЛОРА-11 не растянута этикетка, под прибором три выпуклые клавиши',()=>{
  const probe=(dx,h)=>new Raycaster(new Vector3(x+dx,h,z+1),new Vector3(0,0,-1)).intersectObject(planter)[0]
  const [l,t,r,b]=print.specimen
  const label=probe(-.119,.408)
  assert.ok(Math.abs(label.uv.x*1024-(l+r)/2)<1 && Math.abs((1-label.uv.y)*1024-(t+b)/2)<1)
  const {position:p}=label.object.geometry.attributes
  const size=new Box3().setFromPoints(
    [label.face.a,label.face.b,label.face.c].map(i=>new Vector3().fromBufferAttribute(p,i))
  ).getSize(new Vector3())
  assert.ok(Math.abs(size.x/size.y-(r-l)/(b-t))<.05)
  const eye=new Vector3(x,1.7-frameHeight,z+1.14)
  for(const u of [-.49,-.119,.25])for(const h of [.346,.47]){
    const target=new Vector3(x+u,h,label.point.z)
    const [hit]=new Raycaster(eye,target.sub(eye).normalize()).intersectObject(planter)
    assert.equal(hit.object,label.object,'Борт не должен закрывать надпись от стоящего игрока')
  }
  for(const u of [.407,.479,.551])assert.ok(probe(u,.337).point.z>z+.65)
})

test('Кора и хвоя имеют собственные текстурные координаты, ткань отделена от рамы',()=>{
  const {uv,position}=tree.children[0].geometry.attributes
  let bark=0,needles=0
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i),v=uv.getY(i)
    if(u<=0 || u>=1)continue
    if(position.getY(i)<1.2 && v>.4)bark++
    if(position.getY(i)>1.5 && v<.35)needles++
  }
  assert.ok(bark>200 && needles>800)
  const cloth=new Box3().setFromBufferAttribute(planter.children[1].geometry.attributes.position)
  assert.ok(cloth.min.y>.5 && cloth.min.y<.8 && cloth.max.y>3.35)
})

test('Развёрнутого полотна хватает на верх и все стороны до настила с учётом катушки',()=>{
  const {index,attributes:{position}}=planter.children[1].geometry
  const tri=new Triangle()
  let area=0
  // Полотно одностороннее в геометрии. Узкие швы и кромки не учитываем.
  for(let i=0;i<index.count;i+=3){
    tri.a.fromBufferAttribute(position,index.getX(i))
    tri.b.fromBufferAttribute(position,index.getX(i+1))
    tri.c.fromBufferAttribute(position,index.getX(i+2))
    const face=tri.getArea()
    if(face>.002)area+=face
  }
  const drop=new Box3().setFromObject(planter).max.y+frameHeight
  assert.ok(area>=(width+2*drop)*(depth+2*drop))
})

test('Порывы общие у брезента и хвои, при уменьшении движения ткань замирает',()=>{
  const canvas=new MeshBasicMaterial(),leaves=new MeshBasicMaterial()
  const wind=yardWind(new Batch(),mat,leaves,canvas)
  const uniforms=material=>{
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>'}
    material.onBeforeCompile(shader)
    return shader.uniforms
  }
  const a=uniforms(canvas),b=uniforms(leaves)
  assert.equal(a.gust,b.gust)
  assert.equal(a.windTime,b.windTime)
  wind.update(1.7,false)
  assert.ok(a.gust.value>0)
  assert.equal(a.windTime.value,1.7)
  wind.update(2,true)
  assert.equal(a.gust.value,0)
})

test('Между лавкой и бонсаем свободно больше полутора метров для прохода',()=>{
  const front=seatPivot.z-yardProps.seat[3]/2
  for(const i of [-1,1]) for(const j of [-1,1]){
    const [u,v]=pivotPoint(yardTree,x+i*width/2,z+j*depth/2)
    assert.ok(front-v>1.5 && u>homeX+1.6)
  }
})
