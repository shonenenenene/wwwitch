import test from 'node:test'
import assert from 'node:assert/strict'
import { lanternAudibility, lanternClockwork, createLanternMusic } from '../src/shaft/lanternMusic.ts'
import { transformerSpread } from '../src/shaft/transformerAudio.ts'
import { lanternSite } from '../src/shaft/serviceWalk.ts'

const view=(x,y,z,turned=false)=>[turned?-1:1,0,0,0,0,1,0,0,0,0,turned?-1:1,0,x,y,z,1]

test('powerframe spreads the electrical texture across both ears without multiplying its level',()=>{
  const at=view(29.4,-7.7,30.5)
  const [a,b]=[transformerSpread(at),transformerSpread(view(at[12],at[13],at[14],true))]
  assert.ok(a.length>=2 && a.some(v=>v.pan<-.2) && a.some(v=>v.pan>.2))
  for(let i=0;i<a.length;i++) assert.ok(Math.abs(a[i].pan+b[i].pan)<1e-8)
  assert.ok(a.reduce((sum,v)=>sum+v.gain,0)<.58,'low core and wings share a bounded budget')
  assert.ok(a.every(v=>Number.isFinite(v.gain)&&Math.abs(v.pan)<.69))
})

test('the relay lantern has a short musical perimeter and does not play through the upper deck',()=>{
  const {x,y,z}=lanternSite
  const near=lanternAudibility(view(x,y+1.7,z))
  const side=lanternAudibility(view(x-5,y+1.7,z))
  const reverse=lanternAudibility(view(x-5,y+1.7,z,true))
  assert.ok(near.gain>.80 && near.gain<1.10 && side.gain>0 && side.gain<near.gain*.5)
  assert.ok(side.pan>.3 && side.pan===-reverse.pan)
  assert.equal(lanternAudibility(view(x,2.24,z)).gain,0)
  assert.equal(lanternAudibility(view(x,y+1.7,z+20)).gain,0)
})

test('three short notes with a silent rest lazily start, stop, and resume with the lantern',()=>{
  const sources=[]
  const param=()=>({value:0,setTargetAtTime(v){this.value=v}})
  const node=()=>({gain:param(),pan:param(),frequency:param(),Q:param(),connect(dest){return dest},disconnect(){}})
  const ctx={currentTime:0,createGain:node,createStereoPanner:node,createBiquadFilter:node,
    createBuffer(_channels,len,rate){const v=new Float32Array(len);return {duration:len/rate,getChannelData:()=>v}},
    createBufferSource(){const source={...node(),start(...args){this.started=args},stop(t){this.stopped=t}};sources.push(source);return source}}
  const phrase=lanternClockwork(ctx), samples=phrase.getChannelData(0)
  assert.ok(phrase.duration>=4 && phrase.duration<=5.2)
  const rate=samples.length/phrase.duration
  const energyAt=(a,b)=>Math.max(...samples.subarray(a*rate,b*rate).map(Math.abs))
  for(const [a,b] of [[.06,.22],[.84,1.04],[1.73,1.96]]) assert.ok(energyAt(a,b)>.17)
  assert.ok(energyAt(3.65,phrase.duration)===0,'loop contains a short silent rest')
  assert.ok(samples.every(v=>Number.isFinite(v)&&Math.abs(v)<.6),'no clipping inside the note generator')
  const music=createLanternMusic(ctx,node()), {x,y,z}=lanternSite, at=view(x,y+1.7,z)
  music.update(false,at);music.update(true,view(x,2.24,z));assert.equal(sources.length,0)
  music.update(true,at);assert.equal(sources.length,1);assert.deepEqual(sources[0].started,[0,0])
  ctx.currentTime=2.2;music.silence();assert.ok(sources[0].stopped<2.35)
  ctx.currentTime=4;music.update(true,at);assert.deepEqual(sources[1].started,[4,2.2])
  ctx.currentTime=8;music.update(false,at);assert.ok(sources[1].stopped<8.15)
  ctx.currentTime=9;music.update(true,at);assert.deepEqual(sources[2].started,[9,0]);music.close()
})
