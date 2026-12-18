import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { Soundscape } from '../src/shaft/audio.ts'
import { weather } from '../src/shaft/journey.ts'
import { homeX, homeZ, transformer } from '../src/shaft/starter.ts'
import { descent } from '../src/shaft/layers/serviceDescent.ts'
import { cabin } from '../src/shaft/home.ts'
import { servicePoint } from '../src/shaft/serviceWalk.ts'

// Тестируем реальную цепь микшера, не создавая выхода на звуковую карту.
test('Подстанция: сетевые гармоники, перспектива, стены, M и уход с острова',t=>{
  const sources=[], oscillators=[]
  const param=()=>({
    setTargetAtTime(v,time,tau){this.value=v;this.tau=tau},
    setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},
  })
  const node=(kind='other')=>({
    kind,outputs:[],
    gain:param(),pan:param(),frequency:param(),Q:param(),delayTime:param(),
    connect(dest){this.outputs.push(dest);this.output=dest;return dest},start(){this.started=true},
    stop(){this.stopped=true},disconnect(){this.detached=true},
  })
  globalThis.AudioContext=class {
    currentTime=0
    sampleRate=12000
    createGain=()=>node('gain')
    createOscillator(){const n=node();oscillators.push(n);return n}
    createStereoPanner=()=>node('pan')
    createChannelSplitter=node
    createChannelMerger=node
    createBiquadFilter=node
    createDelay=node
    createConvolver=node
    createBufferSource(){const n=node();sources.push(n);return n}
    createBuffer(channels,length,sampleRate){
      const samples=new Float32Array(length)
      return {duration:length/sampleRate,sampleRate,getChannelData:()=>samples}
    }
    resume(){} close(){}
  }
  t.after(()=>delete globalThis.AudioContext)
  const sound=new Soundscape()
  const camera=new PerspectiveCamera()
  const at=(x,z,yaw=Math.PI,liftProgress=0,time=0,y=1)=>{
    camera.position.set(x,y,z)
    camera.rotation.set(0,yaw,0,'YXZ')
    sound.update(weather(-z,y,time,false,x,liftProgress),false,camera,time,null)
  }
  sound.toggle(false)
  at(homeX,homeZ)
  assert.equal(sources.length,0)
  sound.toggle(true)
  at(transformer.x,10)
  const hum=sources.find(n=>n.loop && n.buffer.duration<1)
  assert.ok(hum?.started,'Нужна компактная петля подстанции')
  const wave=hum.buffer.getChannelData(0)
  const amplitude=hz=>{
    let x=0,y=0
    wave.forEach((v,i)=>{
      const angle=2*Math.PI*hz*i/hum.buffer.sampleRate
      x+=v*Math.cos(angle); y+=v*Math.sin(angle)
    })
    return 2*Math.hypot(x,y)/wave.length
  }
  const main=amplitude(100)
  assert.ok(main>.08 && amplitude(0)<1e-5 && wave.every(v=>Math.abs(v)<.95))
  for(const hz of [200,300,400,500,600]){
    assert.ok(amplitude(hz)>main*.4 && amplitude(hz)<main)
  }

  const low=hum.output,level=low.output,[body,...shells]=level.outputs
  const outdoor=body.output,master=outdoor.output
  assert.equal(outdoor,sound.outdoor)
  assert.equal(master,sound.master)
  assert.equal(body.kind,'gain','Низкий слой идёт в оба уха без точечной панорамы')
  assert.ok(body.gain.value>.45 && body.gain.value<.72)
  assert.ok(shells.length>=3 && shells.every(n=>n.type==='highpass' && n.frequency.value>100),
    'Из нескольких точек приходят верхние призвуки, не копии низкого гула')
  const branches=shells.map(tone=>({gain:tone.output.gain,pan:tone.output.output}))
  assert.ok(branches.every(({pan})=>pan.kind==='pan'&&pan.output===outdoor),
    'Все ветви идут в один фейдер окружения и приглушаются вместе')
  const spread=()=>branches.map(({gain,pan})=>[gain.value,pan.pan.value])
  const budgets=()=>{
    // Equal-power channel gains of the radiating surfaces, conservatively
    // before highpass attenuation, plus the center layer in both channels.
    const mix=spread()
    return [Math.cos,Math.sin].map(curve=>body.gain.value+mix.reduce((sum,[gain,pan])=>
      sum+gain*curve((pan+1)*Math.PI/4),0))
  }
  const loud=level.gain.value
  assert.ok(low.type==='lowpass' && low.frequency.value>600)
  const baselineSpread=spread()
  assert.ok(baselineSpread.every(([gain,pan])=>gain>.07&&Math.abs(pan)<.68))
  assert.ok(baselineSpread.some(([,pan])=>pan>.22)&&baselineSpread.some(([,pan])=>pan<-.22))
  assert.ok(budgets().every(gain=>gain>.80 && gain<1.02))
  const before=.42*.96*(21.5/22)**2 // уровень на прежней отметке у задних перил
  const boost=20*Math.log10(loud/before)
  assert.ok(boost>7.5 && boost<8.4,'Громче всего у задних перил')
  const gateX=homeX+(descent.x-homeX)*.94, gateZ=descent.z*.94
  at(gateX,gateZ)
  const gateGain=level.gain.value
  assert.ok(gateGain>loud*.54 && gateGain<loud,'Гул возле калитки')
  const frontZ=homeZ+cabin.front-1.6
  at(homeX,frontZ)
  const frontGain=level.gain.value
  const distance=Math.hypot(transformer.x-homeX,transformer.z-frontZ)
  const priorFront=.42*.96*((42-distance)/22)**2*(.83+.17*(transformer.z-frontZ)/distance)
  const frontBoost=20*Math.log10(frontGain/priorFront)
  assert.ok(frontBoost>3.7 && frontBoost<4.4)
  assert.ok(gateGain>frontGain*4,'техническая калитка ощутимо громче входа вагончика')

  const tones=oscillators.filter(osc=>osc.output?.output===low)
  assert.equal(tones.length,2,'два подзвука проходят через тот же фильтр корпуса и фейдер подстанции')
  assert.ok(tones.every(osc=>osc.started))
  at(gateX,gateZ)
  const [coil,ring]=tones
  assert.equal(coil.frequency.value,50)
  const meters=[]
  for(let i=0;i<200;i++){
    at(gateX,gateZ,Math.PI,0,i*.2)
    meters.push([level.gain.value,coil.output.gain.value,ring.output.gain.value,ring.frequency.value])
  }
  const span=i=>Math.max(...meters.map(m=>m[i]))-Math.min(...meters.map(m=>m[i]))
  assert.ok(span(0)>.035 && span(0)<.14)
  assert.ok(span(1)>.020 && span(1)<.050)
  assert.ok(span(2)>.012 && span(2)<.042)
  assert.ok(span(3)>7 && span(3)<22)
  assert.ok(coil.output.gain.tau>=.2 && ring.output.gain.tau>=.2)
  const peak=Math.max(...wave.map(Math.abs))+Math.max(...meters.map(m=>m[1]+m[2]))
  assert.ok(peak*loud*Math.max(...budgets())*master.gain.value<.27,'есть запас на остальные звуки')
  at(transformer.x,10,0)
  assert.ok(level.gain.value<loud && low.frequency.value<600)
  for(const [[forwardGain,forwardPan],[backGain,backPan]] of baselineSpread.map((item,i)=>[item,spread()[i]])){
    assert.ok(Math.abs(forwardGain-backGain)<1e-8 && Math.abs(forwardPan+backPan)<1e-8,
      'Разворот меняет уши, но не дистанцию до элементов конструкции')
  }
  at(homeX,10)
  const [facingL,facingR]=budgets()
  assert.ok(facingL>facingR && facingL-facingR<.13)
  at(homeX,10,0)
  const [turnedL,turnedR]=budgets()
  assert.ok(Math.abs(facingL-turnedR)<1e-8 && Math.abs(facingR-turnedL)<1e-8)
  const lower=(offset)=>{
    const [x,y,z]=servicePoint(offset,1.7,7)
    at(x,z,Math.PI,0,0,y)
    return spread()
  }
  const nearWest=lower(1.05), nearEast=lower(12.8)
  assert.ok(nearWest[0][0]>nearWest[1][0]*1.35 && nearEast[1][0]>nearEast[0][0]*1.35,
    'По мере прохода вдоль настила слышнее ближайшая нога фермы')
  at(homeX,homeZ)
  assert.ok(level.gain.value<.021 && low.frequency.value<250,'Внутри вагончика гул остаётся тихим')
  at(homeX,-18)
  assert.equal(level.gain.value,0)
  sound.toggle(false)
  assert.equal(master.gain.value,0)
  sound.toggle(true)
  at(transformer.x,10)
  assert.ok(master.gain.value>0 && outdoor.gain.value===1 && level.gain.value===loud)
  at(transformer.x,10,Math.PI,1)
  assert.equal(level.gain.value,0)
  sound.close()
  assert.ok(hum.stopped && hum.detached && tones.every(osc=>osc.stopped && osc.detached))
  assert.ok(body.detached && shells.every(n=>n.detached&&n.output.detached&&n.output.output.detached))
})
