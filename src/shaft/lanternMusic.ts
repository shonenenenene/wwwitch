import { lanternSite } from './serviceWalk.ts'
import { smooth } from './route.ts'

const lanternHeight=lanternSite.y+1.17
export function lanternAudibility(view:readonly number[]){
  const x=lanternSite.x-view[12], y=lanternHeight-view[13], z=lanternSite.z-view[14]
  const d=Math.hypot(x,y,z), side=(x*view[0]+y*view[1]+z*view[2])/Math.max(1.2,d)
  const level=(1-smooth(8,19,d))*(1-smooth(1.4,5.1,Math.abs(y)))
  return {gain:1.04*level/(1+.061*d*d),pan:.43*side,cutoff:1090+1660*level/(1+.032*d*d)}
}

// Three strikes on a tiny mechanical comb, followed by a rest. Keep the notes
// above the powerline's low harmonics so they stay distinct without more rumble.
const notes=[
  [.025,73,.92,1],[.79,76,.88,.84],[1.71,75,1.52,.88],
] as const
export function lanternClockwork(context:BaseAudioContext){
  const rate=8000, clip=context.createBuffer(1,rate*4.65,rate), pcm=clip.getChannelData(0)
  const k1=Math.exp(-2.9/rate), k2=Math.exp(-4.8/rate), k3=Math.exp(-12/rate)
  for(const [at,note,length,level] of notes){
    const omega=2*Math.PI*440*2**((note-69)/12)/rate, start=Math.round(at*rate), count=Math.floor(length*rate)
    const echo=Math.round((.173+(note%3)*.016)*rate)
    const c1=2*Math.cos(omega),c2=2*Math.cos(omega*2.013),c3=2*Math.cos(omega*2.68)
    let a=0,b=0,c=0, pa=-Math.sin(omega),pb=-Math.sin(omega*2.013),pc=-Math.sin(omega*2.68)
    let aLevel=.36,bLevel=.105,cLevel=.065
    for(let i=0;i<count;i++){
      const t=i/rate
      const attack=Math.min(1,t/.024), release=Math.min(1,(length-t)/.17)
      const sample=attack*release*(aLevel*a+bLevel*b+cLevel*c)*level
      pcm[start+i]+=sample; pcm[start+echo+i]+=.167*sample
      const na=c1*a-pa,nb=c2*b-pb,nc=c3*c-pc
      pa=a;pb=b;pc=c;a=na;b=nb;c=nc
      aLevel*=k1;bLevel*=k2;cLevel*=k3
    }
  }
  return clip
}

export function createLanternMusic(ctx:BaseAudioContext, master:AudioNode){
  const cabinet=ctx.createBiquadFilter(), level=ctx.createGain(), pan=ctx.createStereoPanner()
  cabinet.type='lowpass';cabinet.Q.value=.7;cabinet.frequency.value=2200;level.gain.value=0
  cabinet.connect(level).connect(pan).connect(master)
  let clip:AudioBuffer|undefined, source:AudioBufferSourceNode|undefined
  let release:AudioBufferSourceNode|undefined, start=0, offset=0
  const silence=()=>{
    if(!source || !clip) return
    const now=ctx.currentTime, old=release=source
    source=undefined
    offset=(offset+Math.max(0,now-start))%clip.duration
    level.gain.setTargetAtTime(0,now,.021)
    old.stop(now+.08)
  }
  return {
    update(powered:boolean,view:readonly number[]){
      const mix=lanternAudibility(view)
      if(!powered || mix.gain<.0005){silence();if(!powered)offset=0;return}
      const now=ctx.currentTime
      if(!source){
        release?.stop(now);release=undefined
        const voice=source=ctx.createBufferSource()
        voice.buffer=clip??=lanternClockwork(ctx);voice.loop=true;start=now
        voice.connect(cabinet);voice.onended=()=>{voice.disconnect();if(release===voice)release=undefined}
        voice.start(now,offset)
      }
      level.gain.setTargetAtTime(mix.gain,now,.095)
      pan.pan.setTargetAtTime(mix.pan,now,.074)
      cabinet.frequency.setTargetAtTime(mix.cutoff,now,.18)
    },
    silence,
    close(){silence();cabinet.disconnect();level.disconnect();pan.disconnect();clip=undefined},
  }
}
