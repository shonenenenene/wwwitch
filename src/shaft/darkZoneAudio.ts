import { clamp, routeAt, smooth } from './route.ts'

export type DarkAudioFrame = Readonly<{time:number,underwater:number,inHand?:boolean,lights?:readonly (Point & {y:number})[]}>
export type DarkCue = 'land' | 'strike' | 'burn' | 'flare' | 'arc'
type Point = Readonly<{x:number,z:number}>
type Voice = { source:OscillatorNode, level:GainNode }
type Tail = { sources:AudioScheduledSourceNode[], level:GainNode, pan:StereoPannerNode, point?:Point, until:number, stopping:boolean }

const stations = [[553,2.6],[650,9.5],[760,-7.8],[838,5.2]] as const
const hitSpacing:Record<DarkCue,number>={strike:.35,land:.16,burn:1,flare:.35,arc:.55}
const tailsByCue:Record<DarkCue,number>={strike:.25,land:.28,burn:1.55,flare:1.04,arc:.33}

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
  private machineryFilter:BiquadFilterNode
  private machineryPan:StereoPannerNode
  private tails=new Set<Tail>()
  private machines=stations.map(([s,offset])=>({x:routeAt(s).x+offset,z:-s}))
  private nextCue:Partial<Record<DarkCue,number>>={}
  private knockAt?:number
  private knocks=0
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
    this.machinery=this.sustain('triangle',48,mechanicalFilter)
    this.machineryOvertone=this.sustain('sine',79,mechanicalFilter)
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
    let energy=frame.inHand ? 1 : 0, balance=-.29*energy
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
    let loudest=0, total=0, position=0, nearest=this.machines[0]
    for(const machine of this.machines) {
      const {pan,distance}=steer(machine,listener)
      const weight=1/(1+(distance/28)**2)
      if(weight>loudest){loudest=weight;nearest=machine}
      position+=weight*pan
      total+=weight
    }
    const rotor=(.5+.5*Math.sin(.63*time+.32))**2
    const drag=(.5+.5*Math.sin(1.09*time+1.4))**3
    const body=wet*loudest
    // Плотный ритм ротора и колебание металла, без протяжных вокальных глиссандо.
    this.machinery.level.gain.setTargetAtTime(body*(.026+.030*rotor),now,.27)
    this.machineryOvertone.level.gain.setTargetAtTime(body*(.006+.021*drag),now,.25)
    this.machineryFilter.frequency.setTargetAtTime(156+94*rotor,now,.31)
    this.machineryPan.pan.setTargetAtTime(position/Math.max(.001,total),now,.22)
    if(wet<.28) this.knockAt=undefined
    else if(this.knockAt===undefined) this.knockAt=time+2.7
    else if(time>=this.knockAt){
      this.knockAt=time+[5.3,8.2,6.6][this.knocks++%3]
      if(loudest>.22) this.knock(nearest,body)
    }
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
    if(this.tails.size>=5) return
    const tail=this.tail(now+tailsByCue[kind],point)
    if(kind==='arc'){
      this.hiss(tail,now,.091,5800,.12,2100)
      this.hit(tail,now,.056,1800,127,.09,'triangle',.002)
      this.hiss(tail,now+.103,.117,3400,.058,870)
    }else if(kind==='land'){
      this.hit(tail,now,.16,493,164,.052,'triangle',.003)
      this.hit(tail,now+.071,.10,612,342,.021,'sine',.003)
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

  private knock(point:Point,force:number) {
    if(this.tails.size>=5) return
    const now=this.ctx.currentTime
    const tail=this.tail(now+.76,point)
    this.hit(tail,now,.42,143,128,.15*force,'triangle')
    this.hit(tail,now,.24,217,193,.061*force,'sine')
    this.hit(tail,now+.19,.46,106,94,.086*force,'triangle')
    this.hiss(tail,now,.20,310,.026*force)
  }

  private tail(until:number,point?:Point):Tail {
    const [level,pan]=[this.ctx.createGain(),this.ctx.createStereoPanner()]
    level.connect(pan).connect(this.limiter)
    const tail={sources:[],level,pan,until,point,stopping:false}
    this.tails.add(tail)
    if(point && this.listener) this.place(tail,this.listener,true)
    return tail
  }

  private place(tail:Tail, listener:readonly number[],initial=false) {
    const {pan,distance}=steer(tail.point!,listener)
    const gain=1/(1+(distance/15)**1.4)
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
    this.knockAt=undefined
    this.listener=undefined
    this.nextCue={}
    const now=this.ctx.currentTime
    for(const voice of [this.machinery,this.machineryOvertone]){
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
    for(const voice of [this.machinery,this.machineryOvertone]){
      voice.source.stop()
      voice.source.disconnect()
    }
    this.fireNoise.stop()
    this.fireNoise.disconnect()
    this.limiter.disconnect()
  }
}
