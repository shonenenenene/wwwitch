import type { Language } from '../i18n.ts'

export const captionFadeSeconds=.20
export const captionReadGuard=.75
export const captionMaxTapMs=450
export type CaptionLine={group:string;ru:string;en:string;voiceSeconds?:number;minSeconds?:number}
type Entry={id:number;line:CaptionLine;duration:number;age:number;skipping:boolean}
export function readingTime(line:CaptionLine,language:Language){
  // Time to acquire the line, read the actual translation, and let the last word settle.
  return Math.max(2.2,line.minSeconds??0,.84+Array.from(line[language]).length/17.8,(line.voiceSeconds??0)+captionFadeSeconds)
}
export function createCaptionLane(finished:(line:CaptionLine)=>void){
  const fifo:Entry[]=[]
  let serial=0, locale:Language='ru'
  return {
    get current(){return fifo[0]},
    get count(){return fifo.length},
    has(group:string){return fifo.some(e=>e.line.group===group)},
    get readyId(){const e=fifo[0];return e&&!e.skipping&&e.age>=captionReadGuard?e.id:null},
    add(line:CaptionLine){fifo.push({id:++serial,line,age:0,duration:readingTime(line,locale),skipping:false})},
    setLanguage(next:Language){
      if(locale===next)return false
      locale=next
      for(const e of fifo)if(!e.skipping)e.duration=Math.max(readingTime(e.line,locale),e.age+captionFadeSeconds)
      return true
    },
    skip(id:number|undefined){
      const e=fifo[0]
      if(!e || (id!==undefined && e.id!==id) || e.skipping || e.age<captionReadGuard || e.duration-e.age<=captionFadeSeconds)return null
      e.skipping=true;e.duration=e.age+captionFadeSeconds
      return e.line.group==='radio'?'radio' as const:'operator' as const
    },
    advance(dt:number){
      let left=Math.max(0,dt)
      while(fifo.length && left>0){
        const e=fifo[0], rem=e.duration-e.age
        if(rem>left+1e-8){e.age+=left;return 0}
        left=Math.max(0,left-rem)
        fifo.shift();finished(e.line)
      }
      return left
    },
    clear(){fifo.length=0},
  }
}

// Record every fresh press, even one that was initially too early. A burst can dismiss its
// first already-readable line, but cannot slowly chew through more lines while still tapping.
export function createCaptionInputGuard(){
  let last=-Infinity
  return {begin(now:number,readyId:number|null){const quiet=now-last>=340;last=now;return quiet?readyId:null}}
}
