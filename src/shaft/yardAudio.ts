import { receiver, yardTree } from './repairYard.ts'
import { breeze, sourceMix } from './yardLife.ts'
import { createTransformerRadiator, transformerLoad, transformerLoop, transformerMix } from './transformerAudio.ts'
import { homeX, lift, spineZ } from './starter.ts'
import { clamp, smooth } from './route.ts'
import type { VinylRecord } from './vinyl.ts'
import { Turntable, type RecordFinished } from './turntable.ts'
import { vinylRoom } from './vinylRoom.ts'

// Колонки, листва, ферма и подстанция звучат из разных точек.
function emitter(ctx:AudioContext,master:GainNode) {
  const level=ctx.createGain(),pan=ctx.createStereoPanner()
  level.gain.value=0
  level.connect(pan).connect(master)
  return {
    input:level,
    place(gain:number,balance:number) {
      level.gain.setTargetAtTime(gain,ctx.currentTime,.07)
      pan.pan.setTargetAtTime(balance,ctx.currentTime,.065)
    },
  }
}

// Держим исходные L/R пластинки раздельно: не складываем стерео в одно ухо.
function speakerEmitter(ctx:AudioContext,master:GainNode) {
  const input=ctx.createGain(), shadow=ctx.createBiquadFilter()
  const split=ctx.createChannelSplitter(2), merge=ctx.createChannelMerger(2)
  const left=ctx.createGain(), right=ctx.createGain()
  input.gain.value=0
  input.channelCount=2
  input.channelCountMode='explicit' // Моно дублируется до разделителя каналов.
  shadow.type='highshelf'
  shadow.frequency.value=2400
  input.connect(shadow).connect(split)
  split.connect(left,0)
  split.connect(right,1)
  left.connect(merge,0,0)
  right.connect(merge,0,1)
  merge.connect(master)
  const earShadow=.56 // На боковом ракурсе дальнее ухо тише примерно на 7 дБ.
  const panSmoothing=.08
  return {
    input,
    place(gain:number,side:number,rear:number) {
      const now=ctx.currentTime
      input.gain.setTargetAtTime(gain,now,.07)
      left.gain.setTargetAtTime(1-earShadow*Math.max(0,side),now,panSmoothing)
      right.gain.setTargetAtTime(1-earShadow*Math.max(0,-side),now,panSmoothing)
      shadow.gain.setTargetAtTime(-4.2*rear,now,.065)
    },
  }
}

function band(ctx:AudioContext,frequency:number,q:number,dest:AudioNode) {
  const filter=ctx.createBiquadFilter()
  filter.type='bandpass'
  filter.frequency.value=frequency
  filter.Q.value=q
  filter.connect(dest)
  return filter
}

function loadTone(ctx:AudioContext,output:AudioNode,hz:number) {
  const osc=ctx.createOscillator(), amp=ctx.createGain()
  osc.type='sine'
  osc.frequency.value=hz
  amp.gain.value=0
  osc.connect(amp).connect(output)
  osc.start()
  return {osc,amp}
}

const speakerLevel=1.65
const garageSpeakerBoost=10**(1.5/20)-1 // +1.5 дБ у проигрывателя, без изменений снаружи.

// Снаружи портала играет пластинка. В тамбуре её сменяет музыка нижнего яруса.
export function liftCrossfade(x:number,z:number) {
  return Math.abs(x)<=lift.width/2 ? smooth(lift.portal,lift.entry,-z) : 0
}

function speakerMix(x:number,z:number,view:readonly number[]) {
  const dx=receiver.world[0]-x,dz=receiver.world[1]-z,r=Math.hypot(dx,dz)
  // Первая ось камеры вправо, третья назад. Берём мировые оси реально нарисованной камеры.
  const blend=Math.max(r,.75)
  const rightLength=Math.hypot(view[0],view[1],view[2])
  const backLength=Math.hypot(view[8],view[10])
  const side=clamp((dx*view[0]+dz*view[2])/(blend*Math.max(rightLength,.01)),-1,1)
  const rear=clamp((dx*view[8]+dz*view[10])/(blend*Math.max(backLength,.01)))
  // Колонки расходятся по всей площадке; дальше проходов остаётся лишь воздух.
  const rolloff=(1+(r/4.35)**2)**(-.53)*(1-smooth(44,55,r))
  return {
    gain:speakerLevel*rolloff,
    side,rear,
    cutoff:18500-13500*(1-rolloff)**1.85,
  }
}

export class YardAudio {
  private ctx:AudioContext
  private rustle:ReturnType<typeof emitter>
  private frame:ReturnType<typeof emitter>
  private speaker:ReturnType<typeof speakerEmitter>
  private substation:ReturnType<typeof createTransformerRadiator>
  private hum:AudioBufferSourceNode
  private loadTones:readonly [ReturnType<typeof loadTone>,ReturnType<typeof loadTone>]
  private enclosure:BiquadFilterNode
  private speakerTone:BiquadFilterNode
  private vinylRoom:ReturnType<typeof vinylRoom>
  readonly turntable:Turntable
  private stylusHiss:GainNode
  private leaves:BiquadFilterNode
  private nextCreak=5
  private away=false
  private deckOpen=true

  constructor(ctx:AudioContext,master:GainNode,outdoor:GainNode,air:AudioBuffer,onFinish?:RecordFinished) {
    this.ctx=ctx
    this.rustle=emitter(ctx,outdoor)
    this.frame=emitter(ctx,master)
    this.speaker=speakerEmitter(ctx,master)
    this.speakerTone=ctx.createBiquadFilter()
    this.speakerTone.type='lowpass'
    this.speakerTone.Q.value=0
    this.speakerTone.frequency.value=18500
    this.speakerTone.connect(this.speaker.input)
    this.vinylRoom=vinylRoom(ctx,this.speakerTone)
    // The worn master of 09 already contains its own colour and noise. Both paths
    // meet before distance, head direction, lift crossfade and the master fader.
    const original=ctx.createGain()
    original.gain.value=10**(1.5/20)
    original.connect(this.speakerTone)
    this.stylusHiss=ctx.createGain()
    this.stylusHiss.gain.value=.015
    this.turntable=new Turntable(ctx,record=>{
      const raw=record.id==='09'
      this.stylusHiss.gain.setTargetAtTime(raw ? 0 : .015,ctx.currentTime,.015)
      return raw ? original : this.vinylRoom.input
    },onFinish)
    this.leaves=band(ctx,3100,1.3,this.rustle.input)
    const source=ctx.createBufferSource()
    source.buffer=air
    source.loop=true
    source.connect(this.leaves)
    source.connect(this.stylusHiss).connect(band(ctx,1700,.73,this.speaker.input))
    source.start(0,1.9)

    this.substation=createTransformerRadiator(ctx,outdoor)
    this.enclosure=ctx.createBiquadFilter()
    this.enclosure.type='lowpass'
    this.enclosure.frequency.value=165
    this.enclosure.Q.value=0
    this.hum=ctx.createBufferSource()
    this.hum.buffer=transformerLoop(ctx)
    this.hum.loop=true
    this.hum.connect(this.enclosure).connect(this.substation.input)
    this.loadTones=[loadTone(ctx,this.enclosure,50),loadTone(ctx,this.enclosure,328)]
    // Неровный шелест охлаждения берём из уже существующего шума двора.
    const fans=ctx.createGain()
    fans.gain.value=.12
    source.connect(fans).connect(band(ctx,680,1.1,this.enclosure))
    this.hum.start()
  }

  setRecord(record:VinylRecord | null) {
    this.turntable.update(record,this.deckOpen)
  }

  close() {
    this.turntable.update(null)
    this.hum.stop()
    this.hum.disconnect()
    this.substation.close()
    for(const {osc,amp} of this.loadTones) {
      osc.stop()
      osc.disconnect()
      amp.disconnect()
    }
  }

  private note(dest:AudioNode,at:number,hz:number,level:number,length:number,to=hz) {
    const ctx=this.ctx
    const osc=ctx.createOscillator(),amp=ctx.createGain()
    osc.type='triangle'
    osc.frequency.setValueAtTime(hz,at)
    osc.frequency.exponentialRampToValueAtTime(to,at+length)
    amp.gain.setValueAtTime(0,at)
    amp.gain.linearRampToValueAtTime(level,at+Math.min(.035,length*.1))
    amp.gain.exponentialRampToValueAtTime(.0001,at+length)
    osc.connect(amp).connect(dest)
    osc.start(at)
    osc.stop(at+length)
  }

  update(time:number,garden:number,x:number,z:number,yaw:number,view:readonly number[],record:VinylRecord | null,cart:{x:number,z:number}=yardTree,windExposure=1,garage=0,passage=0) {
    if(this.away && garden===0) return {music:0,focus:0,takeover:0}
    this.away=garden===0
    this.deckOpen=garden>0 && passage<1
    const now=this.ctx.currentTime
    this.setRecord(garden>0 ? record : null)
    const deck=speakerMix(x,z,view)
    const playing=this.turntable.audible
    const dry=playing ? deck.gain*garden : 0
    const takeover=playing ? garden*(1-passage) : 0
    const volume=dry*(1-passage)
    const focus=volume>0 ? garage*garden : 0
    this.vinylRoom.place(focus)
    this.speaker.place(volume*(1+garageSpeakerBoost*focus),deck.side,deck.rear)
    if(volume>0) this.speakerTone.frequency.setTargetAtTime(deck.cutoff,now,.12)

    const wind=breeze(time)
    const tree=sourceMix(x,z,yaw,cart.x,cart.z)
    const flutter=.81+.11*Math.sin(13*time)+.08*Math.sin(20.3*time)
    this.rustle.place(garden*windExposure*(1-.96*focus)*tree.gain*(.034+.21*wind*wind)*flutter,tree.pan)
    this.leaves.frequency.setTargetAtTime(1900+1650*wind,now,.093)

    const support=sourceMix(x,z,yaw,homeX-4.18,spineZ+3.9)
    this.frame.place(garden*(.13+.87*support.gain),support.pan)
    if(garden>.6 && time>=this.nextCreak) {
      const rate=148+Math.random()*65
      for(const ratio of [1,2.14,3.83]){
        this.note(this.frame.input,now,rate*ratio,.22/ratio,.83,rate*ratio*1.23)
        this.note(this.frame.input,now+.48,rate*ratio*1.15,.135/ratio,1.41,rate*ratio*.83)
      }
      this.nextCreak=time+11+Math.random()*13
    }

    const station=transformerMix(x,z,yaw)
    const load=transformerLoad(time)
    const [coil,ring]=this.loadTones
    coil.amp.gain.setTargetAtTime(load.coil,now,.42)
    ring.amp.gain.setTargetAtTime(load.ring,now,.34)
    ring.osc.frequency.setTargetAtTime(load.ringHz,now,.42)
    this.substation.place(garden*station.gain*load.gain,view)
    this.enclosure.frequency.setTargetAtTime(165+(station.cutoff-165)*load.open,now,.16)

    return {music:Math.sqrt(dry/speakerLevel)*(1-passage),focus,takeover}
  }
}
