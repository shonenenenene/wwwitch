import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('actual input, not a permanent coarse pointer query, drives world actions and hints',()=>{
  const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8')
  assert.equal(app.includes("const touch = useMedia('(pointer: coarse)')"),false)
})

test('hybrid changes mode once per actual input, not per compat click or idle cursor',async()=>{
  const {watchInputMode}=await import('../src/shaft/inputModality.ts')
  const target=new EventTarget(), modes=[]
  const stop=watchInputMode(target,'keys',mode=>modes.push(mode))
  const send=(type,props={})=>target.dispatchEvent(Object.assign(new Event(type),props))
  send('pointerdown',{pointerType:'touch'})
  send('pointermove',{pointerType:'touch',movementX:3})
  send('mousedown');send('mouseup');send('click')
  send('pointermove',{pointerType:'mouse',movementX:0,movementY:0})
  send('pointerdown',{pointerType:'mouse',sourceCapabilities:{firesTouchEvents:true}})
  assert.deepEqual(modes,['touch'])
  send('keydown',{key:'w'});send('keydown',{key:'w',repeat:true})
  send('pointerdown',{pointerType:'pen'});send('pointermove',{pointerType:'mouse',movementX:7})
  send('pointerdown',{pointerType:'touch'});send('wheel',{deltaY:14})
  stop();send('pointerdown',{pointerType:'touch'})
  assert.deepEqual(modes,['touch','keys','touch','keys','touch','keys'])
})
