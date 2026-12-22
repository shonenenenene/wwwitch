import { rails, pressure } from './circuitPulses.ts'
import { clamp, smooth } from './route.ts'

export type DarkAudioFrame = Readonly<{time:number,underwater:number,machineTime?:number,cut?:boolean,inHand?:boolean,lights?:readonly (Point & {y:number})[]}>
export type DarkCue = 'land' | 'strike' | 'burn' | 'flare' | 'arc' | 'disperse' | 'hunt'
type Point = Readonly<{x:number,z:number}>
type Voice = { source:OscillatorNode, level:GainNode }
type Tail = { sources:AudioScheduledSourceNode[], level:GainNode, pan:StereoPannerNode, point?:Point, range:number, until:number, stopping:boolean }

const hitSpacing:Record<DarkCue,number>={strike:.35,land:.16,burn:1,flare:.35,arc:.55,hunt:1.75,disperse:.55}
const tailsByCue:Record<DarkCue,number>={strike:.25,land:.28,burn:1.55,flare:1.04,arc:.33,hunt:1.7,disperse:1.18}

function softCeiling() {
  const curve = new Float32Array(257)
  for(let i=0;i<curve.length;i++){
    const x=2*i/(curve.length-1)-1
    const a=Math.abs(x)
    curve[i]=Math.sign(x)*(a<=.31 ? a : .31+.14*(1-Math.exp(-((a-.31)/.14))))
  }
  return curve
}

function steer(point:Point,matrix:readonly number[]) {
  const dx=point.x-matrix[12], dz=point.z-matrix[14], distance=Math.max(1,Math.hypot(dx,dz))
  const length=Math.max(.001,Math.hypot(matrix[0],matrix[1],matrix[2]))
  return {pan:.84*clamp((dx*matrix[0]+dz*matrix[2])/(distance*length),-1,1),distance}
}

// Подводная арматура и светочи — отдельная шина. Даже одновременные
// вспышка и удар не поднимут общий уровень и не изменят микс вагончика.
export class DarkZoneAudio {
  private limiter:WaveShaperNode
  private fireNoise:AudioBufferSourceNode
  private fireGain:GainNode
  private firePan:StereoPannerNode
  private machinery:Voice
  private machineryOvertone:Voice
  private casingResonance:Voice
  private machineryFilter:BiquadFilterNode
  private machineryPan:StereoPannerNode
  private tails=new Set<Tail>()
  private nextCue:Partial<Record<DarkCue,number>>={}
  private lastImpacts = new Map<number,number>()
  private live=false
  private wet=0
  private listener?:readonly number[]

  private ctx:AudioContext
  private air:AudioBuffer

  constructor(ctx:AudioContext, master:GainNode, air:AudioBuffer) {
    this.ctx=ctx
    this.air=air
    const cap=this.limiter=ctx.createWaveShaper()
    cap.curve=softCeiling()
    cap.connect(master)
    const noise=this.fireNoise=ctx.createBufferSource()
    const filter=ctx.createBiquadFilter()
    filter.type='bandpass'
    filter.frequency.value=2250
    filter.Q.value=.49
    noise.buffer=air
    noise.loop=true
    this.fireGain=ctx.createGain()
    this.fireGain.gain.value=0
    this.firePan=ctx.createStereoPanner()
    noise.connect(filter).connect(this.fireGain).connect(this.firePan).connect(cap)
    noise.start()
    const mechanicalFilter=this.machineryFilter=ctx.createBiquadFilter()
    const mechanicalPan=this.machineryPan=ctx.createStereoPanner()
    mechanicalFilter.type='lowpass'
    mechanicalFilter.frequency.value=192
    mechanicalFilter.Q.value=.15
    mechanicalFilter.connect(mechanicalPan).connect(cap)
    this.machinery=this.sustain('triangle',43,mechanicalFilter)
    this.machineryOvertone=this.sustain('sine',74,mechanicalFilter)
    this.casingResonance=this.sustain('sine',142,mechanicalFilter)
  }

  private sustain(type:OscillatorType, frequency:number, output:AudioNode):Voice {
    const source=this.ctx.createOscillator(), level=this.ctx.createGain()
    source.type=type
    source.frequency.value=frequency
    level.gain.value=0
    source.connect(level).connect(output)
    source.start()
    return {source,level}
  }

  update(frame:DarkAudioFrame, listener:readonly number[]) {
    const time=frame.time, now=this.ctx.currentTime
    this.live=true
    this.listener=listener
    // Один слой шипения для всей россыпи. Центр стереопанорамы смещается
    // вслед за летящим огнём, уровень ограничен даже у девяти фитилей.
    let energy=frame.inHand ? 1 : 0, balance=.29*energy
    if(frame.lights)for(const l of frame.lights){
      const {distance,pan}=steer(l,listener)
      const w=1/(1+.24*(distance*distance+(l.y-listener[13])**2))
      energy+=w
      balance+=w*pan
    }
    const hiss=.050+.004*Math.sin(13*time)+.0027*Math.cos(21*time)+.003*Math.sin(5.1*time)
    this.fireGain.gain.setTargetAtTime(hiss*Math.tanh(energy*1.22)*.81,now,.07)
    this.firePan.pan.setTargetAtTime(balance/Math.max(.001,energy),now,.054)
    const wet=this.wet=smooth(.14,.83,frame.underwater)
    let weight=0,pan=0
    if(wet>0)for(const rail of rails){
      const direction=steer(rail,listener)
      const distance=Math.hypot(direction.distance,rail.y-listener[13])
      const gain=1/(1+(distance/100)**2)
      if(gain>weight){weight=gain;pan=direction.pan}
      const {age,cycle,volume}=pressure(frame.machineTime ?? time,-listener[14],rail)
      const last=this.lastImpacts.get(rail.s)
      this.lastImpacts.set(rail.s,cycle)
      if(!frame.cut && wet>.28 && volume>.02 && last!==undefined && cycle>last && age<.35)
        this.discharge(rail,wet*Math.sqrt(volume))
    }
    if(!wet)this.lastImpacts.clear()
    const rotor=(.5+.5*Math.sin(.39*time+.32))**2
    const drag=(.5+.5*Math.sin(.78*time+1.4))**3
    const body=wet*weight
    // Плотный ритм ротора и колебание металла, без протяжных вокальных глиссандо.
    this.machinery.level.gain.setTargetAtTime(body*(.026+.030*rotor),now,.27)
    this.machineryOvertone.level.gain.setTargetAtTime(body*(.006+.021*drag),now,.25)
    // A pressure cycle bows the casing's resonant formant up, then it settles
    // against the steady motor fundamental. No sampled animal or extra voices.
    const tide=.5+.5*Math.sin(time*.37+.23*Math.sin(time*.101))
    const resonance=tide*tide
    this.casingResonance.source.frequency.setTargetAtTime(116+52*resonance+3*Math.sin(time*.71),now,.34)
    this.casingResonance.level.gain.setTargetAtTime(body*(.0018+.014*resonance),now,.39)
    this.machineryFilter.frequency.setTargetAtTime(141+77*rotor+14*resonance,now,.31)
    this.machineryPan.pan.setTargetAtTime(pan*.86,now,.22)
    for(const tail of this.tails) {
      if(tail.until<=now) this.drop(tail)
      else if(tail.point && !tail.stopping) this.place(tail,listener)
    }
  }

  cue(kind:DarkCue, point?:Point) {
    const now=this.ctx.currentTime
    if(!this.live || (this.nextCue[kind]??0)>now) return
    this.nextCue[kind]=now+hitSpacing[kind]
    // Нельзя наслоить произвольное число звуков даже при повторных событиях.
    if(this.tails.size>=(kind==='disperse'?6:5))return
    const tail=this.tail(now+tailsByCue[kind],point,kind==='hunt'?24:kind==='disperse'?17:15)
    if(kind==='hunt'){
      this.hiss(tail,now,1.31,365,.41,1620,true,.17)
      this.hit(tail,now+.12,1.33,138,48,.335,'triangle',.2,.81)
      this.hiss(tail,now+.68,.8,2130,.34,230,true,.09)
    }else if(kind==='arc'){
      this.hiss(tail,now,.091,5800,.12,2100)
      this.hit(tail,now,.056,1800,127,.09,'triangle',.002)
      this.hiss(tail,now+.103,.117,3400,.058,870)
    }else if(kind==='land'){
      this.hit(tail,now,.16,493,164,.052,'triangle',.003)
      this.hit(tail,now+.071,.10,612,342,.021,'sine',.003)
    }else if(kind==='disperse'){
      // An inhaled whine folds into a falling breath, not the flare's
      // prolonged combustion bed. The tail follows the dissipating cloud.
      this.hit(tail,now,.53,780,157,.15,'sine',.051,.16)
      this.hit(tail,now+.079,.92,119,42,.14,'triangle',.08)
      this.hiss(tail,now+.027,.48,3130,.23,580,true,.072)
      this.hiss(tail,now+.15,.93,1080,.097,246,true,.061)
    }else if(kind==='burn'){
      this.hiss(tail,now,1.34,2250,.19,173,true)
      this.hit(tail,now,.96,131,38,.103,'triangle',.06)
      this.hiss(tail,now+.18,.98,930,.087,188,true)
    }else if(kind==='strike'){
      this.hiss(tail,now,.112,960,.225,5200,true,.008)
      this.hit(tail,now,.052,741,185,.062,'triangle',.003)
      this.hiss(tail,now+.042,.066,4300,.101,2550,false,.009)
    }else{
      this.hiss(tail,now,.19,3820,.31,980,false,.009)
      this.hiss(tail,now+.014,.74,1050,.186,2670,true,.045)
      this.hit(tail,now,.165,216,137,.069,'triangle',.012)
    }
  }

  private discharge(point:Point,force:number) {
    if(this.tails.size>=5) return
    const now=this.ctx.currentTime
    const tail=this.tail(now+1.4,point,84)
    this.hit(tail,now,.45,113,46,.18*force,'sine',.032)
    for(const offset of [0,.072,.16]){
      this.hiss(tail,now+offset,.12,2300,.17*force,420,false,.003)
      this.hit(tail,now+offset,.12,630,167,.075*force,'triangle',.003)
    }
    this.hiss(tail,now+.20,1.1,510,.064*force,150,true)
  }

  private tail(until:number,point?:Point,range=15):Tail {
    const [level,pan]=[this.ctx.createGain(),this.ctx.createStereoPanner()]
    level.connect(pan).connect(this.limiter)
    const tail={sources:[],level,pan,until,point,range,stopping:false}
    this.tails.add(tail)
    if(point && this.listener) this.place(tail,this.listener,true)
    return tail
  }

  private place(tail:Tail, listener:readonly number[],initial=false) {
    const {pan,distance}=steer(tail.point!,listener)
    const gain=1/(1+(distance/tail.range)**1.4)
    if(initial) {
      tail.pan.pan.value=pan
      tail.level.gain.value=gain
    } else {
      tail.pan.pan.setTargetAtTime(pan,this.ctx.currentTime,.065)
      tail.level.gain.setTargetAtTime(gain,this.ctx.currentTime,.09)
    }
  }

  private envelope(output:AudioNode, at:number, length:number, peak:number, attack:number, gentle=false, shoulder=0) {
    const amp=this.ctx.createGain()
    amp.gain.setValueAtTime(0,at)
    amp.gain.linearRampToValueAtTime(peak,at+attack)
    if(shoulder>attack) amp.gain.linearRampToValueAtTime(peak*.57,at+shoulder)
    if(gentle) amp.gain.linearRampToValueAtTime(0,at+length)
    else amp.gain.exponentialRampToValueAtTime(.0001,at+length)
    amp.connect(output)
    return amp
  }

  private hit(tail:Tail,at:number,length:number,from:number,to:number,peak:number,type:OscillatorType,attack=.012,shoulder=0) {
    const oscillator=this.ctx.createOscillator()
    oscillator.type=type
    oscillator.frequency.setValueAtTime(from,at)
    oscillator.frequency.exponentialRampToValueAtTime(to,at+length*.81)
    oscillator.connect(this.envelope(tail.level,at,length,Math.max(peak,.0002),attack,false,shoulder))
    oscillator.start(at)
    oscillator.stop(at+length+.01)
    tail.sources.push(oscillator)
  }

  private hiss(tail:Tail,at:number,length:number,hz:number,peak:number,endHz=hz,gentle=false,attack=.022) {
    const source=this.ctx.createBufferSource(), filter=this.ctx.createBiquadFilter()
    source.buffer=this.air
    filter.type='bandpass'
    filter.Q.value=.85
    const water=1-.35*this.wet
    filter.frequency.setValueAtTime(hz*water,at)
    if(endHz!==hz) filter.frequency.exponentialRampToValueAtTime(endHz*water,at+length*.94)
    source.connect(filter).connect(this.envelope(tail.level,at,length,Math.max(peak,.0002),attack,gentle))
    source.start(at, .96, length+.02)
    source.stop(at+length+.02)
    tail.sources.push(source)
  }

  private drop(tail:Tail) {
    this.tails.delete(tail)
    for(const source of tail.sources) source.disconnect()
    tail.level.disconnect()
    tail.pan.disconnect()
  }

  silence() {
    if(!this.live) return
    this.live=false
    this.fireGain.gain.setTargetAtTime(0,this.ctx.currentTime,.025)
    this.wet=0
    this.lastImpacts.clear()
    this.listener=undefined
    this.nextCue={}
    const now=this.ctx.currentTime
    for(const voice of [this.machinery,this.machineryOvertone,this.casingResonance]){
      voice.level.gain.setTargetAtTime(0,now,.04)
    }
    for(const tail of this.tails) {
      if(tail.until<=now){this.drop(tail);continue}
      tail.stopping=true
      tail.level.gain.setTargetAtTime(0,now,.012)
      tail.until=Math.min(tail.until,now+.035)
      for(const source of tail.sources) source.stop(tail.until)
    }
  }

  close() {
    this.silence()
    for(const tail of this.tails) this.drop(tail)
    for(const voice of [this.machinery,this.machineryOvertone,this.casingResonance]){
      voice.source.stop()
      voice.source.disconnect()
    }
    this.fireNoise.stop()
    this.fireNoise.disconnect()
    this.limiter.disconnect()
  }
}
