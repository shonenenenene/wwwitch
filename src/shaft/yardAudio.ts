import { receiver, yardTree } from './repairYard.ts'
import { breeze, sourceMix } from './yardLife.ts'
import { homeX, spineZ } from './starter.ts'

// Маленький динамик, листва и металлическая ферма звучат из разных точек.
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

function band(ctx:AudioContext,frequency:number,q:number,dest:AudioNode) {
  const filter=ctx.createBiquadFilter()
  filter.type='bandpass'
  filter.frequency.value=frequency
  filter.Q.value=q
  filter.connect(dest)
  return filter
}

// Оригинальный короткий вальс. Бас, две тихие доли аккорда и верхний голос.
const bars=[
  [45,60,64,71,72,76,71], [41,57,60,69,67,64,0],
  [38,53,60,65,69,72,76], [40,56,62,71,0,68,71],
  [45,55,60,72,76,79,76], [36,55,64,74,72,67,0],
  [38,57,60,65,69,64,62], [40,56,62,64,0,68,71],
]

export class YardAudio {
  private ctx:AudioContext
  private rustle:ReturnType<typeof emitter>
  private frame:ReturnType<typeof emitter>
  private speaker:ReturnType<typeof emitter>
  private tuner:BiquadFilterNode
  private leaves:BiquadFilterNode
  private nextCreak=5
  private nextBeat=0
  private beat=0
  private powered=false
  private away=false

  constructor(ctx:AudioContext,master:GainNode,air:AudioBuffer) {
    this.ctx=ctx
    this.rustle=emitter(ctx,master)
    this.frame=emitter(ctx,master)
    this.speaker=emitter(ctx,master)
    this.tuner=band(ctx,1150,.73,this.speaker.input)
    this.leaves=band(ctx,3100,1.3,this.rustle.input)
    const source=ctx.createBufferSource()
    source.buffer=air
    source.loop=true
    source.connect(this.leaves)
    const hiss=ctx.createGain()
    hiss.gain.value=.027
    source.connect(hiss).connect(this.tuner)
    source.start(0,1.9)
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

  private station(now:number) {
    const t=Math.max(now,this.nextBeat)
    if(t>now+.15)return
    const bar=bars[Math.floor(this.beat/6)%bars.length],step=this.beat%6
    const play=(key:number,gain:number,len:number,delay=0)=>{
      if(key)this.note(this.tuner,t+delay,440*2**((key-69)/12),gain,len)
    }
    if(!step)play(bar[0],.47,1.25)
    if(step===2 || step===4) {
      play(bar[1],.18,.68)
      play(bar[2],.14,.65,.025)
    }
    if(step%2===0)play(bar[3+step/2],.23,.86)
    if(step===5)play(bar[6],.14,.52)
    this.nextBeat=t+.319
    this.beat++
  }

  update(time:number,garden:number,x:number,z:number,yaw:number,radio:boolean,cart:{x:number,z:number}=yardTree) {
    if(this.away && garden===0) return 0
    this.away=garden===0
    const now=this.ctx.currentTime
    const wind=breeze(time)
    const tree=sourceMix(x,z,yaw,cart.x,cart.z)
    const flutter=.81+.11*Math.sin(13*time)+.08*Math.sin(20.3*time)
    this.rustle.place(garden*tree.gain*(.034+.21*wind*wind)*flutter,tree.pan)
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

    const station=sourceMix(x,z,yaw,...receiver.world)
    const volume=radio ? station.gain*garden : 0
    this.speaker.place(volume*2,station.pan)
    if(this.powered!==radio) {
      this.powered=radio
      this.note(this.speaker.input,now,1480,.14,.064,220)
      this.beat=0
      this.nextBeat=now+.17
    }
    if(volume>.002)this.station(now)
    return volume
  }
}
