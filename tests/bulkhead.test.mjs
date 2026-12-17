import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/shaft/batch.ts'
import { islandLandmarks } from '../src/shaft/layers/islandLandmarks.ts'
import { sectorSigns } from '../src/shaft/sectorSigns.ts'
import { bulkheadX } from '../src/shaft/starter.ts'

const stone = new Batch(), metal = new Batch(), gate = new Group()
islandLandmarks({stone,metal})
stone.attach(gate,new MeshBasicMaterial())
metal.attach(gate,new MeshBasicMaterial())
const masonry = gate.children[0]

function cast(x,y,z,dx=1,object=gate) {
  const ray = new Raycaster(new Vector3(x,y,z),new Vector3(dx,0,0),0,12)
  return ray.intersectObject(object,true)[0]?.point.x
}

test('По обе стороны стыка стоят глубокие бетонные створки шире моста и высотой в три этажа',()=>{
  for (const side of [-1,1]) {
    for (const offset of [.7,2.1,4.7]) {
      const z = -1+side*offset
      for (const y of [.5,5,11.5]) {
        const front = cast(bulkheadX-6,y,z,1,masonry)
        const back = cast(bulkheadX+2,y,z,-1,masonry)
        assert.ok(Math.abs(front-bulkheadX)<.1,'Нет створки у плоскости коллизии: '+[y,z])
        assert.ok(back-front>1.3,'Вместо объёмного бетона тонкая облицовка: '+[y,z])
      }
    }
  }
})

test('Гермозатвор перекрывает шов, не задевает подход и не закрывает табличку «Гермоблок»',()=>{
  for (const y of [.4,1.65,2.8,3.3,6,9,12]) {
    for (const offset of [-2.7,-1.45,0,1.45,2.7]) {
      const x = cast(bulkheadX-6,y,-1+offset)
      assert.ok(x<bulkheadX+.3,'Щель в затворе: '+[y,offset])
      if (y<=3.3) assert.ok(x>=bulkheadX-.15,'Выступ над дорожкой: '+[y,offset])
    }
  }
  // Размер и положение существующей таблички из sectorSigns.ts.
  for (const y of [3.16,3.55,3.94]) for (const z of [-.05,.47,.99]) {
    const x = cast(bulkheadX-6,y,z)
    assert.ok(x>bulkheadX-.05 && x<bulkheadX+.03,'Табличка скрыта или висит в воздухе')
  }
})

test('На створках нет штурвала, стоп-знака и поперечин; приводы остаются у косяков',()=>{
  for (const y of [1.62,6.2,10.78]) {
    const seam = cast(bulkheadX-6,y,-1)
    assert.ok(seam>=bulkheadX && seam<bulkheadX+.1,'Предмет на центральном стыке: '+y)
    for (const side of [-1,1]) {
      for (const offset of [.45,1.4,2.7]) {
        const x = cast(bulkheadX-6,y,-1+side*offset)
        assert.ok(Math.abs(x-bulkheadX)<.01,'Перекрыта поверхность бетона: '+[y,side,offset])
      }
      assert.ok(cast(bulkheadX-6,y,-1+side*4.2)<bulkheadX-1,'Нет бокового привода')
    }
  }
})

test('У каждого косяка три гильзы с тяжёлой осью, штоком, фланцами и вертикальным подводом',()=>{
  for (const side of [-1,1]) {
    const depth = (y,offset) => bulkheadX-cast(bulkheadX-6,y,-1+side*offset)
    for (const y of [1.62,6.2,10.78]) {
      // Силуэт гильзы, штока и пальца должен различаться с дороги.
      const pin=depth(y,3.87), rod=depth(y,4.52), barrel=depth(y,5.55)
      assert.ok(pin>barrel && barrel>rod+.18 && rod>2,'Плоский привод: '+[pin,rod,barrel])
      assert.ok(depth(y+.48,5.55)>2 && depth(y-.48,5.55)>2,'Тонкая гильза')
      assert.ok(depth(y,4.95)>barrel+.06,'Нет края фланца')
      for (const offset of [2.83,2.95]) assert.ok(depth(y,offset)<.01,'Привод задевает настил')
    }
    for (const y of [3.7,8.5]) assert.ok(depth(y,7.44)>2,'Нет трубопровода между уровнями')
  }
})

test('Нижняя проушина не проходит сквозь отключённый щиток у ограждения',()=>{
  // Щиток и его подвод из islandServiceyard заканчиваются у z=2.335.
  for(const z of [2.1,2.21,2.33]) for(const y of [.63,.78,.96]) {
    const x=cast(bulkheadX-2.5,y,z)
    assert.ok(Math.abs(x-bulkheadX)<.01,'Пересечение щитка с левой опорой: '+[x,y,z])
  }
})

test('Остаётся только «Гермоблок Восток-3», таблички на арке нет', t=>{
  const previous = globalThis.document
  t.after(() => {
    if (previous === undefined) delete globalThis.document
    else globalThis.document = previous
  })
  globalThis.document = { createElement() {
    const text = []
    return { text, getContext:()=>({fillRect(){},fillText:line=>text.push(line)}) }
  }}
  const signs = sectorSigns({})
  const east = signs.find(mesh=>Math.abs(mesh.position.x-bulkheadX)<.1)
  assert.equal(east.material.map.image.text.join(' '),'ГЕРМОБЛОК ВОСТОК-3')
  assert.equal(east.rotation.y,-Math.PI/2)
  assert.equal(signs.length,1)
})
