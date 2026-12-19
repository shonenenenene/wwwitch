import type { Language } from '../i18n.ts'
import { createCaptionLane, readingTime, type CaptionLine } from './captionLane.ts'
import { platformDollGreeting, platformDollVoiceSeconds, platformDollCaptionSeconds } from './platformDollEncounter.ts'
import { cabin } from './home.ts'
import type { Player } from './motion.ts'
import { deckHeight, homeX, homeZ } from './starter.ts'
import { nearDoll,relayAvailable } from './serviceWalk.ts'
import { yardAction } from './yardActions.ts'
import { restoreTravelSeconds } from './gridTimeline.ts'
export { restoreTravelSeconds } from './gridTimeline.ts'

type Phase = 'life' | 'search' | 'fault' | 'diagnosing' | 'relay' | 'restoring' | 'powered' | 'read'
type Goal = Exclude<Phase,'diagnosing'> | 'restored'
type Position = { x: number; y: number; z: number }
export const diagnosisSeconds = 6.8
export const diagnosisCaptionStart = 1.2
export const restoreHoldSeconds = 3.9
export const restoreSeconds = Math.round((restoreTravelSeconds + restoreHoldSeconds)*10)/10
export const introDialogue = [
  {text:'Кажется, этот вагончик обесточен.',seconds:3},
  {text:'Вот бы посмотреть компьютер.',seconds:2.6},
  {text:'Наверняка я узнаю что-то про местного инженера оттуда.',seconds:4.7},
] as const
const dialogueEn = [
  'Looks like the trailer has no power.',
  'I should check the computer.',
  'I bet it can tell me something about the engineer who worked here.',
] as const
const goals:Record<Goal,Record<Language,string>>={
  life:{ru:'Зафиксировать признаки жизни',en:'Record signs of life'},
  search:{ru:'Осмотреть жилище',en:'Inspect the dwelling'},
  fault:{ru:'Восстановить питание',en:'Restore power'},
  relay:{ru:'Проверить реле под опорой',en:'Check the relay under the pylon'},
  restoring:{ru:'Подача напряжения…',en:'Power is coming back'},
  restored:{ru:'Питание восстановлено',en:'Power restored'},
  powered:{ru:'Проверить компьютер',en:'Check the computer'},
  read:{ru:'Спуститься на лифте 04',en:'Take lift 04 down'},
}
const tree:CaptionLine={group:'tree',ru:'Удивительно. Как это дерево могло выжить в таких условиях?',en:'Incredible. How did this tree survive in these conditions?'}
const feeder:CaptionLine[]=[
  {group:'feeder',ru:'Похоже, защита отключила наш участок.',en:'Looks like the protection relay tripped our feeder.'},
  {group:'feeder',ru:'Надо проверить реле у опоры.',en:'I should check it at the pylon.'},
]
const cabinLines:CaptionLine[]=introDialogue.map((l,i)=>({group:'cabin',ru:l.text,en:dialogueEn[i]}))
const computer:CaptionLine={group:'computer',ru:'Компьютер не включается. Сначала нужно восстановить питание.',en:'The computer won’t turn on. I need to restore power first.'}
const lantern:CaptionLine[]=[
  {group:'lantern',ru:'Почему-то от этого фонаря пахнет кровью.',en:'For some reason, this lantern smells like blood.'},
  {group:'lantern',ru:'Кто-то оставил его гореть. Как будто ждёт, что сюда вернутся.',en:'Someone left it burning. As if they expected someone to come back.'},
]
const radio:CaptionLine={group:'radio',ru:'Здравствуй, добрый охотник.',en:platformDollGreeting,voiceSeconds:platformDollVoiceSeconds,minSeconds:platformDollCaptionSeconds}
export const treeInspectionSeconds=readingTime(tree,'ru')
export const lanternInspectionSeconds=lantern.reduce((t,l)=>t+readingTime(l,'ru'),0)
const deadComputerCooldownSeconds=4.6
const elapsed=(seconds:number,dt:number)=>seconds-dt<=1e-8?0:seconds-dt
function inCabin(p:Position) {
  return Math.abs(p.x-homeX)<cabin.half-.12 &&
    p.z>homeZ+cabin.front+.12 && p.z<homeZ+cabin.back-.12 &&
    p.y>deckHeight-.25 && p.y<deckHeight+cabin.height-.25
}

// All lines share one simulation-time lane, including the two sound sources.
// Queued inspections never erase another observation. Only the visible radio line may start audio.
export function createIntroQuest(){
  let phase:Phase='life', stageLeft=0, restoreCue=false, lamp=false, treeSeen=false
  let greeted=false, heardRadio=0, feederQueued=false, deadCooldown=0
  let lanternElapsed=0
  const lines=createCaptionLane(line=>{
    if(line.group==='tree' && phase==='life')phase='search'
    if(line.group==='lantern')lanternElapsed+=1
  })
  const powered=()=>phase==='powered' || phase==='read'
  const treeExitLocked=()=>phase==='life' && lines.has('tree')
  const diagnoseAge=()=>phase==='diagnosing'?Math.max(0,diagnosisSeconds-stageLeft):0
  const addLantern=()=>{lanternElapsed=0;lantern.forEach(lines.add)}
  const goalId=():Goal=>phase==='restoring' && stageLeft<=restoreHoldSeconds+1e-8?'restored':phase==='diagnosing'?'fault':phase
  const captionFor=(language:Language)=>{const entry=lines.current;return entry&&entry.line.group!=='radio'?entry.line[language]:null}
  const radioCaption=()=>lines.current?.line.group==='radio'
  const state={
    get phase(){return phase}, get goalId(){return goalId()},get powered(){return powered()},
    get gridLive(){return powered()||phase==='restoring'},get lamp(){return lamp},get radioCaption(){return radioCaption()},
    get restorationAge(){return phase==='restoring'?Math.max(0,restoreSeconds-stageLeft):0},get diagnosisAge(){return diagnoseAge()},
    get lanternCaptionActive(){return lines.current?.line.group==='lantern'},
    get lanternInspectionActive(){return lines.has('lantern')},
    get lanternInspectionAge(){
      const e=lines.current
      if(e?.line.group!=='lantern')return 0
      return (lanternElapsed?readingTime(lantern[0],locale):0)+e.age
    },
    get treeSeen(){return treeSeen},get treeExitLocked(){return treeExitLocked()},
    get caption(){return captionFor('ru')},get objective(){return goals[goalId()].ru},
    get audibleRadioId(){const e=lines.current;return e && e.line===radio && !e.skipping?e.id:null},
    radioOffset(){const e=lines.current;return e?.line===radio&&!e.skipping?e.age:Infinity},
    get readyCaptionId(){return lines.readyId},
    get speech(){
      const e=lines.current
      return e?{id:e.id,group:e.line.group,text:e.line[locale],age:e.age,duration:e.duration,skipping:e.skipping,queued:lines.count-1}:null
    },
    captionFor,objectiveFor(language:Language){return goals[goalId()][language]},
    setCaptionLanguage(lang:Language){locale=lang;return lines.setLanguage(lang)},
    inspectTree(){
      if(phase==='diagnosing'||phase==='restoring'||lines.has('tree'))return false
      treeSeen=true;lines.add(tree);return true
    },
    markTreeSeen(){if(treeSeen)return false;treeSeen=true;return true},
    interactDoll(){
      if(!powered()||lines.has('doll'))return false
      lines.add({group:'doll',ru:'…',en:'…'})
      return true
    },
    inspectFeeder(){
      if(phase!=='fault')return false
      phase='diagnosing';stageLeft=diagnosisSeconds;feederQueued=false
      return true
    },
    inspectLantern(){
      if(!powered()||lines.has('lantern'))return false
      addLantern()
      return true
    },
    skipCaption(id?:number){return lines.skip(id)},
    tryDeadComputer(){
      if(powered()||treeExitLocked()||phase==='diagnosing'||phase==='restoring'||deadCooldown>0||lines.has('computer'))return false
      deadCooldown=deadComputerCooldownSeconds;lines.add(computer);return true
    },
    reset(initial:'life'|'search'|'powered'|'read'='life'){
      phase=initial;lamp=initial==='powered'||initial==='read';lines.clear()
      stageLeft=deadCooldown=lanternElapsed=0;restoreCue=treeSeen=greeted=feederQueued=false
    },
    frame(p:Position,dt:number){
      const before=phase,goal=goalId(),id=lines.current?.id,queued=lines.count
      const delta=Math.max(0,dt)
      deadCooldown=elapsed(deadCooldown,delta)
      if(before==='search'&&inCabin(p)){
        phase='fault';cabinLines.forEach(lines.add)
      }
      if(before==='diagnosing'){
        const age=diagnoseAge()
        let left=delta
        // At the cabinet keep the current observation readable, then cue the sparks/zoom
        // and the fault diagnosis together. Fast routes do not cut off the cabin dialogue.
        if(age===0&&!feederQueued&&lines.count)left=lines.advance(left)
        if(!feederQueued && age+left>=diagnosisCaptionStart-1e-8){
          feeder.forEach(lines.add);feederQueued=true
          lines.advance(Math.max(0,left-(diagnosisCaptionStart-age)))
        }else if(feederQueued)lines.advance(left)
        stageLeft=elapsed(stageLeft,left)
        if(stageLeft===0 && !lines.has('feeder'))phase='relay'
      }else if(before==='restoring'){
        lines.advance(delta);stageLeft=elapsed(stageLeft,delta)
        if(!stageLeft)phase='powered'
      }else lines.advance(delta)
      if(powered() && !greeted && nearDoll(p,2.85) && !lines.count){
        greeted=true
        lines.add(radio)
      }
      return before!==phase||goal!==goalId()||id!==lines.current?.id||queued!==lines.count
    },
    usePanel(){
      if(!relayAvailable(phase))return false
      lines.clear()
      phase='restoring';stageLeft=restoreSeconds;restoreCue=lamp=true;return true
    },
    takeRestoreCue(){const play=restoreCue;restoreCue=false;return play},
    takeRadioCue(){
      const e=lines.current
      if(!e||!radioCaption()||e.skipping||heardRadio===e.id)return false
      heardRadio=e.id;return true
    },
    readComputer(){if(phase!=='powered')return false;phase='read';return true},
  }
  let locale:Language='ru'
  return state
}
export type IntroQuest=ReturnType<typeof createIntroQuest>

export function questYardAction(quest:IntroQuest,player:Player){
  const item=yardAction(player,quest.phase==='fault')
  if((item==='radio' || item==='serviceLantern' || item==='doll') && !quest.powered)return null
  if(item==='pylonPanel' && !relayAvailable(quest.phase))return null
  return item
}
