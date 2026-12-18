import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'

test('the seated porcelain doll is a detailed, floor-supported single draw', async () => {
  const { buildPlatformDoll } = await import('../src/shaft/layers/platformDoll.ts').catch(error => {
    assert.notEqual(error.code, 'ERR_MODULE_NOT_FOUND', 'the original doll is not built yet')
    throw error
  })
  const doll = buildPlatformDoll()
  const floor = new Box3().setFromObject(doll)
  assert.ok(Math.abs(floor.min.y) < .02)
  assert.ok(floor.max.y > .99 && floor.max.y < 1.24, 'a seated pose should remain human scale')
  assert.ok(floor.getSize(new Vector3()).x < .94)
  assert.ok(floor.max.z > Math.abs(floor.min.z), 'knees and boots should point toward the visitor')
  assert.equal(doll.children.length, 1)
  const { geometry, material } = doll.children[0]
  assert.equal(material.vertexColors, true)
  assert.equal(material.fog, true)
  assert.ok(geometry.index.count / 3 >= 4600 && geometry.index.count / 3 < 9400, 'the remade face, bonnet, shawl and hands fit the single-draw detail budget')
  assert.equal(geometry.attributes.position.count, geometry.attributes.color.count)
  const {uv}=geometry.attributes
  assert.equal(uv.count,geometry.attributes.position.count)
  assert.ok(uv.array.every(v=>Number.isFinite(v) && v>=0 && v<=1))
  assert.ok(uv.array.some((v,i)=>i%2===0 && v>.75),'mapped hair and satin')
  assert.ok(uv.array.some((v,i)=>i%2===0 && v>.15 && v<.4),'mapped porcelain face')
  assert.ok(geometry.attributes.position.array.every(Number.isFinite))
  doll.children[0].geometry.dispose()
  material.dispose()
})

test('the radio preserves the original greeting and leaves a readable subtitle', async () => {
  const {platformDollCaptionSeconds,platformDollGreeting,platformRadioDelay}=await import('../src/shaft/platformDollEncounter.ts')
  assert.equal(platformDollGreeting, 'Hello, good hunter.')
  assert.ok(platformDollCaptionSeconds >= 3)
  assert.ok(platformRadioDelay>=1.75&&platformRadioDelay<=1.95)
})
test('the newly synthesized service voice is a small, normalized mono cue with quiet edges', async () => {
  const { readFile } = await import('node:fs/promises')
  const wave = await readFile(new URL('../src/shaft/doll-greeting.wav', import.meta.url))
  assert.equal(wave.toString('ascii',0,4),'RIFF')
  assert.equal(wave.toString('ascii',8,12),'WAVE')
  assert.equal(wave.readUInt16LE(22),1)
  assert.equal(wave.readUInt16LE(34),16)
  assert.ok(wave.length < 60_000)
  const seconds = wave.readUInt32LE(40)/wave.readUInt32LE(28)
  assert.ok(seconds > 1.5 && seconds < 3.2)
  const samples = Int16Array.from({length:(wave.length-44)/2},(_,i)=>wave.readInt16LE(44+2*i))
  assert.ok(samples.every(value=>Math.abs(value)<.95*32768))
  assert.ok(samples.some(value=>Math.abs(value)>.42*32768))
  assert.ok(samples.subarray(0,120).every(value=>Math.abs(value)<.05*32768))
  assert.ok(samples.subarray(samples.length-120).every(value=>Math.abs(value)<.005*32768))
})

test('radio voice is audible from the restoring switch and pans from the real speaker',async()=>{
  const {radioVoiceMix}=await import('../src/shaft/platformDollVoice.ts')
  const near=radioVoiceMix(0,.2)
  const atSwitch=radioVoiceMix(3.2,3.8)
  const left=radioVoiceMix(-3.2,3.8)
  assert.ok(atSwitch.level>1.55 && atSwitch.level<near.level)
  assert.ok(near.level>2 && near.level<=2.25)
  assert.ok(atSwitch.pan>.25 && atSwitch.pan===-left.pan)
})
