import test from 'node:test'
import assert from 'node:assert/strict'
import {createIntroQuest, restoreSeconds, diagnosisSeconds} from '../src/shaft/introQuest.ts'
import {dollSite} from '../src/shaft/serviceWalk.ts'
import {dollPlaybackRate} from '../src/shaft/platformDollEncounter.ts'
const yard={x:0,y:0,z:0}, cabin={x:25,y:.54,z:2.35}
test('starting/holding a line cannot skip, each deliberate tap can fade only that occurrence',()=>{
  const q=createIntroQuest()
  q.inspectTree()
  assert.equal(q.skipCaption(),null)
  q.frame(yard,.8)
  const id=q.speech.id
  assert.equal(q.skipCaption(id+1),null)
  assert.equal(q.skipCaption(id),'operator')
  assert.equal(q.skipCaption(id),null)
  assert.equal(q.treeExitLocked,true,'the last words fade before unlocking inspection')
  q.frame(yard,.25)
  assert.equal(q.phase,'search')
})
test('queued desk and bonsai inspections do not cut across cabin speech or across each other',()=>{
  const q=createIntroQuest()
  q.reset('search');q.frame(cabin,.01)
  const first=q.caption
  q.tryDeadComputer();q.tryDeadComputer();q.inspectTree()
  assert.equal(q.caption,first)
  const lines=[]
  for(let n=0;n<600;n++){const l=q.caption;if(l&&lines.at(-1)!==l)lines.push(l);q.frame(yard,.05)}
  assert.equal(lines.length,5)
  assert.match(lines[3],/Компьютер не включается/);assert.match(lines[4],/Удивительно/)
})
test('queued radio does not play audio over the operator and rings only when its own subtitle is visible',()=>{
  const q=createIntroQuest()
  q.reset('search');q.frame(cabin,.03);q.frame(yard,20);q.inspectFeeder()
  q.frame(yard,diagnosisSeconds+.02);q.usePanel();q.frame(yard,restoreSeconds)
  q.inspectTree();const first=q.caption
  q.frame(dollSite,1.9)
  assert.equal(q.takeRadioCue(),false);assert.equal(q.caption,first)
  for(let i=0;i<500&&!q.radioCaption;i++)q.frame(dollSite,.015)
  assert.equal(q.radioCaption,true);assert.equal(q.takeRadioCue(),true);assert.equal(q.takeRadioCue(),false)
  assert.equal(q.caption,null)
  q.inspectLantern();q.frame(yard,4);assert.match(q.captionFor('en'),/blood/)
})
test('an active line retimes for RU/EN without restarting it, and no simulation tick means no progress',()=>{
  const q=createIntroQuest()
  q.reset('powered');q.inspectLantern();q.frame(yard,.85)
  const {id,age,duration}=q.speech
  q.setCaptionLanguage('en'); const english=q.speech
  assert.equal(english.id,id);assert.equal(english.age,age);assert.ok(english.duration>duration)
  q.frame(yard,0);assert.deepEqual(q.speech,english)
  q.frame(yard,english.duration-age+.01)
  assert.ok(q.speech.duration>english.duration)
})
test('holding a pointer across the read gate and sustained rapid tapping cannot advance a queue',async()=>{
  const lane=await import('../src/shaft/captionLane.ts')
  assert.equal(typeof lane.createCaptionInputGuard,'function')
  const g=lane.createCaptionInputGuard()
  assert.equal(g.begin(0,null),null)
  for(let t=90;t<1900;t+=90)assert.equal(g.begin(t,1),null)
  assert.equal(g.begin(2400,1),1)
  assert.equal(g.begin(2500,2),null)
  assert.equal(g.begin(3100,2),2)
})
test('reading budget covers actual mastered speech, and a delayed radio decode resumes at its current subtitle offset',async()=>{
  const {readFileSync}=await import('node:fs')
  const {playPlatformRadio}=await import('../src/shaft/platformDollVoice.ts')
  const {readingTime}=await import('../src/shaft/captionLane.ts')
  const {platformDollVoiceSeconds}=await import('../src/shaft/platformDollEncounter.ts')
  const wav=readFileSync(new URL('../src/shaft/doll-greeting.wav',import.meta.url))
  const seconds=wav.readUInt32LE(wav.indexOf('data')+4)/wav.readUInt32LE(28)
  assert.ok(Math.abs(platformDollVoiceSeconds-seconds/dollPlaybackRate)<.01)
  assert.ok(readingTime({ru:'Да.',en:'Yes.',voiceSeconds:seconds},'en')>seconds)
  const starts=[],stops=[],nativeFetch=globalThis.fetch
  const node=()=>({playbackRate:{},frequency:{},Q:{},pan:{},gain:{},connect(next){return next},disconnect(){}})
  const ctx={state:'running',sampleRate:12000,createConvolver:node,createBuffer:()=>({getChannelData:()=>new Float32Array(15000)}),decodeAudioData:async()=>({duration:seconds}),createBiquadFilter:node,createGain:node,createStereoPanner:node,
    createBufferSource:()=>({...node(),start:(_t,offset)=>starts.push(offset),stop:()=>stops.push(1)})}
  const camera={updateWorldMatrix(){},matrixWorld:{elements:new Float32Array(16)}}, radio={x:0,y:0,z:0}
  globalThis.fetch=async()=>new Response(new Uint8Array(4))
  try{
    const stop=playPlatformRadio(ctx,node(),camera,radio,()=>.83)
    await new Promise(resolve=>setImmediate(resolve)); assert.deepEqual(starts,[.83*dollPlaybackRate])
    stop();assert.equal(stops.length,1)
    playPlatformRadio(ctx,node(),camera,radio,()=>1.35)
    await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(starts,[.83*dollPlaybackRate,1.35*dollPlaybackRate])
    const cancel=playPlatformRadio(ctx,node(),camera,radio,()=>0);cancel()
    playPlatformRadio(ctx,node(),camera,radio,()=>Infinity)
    await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(starts,[.83*dollPlaybackRate,1.35*dollPlaybackRate])
  } finally {globalThis.fetch=nativeFetch}
})
