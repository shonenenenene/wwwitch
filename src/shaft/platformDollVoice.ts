import { dollPlaybackRate } from './platformDollEncounter.ts'
import type { Camera } from 'three'

const url = new URL('./doll-greeting.wav',import.meta.url).href
const voices = new WeakMap<AudioContext, Promise<AudioBuffer>>()
const loadVoice = (ctx:AudioContext) =>
  fetch(url).then(response => {
    if (!response.ok) throw new Error('Platform radio voice unavailable')
    return response.arrayBuffer()
  }).then(data => ctx.decodeAudioData(data))

export function preparePlatformRadio(ctx:AudioContext) {
  let voice=voices.get(ctx)
  if (!voice) {
    voice=loadVoice(ctx)
    voices.set(ctx,voice)
    void voice.catch(()=>{if(voices.get(ctx)===voice)voices.delete(ctx)})
  }
  return voice
}

export function radioVoiceMix(localRight:number,distance:number){
  return {
    level:Math.min(2.95,3.54/(1+.044*distance*distance)),
    pan:Math.max(-.71,Math.min(.71,.71*localRight/Math.max(.75,distance))),
  }
}

export function playPlatformRadio(
  ctx:AudioContext, master:AudioNode, camera:Camera, radio:Readonly<{x:number;y:number;z:number}>, offset=()=>0,
) {
  let canceled=false
  let tail:ConvolverNode|undefined
  let speaker:AudioBufferSourceNode|null=null
  camera.updateWorldMatrix(true,false)
  const matrix=camera.matrixWorld.elements
  const dx=radio.x-matrix[12], dz=radio.z-matrix[14], dy=radio.y-matrix[13]
  const {level,pan:panValue}=radioVoiceMix(dx*matrix[0]+dy*matrix[1]+dz*matrix[2],Math.hypot(dx,dy,dz))
  void preparePlatformRadio(ctx).then(buffer => {
    if (canceled || ctx.state!=='running') return
    const seconds=offset()*dollPlaybackRate
    if(seconds>=buffer.duration)return // Paused, skipped or already played while the audio was disabled.
    const source=speaker=ctx.createBufferSource(), gain=ctx.createGain(), pan=ctx.createStereoPanner()
    const cabinet=ctx.createBiquadFilter(), cone=ctx.createBiquadFilter()
    cabinet.type='highpass'; cabinet.frequency.value=140; cabinet.Q.value=.7
    cone.type='lowpass'; cone.frequency.value=5700; cone.Q.value=.77
    source.buffer=buffer
    source.playbackRate.value=dollPlaybackRate
    const impulse=ctx.createBuffer(2,Math.floor(ctx.sampleRate*1.55),ctx.sampleRate)
    for(let ch=0;ch<2;ch++){
      const data=impulse.getChannelData(ch)
      for(let i=Math.floor(ctx.sampleRate*.041);i<data.length;i++)
        data[i]=(Math.random()*2-1)*(1-i/data.length)**3
    }
    tail=ctx.createConvolver()
    tail.buffer=impulse
    const wet=ctx.createGain()
    wet.gain.value=.33
    gain.connect(wet).connect(tail).connect(master)
    gain.gain.value=level
    pan.pan.value=panValue
    source.connect(cabinet).connect(cone).connect(gain).connect(pan).connect(master)
    source.onended=()=>{
      source.disconnect(); cabinet.disconnect(); cone.disconnect(); gain.disconnect(); pan.disconnect()
      if(speaker===source)speaker=null
    }
    source.start(0,Math.max(0,seconds))
  }).catch(()=>{/* Captions remain available if the audio asset cannot load. */})
  return ()=>{
    canceled=true
    speaker?.stop()
    tail?.disconnect()
  }
}
