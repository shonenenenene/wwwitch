import test from 'node:test'
import assert from 'node:assert/strict'
import { Object3D, PerspectiveCamera } from 'three'
import { Turntable } from '../src/shaft/turntable.ts'
import { vinyl, vinylSide } from '../src/shaft/vinyl.ts'
import { Soundscape } from '../src/shaft/audio.ts'
import { pivotPoint, receiver, repairShedSite, shedFront, yardTree } from '../src/shaft/repairYard.ts'
import { cabin } from '../src/shaft/home.ts'
import { transformerMix } from '../src/shaft/transformerAudio.ts'
import { breeze, sourceMix } from '../src/shaft/yardLife.ts'
import { weather } from '../src/shaft/journey.ts'
import { homeX, homeZ, deckHeight, lift, spineZ, gateX, bulkheadX } from '../src/shaft/starter.ts'

// Ни реального аудиовыхода, ни сети: наблюдаем только узлы и запросы плеера.
function testCamera(x,y,z,yaw=0) {
  const view=new PerspectiveCamera()
  view.position.set(x,y,z)
  view.rotation.set(0,yaw,0,'YXZ')
  return view
}

function setup(t) {
  const sources=[],finished=[],analyzers=[]
  const param=()=>({
    setTargetAtTime(value,time,tau){this.value=value;this.tau=tau;this.targets=(this.targets??0)+1},
    setValueAtTime(){}, exponentialRampToValueAtTime(){}, linearRampToValueAtTime(){},
  })
  const node=()=>({
    gain:param(),frequency:param(),pan:param(),Q:param(),delayTime:param(),
    outputs:[],edges:[],connect(dest,output,input){this.outputs.push(dest);this.edges.push([dest,output,input]);this.output=dest;return dest},
    start(){},stop(){},disconnect(){this.disconnected=true},
  })
  const ctx={
    currentTime:0,sampleRate:12000,resume(){},close(){},
    createGain:node,createOscillator:node,createBiquadFilter:node,
    createDelay:node,createStereoPanner:node,createBufferSource:node,createConvolver:node,
    createChannelSplitter:node,createChannelMerger:node,
    createAnalyser(){
      const analyzer={...node(), bins:new Map(),
        get frequencyBinCount(){return this.fftSize/2},
        getFloatFrequencyData(target){target.fill(-Infinity); for(const [bin,value] of this.bins) target[bin]=value},
      }
      analyzers.push(analyzer)
      return analyzer
    },
    createBuffer(channels,length,rate) {
      const samples=new Float32Array(length)
      return {duration:length/rate, getChannelData:()=>samples}
    },
    createMediaElementSource(media) {
      const source={...node(),media}
      sources.push(source)
      return source
    },
  }
  globalThis.AudioContext=class {constructor(){return ctx}}
  globalThis.Audio=class {
    currentTime=0
    paused=true
    plays=0
    play(){
      this.paused=false
      this.plays++
      return new Promise((resolve,reject)=>{this.reject=reject})
    }
    pause(){this.paused=true}
    removeAttribute(key){delete this[key]}
    load(){this.released=true}
  }
  t.after(()=>{delete globalThis.Audio;delete globalThis.AudioContext})
  const done=(record,failed)=>finished.push([record.id,failed])
  return {ctx,sources,finished,done,analyzers}
}

test('Винил: только выбранный MP3, один проход, полное снятие по окончании',t=>{
  const {ctx,sources,finished,done}=setup(t)
  const deck=new Turntable(ctx,()=>({}),done)
  deck.update(null)
  assert.equal(sources.length,0)
  for(const [i,record] of vinyl.entries()) {
    deck.update(record)
    deck.update(record)
    const source=sources[i],media=source.media
    assert.equal(media.src,record.src)
    assert.equal(media.plays,1)
    assert.ok(!media.loop)
    media.onended()
    assert.deepEqual(deck.motion,{progress:1,bass:0},'Игла не возвращается наружу на кадре до снятия')
    assert.deepEqual(finished[i],[record.id,false])
    assert.ok(media.paused && media.released && !media.src && source.disconnected)
    deck.update(record) // кадр до сброса React не должен запустить запись заново
    assert.equal(sources.length,i+1)
    deck.update(null)
  }
  deck.update(vinyl[0])
  assert.equal(sources.at(-1).media.currentTime,0)
})

test('Пауза и смена записи: старые события и отказы play не сбрасывают новую иглу',async t=>{
  const {ctx,sources,finished,done}=setup(t)
  const deck=new Turntable(ctx,()=>({}),done)
  deck.update(vinyl[0])
  const first=sources[0].media
  const oldEnd=first.onended,oldError=first.onerror,pausedPlay=first.reject
  first.currentTime=63.25
  deck.pause()
  deck.pause()
  assert.ok(first.paused && !first.released)
  deck.update(vinyl[0])
  assert.equal(first.plays,2)
  assert.equal(first.currentTime,63.25)
  pausedPlay()
  await Promise.resolve()
  assert.deepEqual(finished,[])
  deck.update(vinyl[1])
  assert.ok(first.paused && first.released && sources[0].disconnected)
  oldEnd()
  oldError()
  first.reject()
  await Promise.resolve()
  assert.deepEqual(finished,[])
  assert.equal(sources[1].media.plays,1)
  deck.update(null)
  assert.ok(sources[1].media.paused && sources[1].media.released)
})

test('Ошибка чтения или запрет запуска снимает пластинку ровно один раз, без синтезатора',async t=>{
  const {ctx,sources,finished,done}=setup(t)
  const deck=new Turntable(ctx,()=>({}),done)
  deck.update(vinyl[0])
  const media=sources[0].media
  media.onerror()
  media.reject()
  await Promise.resolve()
  deck.update(vinyl[0])
  assert.equal(sources.length,1)
  assert.deepEqual(finished,[[vinyl[0].id,true]])
  deck.update(null)
  deck.update(vinyl[0])
  sources[1].media.reject()
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(finished.length,2)
  assert.ok(sources[1].media.released)
})

test('Микшер: громче у колонок, слышно у лифта, ветер с гулом уступают только играющей музыке',t=>{
  const {sources,done,finished}=setup(t)
  const sound=new Soundscape(done)
  const [x,z]=receiver.world
  const side=vinyl[0]
  const at=(px,pz,record=side,descent=0)=>sound.update(weather(-pz,1.7,0,false,px,descent),false,
    testCamera(px,deckHeight+1.7,pz),0,record)
  sound.toggle(false)
  at(x,z)
  assert.equal(sources.length,0)
  sound.toggle(true)
  assert.equal(sources.length,0)
  sound.toggle(true,side)
  assert.equal(sources.length,1,'HTMLMediaElement.play нужен внутри пользовательского события')
  const {media}=sources[0]
  const filter=sound.yard.speakerTone
  assert.equal(filter.type,'lowpass')
  const level=filter.output,master=sound.master
  const outdoor=sound.outdoor
  media.readyState=1
  at(x,z)
  assert.equal(outdoor.gain.value,1,'Пока буфер загружается, окружающие звуки не меняются')
  media.readyState=4
  at(x,z)
  assert.ok(sound.effectsLevel.gain.value>.75,'Щелчки и капли не замолкают вместе с партитурой')
  const near=level.gain.value
  assert.ok(near>1.8 && near<2.1 && filter.frequency.value>=17000)
  assert.equal(sound.melody.gain.value,0,'Пока играет пластинка, игровой саундтрек замолкает полностью')
  const score=sound.score
  const echo=score.outputs.find(node=>node.delayTime.value>0)
  assert.ok(echo.output.outputs.some(node=>node.output===sound.melody),'Эхо партитуры тоже проходит через её общий фейдер')
  const ducked=outdoor.gain.value
  assert.ok(ducked>.15 && ducked<.35)
  assert.ok(outdoor.gain.tau>=.18,'Окружение не должно переключаться рывком')
  const transformerRoutes=sound.yard.substation.input.outputs
  const reachesOutdoor=node=>node===outdoor || node?.outputs?.some(reachesOutdoor)
  assert.ok(transformerRoutes.length>=3 && transformerRoutes.every(reachesOutdoor),
    'Все источники гула сохраняют общий фейдер окружения')
  assert.equal(sound.yard.rustle.input.output.output,outdoor)
  assert.equal(sound.drone.output,outdoor)
  assert.equal(sound.motor.amp.output,master)
  assert.equal(outdoor.output,master)
  at(25,spineZ)
  const bridge=level.gain.value
  assert.ok(bridge>near*.12 && bridge<near*.28)
  assert.ok(outdoor.gain.value>ducked && outdoor.gain.value<1)
  at(0,-lift.portal)
  const portal=level.gain.value
  assert.ok(portal>near*.10 && portal<near*.22)
  assert.ok(filter.frequency.value>5500 && filter.frequency.value<12000)
  assert.ok(outdoor.gain.value>.85 && outdoor.gain.value<1)
  assert.equal(sound.melody.gain.value,0,'До порога портала партитура не вмешивается')
  const shelter=sound.wind.filter.frequency.value
  assert.ok(shelter>230 && shelter<330)
  media.readyState=1
  at(0,-lift.portal)
  assert.equal(sound.wind.filter.frequency.value,shelter,'Тон ветра определяется укрытием, а не наличием пластинки')
  assert.equal(outdoor.gain.value,1)
  media.readyState=4
  at(0,-(lift.portal+lift.entry)/2)
  assert.ok(level.gain.value>portal*.3 && level.gain.value<portal*.7)
  assert.ok(sound.melody.gain.value>.30 && sound.melody.gain.value<.50)
  assert.deepEqual(sound.themes.map(theme=>theme.gain.value),[0,1])
  at(0,-lift.entry)
  assert.equal(level.gain.value,0)
  assert.ok(sound.melody.gain.value>.73)
  assert.ok(media.paused && !media.released,'В кабине звук и ход пластинки прекращаются')
  for(const [gx,gz] of [[gateX+.3,spineZ],[bulkheadX-.3,-1]]) {
    at(gx,gz)
    assert.ok(level.gain.value>near*.07 && level.gain.value<near*.24,'Слышно на обоих концах маршрута')
    assert.equal(sound.melody.gain.value,0,'На дальних путях игла не конкурирует с саундтреком')
    assert.ok(!media.paused)
  }
  at(-40,spineZ)
  assert.equal(level.gain.value,0)
  assert.equal(outdoor.gain.value,1)
  assert.ok(!media.paused,'На острове вне слышимости игла продолжает идти')
  media.currentTime=17.33
  sound.toggle(false)
  assert.ok(media.paused && !media.released)
  assert.equal(master.gain.value,0)
  at(x,z)
  assert.ok(media.paused)
  sound.toggle(true,side)
  at(x,z)
  assert.equal(sources.length,1)
  assert.ok(!media.paused && media.currentTime===17.33)
  at(0,-lift.exit,side,1)
  assert.ok(media.paused && media.released)
  assert.equal(level.gain.value,0)
  assert.equal(outdoor.gain.value,1)
  assert.deepEqual(finished,[])
  at(x,z)
  sources[1].media.readyState=4
  at(x,z)
  assert.ok(outdoor.gain.value<1)
  sources[1].media.onended()
  assert.deepEqual(finished,[[side.id,false]])
  at(x,z)
  assert.equal(sources.length,2)
  assert.equal(outdoor.gain.value,1,'Затухание отличается от паузы: после последней ноты гул и ветер возвращаются')
  assert.equal(level.gain.value,0)
  sound.ejectRecord()
  sound.toggle(true,side)
  sound.close()
  assert.ok(sources[2].media.paused && sources[2].media.released)
})

test('Снаружи ветер прежний, у дверей плавно стихает, глубже в вагончике тише, чем в гараже без музыки',t=>{
  const {sources}=setup(t)
  const sound = new Soundscape()
  sound.toggle(true)
  const at=(x,z,record=null)=>{
    sound.update(weather(-z,deckHeight+1.7,0,false,x,0),false,
      testCamera(x,deckHeight+1.7,z),0,record)
    return {gain:sound.wind.level.gain.value,cutoff:sound.wind.filter.frequency.value}
  }
  const shop = repairShedSite
  const door = homeZ + cabin.front
  const yard = at(homeX,-7)
  const beside = at(homeX+cabin.half+1,homeZ)
  const cabinStep = at(homeX,door+.19)
  const indoorX=homeX+1.9, indoorZ=door+1.26
  const indoor = at(indoorX,indoorZ)
  const openRustle=sourceMix(indoorX,indoorZ,0,yardTree.x,yardTree.z).gain*(.034+.21*breeze(0)**2)*.89
  assert.ok(openRustle>0)
  assert.ok(sound.yard.rustle.input.gain.value<openRustle*.35,'Листва снаружи тоже слышна слабее')
  assert.ok(Math.abs(sound.yard.substation.input.gain.value-transformerMix(indoorX,indoorZ,0).gain*.96)<1e-8,
    'Приглушение ветра не меняет гул трансформатора')
  const garageStep = at(...pivotPoint(shop,shop.x,shedFront+.19))
  const garage = at(...pivotPoint(shop,shop.x+.3,shop.z+.55))
  assert.equal(yard.gain,1)
  assert.equal(beside.gain,1)
  assert.ok(cabinStep.gain>indoor.gain && cabinStep.gain<yard.gain)
  assert.ok(garageStep.gain>garage.gain && garageStep.gain<yard.gain)
  assert.ok(indoor.gain<.18 && indoor.gain<garage.gain)
  assert.ok(garage.gain<.36 && garage.gain>.07)
  assert.ok(indoor.cutoff<garage.cutoff && garage.cutoff<yard.cutoff)
  assert.ok(sound.wind.level.gain.tau>=.18)
  assert.equal(sound.outdoor.gain.value,1,'Помещение гасит ветер, а не весь фоновый звук')
  const sheltered = at(indoorX,indoorZ)
  const record=vinyl[0]
  sound.toggle(true,record)
  sources[0].media.readyState=4
  const whilePlaying=at(indoorX,indoorZ,record)
  assert.deepEqual(whilePlaying,sheltered,'Преграда существует независимо от воспроизведения')
  assert.ok(sound.outdoor.gain.value<1,'Прежнее приглушение музыкальным миксом остаётся отдельным')
  const portal = at(0,-lift.portal)
  assert.ok(portal.gain>.70 && portal.gain<.87,'Ветер у портала сохраняет свой прежний уровень')
  assert.equal(at(homeX,-7).gain,1)
  sound.close()
})

test('музыка в гараже почти убирает ветер, отводит гул на второй план и слегка усиливает пластинку',t=>{
  const {sources}=setup(t)
  const sound=new Soundscape()
  const record=vinyl[0]
  sound.toggle(true,record)
  const {media}=sources[0]
  const monitor=(x,z)=>{
    sound.update(weather(-z,deckHeight+1.7,0,false,x,0),false,
      testCamera(x,deckHeight+1.7,z),0,record)
    const ambient=sound.outdoor.gain.value
    return {
      wind:sound.wind.level.gain.value*ambient,
      hum:sound.yard.substation.input.gain.value*ambient,
      drone:sound.drone.gain.value*ambient,
      music:sound.yard.speaker.input.gain.value,
      roomWind:sound.wind.level.gain.value,
    }
  }
  const shop=repairShedSite
  const door=(depth)=>pivotPoint(shop,shop.x,shedFront+depth)
  media.readyState=1
  const natural=monitor(...receiver.world)
  assert.ok(natural.wind>.12 && natural.hum>0 && natural.drone>0)
  assert.equal(natural.music,0)
  media.readyState=4
  const focused=monitor(...receiver.world)
  assert.ok(focused.wind<natural.wind*.03, 'в гараже с музыкой ветер почти не слышен')
  for(const name of ['hum','drone']){
    assert.ok(focused[name]>natural[name]*.1 && focused[name]<natural[name]*.35, 'гул остаётся тихим фоном')
  }
  assert.ok(focused.music>1.8 && focused.music<2.1, 'подъём музыки небольшой')
  assert.ok(focused.music*sound.master.gain.value<.6, 'запас по уровню музыки на мастер-шине')

  const justInside=monitor(...door(.18))
  const justOutside=monitor(...door(-.18))
  assert.ok(focused.wind<justInside.wind && justInside.wind<justOutside.wind)
  assert.ok(justOutside.roomWind>.8)
  const home=monitor(homeX,homeZ+cabin.front+1.26)
  assert.ok(home.roomWind>.055 && home.roomWind<.18, 'в вагончике остаётся обычное приглушение')

  media.seeking=true
  assert.deepEqual(monitor(...receiver.world),natural)
  media.seeking=false
  media.onended()
  assert.deepEqual(monitor(...receiver.world),natural)
  sound.close()
})

test('Прибор считывает ход пластинки и бас с самой записи, на паузе высота иглы сохраняется',t=>{
  const {ctx,sources,analyzers}=setup(t)
  const sound=new Soundscape()
  assert.deepEqual(sound.recordMotion,{progress:0,bass:0})
  const side=vinyl[0]
  sound.toggle(true,side)
  const [x,z]=receiver.world
  const at=(px,pz)=>sound.update(weather(-pz,1.7,0,false,px,0),false,
    testCamera(px,deckHeight+1.7,pz),0,side)
  const {media}=sources[0]
  const [meter]=analyzers
  assert.ok(sources[0].outputs.includes(meter),'анализируется именно запись, а не смесь окружения')
  media.duration=120
  media.currentTime=30
  media.readyState=4
  at(x,z)
  meter.bins.set(Math.round(1000*meter.fftSize/ctx.sampleRate),-5)
  assert.deepEqual(sound.recordMotion,{progress:.25,bass:0},'высокие частоты не двигают басовый индикатор')
  const low=Math.round(85*meter.fftSize/ctx.sampleRate)
  meter.bins.set(low,-47)
  const quiet=sound.recordMotion.bass
  assert.ok(quiet>0 && quiet<.65)
  meter.bins.set(low,-28)
  const strong=sound.recordMotion.bass
  assert.ok(strong>quiet && strong<=1)
  sound.toggle(false)
  assert.deepEqual(sound.recordMotion,{progress:.25,bass:0})
  sound.toggle(true,side)
  media.currentTime=60
  at(x,z)
  assert.equal(sound.recordMotion.progress,.5)
  at(0,-lift.entry)
  assert.deepEqual(sound.recordMotion,{progress:.5,bass:0})
  sound.ejectRecord()
  assert.deepEqual(sound.recordMotion,{progress:0,bass:0})
  sound.close()
})

test('Пауза и эффект повторного включения восстанавливают прежний микс без второй огибающей',t=>{
  const {sources}=setup(t)
  const sound=new Soundscape()
  const side=vinyl[0]
  sound.toggle(true,side)
  const [x,z]=receiver.world
  const at=()=>sound.update(weather(-z,1.7,0,false,x,0),false,
    testCamera(x,deckHeight+1.7,z),0,side)
  const {media}=sources[0]
  media.readyState=4
  media.duration=120
  media.currentTime=47
  at()
  const level=sound.yard.speaker.input.gain
  const master=sound.master.gain
  const before=level.value*master.value
  sound.toggle(false)
  const stopped=master.targets
  sound.toggle(false)
  assert.equal(master.targets,stopped,'повторный вызов эффекта не пересоздаёт выключение')
  sound.toggle(true,side)
  const resumed=master.targets
  sound.toggle(true)
  assert.equal(master.targets,resumed,'эффект после клика не перезапускает набор громкости')
  assert.ok(master.tau>0 && master.tau<.04,'после паузы громкость возвращается быстро, но мягко')
  at()
  assert.equal(level.value*master.value,before)
  assert.equal(sound.melody.gain.value,0)
  assert.equal(sources.length,1)
  assert.equal(media.currentTime,47)
  assert.ok(!media.paused)
  sound.close()
})

test('Пластинка следует по ушам за мировым поворотом камеры, не меняя дальность',t=>{
  const {sources}=setup(t)
  const sound=new Soundscape()
  const record=vinyl[0]
  sound.toggle(true,record)
  const {media}=sources[0]
  media.readyState=4
  const distance=sound.yard.speakerTone
  const level=distance.output
  const shadow=level.output
  assert.equal(shadow.type,'highshelf','за спиной верх становится чуть глуше без повторного затухания по дальности')
  const split=shadow.output
  const [left,right]=split.outputs
  assert.equal(level.channelCount,2,'моно-запись дублируется до разделения ушей')
  assert.deepEqual(split.edges.map(edge=>edge[1]),[0,1])
  assert.equal(left.output,right.output)
  assert.deepEqual([left.edges[0][2],right.edges[0][2]],[0,1])
  assert.equal(right.output.output,sound.master)

  const [sx,sz]=receiver.world
  const holder=new Object3D()
  const view=new PerspectiveCamera()
  holder.add(view)
  holder.position.set(sx,deckHeight+1.7,sz+3)
  view.rotation.set(.33,0,0,'YXZ')
  const mix=(yaw)=>{
    holder.rotation.y=yaw
    sound.update(weather(-holder.position.z,holder.position.y,0,false,sx,0),false,view,0,record)
    return {l:left.gain.value,r:right.gain.value,shadow:shadow.gain.value,volume:level.gain.value,tone:distance.frequency.value}
  }
  const front=mix(0)
  assert.ok(front.volume>0 && front.l>.99 && front.r>.99 && Math.abs(front.shadow)<.01)
  const audibleBalance=(near,far)=>{
    const separation=20*Math.log10(near/far)
    return near>.99 && separation>=6 && separation<=8
  }
  const lookLeft=mix(Math.PI/2)
  assert.ok(audibleBalance(lookLeft.r,lookLeft.l),'когда смотрим влево, источник справа')
  const lookRight=mix(-Math.PI/2)
  assert.ok(audibleBalance(lookRight.l,lookRight.r),'когда смотрим вправо, источник слева')
  const slightTurn=mix(Math.PI/6)
  assert.ok(slightTurn.l>lookLeft.l && slightTurn.l<front.l && slightTurn.r>.99)
  const behind=mix(Math.PI)
  assert.ok(behind.l>.99 && behind.r>.99 && behind.shadow<-3,'сзади источник не отнесён к одному уху')
  for(const sample of [lookLeft,lookRight,behind]){
    assert.equal(sample.volume,front.volume)
    assert.equal(sample.tone,front.tone)
  }
  for(const ear of [left,right]) assert.ok(ear.gain.tau>=.07 && ear.gain.tau<=.09)
  sound.close()
})

test('Garden Gates A to B switches media even when both share the same sleeve id',t=>{
  const {ctx,sources}=setup(t)
  const finishes=[]
  const a=vinylSide(vinyl[3],'A'), b=vinylSide(vinyl[3],'B')
  const deck=new Turntable(ctx,()=>({}),record=>finishes.push(record))
  deck.update(a)
  const oldMedia=sources[0].media, finishOld=oldMedia.onended
  oldMedia.currentTime=41
  deck.update(b)
  assert.ok(oldMedia.paused && oldMedia.released)
  assert.equal(sources[1].media.src,'/records/04-b.mp3')
  assert.equal(sources[1].media.currentTime,0)
  deck.update(b)
  finishOld()
  assert.equal(sources.length,2)
  assert.deepEqual(finishes,[])
  sources[1].media.onended()
  assert.deepEqual(finishes,[b])
  deck.update(a)
  assert.equal(sources.at(-1).media.src,'/records/04.mp3')
})

test('Vinyl is coloured before distance and the garage has a quiet, local reflection tail',t=>{
  const {sources,analyzers}=setup(t)
  const sound=new Soundscape()
  const record=vinyl[0]
  sound.toggle(true,record)
  const {media,output:rumble}=sources[0]
  assert.equal(rumble.type,'highpass')
  assert.ok(rumble.frequency.value>=45 && rumble.frequency.value<=80)
  assert.ok(sources[0].outputs.includes(analyzers[0]),'speaker animation still reads the original track')
  const colour=rumble.output, top=colour.output
  assert.equal(colour.type,'highshelf')
  assert.ok(colour.gain.value<0 && colour.gain.value>-5)
  assert.equal(top.type,'lowpass')
  assert.ok(top.frequency.value>=8000 && top.frequency.value<=12000)
  const distance=sound.yard.speakerTone
  const [direct, dark]=top.outputs
  assert.equal(direct.output,distance)
  const [echo,room]=dark.outputs
  assert.ok(echo.delayTime.value>.08 && echo.delayTime.value<.18)
  assert.ok(room.buffer.duration>.25 && room.buffer.duration<.65)
  const wet=room.output.output
  assert.equal(echo.output.output,wet)
  assert.equal(wet.output,distance,'echo and room fade and pan with the speakers')
  const [x,z]=receiver.world
  const move=(x,z)=>sound.update(weather(-z,deckHeight+1.7,0,false,x,0),false,
    testCamera(x,deckHeight+1.7,z),0,record)
  media.readyState=4
  move(x,z)
  const inside=wet.gain.value
  move(x+8,z)
  assert.ok(inside>=.8 && wet.gain.value<inside*.5 && wet.gain.tau>=.06)
  assert.ok(direct.gain.value>=.94 && direct.gain.value<=1.10)
  sound.close()
})

test('Picker slot 09 plays the source master, slightly louder, with spatial mixing and no added hiss',t=>{
  const {sources,analyzers}=setup(t)
  const sound=new Soundscape()
  const original=vinyl[8]
  sound.toggle(true,vinyl[0])
  const distance=sound.yard.speakerTone
  const room=sources[0].output
  assert.equal(room.type,'highpass')
  sound.toggle(true,original)
  const {media,output:clean}=sources[1]
  assert.deepEqual(sources[1].outputs,[analyzers[0],clean])
  assert.ok(clean.outputs.length===1 && clean.outputs[0]===distance,'no parallel EQ, reverb, or delay')
  assert.ok(clean.gain.value>=10**(1/20) && clean.gain.value<=10**(2/20))
  assert.equal(sound.yard.stylusHiss.gain.value,0)
  media.readyState=4
  const [x,z]=receiver.world
  const at=(px,pz)=>sound.update(weather(-pz,deckHeight+1.7,0,false,px,0),false,
    testCamera(px,deckHeight+1.7,pz),0,original)
  at(x,z)
  const near=distance.output.gain.value
  at(x+8,z)
  assert.ok(near>distance.output.gain.value && distance.output.gain.value>0)
  assert.equal(sound.melody.gain.value,0)
  sound.toggle(false)
  sound.toggle(true,original)
  assert.equal(sources.length,2,'pause/resume does not create another path')
  sound.toggle(true,vinyl[0])
  assert.equal(sources[2].output,room)
  assert.ok(sound.yard.stylusHiss.gain.value>0)
  sound.close()
})
