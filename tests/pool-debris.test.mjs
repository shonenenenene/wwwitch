import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture } from 'three'
import { readFileSync } from 'node:fs'
import { createPoolDebris } from '../src/shaft/layers/poolDebris.ts'
test('folded packets share one draw, drift only in the pool and respect reduced motion',()=>{
  const pile=createPoolDebris(new Texture()),mesh=pile.root.children[0]
  assert.equal(pile.root.children.length,1)
  assert.ok(mesh.isMesh && mesh.geometry.index.count<1500)
  const pos=mesh.geometry.getAttribute('position')
  pile.update(1,614,false); const initial=pos.array.slice()
  pile.update(8,614,false); assert.notDeepEqual(pos.array,initial)
  pile.update(10,614,true); const calm=pos.array.slice()
  pile.update(35,614,true); assert.deepEqual(pos.array,calm)
  pile.update(40,400,false); assert.equal(pile.root.visible,false)
  pile.dispose()
})
test('the offline pool atlas is really a compact JPEG with the licensed sources alongside',()=>{
  const jpeg=readFileSync(new URL('../public/pool-debris.jpg',import.meta.url))
  const credits=readFileSync(new URL('../public/pool-debris-credits.txt',import.meta.url),'utf8')
  assert.deepEqual([...jpeg.slice(0,3)],[255,216,255])
  assert.ok(jpeg.length<32768)
  assert.match(credits,/Famartin/); assert.match(credits,/Nsbalce/)
})