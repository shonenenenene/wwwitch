import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('крыльцо, лифт и путевые подсказки используют единый номер участка', async()=>{
  const { station04, stationLayer }=await import('../src/shaft/station04.ts')
  assert.equal(station04,'04')
  assert.equal(stationLayer(0),'04')
  assert.equal(stationLayer(1),'04')
  assert.equal(stationLayer(2),'02')
  for(const file of ['src/shaft/materials.ts','src/App.tsx','src/Sheet.tsx','src/FieldNotes.tsx']){
    const source=readFileSync(new URL('../'+file,import.meta.url),'utf8')
    assert.match(source,/import [^\n]*station04/)
    assert.doesNotMatch(source,/Канал 01|лифт «01»/)
  }
})

test('за двором проходит ограниченный дождь обрывков, между волнами в воздухе тихо', async()=>{
  const {fallout,falloutPeriod,falloutAt}=await import('../src/shaft/layers/yardLitter.ts')
  assert.ok(fallout.length>=8 && fallout.length<=12)
  const peaks=Array.from({length:falloutPeriod*4},(_,j)=>
    fallout.filter(d=>j/4>=d.delay && j/4<d.delay+d.fall).length)
  assert.ok(Math.max(...peaks)>=2 && Math.max(...peaks)<=4)
  assert.ok(peaks.slice(-12).every(n=>n===0))
  const p=[0,0,0]
  assert.ok(fallout.some((_,i)=>falloutAt(i,15,p) && p[1]>1.4))
  for(let i=0;i<fallout.length;i++) assert.equal(falloutAt(i,falloutPeriod-1,p),false)
})
