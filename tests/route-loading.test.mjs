import test from 'node:test'
import assert from 'node:assert/strict'
import { prepareRoute, loadWithRetry, modelDownloads } from '../src/shaft/routeLoading.ts'

test('A direct seek cannot render an empty level while an idle preload is pending',()=>{
  const built=[],pending=new Set()
  const route=prepareRoute([
    {from:28,to:620,build:()=>built.push('shaft')},
    {from:454,to:625,build:()=>built.push('intake')},
    {from:520,to:957,build:()=>built.push('pipe')},
    {from:779,to:1100,build:()=>built.push('pool')},
  ],cb=>{pending.add(cb);return ()=>pending.delete(cb)})
  route.ensure(0)
  assert.deepEqual(built,[])
  const cancel=route.preload()
  assert.equal(pending.size,1)
  route.ensure(988)
  route.ensure(988)
  assert.deepEqual(built,['pool'])
  const [first]=pending
  pending.delete(first)
  first()
  assert.deepEqual(built,['pool','shaft'])
  cancel()
  assert.equal(pending.size,0)
  route.ensure(520)
  route.ensure(400)
  route.preload()
  assert.equal(pending.size,0)
  assert.deepEqual(built,['pool','shaft','intake','pipe'])
})

test('Preload the saved destination while the menu camera still shows the yard',()=>{
  const built=[],pending=new Set()
  const route=prepareRoute([
    {from:28,to:620,build:()=>built.push('shaft')},
    {from:520,to:957,build:()=>built.push('pipe')},
    {from:779,to:1100,build:()=>built.push('pool')},
  ],cb=>{pending.add(cb);return ()=>pending.delete(cb)})
  route.ensure(0)
  const stop=route.preload(971)
  route.ensure(12)
  assert.deepEqual(built,[])
  for(const job of pending){pending.delete(job);job()}
  assert.deepEqual(built,['pool'])
  stop()
  route.ensure(971)
  assert.deepEqual(built,['pool'])
})

test('Pausing or unmounting cancels background work even after the callback was queued',()=>{
  let runs=0,run
  const route=prepareRoute([{from:1,to:2,build:()=>runs++}],cb=>{run=cb;return ()=>{}})
  const stop=route.preload()
  stop()
  run()
  assert.equal(runs,0)
  route.preload()
  run()
  route.ensure(1)
  assert.equal(runs,1)
})

test('Idle work stays near the current section instead of keeping the entire finale in the yard',()=>{
  let next
  const built=[]
  const route=prepareRoute([
    {from:28,to:620,build:()=>built.push('mine')},
    {from:779,to:1100,build:()=>built.push('pool')},
  ],cb=>{next=cb;return ()=>{next=undefined}})
  route.ensure(0)
  const cancel=route.preload()
  const run=next
  next=undefined
  run()
  assert.deepEqual(built,['mine'])
  assert.equal(next,undefined)
  route.ensure(721)
  assert.equal(typeof next,'function')
  next()
  assert.deepEqual(built,['mine','pool'])
  cancel()
})

test('Transient model request failures retry only the failed asset and a permanent error settles',async()=>{
  let calls=0
  const good=await loadWithRetry(async()=>{if(!calls++)throw Error('interrupted');return 'asset'},0)
  assert.equal(good,'asset')
  assert.equal(calls,2)
  calls=0
  await assert.rejects(loadWithRetry(async()=>{calls++;throw Error('offline')},0),/offline/)
  assert.equal(calls,2)
})

test('The app and scene consume the same in-flight or completed asset, then release the bytes',async()=>{
  let requests=0
  const files=modelDownloads(async url=>{
    requests++
    return new TextEncoder().encode(url).buffer
  })
  files.preload('garage')
  files.preload('garage')
  assert.equal(new TextDecoder().decode(await files.consume('garage')),'garage')
  files.preload('cabin')
  await new Promise(resolve=>setTimeout(resolve,1))
  assert.equal(new TextDecoder().decode(await files.consume('cabin')),'cabin')
  assert.equal(requests,2)
  await files.consume('garage')
  assert.equal(requests,3)
})
