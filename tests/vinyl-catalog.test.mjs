import * as catalog from '../src/shaft/vinyl.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { vinyl, recordRows, recordText } from '../src/shaft/vinyl.ts'

test('Девять оригинальных пластинок: точный регистр и отдельный локальный MP3', () => {
  assert.deepEqual(vinyl.map(({artist,title})=>[artist,title]), [
    ['панус кнудсон','самокат альтушка'], ['cut the','tape01'], ['dj uber eat',null],
    ['garden gates','Astral Clocktower'], ['sh9','dsbm (full)'], [null,'some kerosene'],
    [null,'super bru'], [null,'unbreakable ver. 1.3.0'], [null,null],
  ])
  assert.equal(new Set(vinyl.map(item=>item.src)).size,9)
  for(const item of vinyl) assert.equal(item.src, '/records/'+item.id+'.mp3')
})

test('Номера в сетке идут 01–09: керосин, панус кнудсон, tape01; оригинальные файлы не меняются', () => {
  const { pickerVinyl, recordNumber, vinylSide } = catalog
  assert.deepEqual(pickerVinyl?.map(item=>item.id), [
    '06','01','02',
    '03','05','07',
    '04','08','09',
  ])
  assert.deepEqual(pickerVinyl.map(recordNumber), ['01','02','03','04','05','06','07','08','09'])
  assert.equal(recordNumber(vinylSide(vinyl[3],'B')), '07', 'Пометка одинакова для двух сторон Garden Gates')
  for(const item of pickerVinyl) {
    assert.equal(item,vinyl[Number(item.id)-1])
    assert.equal(item.src, '/records/'+item.id+'.mp3')
  }
})

test('Утраченное имя не печатается, двукратная потеря даёт самый сильный износ', () => {
  for(const item of vinyl) {
    assert.equal(item.wear, Number(!item.artist) + Number(!item.title))
    assert.ok(!recordText(item).includes('unknown'))
    assert.equal(item.picture, item.id === '04')
    if(item.id !== '04') assert.equal(item.discArt,undefined)
  }
  assert.deepEqual(recordRows(vinyl[2]), ['dj uber eat', 'Неизвестно'])
  assert.deepEqual(recordRows(vinyl[5]), ['Неизвестен', 'some kerosene'])
  assert.deepEqual(recordRows(vinyl[8]), ['Неизвестен', 'Неизвестно'])
  assert.equal(recordText(vinyl[2]),'dj uber eat · Неизвестно')
  assert.equal(recordText(vinyl[5]),'Неизвестен · some kerosene')
  assert.equal(recordText(vinyl[8]),'Неизвестен · Неизвестно')
})


test('Аудиофайлы отдельные и небольшие, у 04 две разные локальные текстуры', () => {
  const local = path => new URL('../public' + path, import.meta.url)
  const seconds = [81.48,120.037,123.949,205.453,145.981,121.693,91.645,99.12,102.12]
  let bytes = 0
  for(const [index, record] of vinyl.entries()) {
    const {size} = statSync(local(record.src))
    const kbps = size * 8 / seconds[index] / 1000
    assert.ok(kbps >= 179 && kbps <= 321, record.src + ': ' + kbps.toFixed(1) + ' kbps')
    bytes += size
  }
  assert.ok(bytes < 44_000_000)
  const picture = vinyl.find(record=>record.picture)
  assert.notEqual(picture.sleeveArt,picture.discArt)
  for(const path of [picture.sleeveArt,picture.discArt]) {
    const raw = readFileSync(local(path))
    assert.equal(raw.readUInt16BE(0),0xffd8)
    assert.ok(raw.byteLength < 100_000)
  }
})

test('У каждого конверта собственная сжатая обложка, без копий исходников', () => {
  const covers = new Set()
  let bytes = 0
  for(const record of vinyl) {
    assert.equal(record.sleeveArt, '/records/' + record.id + '-sleeve.jpg')
    const jpeg = readFileSync(new URL('../public' + record.sleeveArt, import.meta.url))
    assert.equal(jpeg.readUInt16BE(0), 0xffd8)
    assert.equal(jpeg.readUInt16BE(jpeg.length - 2), 0xffd9)
    covers.add(jpeg.toString('base64'))
    bytes += jpeg.byteLength
  }
  assert.equal(covers.size, vinyl.length)
  assert.ok(bytes < 620_000)
})

test('Garden Gates occupies one shelf slot but has two independently playable sides', () => {
  const { vinylSide } = catalog
  assert.equal(typeof vinylSide, 'function')
  const a = vinyl[3], b = vinylSide(a, 'B')
  assert.equal(vinyl.length, 9)
  assert.equal(a.id, '04')
  assert.equal(a.side, 'A')
  assert.equal(a.title, 'Astral Clocktower')
  assert.equal(b.id, a.id)
  assert.equal(b.artist, a.artist)
  assert.equal(b.side, 'B')
  assert.equal(b.title, 'Helping Hand')
  assert.equal(b.src, '/records/04-b.mp3')
  assert.equal(b.sleeveArt, '/records/04-b-sleeve.jpg')
  assert.equal(b.discArt, undefined)
  assert.equal(b.picture, false)
  assert.notEqual(b, a)
  assert.equal(vinylSide(b, 'B'), b)
  assert.equal(vinylSide(b, 'A'), a)
  assert.equal(vinylSide(vinyl[0], 'B'), vinyl[0])
})

test('Helping Hand ships its own compact MP3 and JPEG, not a second disc-photo asset', () => {
  const b = catalog.vinylSide(vinyl[3], 'B')
  const local = path => new URL('../public' + path, import.meta.url)
  assert.ok(statSync(local(b.src)).size > 3_000_000)
  assert.ok(statSync(local(b.src)).size < 8_500_000)
  const jpeg = readFileSync(local(b.sleeveArt))
  assert.equal(jpeg.readUInt16BE(0),0xffd8)
  assert.equal(jpeg.readUInt16BE(jpeg.length-2),0xffd9)
  assert.ok(jpeg.length < 105_000)
  assert.notDeepEqual(jpeg,readFileSync(local(vinyl[3].sleeveArt)))
})
