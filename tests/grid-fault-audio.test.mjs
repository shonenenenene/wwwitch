import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { cabinetSparkClipSeconds,cabinetSparkPoint,createGridFaultCadence,gridSparkMix } from '../src/shaft/gridFaultAudio.ts'
import { towerFeedBrackets } from '../src/shaft/layers/transmissionTower.ts'

const view=(x,y,z,turned=false)=>[turned?-1:1,0,0,0,0,1,0,0,0,0,turned?-1:1,0,x,y,z,1]

test('four local cabinet spark samples fit one small quiet-edged mono asset',async()=>{
  const wave=await readFile(new URL('../src/shaft/grid-cabinet-sparks.wav',import.meta.url))
  const rate=wave.readUInt32LE(24), frames=wave.readUInt32LE(40)/2
  assert.equal(wave.toString('ascii',0,4),'RIFF')
  assert.equal(wave.readUInt16LE(22),1)
  assert.equal(wave.readUInt16LE(34),16)
  assert.ok(wave.length<56_000 && frames===4*Math.round(rate*cabinetSparkClipSeconds))
  const len=frames/4
  for(let n=0;n<4;n++){
    const peak=Math.max(...Array.from({length:len},(_,k)=>Math.abs(wave.readInt16LE(44+2*(n*len+k)))))
    assert.ok(peak>.5*32767&&peak<.66*32767)
    assert.equal(wave.readInt16LE(44+2*n*len),0)
    assert.equal(wave.readInt16LE(44+2*((n+1)*len-1)),0)
  }
})

test('the upper cabinet crackles on first approach before interaction, but not from below or outside its audible perimeter',()=>{
  const [x,y,z]=cabinetSparkPoint, clock=createGridFaultCadence()
  const at=d=>view(x-d,y,z)
  assert.equal(clock.frame(true,1,at(11),null),null)
  assert.equal(clock.frame(true,1.1,view(x,y-5,z),null),null)
  assert.deepEqual(clock.frame(true,1.2,at(8),null),{kind:'cabinet',variant:0})
  assert.equal(clock.frame(true,1.25,at(6),null),null)
  assert.equal(clock.frame(true,1.26,at(11),null),null)
  assert.equal(clock.frame(true,1.27,at(8),null),null,'edge and fast turns must not spam the cue')
  assert.deepEqual(clock.frame(true,4.2,at(5),null),{kind:'cabinet',variant:1})
  assert.equal(clock.frame(false,20,at(3),null),null)
})

test('diagnosis accents the same two sparks as the image without duplicate or delayed shots',()=>{
  const clock=createGridFaultCadence(), at=view(...cabinetSparkPoint)
  assert.equal(clock.frame(true,1,at,.87),null)
  assert.deepEqual(clock.frame(true,1.01,at,.89),{kind:'feeder',variant:0})
  assert.equal(clock.frame(true,1.02,at,.95),null)
  assert.deepEqual(clock.frame(true,2.4,at,2.28),{kind:'feeder',variant:1})
  assert.equal(clock.frame(true,2.43,at,2.31),null)
  assert.equal(createGridFaultCadence().frame(true,3.8,at,3.8),null,'no old spark on late unmute')
})

test('cabinet is local and brighter than the hum; a diagnostic crack retains presence at the tower and pans with actual position',()=>{
  const [x,y,z]=cabinetSparkPoint, at=view(x-3,y,z)
  const close=gridSparkMix('cabinet',at)
  const opposite=gridSparkMix('cabinet',view(x-3,y,z,true))
  assert.ok(close.gain>.9 && close.pan>.5 && close.pan===-opposite.pan)
  assert.equal(gridSparkMix('cabinet',view(x,y,z+12)).gain,0)
  assert.equal(gridSparkMix('cabinet',view(x,y-5,z)).gain,0)
  const [fx,fy,fz]=towerFeedBrackets[1]
  const tower=gridSparkMix('feeder',view(fx-22,fy-6,fz))
  assert.ok(tower.gain>1.3 && tower.gain<2 && tower.pan>.5 && tower.lowpass>3800)
})
