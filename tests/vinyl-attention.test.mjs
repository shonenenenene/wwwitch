import test from 'node:test'
import assert from 'node:assert/strict'
import { initialVinylAttention, sleeveArrived, vinylAttention, visibleVinylAttention } from '../src/shaft/vinylAttention.ts'

const all=(1<<9)-1
function apply(...actions){
  return actions.reduce(vinylAttention,initialVinylAttention)
}

test('Программный фокус и уход курсора с конверта не выдвигают первый диск',()=>{
  let state=apply({type:'focus',index:0})
  assert.equal(visibleVinylAttention(state,all),-1)
  state=vinylAttention(state,{type:'keys',index:0})
  assert.equal(visibleVinylAttention(state,all),0)
  state=vinylAttention(state,{type:'pointer',index:4})
  assert.equal(visibleVinylAttention(state,all),4)
  state=vinylAttention(state,{type:'focus',index:0})
  assert.equal(visibleVinylAttention(state,all),4)
  state=vinylAttention(state,{type:'leave',index:4})
  assert.equal(visibleVinylAttention(state,all),-1)
})

test('Устаревший уход указателя не снимает подсветку нового конверта; клавиши снова управляют выбором',()=>{
  let state=apply({type:'pointer',index:2},{type:'pointer',index:7},{type:'leave',index:2})
  assert.equal(visibleVinylAttention(state,all),7)
  state=vinylAttention(state,{type:'keys',index:7})
  state=vinylAttention(state,{type:'focus',index:8})
  assert.equal(visibleVinylAttention(state,all),8)
  state=vinylAttention(state,{type:'leave',index:8})
  assert.equal(visibleVinylAttention(state,all),8)
  state=vinylAttention(state,{type:'focus',index:-1})
  assert.equal(visibleVinylAttention(state,all),-1)
})

test('Рамка и ховер ждут прилёта именно своей пластинки; закрытие не оставляет подсветку',()=>{
  const state=apply({type:'pointer',index:5})
  const partial=0b000011111
  assert.ok(sleeveArrived(partial,4))
  assert.ok(!sleeveArrived(partial,5))
  assert.equal(visibleVinylAttention(state,partial),-1)
  assert.equal(visibleVinylAttention(state,all),5)
  assert.equal(visibleVinylAttention(vinylAttention(state,{type:'reset'}),all),-1)
})
