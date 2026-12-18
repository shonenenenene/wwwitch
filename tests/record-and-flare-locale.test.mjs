import test from 'node:test'
import assert from 'node:assert/strict'
import { vinyl, vinylSide, recordRows, recordText } from '../src/shaft/vinyl.ts'
import { localizedFlareHint } from '../src/shaft/flareHint.ts'

test('only missing fields are localized; sleeve names and casing remain exactly as recorded',()=>{
  for(const record of [...vinyl,vinylSide(vinyl[3],'B')]){
    assert.deepEqual(recordRows(record,'en'),[record.artist??'Unknown artist',record.title??'Unknown title'])
    assert.deepEqual(recordRows(record,'ru'),recordRows(record))
    assert.equal(recordText(record,'en'),recordRows(record,'en').join(' · '))
  }
})
test('pickup, replenishment, empty bag and approaching shadow use the current language and input',()=>{
  for(const [ru,en] of [
    ['E · Взять 9 светочей','E · Take 9 flares'],
    ['Сумка со светочами позади','The flare bag is behind you'],
    ['Справа на столе · сумка со светочами','Flare bag on the table to your right'],
    ['E · Подобрать светоч','E · Pick up flare'],
    ['E · Пополнить до 9 · осталось пополнений — 2','E · Restock to 9 · refills left: 2'],
    ['Сумка пуста','The bag is empty'],
    ['ЛКМ · Бросьте светоч сквозь тень','LMB · Throw a flare through the shadow'],
    ['',''],
  ]){
    assert.equal(localizedFlareHint(ru,'ru',false),ru)
    assert.equal(localizedFlareHint(ru,'en',false),en)
    assert.equal(localizedFlareHint(ru,'en',true),en.replace(/^(?:E|LMB) · /u,''))
  }
})
