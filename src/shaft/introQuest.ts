import type { Language } from '../i18n.ts'
import { createCaptionLane, readingTime, type CaptionLine } from './captionLane.ts'
import { platformDollGreeting, platformDollVoiceSeconds, platformDollCaptionSeconds } from './platformDollEncounter.ts'
import { cabin } from './home.ts'
import type { Player } from './motion.ts'
import { deckHeight, homeX, homeZ } from './starter.ts'
import { nearDoll,relayAvailable } from './serviceWalk.ts'
import { yardAction } from './yardActions.ts'
import { interactionReachBonus, type InteractionInput } from './interactionAim.ts'
import { restoreTravelSeconds,tripCut,tripSeconds } from './gridTimeline.ts'
export { restoreTravelSeconds } from './gridTimeline.ts'

// Before the trip, 'search' means only the bonsai was inspected and
// 'computer' means only the log was opened. 'read' is the repaired route.
type Phase = 'life' | 'search' | 'computer' | 'tripping' | 'fault' | 'diagnosing' | 'relay' | 'restoring' | 'powered' | 'read'
export type SavedPhase=Exclude<Phase,'diagnosing'|'restoring'|'tripping'>
type Goal = Exclude<Phase,'diagnosing'|'tripping'> | 'restored'
export function gridOnline(phase:string){
  return phase==='life'||phase==='search'||phase==='computer'||phase==='powered'||phase==='read'
}
type Position = { x: number; y: number; z: number }
export const diagnosisSeconds = 6.8
export const diagnosisCaptionStart = 1.2
export const restoreHoldSeconds = 3.9
export const restoreSeconds = Math.round((restoreTravelSeconds + restoreHoldSeconds)*10)/10
const goals:Record<Goal,Record<Language,string>>={
  life:{ru:'Зафиксировать признаки жизни',en:'Record signs of life'},
  search:{ru:'Проверить компьютер в вагончике',en:'Check the computer in the trailer'},
  computer:{ru:'Осмотреть бонсай во дворе',en:'Inspect the bonsai in the yard'},
  fault:{ru:'Проверить щиток у вагончика',en:'Check the cabinet outside the trailer'},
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
const cabinLine:CaptionLine={group:'cabin',ru:'Компьютер включён. Может, инженер оставил записи.',en:'The computer is on. Maybe the engineer left some notes.'}
const outage:CaptionLine={group:'outage',ru:'Линия отключилась. Лифт тоже без питания.',en:'The line went down. The lift lost power too.'}
const lantern:CaptionLine[]=[
  {group:'lantern',ru:'Кто его тут оставил? На вид ему не один десяток лет.',en:'Who left it here? Looks like it’s been here for decades.'},
  {group:'lantern',ru:'Пахнет кровью',en:'Smells like blood.'},
]
const radio:CaptionLine={group:'radio',ru:'Здравствуй, добрый охотник.',en:platformDollGreeting,voiceSeconds:platformDollVoiceSeconds,minSeconds:platformDollCaptionSeconds}
export const treeInspectionSeconds=readingTime(tree,'ru')
export const lanternInspectionSeconds=lantern.reduce((t,l)=>t+readingTime(l,'ru'),0)
const elapsed=(seconds:number,dt:number)=>seconds-dt<=1e-8?0:seconds-dt
export function inCabin(p:Position) {
  return Math.abs(p.x-homeX)<cabin.half-.12 &&
    p.z>homeZ+cabin.front+.12 && p.z<homeZ+cabin.back-.12 &&
    p.y>deckHeight-.25 && p.y<deckHeight+cabin.height-.25
}

// All lines share one simulation-time lane, including the two sound sources.
// Queued inspections never erase another observation. Only the visible radio line may start audio.
export function createIntroQuest(){
  let phase:Phase='life', stageLeft=0, restoreCue=false, treeSeen=false
  let entered=false, tripAfterTree=false
  let greeted=false, heardRadio=0, feederQueued=false
  let lanternElapsed=0
  const lines=createCaptionLane(line=>{
    if(line.group==='tree' && phase==='life')phase='search'
    if(line.group==='tree' && phase==='computer')tripAfterTree=true
    if(line.group==='lantern')lanternElapsed+=1
  })
  const trip=()=>{
    lines.clear()
    tripAfterTree=false
    phase='tripping';stageLeft=tripSeconds
  }
  const tripAge=()=>phase==='tripping'?Math.max(0,tripSeconds-stageLeft):0
  const powered=()=>gridOnline(phase)
  const gridLive=()=>powered() || phase==='restoring' || (phase==='tripping' && tripAge()<tripCut-1e-8)
  const treeExitLocked=()=>(phase==='life'||phase==='computer') && lines.has('tree')
  const diagnoseAge=()=>phase==='diagnosing'?Math.max(0,diagnosisSeconds-stageLeft):0
  const addLantern=()=>{lanternElapsed=0;lantern.forEach(lines.add)}
  const goalId=():Goal=>{
    if(phase==='restoring' && stageLeft<=restoreHoldSeconds+1e-8)return 'restored'
    if(phase==='diagnosing'||phase==='tripping')return 'fault'
    return phase
  }
  const captionFor=(language:Language)=>{const entry=lines.current;return entry&&entry.line.group!=='radio'?entry.line[language]:null}
  const radioCaption=()=>lines.current?.line.group==='radio'
  const state={
    get phase(){return phase}, get goalId(){return goalId()},get powered(){return powered()},
    get liftUnlocked(){return phase==='read'},
    get gridLive(){return gridLive()},get lamp(){return gridLive()},get radioCaption(){return radioCaption()},
    get tripAge(){return tripAge()},
    get gridSequence(){return phase==='tripping'||phase==='diagnosing'||phase==='restoring'},
    get restorationAge(){return phase==='restoring'?Math.max(0,restoreSeconds-stageLeft):0},get diagnosisAge(){return diagnoseAge()},
    get dollInteractionActive(){return lines.has('doll')},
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
      if(state.gridSequence||lines.has('tree'))return false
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
    // Persist the outcome of an activated switch, never a camera or a caption queue.
    get savedPhase():SavedPhase{
      if(phase==='diagnosing')return 'relay'
      if(phase==='restoring')return 'read'
      if(phase==='tripping'||tripAfterTree||(phase==='computer'&&treeExitLocked()))return 'fault'
      if(treeExitLocked())return 'search'
      return phase
    },
    get greeted(){return greeted},
    reset(initial:SavedPhase='life',observed?:{treeSeen:boolean;greeted:boolean}){
      phase=initial;entered=tripAfterTree=false;lines.clear()
      stageLeft=lanternElapsed=heardRadio=0;restoreCue=feederQueued=false
      treeSeen=observed?.treeSeen??false;greeted=observed?.greeted??false
    },
    frame(p:Position,dt:number,inspecting=false){
      const before=phase,goal=goalId(),id=lines.current?.id,queued=lines.count
      const delta=Math.max(0,dt)
      if(!entered&&(before==='life'||before==='search')&&inCabin(p)){
        entered=true;lines.add(cabinLine)
      }
      if(before==='tripping'){
        stageLeft=elapsed(stageLeft,delta)
        if(!stageLeft){phase='fault';lines.add(outage)}
      }else if(before==='diagnosing'){
        const age=diagnoseAge()
        let left=delta
        // Let the outage caption finish before the cabinet sparks and zoom.
        if(age===0&&!feederQueued&&lines.count)left=lines.advance(left)
        if(!feederQueued && age+left>=diagnosisCaptionStart-1e-8){
          feeder.forEach(lines.add);feederQueued=true
          lines.advance(Math.max(0,left-(diagnosisCaptionStart-age)))
        }else if(feederQueued)lines.advance(left)
        stageLeft=elapsed(stageLeft,left)
        if(stageLeft===0 && !lines.has('feeder'))phase='relay'
      }else if(before==='restoring'){
        lines.advance(delta);stageLeft=elapsed(stageLeft,delta)
        if(!stageLeft)phase='read'
      }else lines.advance(delta)
      // Wait until the inspection releases the player's view before turning.
      if(tripAfterTree&&!inspecting)trip()
      if(powered() && !greeted && nearDoll(p,2.85) && !lines.count){
        greeted=true
        lines.add(radio)
      }
      return before!==phase||goal!==goalId()||id!==lines.current?.id||queued!==lines.count
    },
    usePanel(){
      if(!relayAvailable(phase))return false
      lines.clear()
      phase='restoring';stageLeft=restoreSeconds;restoreCue=true;return true
    },
    takeRestoreCue(){const play=restoreCue;restoreCue=false;return play},
    takeRadioCue(){
      const e=lines.current
      if(!e||!radioCaption()||e.skipping||heardRadio===e.id)return false
      heardRadio=e.id;return true
    },
    readComputer(){
      if(phase==='search')trip()
      else if(phase==='life'){
        if(lines.current?.line.group==='cabin')lines.clear()
        phase='computer'
      }else if(phase==='powered')phase='read' // Previously restored saves and DEV.
      else return false
      return true
    },
  }
  let locale:Language='ru'
  return state
}
export type IntroQuest=ReturnType<typeof createIntroQuest>

export function questYardAction(quest:IntroQuest,player:Player,mode:InteractionInput='keys'){
  return yardAction(player,quest.phase==='fault',{
    reachBonus:interactionReachBonus(mode),online:quest.powered,relayUsable:relayAvailable(quest.phase),
  })
}
