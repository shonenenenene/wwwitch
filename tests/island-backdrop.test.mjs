import test from 'node:test'
import assert from 'node:assert/strict'
import { boxes, beams as segments } from './backdrop-fixture.mjs'
import { MeshBasicMaterial } from 'three'
import { approach, deckHeight, homeX, islandRadius, spineZ, transformer } from '../src/shaft/starter.ts'
import { yardProps } from '../src/shaft/repairYard.ts'
import { yardWind } from '../src/shaft/layers/yardWind.ts'

const beams=segments.map(([a,b])=>[a,b])

test('За вагоном вместо двух стен одна сквозная ферма на всю высоту шахты', () => {
  const rear = beams.filter(pair => pair.every(p => p[2]>13 && p[2]<40 && p[0]>5))
  assert.ok(!boxes.some(b => b.z>20 && b.z<35 && b.w>10 && b.top-b.bottom>150))
  for (const sign of [-1,1]) {
    assert.ok(rear.some(pair => pair.some(p => sign*p[1]>=100)))
    assert.ok(rear.some(([a,b]) => sign*(a[0]-b[0])>10 && Math.abs(a[1]-b[1])>5))
  }
})

test('ЛЭП доходит до арки, новый провод от арки до боковины щита не задевает проход', () => {
  const parts=[], fittings=[]
  const metal={box(x,y,z){parts.push([x,y,z])},beam(a,b){fittings.push([a,b])}}
  const mat=()=>new MeshBasicMaterial()
  const wind=yardWind(metal,mat(),mat(),mat())
  const pos=wind.wires.geometry.attributes.position
  const touches=([x,y,z])=>{
    for(let i=0;i<pos.count;i++){
      if(Math.hypot(pos.getX(i)-x,pos.getY(i)-y,pos.getZ(i)-z)<.1)return true
    }
    return false
  }
  const [x,z,,depth]=yardProps.cabinet
  for(const reduced of [false,true]){
    wind.update(2.4,reduced)
    for(const sign of [-1,1]){
      const arm=beams.flat().find(([u,v,w])=>Math.abs(w-transformer.z)<10 && v>8 && v<13 &&
        sign*(u-homeX)>12 && touches([u,v-deckHeight,w]))
      assert.ok(arm, 'Обрыв на подвеске опоры')
      const post=parts.find(([u,v,w])=>sign*(u-homeX)>4 && w< -10 && v+deckHeight>6.56 && touches([u,v,w]))
      assert.ok(post, 'Обрыв над аркой')
    }
    assert.ok(touches([homeX+4.43,5.55-deckHeight,spineZ+5.01]))
    assert.ok(parts.some(([u,v,w])=>Math.abs(u-x)<.4 && w<z-depth/2 && w>-.5 && v>3.5 && touches([u,v,w])))
    // Слева сохраняется старый низкий пролёт на гараж. Справа над тележкой нужна высота.
    for(let i=0;i<pos.count;i++){
      const clearance=pos.getX(i)>homeX ? 3.5 : 3.2
      assert.ok(pos.getY(i)>clearance,'Провисание в проход')
    }
  }
  assert.ok(fittings.some(([a,[u,v,w]])=>a[2]<0 && Math.abs(u-x)<.3 && v>1 && v<2.1 &&
    Math.abs(w-(z-depth/2))<.02),'Нет ввода в стенку шкафа')
})

test('У каждого пролёта над двором и канаткой оба конца стыкуются с галереями без перепада', () => {
  const decks = boxes.filter(b => b.w >= 2 && b.d >= 2 && b.top-b.bottom < 1.5)
  for (const [x,z,axis,size] of [[homeX,-35,'x','w'], [-32,spineZ,'z','d']]) {
    const spans = decks.filter(b => Math.abs(b.x-x) < b.w/2 && Math.abs(b.z-z) < b.d/2)
    assert.ok(spans.length > 0, 'Нет пролёта у ' + [x,z])
    for (const bridge of spans) {
      for (const sign of [-1,1]) {
        const joint = bridge[axis] + sign*bridge[size]/2
        const adjacent = decks.some(b => Math.abs(b.top-bridge.top) < .001 &&
          Math.abs(b[axis]-sign*b[size]/2-joint) < .001 &&
          (axis==='x' ? Math.abs(z-b.z)<b.d/2 : Math.abs(x-b.x)<b.w/2))
        assert.ok(adjacent, 'Обрыв моста на отметке ' + [axis,joint,bridge.top])
      }
    }
  }
})

test('Застройка не занимает островок, переходы и просвет канатной дороги', () => {
  const routes = [...approach, { x0:-100, x1:-21, z0:spineZ-2, z1:spineZ+2 }]
  for (const b of boxes) {
    if (b.top < 0 || b.bottom > 5) continue
    const dx = Math.max(0, Math.abs(b.x-homeX)-b.w/2)
    const dz = Math.max(0, Math.abs(b.z)-b.d/2)
    assert.ok(Math.hypot(dx,dz) > islandRadius)
    assert.ok(routes.every(r => b.x+b.w/2 < r.x0 || b.x-b.w/2 > r.x1 ||
      b.z+b.d/2 < r.z0 || b.z-b.d/2 > r.z1))
  }
})
