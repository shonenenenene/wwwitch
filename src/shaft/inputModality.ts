import { useEffect, useRef, useState } from 'react'

type Mode='keys'|'touch'
type InputEvent=Event & {pointerType?:string;movementX?:number;movementY?:number;buttons?:number;deltaX?:number;deltaY?:number;sourceCapabilities?:{firesTouchEvents?:boolean}}

/** Capability queries seed the first frame; only a genuine input family changes it thereafter.
 * Do not listen to click/mousedown: touch browsers synthesize both after pointerup.
 * Layout changes may dispatch stationary hover events; those are not mouse use either. */
export function watchInputMode(target:EventTarget,initial:Mode,onMode:(mode:Mode)=>void){
  let mode=initial
  const select=(next:Mode)=>{if(mode!==next){mode=next;onMode(mode)}}
  const detect=(event:InputEvent)=>{
    if(event.type==='keydown'){select('keys');return}
    if(event.type==='wheel'){
      if(!event.sourceCapabilities?.firesTouchEvents && (event.deltaX || event.deltaY))select('keys')
      return
    }
    if(event.pointerType==='touch'||event.pointerType==='pen'){
      if(event.type==='pointerdown'||event.buttons)select('touch')
    }else if(event.pointerType==='mouse' && !event.sourceCapabilities?.firesTouchEvents &&
      (event.type==='pointerdown'||event.movementX||event.movementY))select('keys')
  }
  const events=['pointerdown','pointermove','keydown','wheel']
  events.forEach(key=>target.addEventListener(key,detect,{capture:true,passive:true}))
  return ()=>events.forEach(key=>target.removeEventListener(key,detect,{capture:true}))
}

export function useInputModality(){
  const [mode,setMode]=useState<Mode>(()=>matchMedia('(pointer: coarse)').matches?'touch':'keys')
  const current=useRef(mode)
  useEffect(()=>watchInputMode(window,current.current,next=>{current.current=next;setMode(next)}),[])
  return {touch:mode==='touch',current}
}
