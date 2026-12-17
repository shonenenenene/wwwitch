import test from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, Group, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { desktopGlass } from '../src/shaft/cabin/electronics.ts'
import { cabinGeometry } from './cabin-fixture.mjs'
import { labelGeometry, tableY } from '../src/shaft/cabin/labels.ts'
import { snacks } from '../src/shaft/cabin/pantry.ts'
import { regions } from '../src/shaft/cabin/regions.ts'
import { furniture } from '../src/shaft/home.ts'

const body = new Mesh(cabinGeometry, new MeshBasicMaterial({side:DoubleSide}))
const labels = new Mesh(labelGeometry(), new MeshBasicMaterial())
const cast=(mesh,origin,direction)=>new Raycaster(origin,direction).intersectObject(mesh)[0]
const down=new Vector3(0,-1,0), back=new Vector3(0,0,-1)
function inkAt(origin,direction) {
  const ink=cast(labels,origin,direction), support=cast(body,origin,direction)
  assert.ok(ink && support && support.distance>ink.distance && support.distance-ink.distance<.004,
    'Этикетка не прилегает: '+origin.toArray().join(', '))
  assert.ok(ink.uv.x>0 && ink.uv.x<1 && ink.uv.y>0 && ink.uv.y<1)
  return ink.point
}

test('На столе лежат две обёртки разной высоты, а у края мойки стоит флакон с рычагом',()=>{
  const [x,z]=furniture.dining
  for(const [dx,dz,h] of [[-.105,.178,.034],[.136,.225,.028]]){
    const p=inkAt(new Vector3(x+dx,1.3,z+dz),down)
    assert.ok(Math.abs(p.y-tableY-h)<.004)
  }
  const front=new Vector3(0,0,1)
  const p=inkAt(new Vector3(1.02,1.007,.94),front)
  assert.ok(p.z>1.19 && p.z<1.22)
  assert.ok(cast(body,new Vector3(.979,1.15,1.24),down).point.y>1.108)
})

test('Клавиши и отдельный системный блок слева от плоского монитора',()=>{
  for(const x of [-2.856,-2.445]){
    const p=inkAt(new Vector3(x,1.1,-1.47),down)
    assert.ok(p.y>.85 && p.y<.89)
  }
  const front=(x,y)=>cast(body,new Vector3(x,y,-1.2),back).point.z
  for(const y of [.89,1.04,1.251]) assert.ok(front(-3.234,y)>-1.63)
  for(const x of [-2.88,-2.495]) assert.ok(front(x,.96)<-1.94,'Нет горизонтального блока под экраном')
  for(const x of [-2.88,-2.69,-2.495])
    assert.ok(Math.abs(front(x,1.26)+1.754)<.001)
})

test('Рабочий стол снова занимает плоский широкоформатный дисплей без искажения UV',()=>{
  const batch=new Batch(), group=new Group()
  desktopGlass(batch)
  batch.attach(group,new MeshBasicMaterial())
  const [glass]=group.children
  const screen=(x,y)=>cast(glass,new Vector3(x,y,-1.2),back)
  try {
    const centre=screen(-2.688,1.284)
    assert.ok(Math.abs(centre.uv.x-.5)<.001 && Math.abs(centre.uv.y-.5)<.001)
    for(const a of [-1,1])for(const b of [-1,1]){
      const x=-2.688+a*.388,y=1.284+b*.22
      const corner=screen(x,y)
      assert.ok((corner.uv.x-.5)*a>.48 && (corner.uv.y-.5)*b>.48)
      assert.ok(Math.abs(centre.distance-corner.distance)<.0001)
      const gap=cast(body,new Vector3(x,y,-1.2),back).distance-corner.distance
      assert.ok(gap>.001 && gap<.005)
    }
  } finally { glass.geometry.dispose(); glass.material.dispose() }
})

test('Тонкий ЖК-телевизор развёрнут к дивану, стекло прилегает ко всем краям',()=>{
  const [x,z]=furniture.tv
  const forward=new Vector3(-Math.sin(.72),0,-Math.cos(.72))
  const right=new Vector3(forward.z,0,-forward.x)
  for(const u of [-.35,0,.35])for(const h of [.9,1.1,1.29]){
    const centre=new Vector3(x,h,z).addScaledVector(right,u)
    const point=inkAt(centre.clone().addScaledVector(forward,.48),forward.clone().negate())
    assert.ok(point.distanceTo(centre)<.02)
    // Между углом телевизора и стеной 11 см: начало луча должно быть внутри комнаты.
    const rear=cast(body,centre.clone().addScaledVector(forward,-.13),forward)
    assert.ok(rear.point.distanceTo(point)<.105)
  }
})

test('У TUC раскрыт правый край, на салфетке не осталось крекеров',()=>{
  const p=snacks[0], axis=new Vector3(Math.cos(p.yaw),0,-Math.sin(p.yaw))
  const eye=new Vector3(p.x,tableY+p.h*.5,p.z).addScaledVector(axis,p.w/2+.03)
  const inside=cast(body,eye,axis.negate())
  assert.ok(inside.distance>.16,'Луч дошёл до дальнего шва')
  const [x,z]=furniture.dining
  for(const [u,v] of [[.117,.041],[.107,.058]])assert.ok(cast(body,new Vector3(x+u,1,z+v),down).point.y<.875)
})

test('Картина и телефон: без перекоса UV и второго ободка внутри рамы',()=>{
  for(const [x,y,w,h,rect] of [[-3.389,1.843,.45,.65,regions.painting],[-2.043,1.014,.102,.096,regions.phone]]){
    const [l,t,r,b]=rect
    for(const a of [-1,1])for(const c of [-1,1]){
      const {uv}=cast(body,new Vector3(x+w*.4*a,y+h*.4*c,-1.87),back)
      assert.ok(Math.abs(uv.x*1024-(l+r)/2-(r-l)*.4*a)<.2)
      assert.ok(Math.abs((1-uv.y)*1024-(t+b)/2+(b-t)*.4*c)<.2)
    }
  }
})

test('У крана под бачком полый носик и широкая рифлёная лопатка',()=>{
  const upward=new Vector3(0,1,0)
  const tip=(dx)=>cast(body,new Vector3(.755+dx,1.2,1.032),upward).point.y
  assert.ok(tip(0)>tip(.012)+.009)
  for(const x of [.738,.772]){
    const handle=cast(body,new Vector3(x,1.48,1.02),down)
    assert.ok(handle.point.y>1.433 && handle.point.y<1.436)
  }
})

test('Заголовок печатается на самой схеме без парящей накладки',()=>{
  const origin=new Vector3(furniture.bench[0],2.441,1), dir=new Vector3(0,0,1)
  assert.equal(cast(labels,origin,dir),undefined)
  const {uv}=cast(body,origin,dir)
  assert.ok(Math.abs(uv.x*1024-384)<.1 && Math.abs((1-uv.y)*1024-20)<.5)
})
