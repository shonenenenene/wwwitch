import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { crushedPaperAtlas, paper } from '../src/shaft/printAtlas.ts'

test('Настоящие JPEG-вставки занимают только два места на уличной доске',t=>{
  const draws=[]
  const clips=[]
  const context={drawImage:(...args)=>draws.push(args),save(){},restore(){},translate(){},scale(){},
    beginPath(){},rect(...args){clips.push(args)},clip(){},fillRect(){},
    createLinearGradient(){return {addColorStop(){}}}}
  const canvas={getContext:()=>context}
  globalThis.document={createElement:()=>canvas}
  t.after(()=>delete globalThis.document)
  const base={naturalWidth:1536,naturalHeight:1536}
  const portrait={},forgiveness={}
  assert.equal(crushedPaperAtlas(base,portrait,forgiveness),canvas)
  assert.equal(canvas.width,1536)
  assert.equal(canvas.height,1536)
  assert.equal(clips.length,3)
  const fit=([l,t,r,b])=>[l*1.5,t*1.5,(r-l)*1.5,(b-t)*1.5]
  assert.deepEqual(draws,[[base,0,0],[portrait,...fit(paper.portrait)],[forgiveness,...fit(paper.forgiveness)]])
  assert.equal(crushedPaperAtlas(base,null,null),base,'Исходный атлас остаётся пригодным без вставок')
})

test('У портрета выше степень сжатия, а «Прощение» сохраняет больше деталей',async()=>{
  const read=(name)=>readFile(new URL('../src/shaft/'+name+'.jpg',import.meta.url))
  const [portrait,forgiveness]=await Promise.all([read('portrait-crushed'),read('forgiveness-crushed')])
  const isJpeg=a=>a[0]===0xff && a[1]===0xd8 && a.at(-2)===0xff && a.at(-1)===0xd9
  assert.ok(isJpeg(portrait) && isJpeg(forgiveness))
  assert.ok(portrait.length<3500 && forgiveness.length<12000)
  // Таблица квантования JPEG: более крупный шаг у сильно пережатого портрета.
  const table=b=>{
    const i=b.indexOf(Buffer.from([0xff,0xdb]))
    assert.ok(i>=0)
    return [...b.subarray(i+5,i+5+64)].reduce((a,c)=>a+c,0)
  }
  assert.ok(table(portrait)>table(forgiveness))
})
