import type { Camera } from 'three'

const url = new URL('./doll-greeting.wav',import.meta.url).href
const voices = new WeakMap<AudioContext, Promise<AudioBuffer>>()
const loadVoice = (ctx:AudioContext) =>
  fetch(url).then(response => {
    if (!response.ok) throw new Error('Platform doll voice unavailable')
    return response.arrayBuffer()
  }).then(data => ctx.decodeAudioData(data))

export function playPlatformDollGreeting(
  ctx:AudioContext, master:AudioNode, camera:Camera, doll:Readonly<{x:number;y:number;z:number}>,
) {
  if (ctx.state!=='running') return
  let voice=voices.get(ctx)
  if (!voice) {
    voice=loadVoice(ctx)
    voices.set(ctx,voice)
  }
  // Snapshot before loading: the short line starts where the player heard it.
  camera.updateWorldMatrix(true,false)
  const matrix=camera.matrixWorld.elements
  const dx=doll.x-matrix[12], dz=doll.z-matrix[14], dy=doll.y+.98-matrix[13]
  const distance=Math.hypot(dx,dy,dz)
  const panValue=Math.max(-.62,Math.min(.62,.67*(dx*matrix[0]+dy*matrix[1]+dz*matrix[2])/Math.max(.75,distance)))
  const level=.93/(1+.075*distance*distance)
  void voice.then(buffer => {
    if (ctx.state!=='running') return
    const speaker=ctx.createBufferSource(), gain=ctx.createGain(), pan=ctx.createStereoPanner()
    speaker.buffer=buffer
    gain.gain.value=level
    pan.pan.value=panValue
    speaker.connect(gain).connect(pan).connect(master)
    speaker.onended=()=>{
      speaker.disconnect()
      gain.disconnect()
      pan.disconnect()
    }
    speaker.start()
  }).catch(() => {
    // Voice is optional; the encounter's subtitle still shows without audio.
    voices.delete(ctx)
  })
}