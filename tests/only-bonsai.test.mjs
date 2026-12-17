import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Batch } from '../src/shaft/batch.ts'
import { livedInYard } from '../src/shaft/layers/yardDetails.ts'
import { cabinGeometry } from './cabin-fixture.mjs'

test('На остальной площадке нет другой зелени или рассыпанной хвои', () => {
  const foliage=new Batch()
  livedInYard({metal:new Batch(),stone:new Batch(),foliage})
  foliage.attach({add(){assert.fail('Листва вне бонсая')}},null)
})

test('У вагончика нет водопровода к бонсаю и записка его не упоминает', () => {
  const shaft=readFileSync(new URL('../src/shaft/architecture.ts',import.meta.url),'utf8')
  const note=readFileSync(new URL('../src/FieldNotes.tsx',import.meta.url),'utf8')
  assert.doesNotMatch(shaft,/bridgePipe\(/)
  assert.doesNotMatch(note,/Медная трубка тянется|медном бачке/)
})

test('При осмотре дерева читается новая маркировка фильтра, а не адрес насосной',()=>{
  const text=readFileSync(new URL('../src/shaft/layers/garagePrints.ts',import.meta.url),'utf8').split('// Этикетка флакона')[0]
  assert.match(text,/ФЛОРА-11/)
  assert.match(text,/ПИТАТЕЛЬНЫЙ/)
  assert.match(text,/СИНТЕТИЧЕСКИЙ СУБСТРАТ/)
  assert.doesNotMatch(text,/Нижняя насосная/)
})

test('На столе вместо высоких растений остались низкие предметы', () => {
  const heights=[]
  const p = cabinGeometry.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i)
    // Проверяем объём над столом до верхнего наличника окна.
    if(x>=-1.6 && x<=-1.04 && z>=-2.067 && z<=-1.816 && y>.813 && y<2) heights.push(y)
  }
  assert.ok(heights.length>0)
  assert.ok(heights.every(height=>height<1.23),'Высокий цветок на рабочем столе')
})
