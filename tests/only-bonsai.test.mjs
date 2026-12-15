import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Batch } from '../src/shaft/batch.ts'
import { livedInYard } from '../src/shaft/layers/yardDetails.ts'
import { quarters } from '../src/shaft/cabin/quarters.ts'

test('Во дворе нет цветов: отдельная листва лежит на плитах под бонсаем', () => {
  let leaves = 0
  livedInYard({
    metal:new Batch(), stone:new Batch(),
    foliage:{
      quad(...corners) {
        assert.ok(corners.slice(0,4).every((point) => point[1]<.04))
        leaves++
      },
      beam() { assert.fail('Отдельное живое растение во дворе') },
      planarTriangle() { assert.fail('Отдельное живое растение во дворе') },
    },
  })
  assert.ok(leaves>0)
})

test('У вагончика нет водопровода к бонсаю и записка его не упоминает', () => {
  const shaft=readFileSync(new URL('../src/shaft/architecture.ts',import.meta.url),'utf8')
  const note=readFileSync(new URL('../src/FieldNotes.tsx',import.meta.url),'utf8')
  assert.doesNotMatch(shaft,/bridgePipe\(/)
  assert.doesNotMatch(note,/Медная трубка тянется|медном бачке/)
})

test('На столе вместо высоких растений остались низкие предметы', () => {
  const heights=[]
  const record=([x,y,z]) => {
    if(x>=-1.6 && x<=-1.04 && z>=-2.067 && z<=-1.816 && y>.813) heights.push(y)
  }
  quarters({
    rod(a,b) { record(a); record(b) },
    face(...points) { points.slice(0,4).forEach(record) },
    box(x,y,z,w,h) { record([x,y+h/2,z]) },
    panel(){}, top(){}, end(){},
  },new Batch())
  assert.ok(heights.length>0)
  assert.ok(heights.every(height=>height<1.23),'Высокий цветок на рабочем столе')
})
