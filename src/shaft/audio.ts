import type { TreeCart } from './treeCart.ts'
import type { Weather } from './journey'
import type { Camera } from 'three'
import { playPlatformDollGreeting } from './platformDollVoice.ts'
import { DarkZoneAudio, type DarkAudioFrame, type DarkCue } from './darkZoneAudio.ts'
import { liftCrossfade, YardAudio } from './yardAudio.ts'
import type { VinylRecord } from './vinyl.ts'
import { stillRecord, type RecordFinished, type RecordMotion } from './turntable.ts'
import { exit, smooth } from './route.ts'
import { liftPitch, liftSpeakerAt } from './liftMusic.ts'
import { deckHeight, homeX, homeZ, lift } from './starter.ts'
import { cabin } from './home.ts'
import { pivotPoint, repairShedSite as shed, shedFront } from './repairYard.ts'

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
  private playing = false
  private filter?: BiquadFilterNode
  private weatherGain?: GainNode
  private drone?: GainNode
  private outdoor?: GainNode
  private wind?: { filter: BiquadFilterNode, sweepDepth: GainNode, level: GainNode }
  private motor?: { tone: OscillatorNode, amp: GainNode }
  private melody?: GainNode
  private liftSpeaker?: GainNode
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

  dollGreeting(camera:Camera, where:{x:number,y:number,z:number}) {
    if (this.playing && this.ctx && this.master) playPlatformDollGreeting(this.ctx,this.master,camera,where)
  }

  private init() {
    const ctx = this.ctx = new AudioContext()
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
  update(w: Weather, openingGate: boolean, camera: Camera, time: number, record: VinylRecord | null, cart?:TreeCart) {
    const ctx = this.ctx
    if (!ctx || !this.playing) return
    const now = ctx.currentTime
    camera.updateWorldMatrix(true,false)
    const transform=camera.matrixWorld.elements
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
    this.outdoor!.gain.setTargetAtTime((1 - .25 * music) * (1 - .68 * focus) * (1 - .70 * liftMusic.mix), now, .28)
    // Под крышей верхнего портала меньше свиста ветра, независимо от музыки.
    const shelter = w.garden * smooth(lift.portal - 6, lift.portal + 2, w.s) * (1 - smooth(2.5, 6, Math.abs(x)))
    const wind = this.wind!
    // Отдельно приглушаем поток и размах порывов, не меняя гул и музыку.
    wind.filter.frequency.setTargetAtTime(480 - 240 * shelter - 330 * room, now, .25)
    wind.sweepDepth.gain.setTargetAtTime(245 - 160 * shelter - 205 * room, now, .25)
    wind.level.gain.setTargetAtTime((1 - .26 * shelter - room) * (1 - .97 * focus), now, room > 0 ? .18 : .25)
    this.drone!.gain.setTargetAtTime(.17 + w.night + w.water * .57, now, .33)
    const stream = (1 - w.water) * Math.max(0, 1 - Math.abs(w.s - exit) / 18) * .11
    this.weatherGain!.gain.setTargetAtTime(stream + w.rain * .33 + w.spray * .89, now, .07)
    const localLevel = .8 - w.night * .49
    const backing = localLevel * (1 - takeover) * (1 - liftMusic.mix)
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
    const cold = !this.ctx
    if (enabled && cold) this.init()
    const { ctx, master } = this
    if (!ctx || !master) return
    const changed = this.playing !== enabled
    this.playing = enabled
    if (enabled) {
      if (changed || (ctx.state === 'suspended' && record !== undefined)) void ctx.resume()
      // На телефоне запуск медиа должен попасть в сам клик, а не в следующий кадр.
      if (record !== undefined) this.yard?.setRecord(record)
    } else if (changed) {
      this.liftSpeaker?.gain.setTargetAtTime(0,ctx.currentTime,.025)
      this.yard?.turntable.pause()
      this.darkZone?.silence()
    }
    // Клик и следующий эффект интерфейса не должны повторно запускать фейд.
    if (changed) master.gain.setTargetAtTime(enabled ? .27 : 0, ctx.currentTime, enabled && !cold ? .026 : .085)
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
    this.yard?.close()
    this.darkZone?.close()
    this.darkZone = undefined
    if (this.ctx) void this.ctx.close()
    this.ctx = undefined
    this.master = undefined
    this.outdoor = undefined
    this.wind = undefined
    this.motor = undefined
    this.liftSpeaker = undefined
    this.lastLiftNote = -1
    this.yard = undefined
    this.air = undefined
    this.playing = false
    this.dark = false
    this.lastStorm = undefined
    this.nextDrip = this.nextNote = this.phrase = 0
  }
}
