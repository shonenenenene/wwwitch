// The generated impulse is short and deterministic: no fetched audio or plugin.
function concreteImpulse(ctx:BaseAudioContext) {
  const rate=ctx.sampleRate
  const impulse=ctx.createBuffer(2,Math.ceil(rate*.46),rate)
  for(let ear=0;ear<2;ear++) {
    const data=impulse.getChannelData(ear)
    const start=Math.round((.019+ear*.003)*rate)
    let seed=ear===0 ? 4187 : 9769
    for(let i=start;i<data.length;i++) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const t=(i-start)/rate
      data[i]=(seed/2147483648-1)*6.8/Math.sqrt(rate)*Math.exp(-t*9)*(1-t/.46)
    }
    for(const [at,value] of [[.023,.21],[.041,-.16],[.063,.13],[.087,.10]]) {
      data[Math.round((at+ear*.004)*rate)]+=value
    }
  }
  return impulse
}

export function vinylRoom(ctx:BaseAudioContext,output:AudioNode) {
  const filter=(type:BiquadFilterType,hz:number,q=.7071)=>{
    const node=ctx.createBiquadFilter()
    node.type=type
    node.frequency.value=hz
    node.Q.value=q
    return node
  }
  const input=filter('highpass',62)
  const colour=filter('highshelf',4800)
  colour.gain.value=-2.8
  const top=filter('lowpass',9600)
  input.connect(colour).connect(top)
  const direct=ctx.createGain()
  direct.gain.value=1.04
  top.connect(direct).connect(output)

  const dark=filter('lowpass',3400), wet=ctx.createGain()
  wet.gain.value=.28
  top.connect(dark)
  wet.connect(output)
  const echo=ctx.createDelay(.2), echoLevel=ctx.createGain()
  echo.delayTime.value=.117
  echoLevel.gain.value=.086
  dark.connect(echo).connect(echoLevel).connect(wet)
  const room=ctx.createConvolver(), roomLevel=ctx.createGain()
  room.normalize=false
  room.buffer=concreteImpulse(ctx)
  roomLevel.gain.value=.25
  dark.connect(room).connect(roomLevel).connect(wet)
  return {
    input,
    place(garage:number) {
      // The room leaks a little into the yard, but never becomes a separate sound source.
      wet.gain.setTargetAtTime(.28+.72*garage,ctx.currentTime,.12)
    },
  }
}
