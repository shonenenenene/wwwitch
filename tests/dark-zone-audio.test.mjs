import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { Soundscape } from '../src/shaft/audio.ts'
import { lift, liftPose } from '../src/shaft/route.ts'
import { weather } from '../src/shaft/journey.ts'
import { cabinetSparkPoint } from '../src/shaft/gridFaultAudio.ts'

const setup=t=>{
  const nodes=[]
  const param=(value=0)=>({
    value, targetTimes:[], ramps:[],
    setTargetAtTime(value,time,tau){this.value=value;this.targetTimes.push([time,tau])},
    setValueAtTime(value,time){this.value=value;this.ramps.push([value,time])},
    linearRampToValueAtTime(value,time){this.ramps.push([value,time])},
    exponentialRampToValueAtTime(value,time){this.ramps.push([value,time])},
  })
  const node=kind=>{
    const created={
      kind, gain:param(1), frequency:param(350), pan:param(), Q:param(), delayTime:param(),
      connect(to){this.output=to;return to}, disconnect(){this.disconnected=true},
      start(time,offset,duration){this.started=[time,offset,duration]},
      stop(time){this.stopped=time??0},
    }
    nodes.push(created)
    return created
  }
  const ctx={
    currentTime:0,sampleRate:12000,state:'running', destination:node('destination'),
    resume(){}, close(){},
    createGain:()=>node('gain'),createOscillator:()=>node('osc'),createBiquadFilter:()=>node('filter'),
    createDelay:()=>node('delay'),createConvolver:()=>node('convolver'),createStereoPanner:()=>node('pan'),createBufferSource:()=>node('buffer'),
    createWaveShaper:()=>node('shaper'),createChannelSplitter:()=>node('split'),createChannelMerger:()=>node('merge'),
    createBuffer(channels,length,rate){
      const samples=new Float32Array(length)
      return {duration:length/rate,getChannelData:()=>samples}
    },
  }
  globalThis.AudioContext=class{ constructor(){return ctx} }
  t.after(()=>delete globalThis.AudioContext)
  const sound=new Soundscape()
  const camera=new PerspectiveCamera()
  camera.position.set(-54,-73,-701)
  camera.rotation.set(0,0,0,'YXZ')
  const at=(time,options={})=>{
    ctx.currentTime=time
    sound.updateDarkZone({time,underwater:0,...options},camera)
  }
  return {ctx,nodes,sound,camera,at}
}

test('the objective chime is an audible dry HUD signal with headroom and honors mute',t=>{
  const {sound,nodes}=setup(t)
  sound.toggle(true)
  let before=nodes.length
  sound.objectiveCue()
  const voices=nodes.slice(before).filter(n=>n.kind==='osc')
  assert.equal(voices.length,3)
  assert.ok(voices.every(n=>n.output.output===sound.master),'not attenuated by environmental effects')
  const peaks=voices.map(n=>Math.max(...n.output.gain.ramps.map(([gain])=>gain)))
  assert.ok(peaks.every(gain=>gain>.20 && gain*.27<.105))
  assert.ok(voices.every((n,i)=>i===0||n.started[0]>=voices[i-1].stopped),'peaks do not overlap')
  sound.toggle(false)
  before=nodes.length
  sound.objectiveCue()
  assert.equal(nodes.length,before)
  sound.close()
})

test('the prepared recording plays from the local buffer without layering the synthetic fallback',t=>{
  const {sound,nodes}=setup(t)
  sound.toggle(true)
  const fixture={duration:2.795}
  sound.recordedGridArc=fixture
  const before=nodes.length
  sound.gridRestore()
  const shots=nodes.slice(before).filter(n=>n.kind==='buffer')
  assert.equal(shots.length,1)
  assert.equal(shots[0].buffer,fixture)
  assert.deepEqual(shots[0].started,[0,0,2.795])
  sound.close()
})

test('feeder diagnosis triggers two short field excerpts, tracks the camera and drops tails on mute',t=>{
  const {sound,nodes,camera}=setup(t);sound.toggle(true)
  const recording={duration:2.795};sound.recordedGridArc=recording
  camera.position.set(13,13,35);camera.rotation.y=0
  let before=nodes.length
  sound.updateGridFault(camera,.90,true,.90)
  const once=nodes.slice(before).filter(n=>n.kind==='buffer')
  assert.equal(once.length,1);assert.equal(once[0].buffer,recording)
  assert.ok(once[0].started[2]<.50)
  const pan=nodes.slice(before).find(n=>n.kind==='pan').pan,panA=pan.value
  before=nodes.length;camera.rotation.y=Math.PI;sound.updateGridFault(camera,.92,true,.92)
  assert.equal(nodes.length,before)
  const panB=pan.value
  assert.ok(Math.abs(panA)>.02 && panA*panB<0)
  sound.updateGridFault(camera,2.28,true,2.28)
  const later=nodes.slice(before).filter(n=>n.kind==='buffer')
  assert.equal(later.length,1);assert.equal(later[0].buffer,recording)
  assert.notEqual(later[0].started[1],once[0].started[1])
  sound.toggle(false);before=nodes.length
  assert.ok(once[0].stopped>0&&later[0].stopped>0)
  sound.updateGridFault(camera,2.3,true,2.30);assert.equal(nodes.length,before)
  sound.close()
})

test('walk-up plays the dedicated cabinet sample before interaction; clearing the fault kills the tail',t=>{
  const {sound,nodes,camera}=setup(t);sound.toggle(true)
  sound.recordedGridArc={duration:2.795}
  const cabinet={duration:1.12};sound.recordedCabinetSpark=cabinet
  const [x,y,z]=cabinetSparkPoint;camera.position.set(x-4,y,z)
  const before=nodes.length
  sound.updateGridFault(camera,1,true,null)
  const shots=nodes.slice(before).filter(n=>n.kind==='buffer')
  assert.equal(shots.length,1);assert.equal(shots[0].buffer,cabinet)
  assert.deepEqual(shots[0].started,[0,0,.28])
  sound.updateGridFault(camera,1.05,false,null)
  assert.ok(shots[0].stopped>0)
  assert.equal(nodes.slice(before).filter(n=>n.kind==='buffer').length,1)
  sound.close()
})

test('gantry and home clicks use two distinct short cuts from the original field recording',t=>{
  const {sound,nodes,camera}=setup(t);sound.toggle(true)
  const recording={duration:2.795};sound.recordedGridArc=recording
  camera.position.set(17,4,-13);camera.rotation.y=0
  let before=nodes.length
  sound.gridJunction(camera,{kind:'gantry',x:20,y:7,z:-11})
  const first=nodes.slice(before).find(n=>n.kind==='buffer')
  assert.ok(first&&first.buffer===recording&&first.started[2]<.34)
  before=nodes.length;sound.gridJunction(camera,{kind:'cabin',x:25,y:5,z:2})
  const second=nodes.slice(before).find(n=>n.kind==='buffer')
  assert.ok(second&&second.buffer===recording&&second.started[2]<.34)
  assert.notEqual(first.started[1],second.started[1])
  sound.toggle(false);before=nodes.length;sound.gridJunction(camera,{kind:'cabin',x:25,y:5,z:2});assert.equal(nodes.length,before)
  sound.close()
})

test('reclosing the yard grid makes one bounded burst, reset while muted is silent',t=>{
  const {sound,nodes}=setup(t)
  sound.gridRestore();assert.equal(nodes.length,1)
  sound.toggle(true);const before=nodes.length
  sound.gridRestore()
  const transient=nodes.slice(before).filter(n=>n.kind==='buffer')
  assert.ok(transient.length>=8&&transient.length<=12)
  assert.ok(transient.some(n=>n.started[0]>=2.55),'load makes a final sound when power reaches the trailer')
  assert.ok(transient.every(n=>n.started[2]>0 && n.started[0]+n.started[2]<=2.8 && typeof n.onended==='function'))
  sound.toggle(false);const after=nodes.length
  sound.gridRestore();assert.equal(nodes.length,after)
  sound.close()
})

test('Под водой слышны механический фон и редкий пространственный удар, над водой их нет',t=>{
  const {sound,nodes,at,camera}=setup(t)
  sound.toggle(true)
  camera.position.set(1,-8,-746)
  at(0)
  const zone=sound.darkZone
  assert.equal(zone.machinery.level.gain.value,0)
  assert.equal(zone.tails.size,0)
  at(1,{underwater:1})
  assert.ok(zone.machinery.level.gain.value>.008)
  assert.ok(zone.machineryFilter.frequency.value<320,'разряды глушит толща воды')
  assert.ok(zone.machineryPan.pan.value<-.12)
  const before=nodes.length
  at(1.2,{underwater:1})
  assert.equal(nodes.length,before)
  at(6.84,{underwater:1})
  const pan=nodes.slice(before).find(node=>node.kind==='pan')
  assert.ok(pan?.pan.value<-.12)
  const previous=nodes.length
  camera.rotation.y=Math.PI
  at(6.92,{underwater:1})
  assert.ok(pan?.pan.value>.12,'короткий удар остаётся в мире, а не в одном ухе')
  assert.equal(nodes.length,previous,'удар не повторяется в каждом кадре')
  at(7.5)
  assert.equal(zone.machinery.level.gain.value,0)
  sound.close()
})

test('Падение, прожог и факел ограничены; пауза гасит старые хвосты без сброса обычного микшера',t=>{
  const {sound,nodes,ctx,at,camera}=setup(t)
  sound.toggle(true)
  at(1,{underwater:.75})
  const zone=sound.darkZone
  const master=sound.master.gain.value
  sound.darkCue('land')
  const afterFlash=nodes.length
  sound.darkCue('land')
  assert.equal(nodes.length,afterFlash,'удар не дублируется повторным вызовом')
  sound.darkCue('burn',{x:camera.position.x+7,z:camera.position.z})
  sound.darkCue('flare')
  assert.ok(nodes.length>afterFlash)
  const oneShots=nodes.filter(node=>node.started && node.stopped>1)
  assert.ok(oneShots.length>=5)
  const retreatTail=Array.from(zone.tails).find(tail=>tail.point)
  assert.ok(retreatTail && retreatTail.pan.pan.value>.5)
  sound.toggle(false)
  assert.equal(zone.machinery.level.gain.value,0)
  assert.ok(oneShots.every(node=>node.stopped<=ctx.currentTime+.05))
  const pausedNodes=nodes.length
  sound.darkCue('land')
  at(1.008,{underwater:.75})
  assert.equal(nodes.length,pausedNodes)
  sound.toggle(true)
  assert.equal(sound.master.gain.value,master)
  assert.equal(zone.machinery.level.gain.value,0)
  at(1.016,{underwater:.75})
  assert.equal(retreatTail.level.gain.value,0,'быстрый возврат не оживляет затухающий удар')
  assert.ok(zone.machinery.level.gain.value>.008)
  sound.updateDarkZone(null,camera)
  assert.equal(zone.machinery.level.gain.value,0)
  sound.close()
})

test('Шипение остаётся одним источником для девяти огней и затихает на паузе',t=>{
  const {sound,nodes,at,camera}=setup(t)
  sound.toggle(true)
  at(.1,{inHand:true})
  const zone=sound.darkZone
  const count=nodes.length
  assert.ok(zone.firePan.pan.value>0 && zone.fireGain.gain.value>0)
  const lights=Array(9).fill({x:camera.position.x+1,y:camera.position.y,z:camera.position.z})
  at(.2,{lights})
  assert.equal(nodes.length,count)
  assert.ok(zone.firePan.pan.value>0 && zone.fireGain.gain.value<.055)
  sound.updateDarkZone(null,camera)
  assert.equal(zone.fireGain.gain.value,0)
  sound.close()
})

test('Чирканье и разгорание дают разные шумовые огибающие',t=>{
  const {sound,nodes,at}=setup(t)
  sound.toggle(true)
  at(.19)
  const first=nodes.length
  sound.darkCue('strike')
  const scratch=nodes.slice(first).find(n=>n.kind==='buffer')
  assert.ok(scratch.started[2]<.16)
  const sweep=scratch.output.frequency.ramps
  assert.ok(sweep[1][0]>sweep[0][0])
  at(.31)
  const second=nodes.length
  sound.darkCue('flare')
  assert.ok(nodes.slice(second).some(n=>n.kind==='buffer' && n.started[2]>.5))
  sound.close()
})

test('Светоч чиркает коротко, вспыхивает громче и не усиливает весь микшер',t=>{
  const {sound,nodes,at}=setup(t)
  sound.toggle(true)
  at(.19,{inHand:true})
  const master=sound.master.gain.value
  const first=nodes.length
  sound.darkCue('strike')
  const scratch=nodes.slice(first).find(n=>n.kind==='buffer').output.output
  assert.ok(scratch.gain.ramps[1][0]>=.21)
  assert.ok(scratch.gain.ramps[1][1]-.19<.013)
  at(.31,{inHand:true})
  const second=nodes.length
  sound.darkCue('flare')
  const rush=nodes.slice(second).find(n=>n.kind==='buffer')
  assert.ok(rush.output.output.gain.ramps[1][0]>=.28)
  assert.ok(rush.output.output.gain.ramps[1][1]-.31<.013)
  assert.equal(sound.master.gain.value,master)
  assert.ok(sound.darkZone.fireGain.gain.value>.031)
  sound.close()
})

test('У кабины отдельная партитура: играет в пути, затихает с дверью, не дублирует ноты',t=>{
  const {sound,ctx,nodes,camera}=setup(t)
  sound.toggle(true)
  const frame=(time,progress,s=lift.center)=>{
    ctx.currentTime=time
    const y=liftPose(progress).y+1.7
    camera.position.set(0,y,-s)
    sound.update(weather(s,y,time,false,0,progress),false,camera,time,null)
  }
  frame(0,0,lift.entry-1)
  assert.equal(sound.liftSpeaker.gain.value,0)
  frame(.9,.12)
  assert.ok(sound.liftSpeaker.gain.value>.55)
  assert.ok(sound.melody.gain.value<.08)
  const countLiftNotes=()=>nodes.filter(n=>n.kind==='osc' && n.output?.output===sound.liftSpeaker).length
  const count=countLiftNotes()
  assert.ok(count>0)
  frame(.91,.121)
  assert.equal(countLiftNotes(),count)
  frame(4.2,.5)
  assert.ok(countLiftNotes()>count)
  sound.toggle(false)
  assert.equal(sound.liftSpeaker.gain.value,0)
  sound.toggle(true)
  frame(4.3,.51)
  assert.ok(sound.liftSpeaker.gain.value>.55)
  frame(8.13,.97)
  assert.equal(sound.liftSpeaker.gain.value,0)
  assert.ok(sound.melody.gain.value>.15)
  frame(8.4,1,lift.exit+.5)
  assert.equal(sound.liftSpeaker.gain.value,0)
  sound.close()
})

test('Гром с коротким ударом и длинным шумовым раскатом звучит один раз на молнию',t=>{
  const {sound,nodes,ctx,camera}=setup(t)
  sound.toggle(true)
  camera.position.set(0,-29,-57)
  const frame=(wall,time)=>{
    ctx.currentTime=wall
    sound.update(weather(57,-29,time,false),false,camera,time,null)
  }
  frame(2,13.32)
  const count=()=>nodes.filter(n=>n.kind==='buffer' && n.started?.[2]>1.8 && n.started?.[2]<4.9).length
  assert.ok(count()>=1,'слышный шумовой раскат, а не только суббасовая нота')
  const first=count()
  frame(2.2,13.48);frame(2.4,13.57)
  assert.equal(count(),first)
  frame(6,17.67)
  assert.ok(count()>first)
  sound.close()
})
test('circuit resonances swell mechanically and fall silent on the surface',t=>{
  const {sound,nodes,at,camera}=setup(t)
  sound.toggle(true); camera.position.set(-54,-73,-701)
  at(.2,{underwater:1}); const zone=sound.darkZone, voice=zone.casingResonance
  assert.ok(voice); const pitch=voice.source.frequency.value, count=nodes.length
  at(2.4,{underwater:1,cut:true}); assert.ok(Math.abs(voice.source.frequency.value-pitch)>2)
  assert.ok(voice.level.gain.value>0 && voice.level.gain.value<.024)
  assert.equal(nodes.length,count)
  at(2.5,{underwater:0}); assert.equal(voice.level.gain.value,0)
  sound.close(); assert.ok(voice.source.disconnected)
})
test('sound follows the closest rail and height affects distance',t=>{
  const {sound,at,camera}=setup(t)
  sound.toggle(true);const amp=()=>sound.darkZone.machinery.level.gain.value
  camera.position.set(1,-8,-746); at(2,{underwater:1})
  const near=amp();assert.ok(sound.darkZone.machineryPan.pan.value<-.4)
  camera.position.y=-180; at(2,{underwater:1}); assert.ok(amp()<near*.85)
  camera.position.set(4,-48,-645); at(2,{underwater:1}); assert.ok(amp()>near*.95)
  assert.ok(sound.darkZone.machineryPan.pan.value<-.4)
  sound.close()
})

test('objective update sounds like a brief three-part signal with no late attacks',t=>{
  const {sound,nodes}=setup(t)
  sound.objectiveCue();assert.equal(nodes.length,1)
  sound.toggle(true);const before=nodes.length
  sound.objectiveCue()
  const voices=nodes.slice(before).filter(n=>n.kind==='osc')
  assert.equal(voices.length,3)
  assert.ok(voices[0].frequency.ramps[0][0]<voices[1].frequency.ramps[0][0])
  assert.ok(voices[1].frequency.ramps[0][0]<voices[2].frequency.ramps[0][0])
  assert.ok(voices[2].stopped<.5)
  for(const voice of voices){
    const events=voice.output.gain.ramps
    assert.ok(events[1][1]>voice.started[0]&&events[1][1]<voice.stopped)
    assert.equal(events.at(-1)[1],voice.stopped)
    voice.onended()
    assert.ok(voice.disconnected&&voice.output.disconnected)
  }
  sound.toggle(false);const after=nodes.length;sound.objectiveCue()
  assert.equal(nodes.length,after)
  sound.close()
})

test('shade dispersal has a separate directional, descending sound once per pulse and honors mute',t=>{
  const {sound,nodes,at,camera}=setup(t)
  sound.toggle(true);at(1)
  const point={x:camera.position.x+4,z:camera.position.z-7},before=nodes.length
  sound.darkCue('disperse',point)
  const layers=nodes.slice(before),voice=layers.filter(n=>n.kind==='osc'),air=layers.filter(n=>n.kind==='buffer')
  assert.equal(voice.length,2)
  assert.equal(air.length,2)
  assert.ok(voice[0].frequency.ramps[0][0]>300)
  assert.ok(voice[0].frequency.ramps.at(-1)[0]<voice[0].frequency.ramps[0][0]*.5)
  assert.ok(layers.some(n=>n.kind==='pan'&&n.pan.value>.3))
  const after=nodes.length
  sound.darkCue('disperse',point);assert.equal(nodes.length,after)
  sound.toggle(false);at(4);sound.darkCue('disperse',point);assert.equal(nodes.length,after)
  sound.close()
})

test('The hunt breath follows the moving shade, repeats on approach and respects mute',t=>{
  const {sound,nodes,at,camera}=setup(t)
  sound.toggle(true)
  at(1)
  const point={x:camera.position.x-8,z:camera.position.z-14}
  const before=nodes.length
  sound.darkCue('hunt',point)
  const pan=nodes.slice(before).find(n=>n.kind==='pan')
  assert.ok(pan.pan.value<0)
  const level=[...sound.darkZone.tails][0].level.gain
  const far=level.value,first=nodes.length
  point.x=camera.position.x+3
  point.z=camera.position.z-3
  at(1.6)
  assert.ok(pan.pan.value>0 && level.value>far)
  sound.darkCue('hunt',point)
  assert.equal(nodes.length,first)
  at(2.85)
  sound.darkCue('hunt',point)
  assert.ok(nodes.length>first && pan.disconnected)
  sound.toggle(false)
  const muted=nodes.length
  at(5)
  sound.darkCue('hunt',point)
  assert.equal(nodes.length,muted)
  sound.close()
})
