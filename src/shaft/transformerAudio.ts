import { cabin } from './home.ts'
import { homeX, homeZ, transformer } from './starter.ts'
import { smooth } from './route.ts'
import { towerWorld } from './layers/transmissionTower.ts'

// Два цикла магнитострикции за период сети 50 Гц. Относительные уровни
// гармоник (дБ) по спектру полевой записи AGC66, Freesound 395223 (CC0).
// Синтезируем один период, не зацикливаем микрофонный шум с улицы.
export function transformerLoop(ctx:BaseAudioContext) {
  const rate=12000
  const buffer=ctx.createBuffer(1,rate/100,rate)
  const wave=buffer.getChannelData(0)
  const levels=[0,-5,-2.2,-2.8,-2.1,-3.9,-7,-7.2,-24.6,-15.4,-7,-17.5]
  levels.forEach((db,index)=>{
    const harmonic=index+1
    const amplitude=.13*10**(db/20)
    const phase=.31*harmonic*harmonic
    for(let i=0;i<wave.length;i++) {
      wave[i]+=amplitude*Math.sin(2*Math.PI*harmonic*i/wave.length+phase)
    }
  })
  return buffer
}

// Источник за островом, дальше радиуса слышимости обычных предметов двора.
// У калитки звук полнее; обшивка и разворот гасят прежде всего верх.
export function transformerMix(x:number,z:number,yaw:number) {
  const dx=transformer.x-x,dz=transformer.z-z
  const r=Math.max(1,Math.hypot(dx,dz))
  // Сохраняем слышимость у калитки при переносе источника дальше за остров.
  const near=Math.min(1,Math.max(0,(transformer.z+11.5-r)/22))
  const sin=Math.sin(yaw),cos=Math.cos(yaw)
  const facing=-(dx*sin+dz*cos)/r
  const wall=Math.max(Math.abs(x-homeX)-cabin.half,homeZ+cabin.front-z,z-homeZ-cabin.back)
  const clear=Math.min(1,Math.max(0,wall/.65))
  // Небольшой подъём у входа и более сильный ближе к задним перилам.
  const exposed=.42*(1.58+.9*smooth(-.3,9,z))
  return {
    gain:near*near*(.83+.17*facing)*(.054+(exposed-.054)*clear),
    pan:.56*(dx*cos-dz*sin)/r,
    cutoff:165+700*near*(.7+.3*facing)*clear,
  }
}

// Два независимых медленных призвука: сеть под нагрузкой и дрожание кожуха.
export function transformerLoad(time:number) {
  const buildup=.5+.5*Math.sin(.24*time+.6)
  const surge=smooth(.35,.91,.52+.26*Math.sin(.31*time+.4)+.2*Math.sin(.77*time-1.1))
  return {
    gain:.96+.04*Math.sin(.33*time)+.025*Math.sin(.79*time),
    coil:.016+.036*buildup*buildup,
    ring:.004+.030*surge,
    ringHz:327.5+7.5*Math.sin(.22*time-.8),
    open:.96+.09*buildup+.025*surge,
  }
}

// The yokes/legs at the -7m service brace and the upper triangular truss.
// A broad low core underpins three quieter radiating surfaces, not the lantern.
const radiators=[
  towerWorld([transformer.x-8.5,-7,transformer.z-7.3]),
  towerWorld([transformer.x+8.5,-7,transformer.z+7.3]),
  towerWorld([transformer.x,4,transformer.z-6.02]),
]
export function transformerSpread(view:readonly number[]){
  const locations=radiators.map(([x,y,z])=>{
    const dx=x-view[12], dy=y-view[13], dz=z-view[14], d=Math.hypot(dx,dy,dz)
    return {gain:1/(1+(d/14)**1.6),pan:.64*(dx*view[0]+dy*view[1]+dz*view[2])/Math.max(2,d)}
  })
  const sum=locations.reduce((energy,node)=>energy+node.gain,0)
  for(const branch of locations) branch.gain*=.49/Math.max(.001,sum)
  return locations
}

export function createTransformerRadiator(ctx:BaseAudioContext,destination:AudioNode){
  const input=ctx.createGain(), body=ctx.createGain()
  input.gain.value=0;body.gain.value=.57
  input.connect(body).connect(destination)
  const branches=radiators.map((_,i)=>{
    const tone=ctx.createBiquadFilter(), gain=ctx.createGain(), pan=ctx.createStereoPanner()
    tone.type='highpass';tone.frequency.value=112+i*17;tone.Q.value=.48
    gain.gain.value=0
    input.connect(tone).connect(gain).connect(pan).connect(destination)
    return {tone,gain,pan}
  })
  return {
    input,
    place(volume:number,view:readonly number[]){
      const now=ctx.currentTime
      input.gain.setTargetAtTime(volume,now,.075)
      if(!volume)return
      const layout=transformerSpread(view)
      for(let i=0;i<branches.length;i++){
        branches[i].gain.gain.setTargetAtTime(layout[i].gain,now,.13)
        branches[i].pan.pan.setTargetAtTime(layout[i].pan,now,.11)
      }
    },
    close(){input.disconnect();body.disconnect();for(const {tone,gain,pan} of branches){tone.disconnect();gain.disconnect();pan.disconnect()}},
  }
}
