import { cabin } from './home.ts'
import { homeX, homeZ, transformer } from './starter.ts'
import { smooth } from './route.ts'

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
