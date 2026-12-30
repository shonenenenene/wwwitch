import {pick,type Language} from './i18n.ts'
import type {BroomState} from './shaft/yardSweeping.ts'

// Leave room for inaccessible corners and wind slots that have yet to land.
export function cleanliness({removed,total}:BroomState['cleanup']){
  const target=Math.ceil(total*.8)
  const percent=target?Math.min(100,Math.round(removed.size/target*1000)/10):0
  return {cleared:removed.size,target,percent}
}

export const hudKey='wwwitch-hud'
export const hudContextSeconds=3.8
export function readHud(storage?:Pick<Storage,'getItem'>){
  try{return (storage??globalThis.localStorage)?.getItem(hudKey)!=='off'}catch{return true}
}
export function writeHud(visible:boolean,storage?:Pick<Storage,'setItem'>){
  try{(storage??globalThis.localStorage)?.setItem(hudKey,visible?'on':'off')}catch{/* not needed for this session */}
}

// Advance in the existing game clock, only while playing; pausing, opening a
// sheet or changing the UI locale does not restart this transient context.
export function createHudContext(){
  let key='', left=0
  return {
    get revealed(){return left>0},
    reset(){key='';left=0},
    advance(next:string,seconds:number){
      if(key!==next){key=next;left=hudContextSeconds;return true}
      if(left<=0)return false
      left=Math.max(0,left-seconds)
      return left===0
    },
  }
}

export function routeTask(language:Language,layer:number,starterTask:string){
  switch(layer){
    case 1:return pick(language,'Найти слив в конце шахты','Find the drain at the end of the shaft')
    case 2:return pick(language,'Найти выход из затопленного зала','Find a way out of the flooded hall')
    case 3:return pick(language,'Найти фонарь','Find the lantern')
    default:return starterTask
  }
}
