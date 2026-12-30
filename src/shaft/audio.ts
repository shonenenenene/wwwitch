import type { TreeCart } from './treeCart.ts'
import type { GridJunctionCue } from './layers/gridPower.ts'
import type { Weather } from './journey'
import type { Camera } from 'three'
import { playPlatformRadio, preparePlatformRadio } from './platformDollVoice.ts'
import { DarkZoneAudio, type DarkAudioFrame, type DarkCue } from './darkZoneAudio.ts'
import { liftCrossfade, YardAudio } from './yardAudio.ts'
import type { VinylRecord } from './vinyl.ts'
import { stillRecord, type RecordFinished, type RecordMotion } from './turntable.ts'
import { exit, smooth } from './route.ts'
import { liftPitch, liftSpeakerAt } from './liftMusic.ts'
import { createLanternMusic } from './lanternMusic.ts'
import { deckHeight, homeX, homeZ, lift } from './starter.ts'
import { cabin } from './home.ts'
import { cabinetSparkClipSeconds,createGridFaultAudio } from './gridFaultAudio.ts'
import { tripCut,type TripContact } from './gridTimeline.ts'
import { pivotPoint, repairShedSite as shed, shedFront } from './repairYard.ts'

const gridArcUrl=new URL('./grid-restore-arc.wav',import.meta.url).href
const cabinetSparkUrl=new URL('./grid-cabinet-sparks.wav',import.meta.url).href

// Через проём ветер проникает вглубь, у глухих стен затихает сразу за обшивкой.
function roomDepth(side:number, depth:number, half:number, length:number, door:number) {
  const edge = Math.min(half - side, length - depth)
  const opening = 1 - smooth(door - .09, door + .17, side)
  const entrance = smooth(-.65 * opening, .22 + .95 * opening, depth)
  return smooth(0, .22, edge) * entrance
}

function roomMix(x:number, z:number, y=deckHeight+1.7) {
  // При пролёте над крышей дрон остаётся на открытом воздухе.
  const ceiling = deckHeight + cabin.height
  if (y >= ceiling + .3) return { room:0, garage:0 }
  const underRoof = 1 - smooth(ceiling - .18, ceiling + .3, y)
  const dx = Math.abs(x-homeX)
  if (dx <= cabin.half) {
    return { room:.91 * underRoof * roomDepth(dx, z-homeZ-cabin.front, cabin.half, cabin.back-cabin.front, cabin.door), garage:0 }
  }
  const [u,v] = pivotPoint(shed,x,z,true)
  const depth = v-shedFront
  const garage = underRoof * roomDepth(Math.abs(u-shed.x), depth, shed.width/2, shed.depth, shed.opening/2)
  // У ворот ветер стихает плавно, но режим прослушивания начинается за порогом.
  const inside = smooth(0, .7, depth) * smooth(deckHeight-.2, deckHeight+.05, y)
  return { room:.8 * garage, garage:garage * inside }
}

function withEcho(ctx:AudioContext,output:GainNode) {
  const input=ctx.createGain(), echo=ctx.createDelay(2), repeat=ctx.createGain()
  echo.delayTime.value=.72
  repeat.gain.value=.46
  input.connect(output)
  input.connect(echo).connect(repeat).connect(echo)
  repeat.connect(output)
  return input
}

// Аудиоконтекст создаётся только после действия посетителя.
export class Soundscape {
  private ctx?: AudioContext
  private master?: GainNode
  private air?: AudioBuffer
  private recordedGridArc?: AudioBuffer
  private recordedCabinetSpark?: AudioBuffer
  private gridFault?:ReturnType<typeof createGridFaultAudio>
  private playing = false
  private filter?: BiquadFilterNode
  private weatherGain?: GainNode
  private drone?: GainNode
  private outdoor?: GainNode
  private wind?: { filter: BiquadFilterNode, sweepDepth: GainNode, level: GainNode }
  private motor?: { tone: OscillatorNode, amp: GainNode }
  private melody?: GainNode
  private liftSpeaker?: GainNode
  private lanternMusic?:ReturnType<typeof createLanternMusic>
  private lastLiftNote = -1
  private score?: GainNode
  private darkScore?: GainNode
  private themes?: [GainNode,GainNode]
  private effects?: GainNode
  private effectsLevel?: GainNode
  private dark = false
  private yard?: YardAudio
  private darkZone?: DarkZoneAudio
  private lastStorm?: number
  private nextDrip = 0
  private nextNote = 0
  private phrase = 0

  private onRecordFinish?: RecordFinished

  constructor(onRecordFinish?: RecordFinished) {
    this.onRecordFinish = onRecordFinish
  }

  get recordMotion():RecordMotion {
    return this.yard?.turntable.motion ?? stillRecord
  }

  updateDarkZone(frame:DarkAudioFrame | null, camera:Camera) {
    if (!this.playing || !this.ctx || !this.master || !this.air) return
    if (!frame) {
      this.darkZone?.silence()
      return
    }
    this.darkZone ??= new DarkZoneAudio(this.ctx,this.master,this.air)
    camera.updateWorldMatrix(true,false)
    this.darkZone.update(frame,camera.matrixWorld.elements)
  }

  darkCue(kind:DarkCue, point?:Readonly<{x:number,z:number}>) {
    if (this.playing) this.darkZone?.cue(kind,point)
  }

  updateGridFault(camera:Camera,time:number,active:boolean,diagnosisAge:number|null){
    const {ctx,master,air}=this
    if(!this.playing||!ctx||!master||!air)return
    camera.updateWorldMatrix(true,false)
    this.gridFault??=createGridFaultAudio(ctx,master)
    this.gridFault.update(active,time,camera.matrixWorld.elements,diagnosisAge,this.recordedGridArc,air,this.recordedCabinetSpark)
  }

  private blowerStop?:()=>void
  blower(on:boolean){
    if(!on){this.blowerStop?.();this.blowerStop=undefined;return}
    const ctx=this.ctx,bus=this.master,air=this.air
    if(!ctx||!bus||!air||!this.playing||this.blowerStop)return
    const noise=ctx.createBufferSource(),whine=ctx.createOscillator(),filter=ctx.createBiquadFilter(),amp=ctx.createGain(),trim=ctx.createGain()
    const now=ctx.currentTime
    noise.buffer=air;noise.loop=true;filter.type='bandpass';filter.frequency.value=1040;filter.Q.value=.65
    noise.connect(filter).connect(amp);whine.type='triangle';whine.frequency.setValueAtTime(82,now)
    whine.frequency.exponentialRampToValueAtTime(258,now+.20);trim.gain.value=.18
    whine.connect(trim).connect(amp);amp.connect(bus);amp.gain.value=0;amp.gain.setTargetAtTime(.22,now,.082)
    const rotor=ctx.createOscillator(),motor=ctx.createGain(),housing=ctx.createBiquadFilter()
    rotor.type='sawtooth';rotor.frequency.setValueAtTime(38,now)
    rotor.frequency.exponentialRampToValueAtTime(129,now+.22)
    housing.type='lowpass';housing.frequency.value=690;motor.gain.value=.35
    rotor.connect(housing).connect(motor).connect(amp)
    rotor.start();noise.start();whine.start()
    this.blowerStop=()=>{
      const t=ctx.currentTime
      const hold=(p:AudioParam)=>{
        if(typeof p.cancelAndHoldAtTime==='function')p.cancelAndHoldAtTime(t)
        else {const v=p.value;p.cancelScheduledValues(t);p.setValueAtTime(v,t)}
      }
      hold(amp.gain);amp.gain.setTargetAtTime(0,t,.057)
      hold(whine.frequency);whine.frequency.setTargetAtTime(78,t,.092)
      hold(rotor.frequency);rotor.frequency.setTargetAtTime(34,t,.085)
      rotor.stop(t+.32);noise.stop(t+.32);whine.stop(t+.32)
      whine.onended=()=>{for(const n of [noise,whine,filter,amp,trim,rotor,motor,housing])n.disconnect()}
    }
  }

  sweep(mask:number){
    const ctx=this.ctx,bus=this.master,buffer=this.air
    if(!this.playing||!ctx||!bus||!buffer)return
    const noise=(hz:number,level:number,duration:number,delay=0,q=.8)=>{
      const source=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter()
      const t=ctx.currentTime+delay
      source.buffer=buffer
      filter.type='bandpass';filter.Q.value=q
      filter.frequency.setValueAtTime(hz,t)
      filter.frequency.exponentialRampToValueAtTime(hz*.56,t+duration)
      gain.gain.setValueAtTime(.0001,t)
      gain.gain.linearRampToValueAtTime(level,t+duration*.24)
      gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
      source.connect(filter).connect(gain).connect(bus)
      source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect()}
      source.start(t,Math.random()*.32,duration)
    }
    if(mask&1)noise(1540,.36,.41)
    if(mask&2){noise(4900,.19,.16);noise(3200,.12,.19,.064)}
    if(mask&4){noise(2380,.63,.24,0,13);noise(1160,.42,.18,.09,9)}
  }

  gridJunction(camera:Camera,where:GridJunctionCue){
    const ctx=this.ctx,bus=this.master,buffer=this.recordedGridArc??this.air
    if(!this.playing||!ctx||!bus||!buffer)return
    camera.updateWorldMatrix(true,false)
    const m=camera.matrixWorld.elements,dx=where.x-m[12],dy=where.y-m[13],dz=where.z-m[14]
    const dist=Math.max(.9,Math.hypot(dx,dy,dz)),cabin=where.kind==='cabin',recorded=buffer===this.recordedGridArc
    const clip=cabin?.29:.245,at=ctx.currentTime,pan=ctx.createStereoPanner()
    pan.pan.value=Math.min(.70,Math.max(-.70,.78*(dx*m[0]+dy*m[1]+dz*m[2])/dist))
    const source=ctx.createBufferSource(), gain=ctx.createGain(), tone=ctx.createBiquadFilter()
    source.buffer=buffer;tone.type=recorded?'lowpass':'bandpass';tone.Q.value=.74
    const base=recorded?(cabin?4130:5700):(cabin?1100:2120)
    tone.frequency.value=base/(1+dist*.011)
    gain.gain.setValueAtTime(.0001,at)
    gain.gain.linearRampToValueAtTime((cabin?.97:.87)/(1+.0009*dist*dist),at+.008)
    gain.gain.exponentialRampToValueAtTime(.0001,at+clip)
    source.connect(tone).connect(gain).connect(pan).connect(bus)
    source.onended=()=>{source.disconnect();tone.disconnect();gain.disconnect();pan.disconnect()}
    source.start(at,recorded?(cabin?2.267:1.168):cabin?.82:.61,clip)
  }

  tripSpark(camera:Camera,contact:TripContact,index:number){
    const ctx=this.ctx,bus=this.master,buffer=this.recordedCabinetSpark??this.recordedGridArc??this.air
    if(!this.playing||!ctx||!bus||!buffer)return
    camera.updateWorldMatrix(true,false)
    const m=camera.matrixWorld.elements,dx=homeX+contact.x-m[12],dz=homeZ+contact.z-m[14]
    const now=ctx.currentTime,pan=ctx.createStereoPanner()
    pan.pan.value=Math.max(-.84,Math.min(.84,1.8*(dx*m[0]+dz*m[2])/Math.max(1,Math.hypot(dx,dz))))
    const src=ctx.createBufferSource(),gain=ctx.createGain(),breaker=contact.at===tripCut
    src.buffer=buffer
    src.playbackRate.value=breaker?.76:1+.08*(index%3)
    gain.gain.setValueAtTime(breaker?1.7:1.04,now)
    gain.gain.exponentialRampToValueAtTime(.001,now+(breaker?.35:.23))
    src.connect(gain).connect(pan).connect(bus)
    src.onended=()=>{src.disconnect();gain.disconnect();pan.disconnect()}
    src.start(now,index%4*cabinetSparkClipSeconds,cabinetSparkClipSeconds)
    if(breaker)this.tone(169,now,.53,.25,36,bus)
  }

  gridRestore(){
    const ctx=this.ctx,bus=this.master,air=this.air
    if(!this.playing||!ctx||!bus||!air)return
    const t=ctx.currentTime
    const recording=this.recordedGridArc
    if(recording){
      const arc=ctx.createBufferSource(), gain=ctx.createGain(), pan=ctx.createStereoPanner()
      arc.buffer=recording;gain.gain.value=1.30
      pan.pan.setValueAtTime(-.21,t)
      pan.pan.linearRampToValueAtTime(-.30,t+.48)
      pan.pan.linearRampToValueAtTime(.17,t+2.25)
      pan.pan.linearRampToValueAtTime(.12,t+2.8)
      arc.connect(gain).connect(pan).connect(bus)
      arc.onended=()=>{arc.disconnect();gain.disconnect();pan.disconnect()}
      arc.start(t,0,Math.min(2.8,recording.duration))
      // A low mechanical clack at the switch leaves the actual arc in the foreground.
      this.tone(138,t,.19,.075,59,bus)
      return
    }
    // Cold start/fetch fallback: the breaker closes, then scattered cracks cross the feeder and collect
    // in the load near the cabin. The last transient is before the 2.8 s cut hold.
    const bursts=[
      [0,.072,735,1.34,.0],[.066,.28,2810,1.41,-.09],[.236,.33,1280,.87,-.25],
      [.52,.28,3440,.79,-.26],[.84,.23,2740,.77,-.18],[1.09,.34,3090,.92,-.10],
      [1.50,.25,2210,1.05,.08],[1.82,.20,3470,.84,.12],[2.12,.31,2840,1.15,.22],
      [2.47,.15,3350,.94,.18],[2.62,.175,540,1.31,.14],
    ]
    for(const [offset,len,hz,level,side] of bursts){
      const source=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),amp=ctx.createGain(),at=t+offset
      source.buffer=air;bp.type='bandpass';bp.Q.value=hz<900?1.13:.88
      bp.frequency.setValueAtTime(hz,at);bp.frequency.exponentialRampToValueAtTime(hz*.31,at+len)
      amp.gain.setValueAtTime(.0001,at);amp.gain.linearRampToValueAtTime(level,at+.004);amp.gain.exponentialRampToValueAtTime(.0001,at+len)
      const pan=ctx.createStereoPanner();pan.pan.value=side
      source.connect(bp).connect(amp).connect(pan).connect(bus)
      source.onended=()=>{source.disconnect();bp.disconnect();amp.disconnect();pan.disconnect()}
      source.start(at,.18+offset*1.63,len)
    }
    this.tone(183,t+.038,.38,.26,61,bus)
    this.tone(276,t+2.42,.377,.16,99,bus)
  }

  private stopRadioVoice:(()=>void)|null=null

  prepareRadio() {
    if(this.ctx) void preparePlatformRadio(this.ctx).catch(()=>{})
  }
  private radioId:number|null=null
  syncRadioGreeting(id:number|null,camera:Camera,where:{x:number,y:number,z:number},offset:()=>number){
    const next=this.playing?id:null
    if(next===this.radioId)return
    this.clearRadioGreeting()
    if(next!==null && this.ctx && this.master){
      this.radioId=next
      this.stopRadioVoice=playPlatformRadio(this.ctx,this.master,camera,where,offset)
    }
  }
  clearRadioGreeting() {
    this.radioId=null
    this.stopRadioVoice?.()
    this.stopRadioVoice=null
  }

  private init() {
    const Context = globalThis.AudioContext ?? (globalThis as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext
    if (!Context) return
    const ctx = this.ctx = new Context()
    void fetch(gridArcUrl).then(response=>{
      if(!response.ok)throw new Error('Electric arc recording unavailable')
      return response.arrayBuffer()
    }).then(data=>ctx.decodeAudioData(data)).then(recording=>{
      if(this.ctx===ctx&&ctx.state!=='closed')this.recordedGridArc=recording
    }).catch(()=>{/* A short synthesized fallback keeps the cue if decoding fails. */})
    void fetch(cabinetSparkUrl).then(response=>{
      if(!response.ok)throw new Error('Cabinet spark recording unavailable')
      return response.arrayBuffer()
    }).then(data=>ctx.decodeAudioData(data)).then(recording=>{
      if(this.ctx===ctx&&ctx.state!=='closed')this.recordedCabinetSpark=recording
    }).catch(()=>{/* Fallback to the other local arc recording or the air buffer. */})
    const master = this.master = ctx.createGain()
    master.gain.value = 0
    const low = this.filter = ctx.createBiquadFilter()
    low.type = 'lowpass'
    low.frequency.value = 18500
    master.connect(low).connect(ctx.destination)
    // Шум ветра, листва, трансформатор и низкий фон делят один мягкий фейдер.
    const outdoor = this.outdoor = ctx.createGain()
    outdoor.gain.value = 1
    outdoor.connect(master)
    const melody = this.melody = ctx.createGain()
    const drone = this.drone = ctx.createGain()
    melody.gain.value = .6
    drone.gain.value = .24
    melody.connect(master)
    const speaker = this.liftSpeaker = ctx.createGain()
    speaker.gain.value = 0
    const cabinet = ctx.createBiquadFilter()
    cabinet.type = 'bandpass'
    cabinet.frequency.value = 710
    cabinet.Q.value = .45
    speaker.connect(cabinet).connect(master)
    this.lanternMusic=createLanternMusic(ctx,master)
    const light=ctx.createGain(), dark=ctx.createGain()
    dark.gain.value=0
    light.connect(melody)
    dark.connect(melody)
    this.themes=[light,dark]
    this.score=withEcho(ctx,light)
    this.darkScore=withEcho(ctx,dark)
    const effectsLevel=this.effectsLevel=ctx.createGain()
    effectsLevel.gain.value=.6
    effectsLevel.connect(master)
    this.effects=withEcho(ctx,effectsLevel)
    drone.connect(outdoor)
    const motor = this.motor = { tone: ctx.createOscillator(), amp: ctx.createGain() }
    motor.tone.type = 'triangle'
    motor.amp.gain.value = 0
    motor.tone.connect(motor.amp).connect(master)
    motor.tone.start()
    const air = this.air = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate)
    const channel = air.getChannelData(0)
    for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1
    this.yard = new YardAudio(ctx,master,outdoor,air,this.onRecordFinish)
    const wind = ctx.createBufferSource()
    wind.buffer = air
    wind.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 480
    const sweep = ctx.createOscillator(), sweepDepth = ctx.createGain(), level = ctx.createGain()
    this.wind = { filter, sweepDepth, level }
    sweep.frequency.value = .086
    sweepDepth.gain.value = 245
    sweep.connect(sweepDepth).connect(filter.frequency)
    wind.connect(filter).connect(level).connect(outdoor)
    sweep.start()
    const rain = this.weatherGain = ctx.createGain()
    rain.gain.value = 0
    const hiss = ctx.createBiquadFilter()
    hiss.type = 'lowpass'
    hiss.frequency.value = 4800
    wind.connect(hiss).connect(rain).connect(master)
    wind.start()

    for (const [frequency, volume, rate] of [[48, .17, .073], [49.3, .11, .047], [72, .07, .13], [144.4, .029, .091], [292, .012, .035]]) {
      const tone = ctx.createOscillator(), amp = ctx.createGain()
      tone.frequency.value = frequency
      amp.gain.value = volume
      const lfo = ctx.createOscillator(), depth = ctx.createGain()
      lfo.frequency.value = rate
      depth.gain.value = volume * .68
      lfo.connect(depth).connect(amp.gain)
      tone.connect(amp).connect(drone)
      lfo.start()
      tone.start()
    }
  }

  // Временная партитура. Громкости, фильтр и задержка останутся при замене на записи.
  update(w: Weather, openingGate: boolean, camera: Camera, time: number, record: VinylRecord | null, cart?:TreeCart, serviceLamp=false, hunted=false) {
    const ctx = this.ctx
    if (!ctx || !this.playing) return
    const now = ctx.currentTime
    camera.updateWorldMatrix(true,false)
    const transform=camera.matrixWorld.elements
    this.lanternMusic?.update(serviceLamp,transform)
    const x=transform[12],y=transform[13],z=transform[14]
    const rooms = roomMix(x,z,y)
    const room = w.garden * rooms.room
    const passage=liftCrossfade(x,z)
    const {music,focus,takeover}=this.yard!.update(time,w.garden,x,z,camera.rotation.y,transform,record,cart,1-room,rooms.garage,passage)
    // Гул следует за ходом платформы, в том числе при перемотке.
    const liftMusic=liftSpeakerAt(w.liftProgress,w.s,x)
    this.liftSpeaker!.gain.setTargetAtTime(liftMusic.mix,now,.08)
    if(liftMusic.index!==this.lastLiftNote) {
      this.lastLiftNote=liftMusic.index
      const { note } = liftMusic
      if(note) {
        const hz = liftPitch(note.midi)
        this.tone(hz,now,note.length,.20,hz,this.liftSpeaker)
        this.tone(hz*2,now,note.length*.53,.043,hz*2,this.liftSpeaker)
        if('bass' in note) {
          const bass = liftPitch(note.bass)
          this.tone(bass,now,note.length*1.14,.11,bass,this.liftSpeaker)
        }
      }
    }
    const speed = 4 * w.descent * (1 - w.descent)
    this.motor!.tone.frequency.setTargetAtTime(58 + speed * 29, now, .085)
    this.motor!.amp.gain.setTargetAtTime((.17-.063*liftMusic.mix) * speed, now, .085)
    if (openingGate) {
      this.spray(.34, .71, 820, 190)
      this.tone(155, now, .42, .34, 52)
    }
    this.filter!.frequency.setTargetAtTime(18500 - 18150 * w.water, now, .075)
    // В гараже гул остаётся фоном под пластинкой; за воротами работает прежнее приглушение.
    const background=hunted ? .45 : 1
    this.outdoor!.gain.setTargetAtTime(background * (1 - .25 * music) * (1 - .68 * focus) * (1 - .70 * liftMusic.mix), now, hunted ? .1 : .28)
    // Под крышей верхнего портала меньше свиста ветра, независимо от музыки.
    const shelter = w.garden * smooth(lift.portal - 6, lift.portal + 2, w.s) * (1 - smooth(2.5, 6, Math.abs(x)))
    const wind = this.wind!
    // Отдельно приглушаем поток и размах порывов, не меняя гул и музыку.
    wind.filter.frequency.setTargetAtTime(480 - 240 * shelter - 330 * room, now, .25)
    wind.sweepDepth.gain.setTargetAtTime(245 - 160 * shelter - 205 * room, now, .25)
    wind.level.gain.setTargetAtTime((1 - .26 * shelter - room) * (1 - .97 * focus), now, room > 0 ? .18 : .25)
    this.drone!.gain.setTargetAtTime(.17 + w.night + w.water * .57, now, .33)
    const stream = (1 - w.water) * Math.max(0, 1 - Math.abs(w.s - exit) / 18) * .11
    this.weatherGain!.gain.setTargetAtTime(background * (stream + w.rain * .33 + w.spray * .89), now, .07)
    const localLevel = .8 - w.night * .49
    const backing = background * localLevel * (1 - takeover) * (1 - liftMusic.mix)
    this.melody!.gain.setTargetAtTime(backing, now, .10)
    this.effectsLevel!.gain.setTargetAtTime(localLevel, now, .5)
    const dark = w.water<=.5 && (w.night>.5 || w.garden>0 && passage>0)
    if(dark!==this.dark) {
      this.dark=dark
      const [light,lower]=this.themes!
      light.gain.setTargetAtTime(dark?0:1,now,.075)
      lower.gain.setTargetAtTime(dark?1:0,now,.075)
      this.nextNote=now
    }
    const { storm } = w
    if(storm && this.lastStorm!==storm.id) {
      this.lastStorm=storm.id
      if(storm.age<.52) this.thunder(now+Math.max(.015,.34+Math.abs(storm.bearing)*.79-storm.age),storm.strength)
    }
    // В начале и в конце слышна одна и та же капель на разном расстоянии.
    if (now >= this.nextDrip && w.garden + w.dawn > .6) {
      const pitch = 580 + Math.random() * 450
      this.tone(pitch, now, .24, .047, pitch * 1.77)
      this.nextDrip = now + .23 + Math.random() * 2.2
    }
    if (backing<=0 || now < this.nextNote) return
    const score=dark ? this.darkScore! : this.score!
    const notes = w.water > .5 ? [110, 82.4, 116.54, 164.81] : dark
      ? [146.83, 155.56, 73.42, 110] : [293.66, 440, 554.37, 329.63, 220, 293.66]
    const note = notes[this.phrase++ % notes.length]
    const harmony=note * (w.dawn > .5 ? 1.5 : 2.003)
    this.tone(note, now, 4, .11, note * (w.water > .5 ? .96 : 1),score)
    this.tone(harmony, now, 3.2, .051,harmony,score)
    this.nextNote = now + 1.7 + w.night * 1.9 + this.phrase % 3 * .55
  }

  // Шершавый короткий удар и два свалившихся в низ раската слышны даже на маленьких динамиках.
  private thunder(start:number,strength:number) {
    const ctx=this.ctx!, bus=this.effects!
    const roll=(offset:number,duration:number,from:number,to:number,volume:number,attack:number) => {
      const t=start+offset
      const noise=ctx.createBufferSource(), low=ctx.createBiquadFilter(), level=ctx.createGain()
      noise.buffer=this.air!
      low.type='lowpass'
      low.Q.value=.72
      low.frequency.setValueAtTime(from,t)
      low.frequency.exponentialRampToValueAtTime(to,t+duration)
      level.gain.setValueAtTime(.0001,t)
      level.gain.exponentialRampToValueAtTime(volume*strength,t+attack)
      level.gain.exponentialRampToValueAtTime(.0001,t+duration)
      noise.connect(low).connect(level).connect(bus)
      noise.onended=()=>{noise.disconnect();low.disconnect();level.disconnect()}
      noise.start(t,.42+offset,duration)
    }
    roll(0,.255,1480,220,.61,.038)
    roll(.072,2.24,475,79,.49,.20)
    roll(.49,3.55,290,61,.38,.38)
    this.tone(121,start+.14,1.48,.23*strength,61)
    this.tone(72,start+.28,3.06,.22*strength,39)
  }

  objectiveCue() {
    // Dry HUD bus: weather must not bury the notification. The sequential voices
    // peak at .36 before the .27 master gain, leaving ample mix headroom.
    const ctx=this.ctx,bus=this.master
    if(!this.playing||!ctx||!bus)return
    // A lower scan chirp, followed by two rising confirmation notes.
    const now=ctx.currentTime
    const voices=[
      {offset:0, length:.082, from:540, to:424, volume:.23, wave:'triangle'},
      {offset:.10, length:.11, from:694, to:740, volume:.30, wave:'triangle'},
      {offset:.215, length:.21, from:934, to:987, volume:.36, wave:'sine'},
    ] as const
    for(const voice of voices){
      const start=now+voice.offset,end=start+voice.length
      const osc=ctx.createOscillator(), amp=ctx.createGain()
      osc.type=voice.wave
      osc.frequency.setValueAtTime(voice.from,start)
      osc.frequency.exponentialRampToValueAtTime(voice.to,start+voice.length*.7)
      amp.gain.setValueAtTime(.0001,start)
      amp.gain.linearRampToValueAtTime(voice.volume,start+.012)
      amp.gain.exponentialRampToValueAtTime(.0001,end)
      osc.connect(amp).connect(bus)
      osc.onended=()=>{osc.disconnect();amp.disconnect()}
      osc.start(start);osc.stop(end)
    }
  }

  private tone(hz: number, start: number, length: number, volume: number, to = hz, toBus = this.effects!) {
    const ctx = this.ctx!
    const tone = ctx.createOscillator(), amp = ctx.createGain()
    tone.frequency.setValueAtTime(hz, start)
    tone.frequency.exponentialRampToValueAtTime(to, start + length)
    amp.gain.setValueAtTime(0, start)
    amp.gain.linearRampToValueAtTime(volume, start + .13)
    amp.gain.exponentialRampToValueAtTime(.0001, start + length)
    tone.connect(amp).connect(toBus)
    tone.start(start)
    tone.stop(start + length)
  }

  toggle(enabled: boolean, record?: VinylRecord | null) {
    if(!enabled)this.blower(false)
    const cold = !this.ctx
    if (enabled && cold) {
      // A refused context or a partial audio backend must never block deployment.
      try { this.init() } catch { this.close(); return false }
    }
    const { ctx, master } = this
    if (!ctx || !master) return false
    const changed = this.playing !== enabled
    this.playing = enabled
    if (enabled) {
      if (changed || (ctx.state !== 'running' && record !== undefined)) void ctx.resume()?.catch(()=>{})
      // На телефоне запуск медиа должен попасть в сам клик, а не в следующий кадр.
      if (record !== undefined) this.yard?.setRecord(record)
    } else if (changed) {
      this.clearRadioGreeting()
      this.liftSpeaker?.gain.setTargetAtTime(0,ctx.currentTime,.025)
      this.lanternMusic?.silence()
      this.gridFault?.silence()
      this.yard?.turntable.pause()
      this.darkZone?.silence()
    }
    // Клик и следующий эффект интерфейса не должны повторно запускать фейд.
    if (changed) master.gain.setTargetAtTime(enabled ? .27 : 0, ctx.currentTime, enabled && !cold ? .026 : .085)
    return this.playing
  }

  // Короткий шум брызг проходит через тот же фильтр глубины, что и музыка.
  private spray(length: number, level: number, from: number, to: number) {
    const ctx = this.ctx!
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), amp = ctx.createGain()
    const now = ctx.currentTime
    src.buffer = this.air!
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(from, now)
    filter.frequency.exponentialRampToValueAtTime(to, now + length)
    amp.gain.setValueAtTime(0, now)
    amp.gain.linearRampToValueAtTime(level, now + length * .09)
    amp.gain.exponentialRampToValueAtTime(.001, now + length)
    src.connect(filter).connect(amp).connect(this.master!)
    src.start(now, Math.random() * 4, length)
  }

  splash(event: 'enter' | 'leave') {
    if (!this.playing || !this.ctx) return
    const now = this.ctx.currentTime
    if (event === 'enter') {
      this.spray(1.48, 2.4, 1150, 90)
      this.tone(138, now, .98, .52, 33)
    } else {
      this.spray(.94, 1.15, 620, 4200)
    }
    for (let i = 0; i < 5; i++) {
      const pitch = (event === 'enter' ? 100 : 350) * (1 + Math.random())
      this.tone(pitch, now + i * .12, .31, .092, pitch * 1.67)
    }
  }

  step(landing = false, wet = false) {
    const { ctx, master, air } = this
    if (!this.playing || !ctx || !master || !air) return
    if (wet) this.spray(landing ? .63 : .32, landing ? 1.5 : .73, 780 + Math.random()*300, 3850)
    const src = ctx.createBufferSource(), tone = ctx.createBiquadFilter(), amp = ctx.createGain()
    const now = ctx.currentTime
    src.buffer = air
    tone.type = 'lowpass'
    tone.frequency.value = landing ? 290 : 420 + Math.random() * 220
    amp.gain.setValueAtTime(landing ? 2 : 1, now)
    amp.gain.exponentialRampToValueAtTime(.001, now + (landing ? .48 : .22))
    src.connect(tone).connect(amp).connect(master)
    src.start(now, Math.random() * 4, .5)
  }

  ejectRecord() {
    this.yard?.turntable.update(null)
  }

  close() {
    this.blower(false)
    this.clearRadioGreeting()
    this.gridFault?.silence()
    this.gridFault=undefined
    this.recordedGridArc=undefined
    this.recordedCabinetSpark=undefined
    this.yard?.close()
    this.lanternMusic?.close()
    this.darkZone?.close()
    this.darkZone = undefined
    if (this.ctx) void this.ctx.close()?.catch(()=>{})
    this.ctx = undefined
    this.master = undefined
    this.outdoor = undefined
    this.wind = undefined
    this.motor = undefined
    this.liftSpeaker = undefined
    this.lanternMusic=undefined
    this.lastLiftNote = -1
    this.yard = undefined
    this.air = undefined
    this.playing = false
    this.dark = false
    this.lastStorm = undefined
    this.nextDrip = this.nextNote = this.phrase = 0
  }
}
