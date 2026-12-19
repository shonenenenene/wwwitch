import test from 'node:test'
import assert from 'node:assert/strict'
import {createHudContext, hudContextSeconds, readHud, writeHud, hudKey, routeTask} from '../src/gameplayHud.ts'

test('quiet HUD announces new zones and objective changes, not identical frames or preference changes',()=>{
  const chip=createHudContext()
  assert.equal(chip.revealed,false)
  assert.equal(chip.advance('0:life',0),true)
  assert.equal(chip.revealed,true)
  assert.equal(chip.advance('0:life',hudContextSeconds-.1),false)
  assert.equal(chip.revealed,true)
  assert.equal(chip.advance('0:life',.12),true)
  assert.equal(chip.revealed,false)
  assert.equal(chip.advance('0:life',10),false)
  assert.equal(chip.advance('0:search',0),true)
  assert.equal(chip.revealed,true)
  assert.equal(chip.advance('1:drain',1),true)
  chip.reset()
  assert.equal(chip.advance('1:drain',0),true)
})
test('HUD preference only changes one entry and falls back when storage fails',()=>{
  const map=new Map([['data','save'],['wwwitch-language','en']])
  const prefs={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}
  assert.equal(readHud(prefs),true)
  writeHud(false,prefs)
  assert.equal(readHud(prefs),false)
  assert.deepEqual([...map],[['data','save'],['wwwitch-language','en'],[hudKey,'off']])
  writeHud(true,prefs)
  assert.equal(readHud(prefs),true)
  const blocked={getItem(){throw Error()},setItem(){throw Error()}}
  assert.equal(readHud(blocked),true)
  assert.doesNotThrow(()=>writeHud(false,blocked))
})
test('the starter quest text stays authoritative and subsequent layers have localized wayfinding',()=>{
  for(const lang of ['ru','en']){
    assert.equal(routeTask(lang,0,'quest text'),'quest text')
    const tasks=[1,2,3].map(layer=>routeTask(lang,layer,'quest text'))
    assert.equal(new Set(tasks).size,3)
    for(const text of tasks)assert.equal(/[А-Яа-яЁё]/u.test(text),lang==='ru')
  }
})