import type { Language } from '../i18n.ts'
import { platformDollCaptionSeconds, platformRadioDelay } from './platformDollEncounter.ts'
import { cabin } from './home.ts'
import type { Player } from './motion.ts'
import { deckHeight, homeX, homeZ } from './starter.ts'
import { yardAction } from './yardActions.ts'
import { restoreTravelSeconds } from './gridTimeline.ts'
export { restoreTravelSeconds } from './gridTimeline.ts'

type Phase = 'life' | 'search' | 'fault' | 'diagnosing' | 'relay' | 'restoring' | 'powered' | 'read'
type Goal = Exclude<Phase,'diagnosing'> | 'restored'
type Position = { x: number; y: number; z: number }
export const treeInspectionSeconds = 3.85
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
const observations={
  tree:{ru:'Удивительно. Как это дерево могло выжить в таких условиях?',en:'Incredible. How did this tree survive in these conditions?'},
  feeder:{ru:'Похоже, защита отключила наш участок. Надо проверить реле у опоры.',en:'Looks like the protection relay tripped our feeder. I should check it at the pylon.'},
  deadComputer:{ru:'Компьютер не включается. Сначала нужно восстановить питание.',en:'The computer won’t turn on. I need to restore power first.'},
}
const lanternDialogue=[
  {ru:'Почему-то от этого фонаря пахнет кровью.',en:'For some reason, this lantern smells like blood.',seconds:3.3},
  {ru:'Кто-то оставил его гореть. Как будто ждёт, что сюда вернутся.',en:'Someone left it burning. As if they expected someone to come back.',seconds:4.35},
] as const
export const lanternInspectionSeconds=lanternDialogue[0].seconds+lanternDialogue[1].seconds
const deadComputerCaptionSeconds=3.35
const deadComputerCooldownSeconds=4.6
const elapsed=(seconds:number,dt:number)=>seconds-dt<=1e-8?0:seconds-dt
function inCabin(p:Position) {
  return Math.abs(p.x-homeX)<cabin.half-.12 &&
    p.z>homeZ+cabin.front+.12 && p.z<homeZ+cabin.back-.12 &&
    p.y>deckHeight-.25 && p.y<deckHeight+cabin.height-.25
}

// Mission state belongs to the current run, not to the physics checkpoint.
// Tick in simulation seconds only: pauses, background tabs and menus cannot skip captions.
export function createIntroQuest(){
  let phase:Phase='life', stageLeft=0, captionIndex=-1, captionLeft=0
  let cue=false, radioCue=false, lamp=false, radioWait=0, radioTime=0
  let treeSeen=false, treeCaptionLeft=0, diagnosisCaptionSkipped=false
  let lanternPending=false, lanternIndex=-1, lanternLeft=0
  let deadComputerLeft=0, deadComputerCooldown=0
  const powered=()=>phase==='powered' || phase==='read'
  const treeExitLocked=()=>phase==='life' && treeCaptionLeft>0
  const endTreeCaption=()=>{treeCaptionLeft=0;if(phase==='life')phase='search'}
  const diagnoseAge=()=>phase==='diagnosing'?Math.max(0,diagnosisSeconds-stageLeft):0
  const startLantern=()=>{lanternPending=false;lanternIndex=0;lanternLeft=lanternDialogue[0].seconds}
  function nextLanternCaption(){
    lanternIndex++
    if(lanternIndex===lanternDialogue.length){lanternIndex=-1;lanternLeft=0}
    else lanternLeft+=lanternDialogue[lanternIndex].seconds
  }
  function nextCabinCaption(){
    captionIndex++
    if(captionIndex===introDialogue.length){captionIndex=-1;captionLeft=0}
    else captionLeft+=introDialogue[captionIndex].seconds
  }
  function goalId():Goal{
    if(phase==='restoring' && stageLeft<=restoreHoldSeconds+1e-8)return 'restored'
    if(phase==='diagnosing')return 'fault'
    return phase
  }
  function captionFor(language:Language){
    if(treeCaptionLeft>0)return observations.tree[language]
    if(phase==='diagnosing')return !diagnosisCaptionSkipped && diagnoseAge()>=diagnosisCaptionStart-1e-8?observations.feeder[language]:null
    if(deadComputerLeft>0)return observations.deadComputer[language]
    const cabinLine=language==='en'?dialogueEn[captionIndex]:introDialogue[captionIndex]?.text
    return cabinLine??lanternDialogue[lanternIndex]?.[language]??null
  }
  return {
    get phase(){return phase},
    get goalId(){return goalId()},
    get powered(){return powered()},
    get gridLive(){return powered() || phase==='restoring'},
    get lamp(){return lamp},
    get radioCaption(){return radioTime>0},
    get restorationAge(){return phase==='restoring'?Math.max(0,restoreSeconds-stageLeft):0},
    get diagnosisAge(){return diagnoseAge()},
    get lanternCaptionActive(){return lanternIndex>=0},
    get lanternInspectionActive(){return lanternPending || lanternIndex>=0},
    get lanternInspectionAge(){
      if(lanternIndex<0)return 0
      return (lanternIndex===0?lanternDialogue[0].seconds:lanternInspectionSeconds)-lanternLeft
    },
    get treeSeen(){return treeSeen},
    get treeExitLocked(){return treeExitLocked()},
    get caption(){return captionFor('ru')},
    get objective(){return goals[goalId()].ru},
    captionFor,
    objectiveFor(language:Language){return goals[goalId()][language]},
    inspectTree(){
      if(treeExitLocked() || phase==='diagnosing' || phase==='restoring')return false
      treeSeen=true
      treeCaptionLeft=treeInspectionSeconds
      deadComputerLeft=0
      return true
    },
    markTreeSeen(){if(treeSeen)return false;treeSeen=true;return true},
    inspectFeeder(){
      if(phase!=='fault')return false
      phase='diagnosing';stageLeft=diagnosisSeconds;diagnosisCaptionSkipped=false
      captionIndex=-1;captionLeft=deadComputerLeft=treeCaptionLeft=0
      return true
    },
    inspectLantern(){
      if(!powered() || lanternPending || lanternIndex>=0)return false
      if(radioWait>0 || radioTime>0)lanternPending=true
      else startLantern()
      return true
    },
    skipCaption(): 'operator'|'radio'|null {
      if(radioTime>0){
        radioTime=0;radioCue=false
        return 'radio'
      }
      if(!captionFor('ru'))return null
      if(treeCaptionLeft>0)endTreeCaption()
      else if(phase==='diagnosing')diagnosisCaptionSkipped=true
      else if(deadComputerLeft>0)deadComputerLeft=0
      else if(captionIndex>=0){captionLeft=0;nextCabinCaption()}
      else if(lanternIndex>=0){lanternLeft=0;nextLanternCaption()}
      return 'operator'
    },
    tryDeadComputer(){
      if(powered() || treeExitLocked() || phase==='diagnosing' || phase==='restoring' || deadComputerCooldown>0)return false
      deadComputerLeft=deadComputerCaptionSeconds
      deadComputerCooldown=deadComputerCooldownSeconds
      return true
    },
    reset(initial:'life'|'search'|'powered'|'read'='life'){
      phase=initial; captionIndex=-1; captionLeft=stageLeft=0
      cue=radioCue=false; radioWait=radioTime=0; lamp=initial==='powered'||initial==='read'
      treeSeen=diagnosisCaptionSkipped=lanternPending=false; treeCaptionLeft=0; lanternIndex=-1; lanternLeft=0
      deadComputerLeft=deadComputerCooldown=0
    },
    frame(p:Position,dt:number){
      const before=phase, prevGoal=goalId(), prevCaption=captionFor('ru'), hadRadio=radioTime>0
      const wasComputerHint=deadComputerLeft>0, wasTreeCaption=treeCaptionLeft>0
      deadComputerLeft=elapsed(deadComputerLeft,dt)
      deadComputerCooldown=elapsed(deadComputerCooldown,dt)
      if(wasTreeCaption){
        if(!hadRadio){
          treeCaptionLeft=elapsed(treeCaptionLeft,dt)
          if(treeCaptionLeft===0)endTreeCaption()
        }
      } else if(phase==='search' && inCabin(p)){
        phase='fault'; captionIndex=0; captionLeft=introDialogue[0].seconds
      } else if(captionIndex!==-1 && !wasComputerHint){
        captionLeft-=dt
        while(captionLeft<=1e-8 && captionIndex!==-1)nextCabinCaption()
      }
      if(phase==='diagnosing'){
        stageLeft=elapsed(stageLeft,dt)
        if(stageLeft===0)phase='relay'
      } else if(phase==='restoring'){
        stageLeft=elapsed(stageLeft,dt)
        if(stageLeft===0){
          phase='powered'
          radioWait=platformRadioDelay
        }
      } else if(radioWait>0){
        radioWait=elapsed(radioWait,dt)
        if(radioWait===0){radioCue=true;radioTime=platformDollCaptionSeconds}
      } else if(radioTime>0)radioTime=elapsed(radioTime,dt)
      if(lanternIndex>=0){
        if(!wasTreeCaption){
          lanternLeft-=dt
          while(lanternLeft<=1e-8 && lanternIndex>=0)nextLanternCaption()
        }
      } else if(lanternPending && radioWait===0 && radioTime===0)startLantern()
      return before!==phase || prevGoal!==goalId() || prevCaption!==captionFor('ru') || hadRadio!==(radioTime>0)
    },
    usePanel(){
      if(phase!=='relay')return false
      phase='restoring'; stageLeft=restoreSeconds; cue=true; lamp=true; deadComputerLeft=0
      return true
    },
    takeRestoreCue(){
      const play=cue; cue=false; return play
    },
    takeRadioCue(){
      const play=radioCue; radioCue=false; return play
    },
    readComputer(){
      if(phase!=='powered')return false
      phase='read';return true
    },
  }
}
export type IntroQuest=ReturnType<typeof createIntroQuest>

export function questYardAction(quest:IntroQuest,player:Player){
  const item=yardAction(player,quest.phase==='fault')
  if((item==='radio' || item==='serviceLantern') && !quest.powered)return null
  if(item==='pylonPanel' && quest.phase!=='relay')return null
  return item
}
