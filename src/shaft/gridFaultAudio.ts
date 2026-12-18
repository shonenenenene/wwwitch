import type { XYZ } from './batch.ts'
import { towerFeedBrackets } from './layers/transmissionTower.ts'
import { yardProps } from './repairYard.ts'
import { smooth } from './route.ts'
import { deckHeight } from './starter.ts'
import { gridDiagnosisSparkAges } from './gridTimeline.ts'

const [cx,cz,,depth]=yardProps.cabinet
// The bend at the cabinet comes from the same feed drawn in yardWind.
export const cabinetSparkPoint:XYZ=[cx+.12,deckHeight+1.64,cz-depth*.5-.31]
export const cabinetSparkClipSeconds=.28
type SparkKind='cabinet'|'feeder'
type SparkCue={kind:SparkKind;variant:number}
const sourceFor=(kind:SparkKind)=>kind==='cabinet'?cabinetSparkPoint:towerFeedBrackets[1]

export function gridSparkMix(kind:SparkKind,view:readonly number[]){
  const [x,y,z]=sourceFor(kind)
  const dx=x-view[12],dy=y-view[13],dz=z-view[14],d=Math.hypot(dx,dy,dz)
  const pan=.71*(dx*view[0]+dy*view[1]+dz*view[2])/Math.max(1.1,d)
  if(kind==='feeder')return {gain:2.45/(1+.001*d*d),pan,lowpass:6850/(1+.012*d),distance:d}
  // This joint is above the island, not another sound source on the lower floor.
  const above=smooth(deckHeight-.20,deckHeight+.55,view[13])
  const gain=1.72*above*(1-smooth(5.8,11.4,d))/(1+.044*d*d)
  return {gain,pan,lowpass:6220/(1+.05*d),distance:d}
}

/** Use simulation clocks: low frame rate or unmuting late must not replay old arcs. */
export function createGridFaultCadence(){
  const quiet=[1.55,2.12,1.79,2.41]
  let cabinet=0,next=0,diagnostic=0
  return {frame(active:boolean,time:number,view:readonly number[],diagnosisAge:number|null):SparkCue|null{
    if(!active){cabinet=diagnostic=next=0;return null}
    if(diagnosisAge!==null){
      while(diagnostic<gridDiagnosisSparkAges.length&&diagnosisAge>=gridDiagnosisSparkAges[diagnostic]-1e-8){
        const variant=diagnostic++,age=gridDiagnosisSparkAges[variant]
        if(diagnosisAge-age<.22)return {kind:'feeder',variant}
      }
      return null
    }
    diagnostic=0
    const mix=gridSparkMix('cabinet',view)
    if(time<next || mix.distance>8.6 || mix.gain<.15)return null
    const variant=cabinet++%quiet.length
    next=time+quiet[variant]
    return {kind:'cabinet',variant}
  }}
}

// Small, dry cabinet cracks and sustained insulator strikes from separate cuts
// of the bundled field recording. No new asset or looping noise floor.
const excerpts={cabinet:[[1.160,.27],[.525,.265],[1.557,.31],[2.015,.255]],feeder:[[.061,.445],[2.240,.49]]} as const
type SparkVoice={kind:SparkKind;source:AudioBufferSourceNode;space:GainNode;pan:StereoPannerNode;low:BiquadFilterNode}

export function createGridFaultAudio(ctx:BaseAudioContext,bus:AudioNode){
  const cadence=createGridFaultCadence(),voices=new Set<SparkVoice>()
  const stop=()=>{
    const now=ctx.currentTime
    for(const v of voices){v.space.gain.setTargetAtTime(0,now,.014);v.source.stop(now+.052)}
    voices.clear()
  }
  const place=(voice:SparkVoice,view:readonly number[],now:number,first=false)=>{
    const mix=gridSparkMix(voice.kind,view)
    if(first){voice.space.gain.value=mix.gain;voice.pan.pan.value=mix.pan;voice.low.frequency.value=mix.lowpass}
    else {
      voice.space.gain.setTargetAtTime(mix.gain,now,.038)
      voice.pan.pan.setTargetAtTime(mix.pan,now,.06)
      voice.low.frequency.setTargetAtTime(mix.lowpass,now,.06)
    }
  }
  return {
    update(active:boolean,time:number,view:readonly number[],diagnosisAge:number|null,recording:AudioBuffer|undefined,air:AudioBuffer,cabinetRecording?:AudioBuffer){
      const cue=cadence.frame(active,time,view,diagnosisAge)
      if(!active){if(voices.size)stop();return}
      const now=ctx.currentTime
      for(const voice of voices)place(voice,view,now)
      if(!cue)return
      const {kind,variant}=cue
      const dedicated=kind==='cabinet'?cabinetRecording:undefined, buffer=dedicated??recording??air
      const [offset,length]=dedicated?[variant*cabinetSparkClipSeconds,cabinetSparkClipSeconds]:
        recording?excerpts[kind][variant]:[.42+.59*variant,kind==='feeder'?.39:.18]
      const duration=Math.min(length,buffer.duration-offset)
      if(duration<=0)return
      const source=ctx.createBufferSource(),high=ctx.createBiquadFilter(),low=ctx.createBiquadFilter()
      const shape=ctx.createGain(),space=ctx.createGain(),pan=ctx.createStereoPanner()
      source.buffer=buffer
      high.type='highpass';high.frequency.value=kind==='cabinet'?930:340;high.Q.value=.53
      low.type='lowpass';low.Q.value=.71
      const level=buffer===air?.63:1
      shape.gain.setValueAtTime(.0001,now)
      shape.gain.linearRampToValueAtTime(level,now+.005)
      shape.gain.setValueAtTime(level*.84,now+duration*(kind==='feeder'?.68:.51))
      shape.gain.exponentialRampToValueAtTime(.0001,now+duration)
      source.connect(high).connect(low).connect(shape).connect(space).connect(pan).connect(bus)
      const voice={kind,source,space,pan,low}
      place(voice,view,now,true)
      voices.add(voice)
      source.onended=()=>{voices.delete(voice);source.disconnect();high.disconnect();low.disconnect();shape.disconnect();space.disconnect();pan.disconnect()}
      source.start(now,offset,duration)
    },
    silence:stop,
  }
}
