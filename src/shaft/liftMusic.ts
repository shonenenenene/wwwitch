import { lift, smooth } from './route.ts'

// Original temporary speaker motif; the mix can also drive a recorded replacement.
const phrase = [
  { at:.065, midi:62, bass:50, length:.91 },
  { at:.180, midi:65, length:.61 },
  { at:.278, midi:69, length:.78 },
  { at:.384, midi:67, bass:48, length:.83 },
  { at:.497, midi:64, length:.64 },
  { at:.590, midi:60, length:.62 },
  { at:.683, midi:62, bass:50, length:1.04 },
] as const

export function liftSpeakerAt(progress:number,s:number,x:number) {
  const cabin = s>=lift.entry && s<=lift.exit && Math.abs(x)<lift.width/2
  const mix = cabin ? smooth(0,.085,progress)*(1-smooth(.79,.96,progress)) : 0
  if(mix<=0) return { mix, note:null, index:-1 }
  let index = phrase.length-1
  while(index>=0 && phrase[index].at>progress) index--
  if(index<0) return { mix, note:null,index }
  const note = phrase[index]
  const age = (progress-note.at)*lift.seconds
  return { mix, note:age<note.length*.63 ? note : null,index }
}

export const liftPitch = (midi:number) => 440 * 2 ** ((midi-69)/12)